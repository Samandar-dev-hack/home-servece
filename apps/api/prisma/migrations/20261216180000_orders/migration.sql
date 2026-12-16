-- CreateEnum
CREATE TYPE "ServiceCategory" AS ENUM ('elektr', 'santexnika');

-- CreateEnum
CREATE TYPE "PriceKind" AS ENUM ('FIXED', 'FROM', 'ON_SITE');

-- CreateEnum
CREATE TYPE "TimeSlot" AS ENUM ('ASAP', 'TODAY', 'TOMORROW');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('NEW', 'ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'IN_PROGRESS', 'DONE_BY_MASTER', 'CONFIRMED', 'CANCELLED');

-- CreateTable
CREATE TABLE "District" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "District_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Service" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "category" "ServiceCategory" NOT NULL,
    "priceKind" "PriceKind" NOT NULL,
    "amount" INTEGER,
    "sortOrder" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Address" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "districtId" INTEGER NOT NULL,
    "street" TEXT NOT NULL,
    "apartment" TEXT,
    "landmark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" SERIAL NOT NULL,
    "customerId" INTEGER NOT NULL,
    "masterId" INTEGER,
    "serviceKey" TEXT NOT NULL,
    "category" "ServiceCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "urgent" BOOLEAN NOT NULL,
    "timeSlot" "TimeSlot" NOT NULL,
    "priceKind" "PriceKind" NOT NULL,
    "baseAmount" INTEGER NOT NULL,
    "surcharge" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "districtId" INTEGER NOT NULL,
    "addressText" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'NEW',
    "etaMinutes" INTEGER,
    "etaSetAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "clientKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderEvent" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "actorId" INTEGER,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderPhoto" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "District_slug_key" ON "District"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Service_key_key" ON "Service"("key");

-- CreateIndex
CREATE INDEX "Address_userId_idx" ON "Address"("userId");

-- CreateIndex
CREATE INDEX "Order_customerId_createdAt_idx" ON "Order"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_masterId_idx" ON "Order"("masterId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_customerId_clientKey_key" ON "Order"("customerId", "clientKey");

-- CreateIndex
CREATE INDEX "OrderEvent_orderId_idx" ON "OrderEvent"("orderId");

-- CreateIndex
CREATE INDEX "OrderPhoto_orderId_idx" ON "OrderPhoto"("orderId");

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "Address_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "Address_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_masterId_fkey" FOREIGN KEY ("masterId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderEvent" ADD CONSTRAINT "OrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderEvent" ADD CONSTRAINT "OrderEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderPhoto" ADD CONSTRAINT "OrderPhoto_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "District" ("slug", "city", "sortOrder") VALUES
    ('bektemir', 'toshkent', 1),
    ('chilonzor', 'toshkent', 2),
    ('mirobod', 'toshkent', 3),
    ('mirzo-ulugbek', 'toshkent', 4),
    ('olmazor', 'toshkent', 5),
    ('sergeli', 'toshkent', 6),
    ('shayxontohur', 'toshkent', 7),
    ('uchtepa', 'toshkent', 8),
    ('yakkasaroy', 'toshkent', 9),
    ('yangihayot', 'toshkent', 10),
    ('yashnobod', 'toshkent', 11),
    ('yunusobod', 'toshkent', 12);

INSERT INTO "Service" ("key", "category", "priceKind", "amount", "sortOrder") VALUES
    ('elektrSocket', 'elektr', 'FIXED', 60000, 1),
    ('elektrLamp', 'elektr', 'FIXED', 100000, 2),
    ('elektrBreaker', 'elektr', 'FIXED', 80000, 3),
    ('elektrWiring', 'elektr', 'FIXED', 100000, 4),
    ('elektrLine', 'elektr', 'FROM', 150000, 5),
    ('elektrOther', 'elektr', 'ON_SITE', NULL, 6),
    ('santexnikaTap', 'santexnika', 'FIXED', 100000, 7),
    ('santexnikaLeak', 'santexnika', 'FROM', 120000, 8),
    ('santexnikaToilet', 'santexnika', 'FROM', 150000, 9),
    ('santexnikaHeater', 'santexnika', 'FROM', 250000, 10),
    ('santexnikaClog', 'santexnika', 'FIXED', 100000, 11),
    ('santexnikaOther', 'santexnika', 'ON_SITE', NULL, 12);
