import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/http-exception.filter";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: false });
  const http = app.getHttpAdapter().getInstance();
  http.set("trust proxy", 1);
  app.useGlobalFilters(new HttpExceptionFilter());
  const config = app.get(ConfigService);

  // Helmet fija CORP `same-origin` por defecto; los binarios públicos del formulario sobreescriben a `cross-origin` en FormMediaService.streamFile (frontend Vercel ≠ host API).
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cookieParser());

  const corsOrigins =
    config.get<string>("CORS_ORIGINS")?.split(",").map((o) => o.trim()).filter(Boolean) ?? [];
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("CORS not allowed"), false);
    },
    credentials: true,
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle("Triumph Argentina API")
    .setDescription("API administrativa y pública del formulario de consultas")
    .setVersion("0.1.0")
    .addCookieAuth("triumph_admin_session")
    .build();
  SwaggerModule.setup("/docs", app, SwaggerModule.createDocument(app, swaggerConfig));

  const port = Number(config.get<string>("PORT") ?? 3001);
  await app.listen(port, "0.0.0.0");
}

void bootstrap();