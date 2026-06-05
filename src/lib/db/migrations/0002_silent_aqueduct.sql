CREATE TYPE "public"."event_type" AS ENUM('note', 'anniversary', 'item', 'incident');--> statement-breakpoint
CREATE TABLE "contact_personas" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"contact_id" serial NOT NULL,
	"persona_id" serial NOT NULL,
	"binding_note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"contact_id" serial NOT NULL,
	"type" "event_type" DEFAULT 'note' NOT NULL,
	"content" text NOT NULL,
	"persona_id" text,
	"ai_hint" text,
	"event_date" text,
	"item_name" text,
	"item_direction" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contacts" DROP CONSTRAINT "contacts_persona_id_personas_id_fk";
--> statement-breakpoint
ALTER TABLE "contact_personas" ADD CONSTRAINT "contact_personas_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_personas" ADD CONSTRAINT "contact_personas_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contacts" DROP COLUMN "persona_id";