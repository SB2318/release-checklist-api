param(
  [string]$ApiUrl = "http://localhost:4000",
  [string]$Duration = "30s",
  [string]$OutDir = "load-tests/reports/raw"
)

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$vuLevels = @(10, 25, 50, 100, 200, 300)

foreach ($vus in $vuLevels) {
  $summaryPath = Join-Path $OutDir "summary-${vus}vus.json"
  Write-Host "Running k6 benchmark at $vus VUs for $Duration against $ApiUrl ..."
  k6 run `
    -e "API_URL=$ApiUrl" `
    -e "VUS=$vus" `
    -e "DURATION=$Duration" `
    --summary-export $summaryPath `
    load-tests/release-checklist.js
}

Write-Host "Finished all VU runs. Summaries saved in $OutDir"
