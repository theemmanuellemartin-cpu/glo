CREATE TABLE "creators" (
	"user_id" text PRIMARY KEY,
	"id" uuid DEFAULT gen_random_uuid() NOT NULL UNIQUE,
	"status" text DEFAULT 'draft' NOT NULL,
	"name" text NOT NULL,
	"about" text NOT NULL,
	"profiles" jsonb NOT NULL,
	"code" text NOT NULL,
	"found" jsonb DEFAULT '[]' NOT NULL,
	"report" jsonb,
	"reasons" jsonb DEFAULT '[]' NOT NULL,
	"ticket" text,
	"checks" jsonb DEFAULT '[]' NOT NULL,
	"page" jsonb DEFAULT '{}' NOT NULL,
	"live" boolean DEFAULT false NOT NULL,
	"decided_by" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"body" text NOT NULL,
	"reports" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "passed_on" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "messages_created_idx" ON "messages" ("created_at");--> statement-breakpoint
CREATE INDEX "questions_creator_idx" ON "questions" ("creator");