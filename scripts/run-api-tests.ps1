# Requires: Node backend running, PostgreSQL seeded, Newman (npm i -g newman)
param(
  [string]$BaseUrl = "http://localhost:5002/api"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Write-Host "Running Postman/Newman API tests against $BaseUrl"

if (-not (Get-Command newman -ErrorAction SilentlyContinue)) {
  Write-Host "Installing newman globally..."
  npm install -g newman
}

newman run "$root\postman\LorryBook-API.postman_collection.json" `
  -e "$root\postman\local.postman_environment.json" `
  --env-var "baseUrl=$BaseUrl" `
  --reporters cli,json `
  --reporter-json-export "$root\artifacts\postman-report.json"

Write-Host "Report: artifacts/postman-report.json"
