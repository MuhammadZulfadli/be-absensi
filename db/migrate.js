require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('./index');

async function runMigration() {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    console.log(`Reading schema file from: ${schemaPath}`);
    const sql = fs.readFileSync(schemaPath, 'utf8');

    console.log('Running migration...');
    await db.query(sql);
    console.log('Migration completed successfully!');

    // Run Seeder
    const seedPath = path.join(__dirname, 'seed.sql');
    if (fs.existsSync(seedPath)) {
      console.log(`Reading seed file from: ${seedPath}`);
      const seedSql = fs.readFileSync(seedPath, 'utf8');
      console.log('Running seeder...');
      await db.query(seedSql);
      console.log('Seeder completed successfully!');
    }

    process.exit(0);
  } catch (error) {
    console.error('Migration & Seed failed:', error);
    process.exit(1);
  }
}

runMigration();
