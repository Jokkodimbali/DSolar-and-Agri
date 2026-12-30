ALTER TABLE "Order" ADD COLUMN "erpReference" TEXT;
ALTER TABLE "Order" ADD COLUMN "erpNumber" TEXT;
ALTER TABLE "Order" ADD COLUMN "erpReserved" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Order" ADD COLUMN "erpInvoiceNumber" TEXT;
CREATE UNIQUE INDEX "Order_erpReference_key" ON "Order"("erpReference");
