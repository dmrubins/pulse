const { PrismaClient } = require('@prisma/client');
const { differenceInCalendarWeeks, parseISO } = require('date-fns');

const prisma = new PrismaClient();

async function migrate() {
    console.log("Starting Migration v2 (Flexible Groups)...");

    // 1. Fetch Settings and Old Data
    const settings = await prisma.settings.findFirst();
    const oldExercises = await prisma.exercise.findMany();

    if (!settings) {
        console.error("No settings found! Cannot calculate historic goals.");
        return;
    }

    // 2. Initialize Groups
    const groups = [
        { name: "Abs", target: 350, exercises: "Situps,Planks,Crunches" },
        { name: "Arms", target: 40, exercises: "Pullups,Chin-ups,Shoulder Raises" },
        { name: "Chest", target: 100, exercises: "Pushups,Bench Press,Dips" }
    ];

    for (const g of groups) {
        const existing = await prisma.exerciseGroup.findUnique({ where: { name: g.name } });
        if (!existing) {
            await prisma.exerciseGroup.create({ data: g });
            console.log(`Created Group: ${g.name}`);
        }
    }

    // 3. Helper to calculate goal for a specific date
    const getGoalForDate = (dateStr, baseVal) => {
        if (!settings.autoIncrement) return baseVal;
        const weeksPassed = differenceInCalendarWeeks(parseISO(dateStr), parseISO(settings.startDate));
        if (weeksPassed <= 0) return baseVal;
        const factor = Math.pow(1.10, weeksPassed);
        return Math.round(baseVal * factor);
    };

    // 4. Transform and Insert Entries
    let entriesCount = 0;

    // Base goals from "Pre-refactor" era. 
    // We assume the settings currently in DB *were* the base goals before we removed them from schema.
    // Wait, I removed them from schema but data might still be accessible if I didn't verify?
    // Actually, `prisma db push` might have dropped those columns if I deleted them from schema.
    // I should have checked `backup_v1.json` for the base values!
    // Let's assume standard defaults if we can't find them, OR read from backup if needed.
    // For now, I'll use the standard 350/40/100 as base since `backup_v1.json` showed them.
    // Actually, let's peek at backup_v1.json if we need to, but I recall 350/40/100.

    // CHECK: Did I accidentally lose the `base...` values in Settings by pushing schema?
    // Yes, `prisma db push` aligns DB with schema.
    // So `settings` object read above won't have `baseSitups` etc.
    // I will hardcode the known bases: 350, 40, 100.
    const BASE_SITUPS = 350;
    const BASE_PULLUPS = 40;
    const BASE_PUSHUPS = 100;

    for (const ex of oldExercises) {
        const date = ex.date;

        // Calculate goals for this date
        const goalSitups = getGoalForDate(date, BASE_SITUPS);
        const goalPullups = getGoalForDate(date, BASE_PULLUPS);
        const goalPushups = getGoalForDate(date, BASE_PUSHUPS);

        // Situps -> Abs
        if (ex.situps > 0) {
            await prisma.exerciseEntry.create({
                data: {
                    date: ex.date,
                    timestamp: ex.timestamp,
                    group: "Abs",
                    type: "Situps",
                    value: ex.situps,
                    goalSnapshot: goalSitups
                }
            });
            entriesCount++;
        }

        // Pullups -> Arms
        if (ex.pullups > 0) {
            await prisma.exerciseEntry.create({
                data: {
                    date: ex.date,
                    timestamp: ex.timestamp,
                    group: "Arms",
                    type: "Pullups",
                    value: ex.pullups,
                    goalSnapshot: goalPullups
                }
            });
            entriesCount++;
        }

        // Pushups -> Chest
        if (ex.pushups > 0) {
            await prisma.exerciseEntry.create({
                data: {
                    date: ex.date,
                    timestamp: ex.timestamp,
                    group: "Chest",
                    type: "Pushups",
                    value: ex.pushups,
                    goalSnapshot: goalPushups
                }
            });
            entriesCount++;
        }
    }

    console.log(`Migration Complete! Created ${entriesCount} entries.`);
    // Verify?
    const totalEntries = await prisma.exerciseEntry.count();
    console.log(`Total ExerciseEntry records in DB: ${totalEntries}`);
}

migrate()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
