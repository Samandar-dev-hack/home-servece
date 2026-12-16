ALTER TABLE "MasterProfile" ADD COLUMN     "about" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "appliedAt" TIMESTAMP(3),
ADD COLUMN     "categories" "ServiceCategory"[] DEFAULT ARRAY[]::"ServiceCategory"[];

ALTER TABLE "Order" ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "doneAt" TIMESTAMP(3),
ADD COLUMN     "masterNote" TEXT,
ADD COLUMN     "materialsAmount" INTEGER;

CREATE TABLE "MasterDistrict" (
    "masterProfileId" INTEGER NOT NULL,
    "districtId" INTEGER NOT NULL,

    CONSTRAINT "MasterDistrict_pkey" PRIMARY KEY ("masterProfileId","districtId")
);

CREATE TABLE "MasterDocument" (
    "id" SERIAL NOT NULL,
    "masterProfileId" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MasterDocument_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MasterDistrict_districtId_idx" ON "MasterDistrict"("districtId");

CREATE INDEX "MasterDocument_masterProfileId_idx" ON "MasterDocument"("masterProfileId");

ALTER TABLE "MasterDistrict" ADD CONSTRAINT "MasterDistrict_masterProfileId_fkey" FOREIGN KEY ("masterProfileId") REFERENCES "MasterProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MasterDistrict" ADD CONSTRAINT "MasterDistrict_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "MasterDocument" ADD CONSTRAINT "MasterDocument_masterProfileId_fkey" FOREIGN KEY ("masterProfileId") REFERENCES "MasterProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
