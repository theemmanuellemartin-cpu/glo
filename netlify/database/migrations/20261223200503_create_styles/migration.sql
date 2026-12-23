CREATE TABLE "styles" (
	"user_id" text PRIMARY KEY,
	"answers" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
