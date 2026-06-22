# Build Capacitor Android release APK
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$frontend = Join-Path $root "frontend"
$artifacts = Join-Path $root "artifacts"

if (-not (Test-Path $artifacts)) { New-Item -ItemType Directory -Path $artifacts | Out-Null }

Push-Location $frontend
npm run build:mobile
Pop-Location

Push-Location (Join-Path $frontend "android")
.\gradlew.bat assembleRelease --no-daemon
if ($LASTEXITCODE -ne 0) {
  throw "Gradle release build failed (exit code $LASTEXITCODE). Check JAVA_HOME/JDK and Android SDK."
}
Pop-Location

$apk = Join-Path $frontend "android\app\build\outputs\apk\release\app-release.apk"
$dest = Join-Path $artifacts "LorryDriverBooking-release.apk"
if (-not (Test-Path $apk)) {
  Write-Error "APK not found at $apk. Install JDK 17+, set JAVA_HOME, then re-run."
}
Copy-Item $apk $dest -Force
$hash = (Get-FileHash -Path $dest -Algorithm SHA256).Hash
Write-Host "APK: $dest ($( [math]::Round((Get-Item $dest).Length / 1MB, 1) ) MB)"
Write-Host "SHA256: $hash"
