// Usage: npm run seed   (needs MONGODB_URI, e.g. `docker compose up -d` first)
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedDemoData, DEMO_USER } = require('./demoData');

async function main() {
  // Guard against wiping the demo account on a live database by accident.
  if (env.isProduction && !process.argv.includes('--force')) {
    console.error('Refusing to seed in production. Re-run with --force if you really mean it.');
    process.exit(1);
  }

  await connectDB(env.MONGODB_URI);
  const { count } = await seedDemoData();
  console.log(`Seeded ${count} subscriptions.`);
  console.log(`Log in with ${DEMO_USER.email} / ${DEMO_USER.password}`);
}

main()
  .catch((err) => {
    console.error(`Seeding failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
