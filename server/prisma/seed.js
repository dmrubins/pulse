const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');

  // 1. Migrate Exercises
  const exercisesPath = path.join(__dirname, '../exercises.json');
  if (fs.existsSync(exercisesPath)) {
    const exercisesData = JSON.parse(fs.readFileSync(exercisesPath, 'utf8'));
    console.log(`Found ${exercisesData.length} exercises to migrate.`);
    
    for (const ex of exercisesData) {
      // Ensure timestamp is a Date object
      // json timestamp is string "2026-01-21T13:11:26.905Z"
      await prisma.exercise.upsert({
        where: { id: ex.id },
        update: {},
        create: {
          id: ex.id,
          date: ex.date,
          situps: ex.situps || 0,
          pullups: ex.pullups || 0,
          pushups: ex.pushups || 0,
          timestamp: new Date(ex.timestamp)
        }
      });
    }
  }

  // 2. Migrate Settings
  const settingsPath = path.join(__dirname, '../settings.json');
  if (fs.existsSync(settingsPath)) {
    const settingsData = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    console.log('Migrating settings...');
    
    // We only store one settings row, assume ID 1
    await prisma.settings.upsert({
      where: { id: 1 },
      update: {
        startDate: settingsData.startDate,
        baseGoals: settingsData.baseGoals || {},
        autoIncrement: settingsData.autoIncrement ?? true
      },
      create: {
        id: 1,
        startDate: settingsData.startDate,
        baseGoals: settingsData.baseGoals || {},
        autoIncrement: settingsData.autoIncrement ?? true
      }
    });
  }

  // 3. Migrate Tokens
  const tokensPath = path.join(__dirname, '../tokens.json');
  if (fs.existsSync(tokensPath)) {
    const tokensData = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
    if (tokensData.access_token) {
        console.log('Migrating tokens...');
        await prisma.token.upsert({
            where: { id: 1 },
            update: {
                access_token: tokensData.access_token,
                refresh_token: tokensData.refresh_token,
                expiry_date: BigInt(tokensData.expiry_date || 0)
            },
            create: {
                id: 1,
                access_token: tokensData.access_token,
                refresh_token: tokensData.refresh_token,
                expiry_date: BigInt(tokensData.expiry_date || 0)
            }
        });
    }
  }

  console.log('Seeding finished.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
