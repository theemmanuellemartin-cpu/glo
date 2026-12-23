CREATE TABLE "store_links" (
	"product_id" text PRIMARY KEY,
	"url" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
