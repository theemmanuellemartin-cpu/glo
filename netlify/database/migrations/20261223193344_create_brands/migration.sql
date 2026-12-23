CREATE TABLE "brand_products" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"draft" jsonb NOT NULL,
	"live" jsonb,
	"status" text NOT NULL,
	"report" jsonb,
	"reasons" jsonb DEFAULT '[]' NOT NULL,
	"ticket" text,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "brands" (
	"user_id" text PRIMARY KEY,
	"id" uuid DEFAULT gen_random_uuid() NOT NULL UNIQUE,
	"status" text DEFAULT 'draft' NOT NULL,
	"name" text NOT NULL,
	"site" text NOT NULL,
	"about" text NOT NULL,
	"code" text NOT NULL,
	"found" jsonb,
	"report" jsonb,
	"reasons" jsonb DEFAULT '[]' NOT NULL,
	"ticket" text,
	"checks" jsonb DEFAULT '[]' NOT NULL,
	"product_checks" jsonb DEFAULT '[]' NOT NULL,
	"page" jsonb DEFAULT '{}' NOT NULL,
	"decided_by" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "deal_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"deal_id" uuid NOT NULL,
	"creator_user_id" text NOT NULL,
	"note" text NOT NULL,
	"status" text DEFAULT 'sent' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "deals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"pay" text NOT NULL,
	"open" boolean DEFAULT true NOT NULL,
	"reports" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "letters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"talk_id" uuid NOT NULL,
	"side" text NOT NULL,
	"body" text NOT NULL,
	"reported" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "talks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"brand_user_id" text NOT NULL,
	"creator_user_id" text NOT NULL,
	"blocked_by" text,
	"brand_seen" timestamp with time zone,
	"creator_seen" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "brand_products_user_idx" ON "brand_products" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "deal_applications_one_each" ON "deal_applications" ("deal_id","creator_user_id");--> statement-breakpoint
CREATE INDEX "deal_applications_creator_idx" ON "deal_applications" ("creator_user_id");--> statement-breakpoint
CREATE INDEX "deals_user_idx" ON "deals" ("user_id");--> statement-breakpoint
CREATE INDEX "letters_talk_idx" ON "letters" ("talk_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "talks_one_each" ON "talks" ("brand_user_id","creator_user_id");--> statement-breakpoint
CREATE INDEX "talks_creator_idx" ON "talks" ("creator_user_id");