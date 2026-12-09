ALTER TABLE "chapters" ADD COLUMN "draft_content" jsonb DEFAULT '{"type":"doc","content":[]}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "chapters" ADD COLUMN "published_content" jsonb;--> statement-breakpoint
ALTER TABLE "chapters" DROP COLUMN "content";