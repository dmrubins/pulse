const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function backup() {
    try {
        console.log("Backing up data...");
        const exercises = await prisma.exercise.findMany();
        const settings = await prisma.settings.findFirst();

        const backupData = {
            exercises,
            settings,
            timestamp: new Date().toISOString()
        };

        const backupPath = path.join(__dirname, '..', 'backup_v1.json');
        fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
        console.log(`Backup saved to ${backupPath}`);
        console.log(`Exercises: ${exercises.length}`);
        console.log(`Settings found: ${!!settings}`);

    } catch (error) {
        console.error("Backup failed:", error);
    } finally {
        await prisma.$disconnect();
    }
}

backup();
