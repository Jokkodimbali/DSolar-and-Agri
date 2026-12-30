-- Coherence ERP
ALTER TABLE "Product" ADD COLUMN "taxRate" INTEGER;
ALTER TABLE "Product" ADD COLUMN "erpSyncedAt" TIMESTAMP(3);

-- Index des requetes courantes
CREATE INDEX "Order_customerId_createdAt_idx" ON "Order"("customerId", "createdAt");
CREATE INDEX "Product_isApproved_family_category_idx" ON "Product"("isApproved", "family", "category");

-- Secrets exposes par les anciennes versions : jetons de reinitialisation et sessions
DELETE FROM "NotificationLog" WHERE "type" = 'auth.password_reset.customer';
UPDATE "PasswordResetToken" SET "usedAt" = CURRENT_TIMESTAMP WHERE "usedAt" IS NULL;
UPDATE "User" SET "refreshTokenHash" = NULL;
