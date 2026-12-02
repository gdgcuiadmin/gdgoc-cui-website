CREATE TYPE "staff_role" AS ENUM('admin', 'editor');--> statement-breakpoint
CREATE TYPE "campaign_status" AS ENUM('draft', 'sending', 'paused', 'completed');--> statement-breakpoint
CREATE TYPE "recipient_status" AS ENUM('pending', 'sending', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "event_color" AS ENUM('blue', 'red', 'yellow', 'green');--> statement-breakpoint
CREATE TYPE "event_status" AS ENUM('upcoming', 'completed', 'cancelled');--> statement-breakpoint
CREATE TABLE "allowlist" (
	"email" text PRIMARY KEY,
	"role" "staff_role" DEFAULT 'editor'::"staff_role" NOT NULL,
	"added_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaign_recipients" (
	"campaign_id" uuid,
	"email" text,
	"name" text NOT NULL,
	"status" "recipient_status" DEFAULT 'pending'::"recipient_status" NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"error" text,
	"message_id" text,
	"sent_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaign_recipients_pkey" PRIMARY KEY("campaign_id","email")
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"status" "campaign_status" DEFAULT 'draft'::"campaign_status" NOT NULL,
	"sender_name" text NOT NULL,
	"sender_email" text NOT NULL,
	"reply_to" text,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"total_count" integer DEFAULT 0 NOT NULL,
	"sent_count" integer DEFAULT 0 NOT NULL,
	"failed_count" integer DEFAULT 0 NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "certificate_attendees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"certificate_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	CONSTRAINT "certificate_attendees_certificate_email_key" UNIQUE("certificate_id","email")
);
--> statement-breakpoint
CREATE TABLE "event_certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"event_id" uuid NOT NULL UNIQUE,
	"template_url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "event_certificates_template_url_check" CHECK ("template_url" ~ '^https?://')
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"date" date NOT NULL,
	"time" text DEFAULT '' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"status" "event_status" DEFAULT 'upcoming'::"event_status" NOT NULL,
	"color" "event_color" DEFAULT 'blue'::"event_color" NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"image_url" text,
	"registration_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_image_url_check" CHECK ("image_url" ~ '^https?://'),
	CONSTRAINT "events_registration_url_check" CHECK ("registration_url" ~ '^https?://')
);
--> statement-breakpoint
CREATE TABLE "gallery_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text DEFAULT '' NOT NULL,
	"description" text,
	"image_url" text NOT NULL,
	"alt_text" text DEFAULT '' NOT NULL,
	"event_id" uuid,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gallery_images_image_url_check" CHECK ("image_url" ~ '^https?://')
);
--> statement-breakpoint
CREATE TABLE "resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"url" text NOT NULL,
	"category" text DEFAULT 'Other' NOT NULL,
	"icon" text DEFAULT '' NOT NULL,
	"color" text DEFAULT '' NOT NULL,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resources_url_check" CHECK ("url" ~ '^https?://')
);
--> statement-breakpoint
CREATE TABLE "team_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"position" text DEFAULT '' NOT NULL,
	"department" text DEFAULT '' NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"image_url" text,
	"linkedin_url" text,
	"github_url" text,
	"twitter_url" text,
	"email" text,
	"order_index" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"is_lead" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_members_image_url_check" CHECK ("image_url" ~ '^https?://'),
	CONSTRAINT "team_members_linkedin_url_check" CHECK ("linkedin_url" ~ '^https?://'),
	CONSTRAINT "team_members_github_url_check" CHECK ("github_url" ~ '^https?://'),
	CONSTRAINT "team_members_twitter_url_check" CHECK ("twitter_url" ~ '^https?://')
);
--> statement-breakpoint
CREATE INDEX "campaign_recipients_status_idx" ON "campaign_recipients" ("campaign_id","status");--> statement-breakpoint
CREATE INDEX "events_status_date_idx" ON "events" ("status","date");--> statement-breakpoint
CREATE INDEX "gallery_images_order_idx" ON "gallery_images" ("order_index");--> statement-breakpoint
CREATE INDEX "resources_category_order_idx" ON "resources" ("category","order_index");--> statement-breakpoint
CREATE UNIQUE INDEX "team_members_one_lead_idx" ON "team_members" ("is_lead") WHERE "is_lead";--> statement-breakpoint
CREATE INDEX "team_members_active_order_idx" ON "team_members" ("active","order_index");--> statement-breakpoint
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_campaign_id_campaigns_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "certificate_attendees" ADD CONSTRAINT "certificate_attendees_certificate_id_event_certificates_id_fkey" FOREIGN KEY ("certificate_id") REFERENCES "event_certificates"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "event_certificates" ADD CONSTRAINT "event_certificates_event_id_events_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "gallery_images" ADD CONSTRAINT "gallery_images_event_id_events_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE SET NULL;