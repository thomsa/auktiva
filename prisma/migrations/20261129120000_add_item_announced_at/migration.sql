-- AlterTable
ALTER TABLE "auction_items" ADD COLUMN "announcedAt" DATETIME;

-- Every item that exists before this migration was announced to the
-- auction's members when it was created (earlier releases announced drafts
-- too), so none of them is announced again when it is published later.
-- The backfill only touches rows where announcedAt is NULL.
UPDATE "auction_items"
SET "announcedAt" = "createdAt"
WHERE "announcedAt" IS NULL;
