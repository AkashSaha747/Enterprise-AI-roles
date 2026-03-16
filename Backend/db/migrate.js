require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

function parseSQLStatements(sql) {
  // Remove block comments
  sql = sql.replace(/\/\*[\s\S]*?\*\//g, '');
  // Remove line comments
  sql = sql.replace(/--.*$/gm, '');
  // Split by semicolons and filter empty
  return sql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 4000,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : false,
    multipleStatements: true,
  });

  try {
    console.log('Connected to database. Running schema migration...');

    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    const statements = parseSQLStatements(schema);

    for (const stmt of statements) {
      try {
        await connection.execute(stmt);
        console.log(`  OK: ${stmt.substring(0, 60)}...`);
      } catch (err) {
        if (err.code === 'ER_DUP_KEYNAME' || err.code === 'ER_TABLE_EXISTS_ERROR') {
          console.log(`  Skipped (already exists): ${stmt.substring(0, 60)}...`);
        } else {
          console.error(`  Error: ${stmt.substring(0, 60)}...`);
          console.error(`  ${err.message}`);
        }
      }
    }
    console.log('Schema migration complete.\n');

    const runSeed = process.argv.includes('--seed');
    if (runSeed) {
      console.log('Running seed data...');
      const seed = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
      const seedStatements = parseSQLStatements(seed);

      for (const stmt of seedStatements) {
        try {
          await connection.execute(stmt);
          console.log(`  OK: ${stmt.substring(0, 60)}...`);
        } catch (err) {
          console.error(`  Seed error: ${stmt.substring(0, 60)}...`);
          console.error(`  ${err.message}`);
        }
      }
      console.log('Seed data complete.');
    } else {
      console.log('Skipping seed data. Use --seed flag to run seeds.');
    }
  } finally {
    await connection.end();
    console.log('Database connection closed.');
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
