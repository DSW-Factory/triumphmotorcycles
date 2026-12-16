-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('ADMIN');

-- CreateEnum
CREATE TYPE "FormPublicationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "FormFieldType" AS ENUM ('TEXT', 'EMAIL', 'PHONE', 'NUMBER', 'TEXTAREA', 'SELECT', 'RADIO', 'CHECKBOX', 'DATE');

-- CreateEnum
CREATE TYPE "LeadSubmissionStatus" AS ENUM ('RECEIVED', 'PROCESSING', 'CLOSED');

-- CreateTable
CREATE TABLE "admin_users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'ADMIN',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "last_login_at" TIMESTAMP(3),

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip_hash" TEXT,
    "user_agent" TEXT,

    CONSTRAINT "admin_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_drafts" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "submit_button_text" TEXT NOT NULL,
    "success_message" TEXT NOT NULL,
    "error_message" TEXT NOT NULL DEFAULT 'No pudimos enviar tu consulta.',
    "consent_label" TEXT,
    "consent_required" BOOLEAN NOT NULL DEFAULT false,
    "consent_helper_text" TEXT,
    "required_fields_hint" TEXT NOT NULL DEFAULT 'Los campos marcados con * son obligatorios.',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_draft_fields" (
    "id" TEXT NOT NULL,
    "draft_id" TEXT NOT NULL DEFAULT 'singleton',
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "placeholder" TEXT,
    "description" TEXT,
    "type" "FormFieldType" NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL,
    "validation_config" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_draft_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_draft_field_options" (
    "id" TEXT NOT NULL,
    "field_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "form_draft_field_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_publications" (
    "id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "submit_button_text" TEXT NOT NULL,
    "success_message" TEXT NOT NULL,
    "error_message" TEXT NOT NULL,
    "consent_label" TEXT,
    "consent_required" BOOLEAN NOT NULL DEFAULT false,
    "consent_helper_text" TEXT,
    "required_fields_hint" TEXT NOT NULL,
    "status" "FormPublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "published_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" TEXT,

    CONSTRAINT "form_publications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_publication_fields" (
    "id" TEXT NOT NULL,
    "publication_id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "placeholder" TEXT,
    "description" TEXT,
    "type" "FormFieldType" NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL,
    "validation_config" JSONB,

    CONSTRAINT "form_publication_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "form_publication_field_options" (
    "id" TEXT NOT NULL,
    "field_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "form_publication_field_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_submissions" (
    "id" TEXT NOT NULL,
    "submission_number" SERIAL NOT NULL,
    "publication_id" TEXT NOT NULL,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consent_accepted" BOOLEAN NOT NULL DEFAULT false,
    "consent_text" TEXT,
    "source" TEXT,
    "status" "LeadSubmissionStatus" NOT NULL DEFAULT 'RECEIVED',

    CONSTRAINT "lead_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_answers" (
    "id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "field_key" TEXT NOT NULL,
    "field_label_snapshot" TEXT NOT NULL,
    "field_type_snapshot" "FormFieldType" NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "lead_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "admin_sessions_token_hash_key" ON "admin_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "admin_sessions_user_id_idx" ON "admin_sessions"("user_id");

-- CreateIndex
CREATE INDEX "admin_sessions_expires_at_idx" ON "admin_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "form_draft_fields_draft_id_position_idx" ON "form_draft_fields"("draft_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "form_draft_fields_draft_id_key_key" ON "form_draft_fields"("draft_id", "key");

-- CreateIndex
CREATE INDEX "form_draft_field_options_field_id_position_idx" ON "form_draft_field_options"("field_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "form_draft_field_options_field_id_value_key" ON "form_draft_field_options"("field_id", "value");

-- CreateIndex
CREATE UNIQUE INDEX "form_publications_version_key" ON "form_publications"("version");

-- CreateIndex
CREATE INDEX "form_publication_fields_publication_id_position_idx" ON "form_publication_fields"("publication_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "form_publication_fields_publication_id_key_key" ON "form_publication_fields"("publication_id", "key");

-- CreateIndex
CREATE INDEX "form_publication_field_options_field_id_position_idx" ON "form_publication_field_options"("field_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "form_publication_field_options_field_id_value_key" ON "form_publication_field_options"("field_id", "value");

-- CreateIndex
CREATE UNIQUE INDEX "lead_submissions_submission_number_key" ON "lead_submissions"("submission_number");

-- CreateIndex
CREATE INDEX "lead_submissions_submitted_at_idx" ON "lead_submissions"("submitted_at");

-- CreateIndex
CREATE INDEX "lead_submissions_status_idx" ON "lead_submissions"("status");

-- CreateIndex
CREATE INDEX "lead_answers_submission_id_idx" ON "lead_answers"("submission_id");

-- CreateIndex
CREATE INDEX "lead_answers_field_key_idx" ON "lead_answers"("field_key");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- AddForeignKey
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_draft_fields" ADD CONSTRAINT "form_draft_fields_draft_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "form_drafts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_draft_field_options" ADD CONSTRAINT "form_draft_field_options_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "form_draft_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_publications" ADD CONSTRAINT "form_publications_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_publication_fields" ADD CONSTRAINT "form_publication_fields_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "form_publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "form_publication_field_options" ADD CONSTRAINT "form_publication_field_options_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "form_publication_fields"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_submissions" ADD CONSTRAINT "lead_submissions_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "form_publications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_answers" ADD CONSTRAINT "lead_answers_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "lead_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

