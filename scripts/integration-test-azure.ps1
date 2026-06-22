$base = "https://loadmatch-api-7362.azurewebsites.net/api"
$failCount = 0

function Test-Endpoint {
  param([string]$Name, [scriptblock]$Action)
  try {
    & $Action
    Write-Host "[PASS] $Name" -ForegroundColor Green
  } catch {
    Write-Host "[FAIL] $Name" -ForegroundColor Red
    Write-Host $_.Exception.Message
    $script:failCount++
  }
}

Test-Endpoint -Name "Health" -Action {
  $r = Invoke-RestMethod -Uri "$base/health"
  if (-not $r.success) { throw "not ok" }
}

Test-Endpoint -Name "Driver login" -Action {
  $script:driver = Invoke-RestMethod -Uri "$base/auth/login" -Method POST -ContentType "application/json" `
    -Body '{"email":"driver@loadmatch.local","password":"Password123!"}'
}

Test-Endpoint -Name "Nearby loads" -Action {
  $h = @{ Authorization = "Bearer $($script:driver.data.accessToken)" }
  $uri = "$base/loads/nearby" + "?lat=12.97&lng=77.59&radiusKm=100"
  $r = Invoke-RestMethod -Uri $uri -Headers $h
  if ($r.data.Count -lt 1) { throw "no loads" }
}

if ($failCount -gt 0) { exit 1 }
Write-Host "Azure integration tests passed" -ForegroundColor Cyan
