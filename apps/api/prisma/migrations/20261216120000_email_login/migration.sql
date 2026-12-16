DELETE FROM "MasterProfile";

DELETE FROM "User";

CREATE TYPE "EmailCodePurpose" AS ENUM ('REGISTER', 'RESET_PASSWORD');

DROP INDEX "User_phone_key";

ALTER TABLE "User" ADD COLUMN     "email" TEXT NOT NULL;

DROP TABLE "PhoneCode";

DROP TYPE "PhoneCodePurpose";

CREATE TABLE "EmailCode" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" "EmailCodePurpose" NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "activatedAt" TIMESTAMP(3),
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fullName" TEXT,
    "role" "Role",
    "passwordHash" TEXT,
    "phone" TEXT,
    "nonceHash" TEXT,

    CONSTRAINT "EmailCode_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EmailCode_email_createdAt_idx" ON "EmailCode"("email", "createdAt");

CREATE INDEX "EmailCode_createdAt_idx" ON "EmailCode"("createdAt");

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
