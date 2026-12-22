import { execSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { INestApplication } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestApp } from "./create-test-app";
import {
  buildPublishPayload,
  draftFromResponse,
  draftSplitVisual,
  publicFormSplitVisual,
  type IntegrationDraftMeta,
} from "./form-publish-helpers";
import { cookieHeader, mergeCookies, parseSetCookies } from "./http-helpers";

const integrationUrl = process.env.INTEGRATION_DATABASE_URL;
const describeIntegration = integrationUrl ? describe : describe.skip;

const ADMIN_EMAIL = "integration-admin@triumph.test";
const ADMIN_PASSWORD = "integration-test-password-32chars";

describeIntegration("API + PostgreSQL (integración)", () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let cookies: Record<string, string> = {};
  let csrfToken = "";
  let formMediaDir = "";

  beforeAll(async () => {
    process.env.DATABASE_URL = integrationUrl;
    formMediaDir = mkdtempSync(join(tmpdir(), "triumph-form-media-"));
    process.env.FORM_MEDIA_DIR = formMediaDir;
    process.env.NODE_ENV = "test";
    process.env.CORS_ORIGINS = "http://localhost:3000";
    process.env.PORT = "0";
    process.env.ADMIN_BOOTSTRAP_EMAIL = ADMIN_EMAIL;

    const apiRoot = resolve(__dirname, "../..");
    execSync("npx prisma migrate deploy", {
      cwd: apiRoot,
      env: { ...process.env, DATABASE_URL: integrationUrl },
      stdio: "pipe",
    });
    execSync("npm run seed:form", {
      cwd: apiRoot,
      env: { ...process.env, DATABASE_URL: integrationUrl },
      stdio: "pipe",
    });
    execSync("npm run bootstrap", {
      cwd: apiRoot,
      env: {
        ...process.env,
        DATABASE_URL: integrationUrl,
        ADMIN_BOOTSTRAP_EMAIL: ADMIN_EMAIL,
        ADMIN_BOOTSTRAP_PASSWORD: ADMIN_PASSWORD,
        ADMIN_BOOTSTRAP_NAME: "Integración",
      },
      stdio: "pipe",
    });

    prisma = new PrismaClient({ datasources: { db: { url: integrationUrl } } });
    app = await createTestApp();
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    await prisma?.$disconnect();
  });

  async function login() {
    const res = await request(app.getHttpServer())
      .post("/api/admin/auth/login")
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
      .expect(200);
    cookies = mergeCookies({}, res);
    csrfToken = (res.body as { csrfToken?: string }).csrfToken ?? cookies.triumph_csrf ?? "";
    return res;
  }

  function authed() {
    return request(app.getHttpServer())
      .set("Cookie", cookieHeader(cookies))
      .set("x-csrf-token", csrfToken);
  }

  it("GET /health responde ok", async () => {
    const res = await request(app.getHttpServer()).get("/health").expect(200);
    expect(res.body).toMatchObject({
      ok: true,
      build: { formDraftBootstrap: true },
    });
  });

  it("migraciones dejan tablas admin y leads accesibles", async () => {
    const users = await prisma.adminUser.count();
    expect(users).toBeGreaterThanOrEqual(1);
    const drafts = await prisma.formDraft.count();
    expect(drafts).toBe(1);
  });

  it("bootstrap es idempotente (sin duplicar admin)", async () => {
    const before = await prisma.adminUser.count({ where: { email: ADMIN_EMAIL } });
    execSync("npm run bootstrap", {
      cwd: resolve(__dirname, "../.."),
      env: {
        ...process.env,
        DATABASE_URL: integrationUrl,
        ADMIN_BOOTSTRAP_EMAIL: ADMIN_EMAIL,
        ADMIN_BOOTSTRAP_PASSWORD: ADMIN_PASSWORD,
      },
      stdio: "pipe",
    });
    const after = await prisma.adminUser.count({ where: { email: ADMIN_EMAIL } });
    expect(after).toBe(before);
    expect(after).toBe(1);
  });

  it("GET /me devuelve usuario y csrfToken para mutaciones cross-origin", async () => {
    await login();
    const res = await authed().get("/api/admin/auth/me").expect(200);
    expect(res.body).toMatchObject({
      ok: true,
      user: { email: ADMIN_EMAIL, name: "Integración" },
    });
    expect((res.body as { csrfToken?: string }).csrfToken).toBeTruthy();
  });

  it("login crea sesión; logout la elimina de PostgreSQL", async () => {
    await login();
    const before = await prisma.adminSession.count();
    expect(before).toBeGreaterThan(0);

    await authed().post("/api/admin/auth/logout").expect(200);

    const after = await prisma.adminSession.count();
    expect(after).toBe(before - 1);

    await authed().get("/api/admin/auth/me").expect(401);
    await login();
  });

  it("rechaza mutaciones admin sin CSRF", async () => {
    await request(app.getHttpServer())
      .put("/api/admin/form/draft")
      .set("Cookie", cookieHeader(cookies))
      .send({
        title: "T",
        description: "D",
        submitButtonText: "Enviar",
        successMessage: "Ok",
        errorMessage: "Err",
        consentRequired: false,
        requiredFieldsHint: "Hint",
      })
      .expect(403);
  });

  it("protege rutas admin sin sesión", async () => {
    await request(app.getHttpServer()).get("/api/admin/leads").expect(401);
    await request(app.getHttpServer()).get("/api/admin/dashboard/metrics").expect(401);
  });

  it("inicializa borrador desde publicación si falta el singleton (idempotente)", async () => {
    await login();
    const publication = await prisma.formPublication.findFirst({
      where: { status: "PUBLISHED" },
      orderBy: { version: "desc" },
    });
    expect(publication).toBeTruthy();

    await prisma.formDraftFieldOption.deleteMany({ where: { field: { draftId: "singleton" } } });
    await prisma.formDraftField.deleteMany({ where: { draftId: "singleton" } });
    await prisma.formDraft.delete({ where: { id: "singleton" } });

    const [first, second] = await Promise.all([
      authed().get("/api/admin/form/draft").expect(200),
      authed().get("/api/admin/form/draft").expect(200),
    ]);

    const body = first.body as { draft: { title: string }; bootstrap?: { source: string } };
    expect(body.draft.title).toBe(publication!.title);
    expect(body.bootstrap?.source).toBe("from_publication");
    expect((second.body as { bootstrap?: unknown }).bootstrap).toBeUndefined();
    expect(await prisma.formDraft.count()).toBe(1);
  });

  it("guardar borrador y publicar formulario", async () => {
    const draftRes = await authed().get("/api/admin/form/draft").expect(200);
    type DraftPayload = {
      title: string;
      description: string;
      submitButtonText: string;
      successMessage: string;
      errorMessage: string;
      consentLabel?: string | null;
      consentRequired: boolean;
      consentHelperText?: string | null;
      requiredFieldsHint: string;
    };
    const draft = (draftRes.body as { draft: DraftPayload }).draft;
    expect(draft.title.length).toBeGreaterThan(0);

    await authed()
      .put("/api/admin/form/draft")
      .send({
        title: "Formulario integración",
        description: draft.description,
        submitButtonText: draft.submitButtonText,
        successMessage: draft.successMessage,
        errorMessage: draft.errorMessage,
        consentLabel: draft.consentLabel ?? undefined,
        consentRequired: draft.consentRequired,
        consentHelperText: draft.consentHelperText ?? undefined,
        requiredFieldsHint: draft.requiredFieldsHint,
      })
      .expect(200);

    const pub = await authed().post("/api/admin/form/publish").send({}).expect(200);
    expect((pub.body as { publication: { version: number } }).publication.version).toBeGreaterThan(0);
  });

  it("GET /api/public/form devuelve publicación activa", async () => {
    const res = await request(app.getHttpServer()).get("/api/public/form").expect(200);
    const body = res.body as { publication: { version: number; fields: unknown[] } };
    expect(body.publication.fields.length).toBeGreaterThan(0);
  });

  it("publicación refleja borrador: edición por id y eliminación en GET /api/public/form", async () => {
    await login();

    type DraftField = {
      id: string;
      key: string;
      label: string;
      type: string;
      required: boolean;
      enabled: boolean;
      position: number;
      placeholder: string | null;
      description: string | null;
      validationConfig: Record<string, unknown> | null;
      options: { label: string; value: string; position: number; enabled: boolean }[];
    };

    const draftRes = await authed().get("/api/admin/form/draft").expect(200);
    const fields = (draftRes.body as { draft: { fields: DraftField[] } }).draft.fields;
    expect(fields.length).toBeGreaterThanOrEqual(2);

    const target = fields.find((f) => f.key === "firstName") ?? fields[0];
    const removable = fields.find((f) => f.id !== target.id)!;

    const updatedLabel = `Etiqueta integración ${Date.now()}`;
    await authed()
      .post("/api/admin/form/fields")
      .send({
        id: target.id,
        key: target.key,
        label: updatedLabel,
        placeholder: target.placeholder,
        description: target.description,
        type: target.type,
        required: target.required,
        enabled: target.enabled,
        position: target.position,
        validationConfig: target.validationConfig ?? {},
        options: target.options,
      })
      .expect(200);

    const beforePublish = await request(app.getHttpServer()).get("/api/public/form").expect(200);
    const labelBefore = (beforePublish.body as { publication: { fields: { key: string; label: string }[] } })
      .publication.fields.find((f) => f.key === target.key)?.label;
    expect(labelBefore).not.toBe(updatedLabel);

    await authed().post("/api/admin/form/publish").send({}).expect(200);

    const afterPublish = await request(app.getHttpServer()).get("/api/public/form").expect(200);
    const labelAfter = (afterPublish.body as { publication: { fields: { key: string; label: string }[] } })
      .publication.fields.find((f) => f.key === target.key)?.label;
    expect(labelAfter).toBe(updatedLabel);

    await authed().delete(`/api/admin/form/fields/${removable.id}`).expect(200);
    await authed().post("/api/admin/form/publish").send({}).expect(200);

    const afterDelete = await request(app.getHttpServer()).get("/api/public/form").expect(200);
    const keys = (afterDelete.body as { publication: { fields: { key: string }[] } }).publication.fields.map(
      (f) => f.key,
    );
    expect(keys).not.toContain(removable.key);
    expect(keys).toContain(target.key);
  });

  it("POST /api/leads valida y persiste con snapshots", async () => {
    const form = await request(app.getHttpServer()).get("/api/public/form").expect(200);
    const version = (form.body as { publication: { version: number } }).publication.version;

    const invalid = await request(app.getHttpServer())
      .post("/api/leads")
      .send({ values: {}, consentAccepted: false })
      .expect(400);
    expect(invalid.body).toMatchObject({ code: "VALIDATION_ERROR" });

    const catalogPath = resolve(__dirname, "../../../app-web/src/content/catalog.json");
    const catalog = JSON.parse(readFileSync(catalogPath, "utf8")) as {
      models: { id: string; active: boolean }[];
      dealers: { id: string; active: boolean }[];
    };
    const modelId = catalog.models.find((m) => m.active)!.id;
    const dealerId = catalog.dealers.find((d) => d.active)!.id;

    const submit = await request(app.getHttpServer())
      .post("/api/leads")
      .send({
        values: {
          firstName: "Ana",
          lastName: "Test",
          phone: "+54 11 5555-1234",
          email: "ana.test@example.com",
          modelId,
          dealerId,
          message: "Consulta integración",
        },
        consentAccepted: true,
      })
      .expect(200);

    const submissionId = (submit.body as { submissionId: string }).submissionId;
    const detail = await authed().get(`/api/admin/leads/${submissionId}`).expect(200);
    const submission = (detail.body as { submission: { publication: { version: number }; answers: unknown[] } })
      .submission;
    expect(submission.publication.version).toBe(version);
    expect(submission.answers.length).toBeGreaterThan(0);
  });

  it("listado admin filtra en servidor con paginación", async () => {
    const list = await authed()
      .get("/api/admin/leads")
      .query({ page: 1, pageSize: 5, firstName: "Ana" })
      .expect(200);
    const body = list.body as { items: unknown[]; total: number; page: number };
    expect(body.page).toBe(1);
    expect(body.total).toBeGreaterThanOrEqual(1);
    expect(body.items.length).toBeGreaterThanOrEqual(1);
  });

  it("métricas dashboard requieren sesión admin", async () => {
    const metrics = await authed().get("/api/admin/dashboard/metrics").expect(200);
    expect(metrics.body).toMatchObject({ ok: true, metrics: { totalSubmissions: expect.any(Number) } });
  });

  it("publicación nueva no altera snapshots de solicitudes previas", async () => {
    const first = await prisma.leadSubmission.findFirst({
      orderBy: { submittedAt: "asc" },
      include: { answers: true },
    });
    expect(first).toBeTruthy();
    const oldLabel = first!.answers.find((a) => a.fieldKey === "firstName")?.fieldLabelSnapshot;

    await authed()
      .post("/api/admin/form/fields")
      .send({
        key: "firstName",
        label: "Nombre actualizado snapshot",
        type: "TEXT",
        required: true,
        enabled: true,
        position: 0,
        validationConfig: { maxLength: 100 },
      })
      .expect(200);

    await authed().post("/api/admin/form/publish").send({}).expect(200);

    const again = await prisma.leadSubmission.findUnique({
      where: { id: first!.id },
      include: { answers: true },
    });
    const stillOld = again!.answers.find((a) => a.fieldKey === "firstName")?.fieldLabelSnapshot;
    expect(stillOld).toBe(oldLabel);
    expect(stillOld).not.toBe("Nombre actualizado snapshot");
  });

  it("admin users: CRUD, login y políticas de seguridad", async () => {
    await request(app.getHttpServer()).get("/api/admin/users").expect(401);
    await login();

    const list = await authed().get("/api/admin/users").query({ page: 1, pageSize: 20 }).expect(200);
    const listBody = list.body as { items: { email: string }[]; total: number };
    expect(listBody.total).toBeGreaterThanOrEqual(1);

    const newEmail = `extra-admin-${Date.now()}@triumph.test`;
    const create = await authed()
      .post("/api/admin/users")
      .send({
        name: "Admin Secundario",
        email: newEmail,
        password: "secure-pass-32chars-long!!",
        role: "ADMIN",
        active: true,
      })
      .expect(200);
    const createdId = (create.body as { user: { id: string } }).user.id;

    await authed()
      .post("/api/admin/users")
      .send({
        name: "Duplicado",
        email: newEmail,
        password: "secure-pass-32chars-long!!",
      })
      .expect(409);

    const loginNew = await request(app.getHttpServer())
      .post("/api/admin/auth/login")
      .send({ email: newEmail, password: "secure-pass-32chars-long!!" })
      .expect(200);
    expect(loginNew.body).toMatchObject({ ok: true, user: { email: newEmail } });

    const renamed = "Nombre Editado Integración";
    await authed()
      .put(`/api/admin/users/${createdId}`)
      .send({ name: renamed, email: newEmail, role: "ADMIN", active: true })
      .expect(200);

    const loginAfterRename = await request(app.getHttpServer())
      .post("/api/admin/auth/login")
      .send({ email: newEmail, password: "secure-pass-32chars-long!!" })
      .expect(200);
    expect(loginAfterRename.body).toMatchObject({ ok: true });

    const principal = await prisma.adminUser.findUnique({ where: { email: ADMIN_EMAIL } });
    expect(principal).toBeTruthy();

    await authed().delete(`/api/admin/users/${principal!.id}`).expect(403);

    const me = await authed().get("/api/admin/auth/me").expect(200);
    const myId = (me.body as { user: { id: string } }).user.id;
    await authed().delete(`/api/admin/users/${myId}`).expect(409);

    await authed().delete(`/api/admin/users/${createdId}`).expect(200);
    const row = await prisma.adminUser.findUnique({ where: { id: createdId } });
    expect(row?.active).toBe(false);

    await request(app.getHttpServer())
      .post("/api/admin/auth/login")
      .send({ email: newEmail, password: "secure-pass-32chars-long!!" })
      .expect(401);
  });

  it("admin users: desactivar invalida sesiones existentes", async () => {
    await login();
    const sessionEmail = `session-kill-${Date.now()}@triumph.test`;
    const create = await authed()
      .post("/api/admin/users")
      .send({
        name: "Sesión Kill",
        email: sessionEmail,
        password: "secure-pass-32chars-long!!",
        role: "ADMIN",
        active: true,
      })
      .expect(200);
    const userId = (create.body as { user: { id: string } }).user.id;

    const victimLogin = await request(app.getHttpServer())
      .post("/api/admin/auth/login")
      .send({ email: sessionEmail, password: "secure-pass-32chars-long!!" })
      .expect(200);
    const victimCookies = mergeCookies({}, victimLogin);
    const victimCsrf =
      (victimLogin.body as { csrfToken?: string }).csrfToken ?? victimCookies.triumph_csrf ?? "";

    await request(app.getHttpServer())
      .get("/api/admin/auth/me")
      .set("Cookie", cookieHeader(victimCookies))
      .expect(200);

    await authed().delete(`/api/admin/users/${userId}`).expect(200);

    await request(app.getHttpServer())
      .get("/api/admin/auth/me")
      .set("Cookie", cookieHeader(victimCookies))
      .expect(401);

    await request(app.getHttpServer())
      .get("/api/admin/users")
      .set("Cookie", cookieHeader(victimCookies))
      .set("x-csrf-token", victimCsrf)
      .expect(401);

    expect(await prisma.adminSession.count({ where: { userId } })).toBe(0);
  });

  it("admin users: no puede quedar sin administradores activos (desactivaciones concurrentes)", async () => {
    await login();

    const emailA = `conc-a-${Date.now()}@triumph.test`;
    const emailB = `conc-b-${Date.now()}@triumph.test`;
    const resA = await authed()
      .post("/api/admin/users")
      .send({
        name: "Conc A",
        email: emailA,
        password: "secure-pass-32chars-long!!",
        active: true,
      })
      .expect(200);
    const resB = await authed()
      .post("/api/admin/users")
      .send({
        name: "Conc B",
        email: emailB,
        password: "secure-pass-32chars-long!!",
        active: true,
      })
      .expect(200);
    const idA = (resA.body as { user: { id: string } }).user.id;
    const idB = (resB.body as { user: { id: string } }).user.id;

    const results = await Promise.all([
      authed().delete(`/api/admin/users/${idA}`),
      authed().delete(`/api/admin/users/${idB}`),
    ]);
    for (const res of results) {
      expect(res.status).toBe(200);
    }

    const activeAdmins = await prisma.adminUser.count({ where: { active: true, role: "ADMIN" } });
    expect(activeAdmins).toBeGreaterThanOrEqual(1);
  });

  it("admin users: rechaza dejar cero administradores activos", async () => {
    await login();
    const soloEmail = `solo-active-${Date.now()}@triumph.test`;
    const create = await authed()
      .post("/api/admin/users")
      .send({
        name: "Único activo",
        email: soloEmail,
        password: "secure-pass-32chars-long!!",
        active: true,
      })
      .expect(200);
    const soloId = (create.body as { user: { id: string } }).user.id;

    await prisma.adminUser.update({
      where: { email: ADMIN_EMAIL },
      data: { active: false },
    });

    const deny = await authed().delete(`/api/admin/users/${soloId}`).expect(409);
    expect(deny.body).toMatchObject({ code: "LAST_ADMIN" });

    await prisma.adminUser.update({
      where: { email: ADMIN_EMAIL },
      data: { active: true },
    });
    await authed().delete(`/api/admin/users/${soloId}`).expect(200);
  });

  it("admin users: desactivaciones concurrentes con dos admins activos dejan uno", async () => {
    await login();
    const emailA = `race-a-${Date.now()}@triumph.test`;
    const emailB = `race-b-${Date.now()}@triumph.test`;
    const resA = await authed()
      .post("/api/admin/users")
      .send({
        name: "Race A",
        email: emailA,
        password: "secure-pass-32chars-long!!",
        active: true,
      })
      .expect(200);
    const resB = await authed()
      .post("/api/admin/users")
      .send({
        name: "Race B",
        email: emailB,
        password: "secure-pass-32chars-long!!",
        active: true,
      })
      .expect(200);
    const idA = (resA.body as { user: { id: string } }).user.id;
    const idB = (resB.body as { user: { id: string } }).user.id;

    await prisma.adminUser.update({
      where: { email: ADMIN_EMAIL },
      data: { active: false },
    });

    const [r1, r2] = await Promise.all([
      authed().delete(`/api/admin/users/${idA}`),
      authed().delete(`/api/admin/users/${idB}`),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 409]);
    expect(await prisma.adminUser.count({ where: { active: true, role: "ADMIN" } })).toBe(1);

    await prisma.adminUser.update({
      where: { email: ADMIN_EMAIL },
      data: { active: true },
    });
    for (const id of [idA, idB]) {
      const row = await prisma.adminUser.findUnique({ where: { id } });
      if (row?.active) {
        await authed().delete(`/api/admin/users/${id}`).expect(200);
      }
    }
  });

  it("admin users: normaliza email a minúsculas al crear", async () => {
    await login();
    const mixed = `MiXeD-${Date.now()}@Triumph.Test`;
    const create = await authed()
      .post("/api/admin/users")
      .send({
        name: "Mixed Case",
        email: `  ${mixed}  `,
        password: "secure-pass-32chars-long!!",
        active: true,
      })
      .expect(200);
    const id = (create.body as { user: { id: string } }).user.id;
    const row = await prisma.adminUser.findUnique({ where: { id } });
    expect(row?.email).toBe(mixed.trim().toLowerCase());

    await authed().delete(`/api/admin/users/${id}`).expect(200);
  });

  it("multimedia: subida + draft/save persiste splitVisual tras nuevo login", async () => {
    await login();

    const videoPath = resolve(__dirname, "../../../app-web/public/video/form-split-tierra.mp4");
    const uploadRes = await authed()
      .post("/api/admin/form/media")
      .attach("file", videoPath)
      .expect(200);
    const publicPath = (uploadRes.body as { media: { publicPath: string } }).media.publicPath;
    expect(publicPath).toMatch(/^\/api\/public\/form-media\//);
    const filename = basename(publicPath);
    expect(existsSync(join(formMediaDir, filename))).toBe(true);

    type DraftField = {
      id: string;
      key: string;
      label: string;
      placeholder: string | null;
      description: string | null;
      type: string;
      required: boolean;
      enabled: boolean;
      position: number;
      validationConfig: Record<string, unknown> | null;
      options: { label: string; value: string; position: number; enabled: boolean }[];
    };

    const draftRes = await authed().get("/api/admin/form/draft").expect(200);
    const draft = (draftRes.body as { draft: { title: string; description: string; submitButtonText: string; successMessage: string; errorMessage: string; consentLabel: string | null; consentRequired: boolean; consentHelperText: string | null; requiredFieldsHint: string; fields: DraftField[] } }).draft;

    const splitVisual = {
      enabled: true,
      mode: "video" as const,
      video: { src: publicPath, width: 800, height: 1120 },
      poster: {
        src: "/images/form-split-tiger-1200-action.webp",
        width: 731,
        height: 1024,
        alt: "Póster",
      },
    };

    await authed()
      .post("/api/admin/form/draft/save")
      .send({
        title: draft.title,
        description: draft.description,
        submitButtonText: draft.submitButtonText,
        successMessage: draft.successMessage,
        errorMessage: draft.errorMessage,
        consentLabel: draft.consentLabel,
        consentRequired: draft.consentRequired,
        consentHelperText: draft.consentHelperText,
        requiredFieldsHint: draft.requiredFieldsHint,
        splitVisual,
        deletedFieldIds: [],
        fields: draft.fields.map((field, index) => ({
          id: field.id,
          key: field.key,
          label: field.label,
          placeholder: field.placeholder,
          description: field.description,
          type: field.type,
          required: field.required,
          enabled: field.enabled,
          position: index,
          validationConfig: field.validationConfig ?? {},
          options: field.options,
        })),
      })
      .expect(200);

    const pubVersionBefore = (
      await request(app.getHttpServer()).get("/api/public/form").expect(200)
    ).body as { publication: { version: number } };

    const afterSave = await authed().get("/api/admin/form/draft").expect(200);
    const savedVisual = (afterSave.body as { draft: { splitVisual: { video: { src: string } } } })
      .draft.splitVisual;
    expect(savedVisual.video.src).toBe(publicPath);

    cookies = {};
    csrfToken = "";
    await login();

    const afterRelogin = await authed().get("/api/admin/form/draft").expect(200);
    const reloginVisual = (afterRelogin.body as { draft: { splitVisual: { video: { src: string } } } })
      .draft.splitVisual;
    expect(reloginVisual.video.src).toBe(publicPath);

    const mediaRes = await request(app.getHttpServer())
      .get(`/api/public/form-media/${filename}`)
      .expect(200);
    expect(mediaRes.headers["cross-origin-resource-policy"]).toBe("cross-origin");
    expect(mediaRes.headers["accept-ranges"]).toBe("bytes");

    const pubVersionAfter = (
      await request(app.getHttpServer()).get("/api/public/form").expect(200)
    ).body as { publication: { version: number } };
    expect(pubVersionAfter.publication.version).toBe(pubVersionBefore.publication.version);
  });

  it("multimedia: subida de imagen + PUT draft persiste y recupera tras nuevo login", async () => {
    await login();
    const imagePath = resolve(__dirname, "../fixtures/form-split-800x1120.webp");
    const uploadRes = await authed()
      .post("/api/admin/form/media")
      .attach("file", imagePath)
      .expect(200);
    const media = (uploadRes.body as { media: { publicPath: string; width: number; height: number } })
      .media;
    expect(media.publicPath).toMatch(/^\/api\/public\/form-media\//);
    expect(media.width).toBe(800);
    expect(media.height).toBe(1120);
    const filename = basename(media.publicPath);
    expect(existsSync(join(formMediaDir, filename))).toBe(true);

    await authed()
      .put("/api/admin/form/draft")
      .send({
        splitVisual: {
          enabled: true,
          mode: "image",
          image: {
            src: media.publicPath,
            width: media.width,
            height: media.height,
            alt: "Integración imagen",
          },
        },
      })
      .expect(200);

    const afterPut = await authed().get("/api/admin/form/draft").expect(200);
    const putImageSrc = (
      afterPut.body as { draft: { splitVisual: { image: { src: string } } } }
    ).draft.splitVisual.image.src;
    expect(putImageSrc).toBe(media.publicPath);

    cookies = {};
    csrfToken = "";
    await login();

    const afterRelogin = await authed().get("/api/admin/form/draft").expect(200);
    const reloginImageSrc = (
      afterRelogin.body as { draft: { splitVisual: { image: { src: string } } } }
    ).draft.splitVisual.image.src;
    expect(reloginImageSrc).toBe(media.publicPath);

    const imageMediaRes = await request(app.getHttpServer())
      .get(`/api/public/form-media/${filename}`)
      .expect(200);
    expect(imageMediaRes.headers["cross-origin-resource-policy"]).toBe("cross-origin");
  });

  it("multimedia: PUT draft solo persiste splitVisual sin draft/save", async () => {
    await login();
    const imagePath = resolve(__dirname, "../fixtures/form-split-800x1120.webp");
    const uploadRes = await authed()
      .post("/api/admin/form/media")
      .attach("file", imagePath)
      .expect(200);
    const media = (uploadRes.body as { media: { publicPath: string; width: number; height: number } })
      .media;

    await authed()
      .put("/api/admin/form/draft")
      .send({
        splitVisual: {
          enabled: true,
          mode: "image",
          image: {
            src: media.publicPath,
            width: media.width,
            height: media.height,
            alt: "Solo PUT",
          },
        },
      })
      .expect(200);

    cookies = {};
    csrfToken = "";
    await login();

    const afterRelogin = await authed().get("/api/admin/form/draft").expect(200);
    const src = (
      afterRelogin.body as { draft: { splitVisual: { image: { src: string } } } }
    ).draft.splitVisual.image.src;
    expect(src).toBe(media.publicPath);

    const row = await prisma.formDraft.findUnique({ where: { id: "singleton" } });
    const stored = JSON.stringify(row?.splitVisual ?? {});
    expect(stored).toContain(media.publicPath);

    const filename = basename(media.publicPath);
    expect(existsSync(join(formMediaDir, filename))).toBe(true);
    await request(app.getHttpServer()).get(`/api/public/form-media/${filename}`).expect(200);
  });

  it("multimedia: acepta imagen por debajo del tamaño orientativo 800×1120", async () => {
    await login();
    const imagePath = resolve(__dirname, "../fixtures/form-split-400x300.webp");
    const uploadRes = await authed()
      .post("/api/admin/form/media")
      .attach("file", imagePath)
      .expect(200);
    const media = (uploadRes.body as { media: { publicPath: string; width: number; height: number } })
      .media;
    expect(media.width).toBe(400);
    expect(media.height).toBe(300);
    expect(existsSync(join(formMediaDir, basename(media.publicPath)))).toBe(true);
  });

  it("multimedia: publicar imagen actualiza GET /api/public/form y el archivo sigue accesible", async () => {
    await login();

    const imagePath = resolve(__dirname, "../fixtures/form-split-800x1120.webp");
    const uploadRes = await authed()
      .post("/api/admin/form/media")
      .attach("file", imagePath)
      .expect(200);
    const media = (uploadRes.body as { media: { publicPath: string; width: number; height: number } })
      .media;
    const filename = basename(media.publicPath);
    expect(existsSync(join(formMediaDir, filename))).toBe(true);

    const draftRes = await authed().get("/api/admin/form/draft").expect(200);
    const draft = draftFromResponse(draftRes.body as { draft: IntegrationDraftMeta });
    const splitVisual = {
      enabled: true,
      mode: "image" as const,
      image: {
        src: media.publicPath,
        width: media.width,
        height: media.height,
        alt: "Publicación integración imagen",
      },
    };

    const versionBefore = (
      await request(app.getHttpServer()).get("/api/public/form").expect(200)
    ).body as { publication: { version: number } };

    await authed()
      .post("/api/admin/form/draft/save")
      .send(buildPublishPayload(draft, splitVisual))
      .expect(200);

    const afterSave = await authed().get("/api/admin/form/draft").expect(200);
    expect(draftSplitVisual(afterSave).image?.src).toBe(media.publicPath);

    await authed()
      .post("/api/admin/form/publish")
      .send(buildPublishPayload(draft, splitVisual))
      .expect(200);

    const publicRes = await request(app.getHttpServer()).get("/api/public/form").expect(200);
    const publishedVisual = publicFormSplitVisual(publicRes);
    expect(publishedVisual.mode).toBe("image");
    expect(publishedVisual.enabled).toBe(true);
    expect(publishedVisual.image?.src).toBe(media.publicPath);

    const versionAfter = (publicRes.body as { publication: { version: number } }).publication.version;
    expect(versionAfter).toBeGreaterThan(versionBefore.publication.version);

    await request(app.getHttpServer()).get(`/api/public/form-media/${filename}`).expect(200);

    const publicationRow = await prisma.formPublication.findFirst({
      where: { status: "PUBLISHED" },
      orderBy: { version: "desc" },
    });
    expect(JSON.stringify(publicationRow?.splitVisual ?? {})).toContain(media.publicPath);

    cookies = {};
    csrfToken = "";
    await login();

    const afterRelogin = await authed().get("/api/admin/form/draft").expect(200);
    expect(draftSplitVisual(afterRelogin).image?.src).toBe(media.publicPath);
  });

  it("multimedia: publicar video compacto sin portada en GET /api/public/form", async () => {
    await login();

    const videoPath = resolve(__dirname, "../../../app-web/public/video/form-split-tierra.mp4");
    const uploadRes = await authed()
      .post("/api/admin/form/media")
      .attach("file", videoPath)
      .expect(200);
    const uploaded = (uploadRes.body as { media: { publicPath: string; width: number; height: number } })
      .media;
    const filename = basename(uploaded.publicPath);
    expect(existsSync(join(formMediaDir, filename))).toBe(true);

    const draftRes = await authed().get("/api/admin/form/draft").expect(200);
    const draft = draftFromResponse(draftRes.body as { draft: IntegrationDraftMeta });
    const splitVisual = {
      enabled: true,
      mode: "video" as const,
      video: {
        src: uploaded.publicPath,
        width: uploaded.width,
        height: uploaded.height,
      },
    };
    expect("poster" in splitVisual).toBe(false);

    await authed()
      .post("/api/admin/form/draft/save")
      .send(buildPublishPayload(draft, splitVisual))
      .expect(200);

    const savedDraft = await authed().get("/api/admin/form/draft").expect(200);
    const savedVisual = draftSplitVisual(savedDraft);
    expect(savedVisual.video?.src).toBe(uploaded.publicPath);
    expect(savedVisual.poster).toBeUndefined();

    await authed()
      .post("/api/admin/form/publish")
      .send(buildPublishPayload(draft, splitVisual))
      .expect(200);

    const publicRes = await request(app.getHttpServer()).get("/api/public/form").expect(200);
    const publishedVisual = publicFormSplitVisual(publicRes);
    expect(publishedVisual.mode).toBe("video");
    expect(publishedVisual.enabled).toBe(true);
    expect(publishedVisual.video?.src).toBe(uploaded.publicPath);
    expect(publishedVisual.poster).toBeUndefined();

    await request(app.getHttpServer()).get(`/api/public/form-media/${filename}`).expect(200);

    const publicationRow = await prisma.formPublication.findFirst({
      where: { status: "PUBLISHED" },
      orderBy: { version: "desc" },
    });
    const storedPublication = JSON.stringify(publicationRow?.splitVisual ?? {});
    expect(storedPublication).toContain(uploaded.publicPath);
    expect(storedPublication).not.toMatch(/"poster"\s*:/);

    const draftRow = await prisma.formDraft.findUnique({ where: { id: "singleton" } });
    expect(JSON.stringify(draftRow?.splitVisual ?? {})).toContain(uploaded.publicPath);

    cookies = {};
    csrfToken = "";
    await login();

    const afterRelogin = await authed().get("/api/admin/form/draft").expect(200);
    expect(draftSplitVisual(afterRelogin).video?.src).toBe(uploaded.publicPath);
  });
});