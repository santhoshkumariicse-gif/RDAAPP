param(
  [string]$BaseUrl = "https://lorrybook-func-linux-16062.azurewebsites.net",
  [Parameter(Mandatory = $true)]
  [string]$AppInsightsName,
  [Parameter(Mandatory = $true)]
  [string]$ResourceGroup
)

$ErrorActionPreference = "Stop"

Write-Host "Smoke testing API at $BaseUrl"

$health = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/health"
if ($health.status -ne "ok" -and $health.status -ne "degraded") {
  throw "Health check failed: unexpected status."
}

Write-Host "Health check OK ($($health.status))"
Write-Host "Checking App Insights telemetry ingestion..."

$query = "requests | where timestamp > ago(30m) | summarize count()"
$result = az monitor app-insights query `
  --app $AppInsightsName `
  --resource-group $ResourceGroup `
  --analytics-query $query `
  --query "tables[0].rows[0][0]" -o tsv

if (-not $result) {
  throw "No recent telemetry found in Application Insights."
}

Write-Host "Telemetry rows in last 30m: $result"
Write-Host "Validation completed."
