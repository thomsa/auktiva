-- Adds "channelKey", the random part of an auction's realtime channel names
-- (private-auction-<id>-<key>, private-item-<itemId>-<key>). The app
-- replaces it whenever a member loses access, so sockets still subscribed to
-- the old names stop receiving the auction's events. The app writes a key
-- when it creates an auction. The column's SQL default gives one to auctions
-- created by a client that does not know the column (v1.24.0 during the
-- deploy or after a rollback): 32 lowercase hex characters from a random
-- 128-bit value. The schema declares it as @default(dbgenerated()).
--
-- SQLite cannot add a NOT NULL column without a constant default, so the
-- table is rebuilt (Prisma's RedefineTables). The copy gives every existing
-- auction its own random 128-bit key: SQLite and libSQL evaluate
-- randomblob() once per selected row, and the unique index below stops the
-- migration rather than letting two auctions share a key. Foreign keys are
-- off while the table is replaced, so rows that reference auctions are kept.

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_auctions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "joinMode" TEXT NOT NULL DEFAULT 'INVITE_ONLY',
    "memberCanInvite" BOOLEAN NOT NULL DEFAULT false,
    "inviteToken" TEXT,
    "bidderVisibility" TEXT NOT NULL DEFAULT 'VISIBLE',
    "endDate" DATETIME,
    "itemEndMode" TEXT NOT NULL DEFAULT 'CUSTOM',
    "thumbnailUrl" TEXT,
    "defaultItemsEditableByAdmin" BOOLEAN NOT NULL DEFAULT false,
    "defaultAntiSnipe" BOOLEAN NOT NULL DEFAULT false,
    "defaultAntiSnipeThreshold" INTEGER NOT NULL DEFAULT 300,
    "defaultAntiSnipeExtension" INTEGER NOT NULL DEFAULT 300,
    "channelKey" TEXT NOT NULL DEFAULT (lower(hex(randomblob(16)))),
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "creatorId" TEXT NOT NULL,
    CONSTRAINT "auctions_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_auctions" ("bidderVisibility", "channelKey", "createdAt", "creatorId", "defaultAntiSnipe", "defaultAntiSnipeExtension", "defaultAntiSnipeThreshold", "defaultItemsEditableByAdmin", "description", "endDate", "id", "inviteToken", "itemEndMode", "joinMode", "memberCanInvite", "name", "thumbnailUrl", "updatedAt") SELECT "bidderVisibility", lower(hex(randomblob(16))), "createdAt", "creatorId", "defaultAntiSnipe", "defaultAntiSnipeExtension", "defaultAntiSnipeThreshold", "defaultItemsEditableByAdmin", "description", "endDate", "id", "inviteToken", "itemEndMode", "joinMode", "memberCanInvite", "name", "thumbnailUrl", "updatedAt" FROM "auctions";
DROP TABLE "auctions";
ALTER TABLE "new_auctions" RENAME TO "auctions";
CREATE UNIQUE INDEX "auctions_inviteToken_key" ON "auctions"("inviteToken");
CREATE UNIQUE INDEX "auctions_channelKey_key" ON "auctions"("channelKey");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
