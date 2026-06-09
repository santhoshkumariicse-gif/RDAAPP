# Provisions local PostgreSQL 17 for LoadMatch (no PostGIS required)
$ErrorActionPreference = "Stop"
$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
$pgPassword = $env:PGPASSWORD
if (-not $pgPassword) { $env:PGPASSWORD = "postgres" }

& $psql -U postgres -h localhost -c @"
DO `$`$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'loadmatch') THEN
    CREATE USER loadmatch WITH PASSWORD 'loadmatch' CREATEDB;
  END IF;
END `$`$;
"@

$dbExists = & $psql -U postgres -h localhost -tAc "SELECT 1 FROM pg_database WHERE datname='loadmatch'"
if (-not $dbExists.Trim()) {
  & $psql -U postgres -h localhost -c "CREATE DATABASE loadmatch OWNER loadmatch;"
  Write-Host "Created database loadmatch"
} else {
  Write-Host "Database loadmatch already exists"
}

Write-Host "Run: cd backend && npm run migrate && npm run seed"
