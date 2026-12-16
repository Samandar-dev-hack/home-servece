DELETE FROM "MasterProfile"
WHERE "userId" IN (
    SELECT "u"."id" FROM "User" AS "u"
    WHERE EXISTS (
        SELECT 1 FROM "User" AS "o"
        WHERE "o"."phone" = "u"."phone"
          AND ("o"."createdAt" < "u"."createdAt" OR ("o"."createdAt" = "u"."createdAt" AND "o"."id" < "u"."id"))
    )
);

DELETE FROM "User" AS "u"
WHERE EXISTS (
    SELECT 1 FROM "User" AS "o"
    WHERE "o"."phone" = "u"."phone"
      AND ("o"."createdAt" < "u"."createdAt" OR ("o"."createdAt" = "u"."createdAt" AND "o"."id" < "u"."id"))
);

DROP INDEX "User_email_key";

ALTER TABLE "User" DROP COLUMN "email";

DROP TABLE "EmailCode";

DROP TYPE "EmailCodePurpose";

CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
