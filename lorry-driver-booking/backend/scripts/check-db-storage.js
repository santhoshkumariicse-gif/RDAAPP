const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const MAX_DATABASE_BYTES = Number(process.env.AZURE_POSTGRES_MAX_BYTES || 32 * 1024 * 1024 * 1024);
const ALERT_THRESHOLD = Number(process.env.AZURE_POSTGRES_ALERT_THRESHOLD || 0.8);

const formatGiB = (bytes) => `${(bytes / (1024 ** 3)).toFixed(2)} GiB`;

async function main() {
  const databaseSizeRows = await prisma.$queryRawUnsafe(`
    SELECT pg_database_size(current_database()) AS bytes
  `);

  const bytes = Number(databaseSizeRows?.[0]?.bytes || 0);
  const usage = bytes / MAX_DATABASE_BYTES;

  console.log(`Database size: ${formatGiB(bytes)} / ${formatGiB(MAX_DATABASE_BYTES)} (${(usage * 100).toFixed(2)}%)`);

  if (usage >= ALERT_THRESHOLD) {
    console.error(`Database usage is above ${(ALERT_THRESHOLD * 100).toFixed(0)}% of the configured limit.`);
    process.exitCode = 2;
  }

  const tableSizes = await prisma.$queryRawUnsafe(`
    SELECT
      n.nspname AS schema_name,
      c.relname AS table_name,
      pg_total_relation_size(c.oid) AS bytes
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'r'
      AND n.nspname NOT IN ('pg_catalog', 'information_schema')
    ORDER BY bytes DESC
    LIMIT 10
  `);

  console.log('Top table sizes:');
  for (const row of tableSizes) {
    console.log(`- ${row.schema_name}.${row.table_name}: ${formatGiB(Number(row.bytes || 0))}`);
  }
}

main()
  .catch((error) => {
    console.error('Storage check failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });