$ErrorActionPreference = "Stop"

$target = Join-Path (Get-Location) "src/server/queries.ts"
if (-not (Test-Path $target)) {
  throw "Nie znaleziono src/server/queries.ts. Uruchom ten skrypt z katalogu głównego projektu TwójParlament."
}

$content = Get-Content -Raw -Encoding UTF8 $target

$pattern = '(?ms)    conditions\.push\(\s*or\(\s*ilike\(politicians\.fullName, term\),\s*ilike\(parties\.name, term\),\s*ilike\(districts\.name, term\),\s*ilike\(districts\.voivodeship, term\),\s*\),\s*\);'
$replacement = @'
    const searchCondition = or(
      ilike(politicians.fullName, term),
      ilike(parties.name, term),
      ilike(districts.name, term),
      ilike(districts.voivodeship, term),
    );
    if (searchCondition) conditions.push(searchCondition);
'@

$updated = [regex]::Replace($content, $pattern, $replacement, 1)
if ($updated -eq $content) {
  if ($content -match 'const searchCondition = or\(') {
    Write-Host "Hotfix jest już zastosowany." -ForegroundColor Yellow
    exit 0
  }
  throw "Nie znaleziono oczekiwanego fragmentu w src/server/queries.ts. Plik może różnić się od wersji z logu Vercel."
}

[System.IO.File]::WriteAllText($target, $updated, [System.Text.UTF8Encoding]::new($false))
Write-Host "OK: poprawiono src/server/queries.ts" -ForegroundColor Green
Write-Host "Teraz uruchom: npm run build" -ForegroundColor Cyan
