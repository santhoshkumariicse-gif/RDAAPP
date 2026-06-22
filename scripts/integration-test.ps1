$base = "http://localhost:3000/api"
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
  if (-not $r.success) { throw "health not ok" }
}

Test-Endpoint -Name "Owner login" -Action {
  $script:owner = Invoke-RestMethod -Uri "$base/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"owner@loadmatch.local","password":"Password123!"}'
  if (-not $script:owner.data.accessToken) { throw "no token" }
}

Test-Endpoint -Name "Driver login" -Action {
  $script:driver = Invoke-RestMethod -Uri "$base/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"driver@loadmatch.local","password":"Password123!"}'
}

Test-Endpoint -Name "List owner loads" -Action {
  $h = @{ Authorization = "Bearer $($script:owner.data.accessToken)" }
  $r = Invoke-RestMethod -Uri "$base/loads/mine" -Headers $h
  if ($r.data.Count -lt 1) { throw "expected seeded load" }
}

Test-Endpoint -Name "Nearby loads" -Action {
  $h = @{ Authorization = "Bearer $($script:driver.data.accessToken)" }
  $uri = "$base/loads/nearby" + "?lat=12.97&lng=77.59&radiusKm=100"
  $r = Invoke-RestMethod -Uri $uri -Headers $h
  if ($r.data.Count -lt 1) { throw "expected nearby load" }
}

Test-Endpoint -Name "Admin dashboard" -Action {
  $admin = Invoke-RestMethod -Uri "$base/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"admin@loadmatch.local","password":"Password123!"}'
  $h = @{ Authorization = "Bearer $($admin.data.accessToken)" }
  $r = Invoke-RestMethod -Uri "$base/admin/dashboard" -Headers $h
  if (-not $r.data.users) { throw "no dashboard" }
}

Test-Endpoint -Name "Driver location" -Action {
  $h = @{ Authorization = "Bearer $($script:driver.data.accessToken)" }
  Invoke-RestMethod -Uri "$base/tracking/driver/location" -Method PUT -Headers $h -ContentType "application/json" -Body '{"lat":12.97,"lng":77.59}' | Out-Null
}

Write-Host ""
if ($failCount -gt 0) {
  Write-Host "Integration tests finished with $failCount failure(s)" -ForegroundColor Red
  exit 1
}
Write-Host "All integration tests passed" -ForegroundColor Cyan
exit 0
