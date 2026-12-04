# JARVIS PC Workshop | TheTwoKings.de | Windows PowerShell 5.1+
# Local inventory. No network, elevation, serial numbers, or system changes.
[CmdletBinding()]
param([string]$OutputPath)

if (-not $PSBoundParameters.ContainsKey('OutputPath')) {
    $OutputPath = Join-Path $PSScriptRoot ('jarvis-pc-{0}.json' -f (Get-Date -Format 'yyyyMMdd-HHmmssfff'))
}

$ErrorActionPreference = 'Stop'
function Read-Hardware([string]$ClassName, [string[]]$Properties) {
    try {
        Get-CimInstance -ClassName $ClassName -Property $Properties -ErrorAction Stop |
            Select-Object -Property $Properties
    } catch {
        Write-Warning "Unavailable: $ClassName"
    }
}

$report = [ordered]@{
    schemaVersion = 1
    cpu   = @(Read-Hardware 'Win32_Processor' @('Name'))
    gpu   = @(Read-Hardware 'Win32_VideoController' @('Name'))
    ram   = @(Read-Hardware 'Win32_PhysicalMemory' @('Capacity', 'Speed', 'ConfiguredClockSpeed'))
    board = @(Read-Hardware 'Win32_BaseBoard' @('Manufacturer', 'Product'))
    disks = @(Read-Hardware 'Win32_DiskDrive' @('Model', 'Size') | ForEach-Object {
        [ordered]@{ FriendlyName = $_.Model; Size = $_.Size }
    })
}
if (-not ($report.cpu.Count + $report.gpu.Count + $report.ram.Count + $report.board.Count + $report.disks.Count)) {
    throw 'Windows could not read hardware data. Use the manual form in the workshop.'
}

# CreateNew leaves existing reports intact, including a user-supplied output path.
$content = [Text.Encoding]::UTF8.GetBytes(($report | ConvertTo-Json -Depth 4))
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputPath)
$file = [IO.File]::Open($target, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
try { $file.Write($content, 0, $content.Length) } finally { $file.Dispose() }
Write-Host "JARVIS report saved: $target"
