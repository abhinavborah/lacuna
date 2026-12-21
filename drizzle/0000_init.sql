CREATE TABLE "claims" (
	"id" text PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"file" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "decisions" (
	"id" text PRIMARY KEY NOT NULL,
	"claim_id" text NOT NULL,
	"item_ids" jsonb NOT NULL,
	"action" text NOT NULL,
	"note" text NOT NULL,
	"draft" jsonb,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "runs" (
	"id" text PRIMARY KEY NOT NULL,
	"claim_id" text NOT NULL,
	"result" jsonb NOT NULL,
	"finished_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_claim_id_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."claims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_claim_id_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."claims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "decisions_claim_id_created_at_index" ON "decisions" USING btree ("claim_id","created_at");--> statement-breakpoint
CREATE INDEX "runs_claim_id_finished_at_index" ON "runs" USING btree ("claim_id","finished_at");