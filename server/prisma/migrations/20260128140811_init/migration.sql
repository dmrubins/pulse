-- CreateTable
CREATE TABLE "Exercise" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" TEXT NOT NULL,
    "situps" INTEGER NOT NULL DEFAULT 0,
    "pullups" INTEGER NOT NULL DEFAULT 0,
    "pushups" INTEGER NOT NULL DEFAULT 0,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "startDate" TEXT NOT NULL,
    "baseSitups" INTEGER NOT NULL DEFAULT 350,
    "basePullups" INTEGER NOT NULL DEFAULT 40,
    "basePushups" INTEGER NOT NULL DEFAULT 100,
    "autoIncrement" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "Token" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "access_token" TEXT NOT NULL,
    "refresh_token" TEXT,
    "expiry_date" BIGINT NOT NULL
);
