-- Makes "bids"."userId" nullable and changes its foreign key to
-- ON DELETE SET NULL. Deleting an account then keeps the bids on ended items
-- with their amount and time but without a link to the person, instead of
-- cascading them away and leaving a price with no bid behind it.
--
-- SQLite cannot change a column's nullability or a foreign key in place, so
-- the table is rebuilt (Prisma's RedefineTables). Every row, index and the
-- other foreign keys are copied unchanged.

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_bids" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auctionItemId" TEXT NOT NULL,
    "userId" TEXT,
    "amount" REAL NOT NULL,
    "normalizedAmount" REAL,
    "enteredRepresentation" JSONB,
    "currencyProfileId" TEXT,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "bids_auctionItemId_fkey" FOREIGN KEY ("auctionItemId") REFERENCES "auction_items" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "bids_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "bids_currencyProfileId_fkey" FOREIGN KEY ("currencyProfileId") REFERENCES "auction_currency_profiles" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_bids" ("amount", "auctionItemId", "createdAt", "currencyProfileId", "enteredRepresentation", "id", "isAnonymous", "normalizedAmount", "userId") SELECT "amount", "auctionItemId", "createdAt", "currencyProfileId", "enteredRepresentation", "id", "isAnonymous", "normalizedAmount", "userId" FROM "bids";
DROP TABLE "bids";
ALTER TABLE "new_bids" RENAME TO "bids";
CREATE INDEX "bids_auctionItemId_amount_idx" ON "bids"("auctionItemId", "amount");
CREATE INDEX "bids_auctionItemId_normalizedAmount_idx" ON "bids"("auctionItemId", "normalizedAmount");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

