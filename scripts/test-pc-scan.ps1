# Integration check on Windows PowerShell with the runner's real CIM providers.
$ErrorActionPreference = 'Stop'
$folder = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString())
[void][IO.Directory]::CreateDirectory($folder)
try {
    $collector = Join-Path $folder 'pc-scan.ps1'
    Copy-Item (Join-Path $PSScriptRoot '../pc-scan.ps1') $collector
    Set-Content -LiteralPath $collector -Stream Zone.Identifier -Value "[ZoneTransfer]`r`nZoneId=3"
    Push-Location $folder
    try {
        Unblock-File -LiteralPath .\pc-scan.ps1
        powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\pc-scan.ps1
        if ($LASTEXITCODE -ne 0) { throw 'The documented launch failed.' }
    } finally { Pop-Location }
    $reports = @(Get-ChildItem -LiteralPath $folder -Filter 'jarvis-pc-*.json')
    if ($reports.Count -ne 1) { throw 'Expected exactly one new report next to the collector.' }
    $path = $reports[0].FullName
    $report = Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($report.schemaVersion -ne 1 -or -not $report.cpu[0].Name) { throw 'Expected report schema 1 and a real CPU name.' }
    $allowed = @{
        cpu = @('Name'); gpu = @('Name'); ram = @('Capacity','Speed','ConfiguredClockSpeed')
        board = @('Manufacturer','Product'); disks = @('FriendlyName','Size')
    }
    foreach ($section in $report.PSObject.Properties.Name) {
        if ($section -ne 'schemaVersion' -and -not $allowed.ContainsKey($section)) { throw "Unexpected section: $section" }
    }
    foreach ($section in $allowed.Keys) {
        if ($report.$section -isnot [Array]) { throw "Expected an array: $section" }
        foreach ($entry in $report.$section) {
            $fields = @($entry.PSObject.Properties.Name)
            if (Compare-Object @($allowed[$section] | Sort-Object) @($fields | Sort-Object)) { throw "Unexpected fields: $section" }
        }
    }
    $original = (Get-FileHash -LiteralPath $path).Hash
    $refused = $false
    try { & $collector -OutputPath $path } catch { $refused = $true }
    if (-not $refused -or $original -ne (Get-FileHash -LiteralPath $path).Hash) { throw 'Existing report was not preserved.' }
    Write-Output 'JARVIS hardware collection, schema and existing-file protection passed.'
} finally {
    Remove-Item -LiteralPath $folder -Recurse -Force
}
