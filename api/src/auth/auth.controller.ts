import { Body, Controller, Get, Post, Req, Res, UseGuards } from "@nestjs/common";
import { CsrfGuard } from "./csrf.guard";
import { ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Request, Response } from "express";
import { AdminAuthGuard, AuthedRequest } from "./auth.guard";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";

@ApiTags("admin-auth")
@Controller("api/admin/auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("login")
  @Throttle({ login: { limit: 10, ttl: 60_000 } })
  login(@Body() body: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.login(body.email, body.password, req, res);
  }

  @Post("logout")
  @UseGuards(CsrfGuard, AdminAuthGuard)
  logout(@Req() req: AuthedRequest, @Res({ passthrough: true }) res: Response) {
    return this.auth.logout(req, res);
  }

  @Get("me")
  @UseGuards(AdminAuthGuard)
  me(@Req() req: Request) {
    return this.auth.me(req);
  }
}