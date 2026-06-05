CREATE TABLE "case_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"case_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"from_char_id" integer,
	"to_char_id" integer,
	"content" text NOT NULL,
	"ai_analysis" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clues" (
	"id" serial PRIMARY KEY NOT NULL,
	"case_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"type" text DEFAULT 'evidence' NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"related_char" text,
	"tags" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "npc_dialogues" (
	"id" serial PRIMARY KEY NOT NULL,
	"case_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"character_id" integer NOT NULL,
	"char_name" text NOT NULL,
	"round" integer DEFAULT 1 NOT NULL,
	"speaker" text NOT NULL,
	"content" text NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "postgame_reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"case_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"score" integer,
	"info_flow" text,
	"key_decisions" text,
	"ai_summary" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reasoning_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"case_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"content" text NOT NULL,
	"ai_analysis" text,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cases" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"setting" text,
	"status" text DEFAULT 'active' NOT NULL,
	"my_character_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "characters" (
	"id" serial PRIMARY KEY NOT NULL,
	"case_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"code_name" text,
	"faction" text,
	"is_player" text DEFAULT 'no',
	"public_info" text,
	"secrets" text,
	"personality" text,
	"objective" text,
	"relationships" text DEFAULT '[]',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contacts" ALTER COLUMN "relation" SET DEFAULT 'stranger';