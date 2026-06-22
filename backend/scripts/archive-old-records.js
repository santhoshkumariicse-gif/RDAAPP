const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const retentionDays = Number(process.env.ARCHIVE_RETENTION_DAYS || 90);
const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);

const quoteIdent = (value) => `"${String(value).replace(/"/g, '""')}"`;
const quoteTable = (schema, table) => `${quoteIdent(schema)}.${quoteIdent(table)}`;

const archiveJobs = [
  {
    liveTable: 'Booking',
    dateColumn: 'createdAt',
    archivePrefix: 'booking',
  },
  {
    liveTable: 'AuditLog',
    dateColumn: 'timestamp',
    archivePrefix: 'audit_log',
  },
];

const formatMonthSuffix = (date) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}_${month}`;
};

const toUtcMonthStart = (value) => {
  const date = value instanceof Date ? value : new Date(value);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
};

const toUtcNextMonth = (value) => {
  const date = value instanceof Date ? value : new Date(value);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
};

async function ensureArchiveTable(job, monthStart) {
  const suffix = formatMonthSuffix(monthStart);
  const archiveTable = `${job.archivePrefix}_${suffix}`;
  const archiveTableSql = quoteTable('archive', archiveTable);
  const liveTableSql = quoteTable('public', job.liveTable);

  await prisma.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS ${quoteIdent('archive')}`);
  await prisma.$executeRawUnsafe(
    `CREATE TABLE IF NOT EXISTS ${archiveTableSql} (LIKE ${liveTableSql} INCLUDING DEFAULTS INCLUDING GENERATED INCLUDING IDENTITY INCLUDING COMMENTS)`
  );
  await prisma.$executeRawUnsafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS ${quoteIdent(`${archiveTable}_id_uidx`)} ON ${archiveTableSql} (${quoteIdent('id')})`
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS ${quoteIdent(`${archiveTable}_${job.dateColumn}_idx`)} ON ${archiveTableSql} (${quoteIdent(job.dateColumn)} DESC)`
  );

  return { archiveTableSql, liveTableSql };
}

async function archiveBucket(job, bucketStart) {
  const bucketEnd = toUtcNextMonth(bucketStart);
  const monthStartIso = bucketStart.toISOString();
  const monthEndIso = bucketEnd.toISOString();
  const cutoffIso = cutoff.toISOString();
  const { archiveTableSql, liveTableSql } = await ensureArchiveTable(job, bucketStart);

  await prisma.$executeRawUnsafe(
    `INSERT INTO ${archiveTableSql}
     SELECT *
     FROM ${liveTableSql}
     WHERE ${quoteIdent(job.dateColumn)} >= '${monthStartIso}'::timestamptz
       AND ${quoteIdent(job.dateColumn)} < '${monthEndIso}'::timestamptz
       AND ${quoteIdent(job.dateColumn)} < '${cutoffIso}'::timestamptz
     ON CONFLICT (${quoteIdent('id')}) DO NOTHING`
  );

  const deleted = await prisma.$executeRawUnsafe(
    `DELETE FROM ${liveTableSql}
     WHERE ${quoteIdent(job.dateColumn)} >= '${monthStartIso}'::timestamptz
       AND ${quoteIdent(job.dateColumn)} < '${monthEndIso}'::timestamptz
       AND ${quoteIdent(job.dateColumn)} < '${cutoffIso}'::timestamptz`
  );

  console.log(`${job.liveTable}: archived month ${monthStartIso.slice(0, 7)} with ${deleted} moved rows`);
}

async function archiveJob(job) {
  const buckets = await prisma.$queryRawUnsafe(
    `SELECT DISTINCT date_trunc('month', ${quoteIdent(job.dateColumn)})::date AS bucket_start
     FROM ${quoteTable('public', job.liveTable)}
     WHERE ${quoteIdent(job.dateColumn)} < '${cutoff.toISOString()}'::timestamptz
     ORDER BY 1`
  );

  if (!buckets.length) {
    console.log(`${job.liveTable}: no rows older than ${retentionDays} days`);
    return;
  }

  for (const row of buckets) {
    const bucketStart = toUtcMonthStart(row.bucket_start);
    await archiveBucket(job, bucketStart);
  }
}

async function main() {
  console.log(`Archiving rows older than ${retentionDays} days; cutoff is ${cutoff.toISOString()}`);

  for (const job of archiveJobs) {
    await archiveJob(job);
  }

  console.log('Archive run completed successfully.');
}

main()
  .catch((error) => {
    console.error('Archive job failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });