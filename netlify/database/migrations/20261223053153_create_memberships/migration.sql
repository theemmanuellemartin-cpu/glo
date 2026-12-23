CREATE TABLE "members" (
	"user_id" text PRIMARY KEY,
	"stripe_customer_id" text,
	"level" integer DEFAULT 0 NOT NULL,
	"status" text,
	"renews_at" timestamp with time zone,
	"ending" boolean DEFAULT false NOT NULL,
	"checked_at" timestamp with time zone,
	"practice_level" integer DEFAULT 0 NOT NULL,
	"free_try" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prices" (
	"product_id" text PRIMARY KEY,
	"price" numeric(8,2) NOT NULL,
	"source" text NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"creator" text NOT NULL,
	"body" text NOT NULL,
	"answer" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"answered_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "totes" (
	"id" uuid PRIMARY KEY,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"items" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "questions_user_idx" ON "questions" ("user_id");--> statement-breakpoint
CREATE INDEX "totes_user_idx" ON "totes" ("user_id");