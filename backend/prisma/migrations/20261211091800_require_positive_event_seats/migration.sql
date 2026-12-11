PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "eventDate" DATETIME NOT NULL,
    "price" INTEGER NOT NULL,
    "totalSeats" INTEGER NOT NULL,
    "availableSeats" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Event_price_check" CHECK ("price" >= 0),
    CONSTRAINT "Event_totalSeats_check" CHECK ("totalSeats" > 0),
    CONSTRAINT "Event_availableSeats_check" CHECK ("availableSeats" >= 0 AND "availableSeats" <= "totalSeats")
);

INSERT INTO "new_Event" (
    "id",
    "eventCode",
    "name",
    "description",
    "venue",
    "category",
    "eventDate",
    "price",
    "totalSeats",
    "availableSeats",
    "createdAt",
    "updatedAt"
)
SELECT
    "id",
    "eventCode",
    "name",
    "description",
    "venue",
    "category",
    "eventDate",
    "price",
    "totalSeats",
    "availableSeats",
    "createdAt",
    "updatedAt"
FROM "Event";

DROP TABLE "Event";
ALTER TABLE "new_Event" RENAME TO "Event";

CREATE UNIQUE INDEX "Event_eventCode_key" ON "Event"("eventCode");

PRAGMA foreign_keys=ON;
