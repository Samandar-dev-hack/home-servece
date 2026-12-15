-- AlterTable
ALTER TABLE "PhoneCode" ADD COLUMN     "activatedAt" TIMESTAMP(3),
ADD COLUMN     "nonceHash" TEXT;

-- CreateIndex
CREATE INDEX "PhoneCode_createdAt_idx" ON "PhoneCode"("createdAt");
