require('dotenv').config();

const db = require('./db');

async function main() {
  try {
    console.log('Connecting to database for seeding...');
    await db.connectDB();
    console.log('Seed script completed.');
  } catch (error) {
    console.error('Seed script failed:', error.message);
    process.exit(1);
  }
}

main();
