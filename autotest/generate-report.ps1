param(
    [string]$ReportsDirectory = 'target/surefire-reports',
    [string]$OutputDirectory = 'target/site'
)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $inputPath = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot $ReportsDirectory))
    $outputPath = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot $OutputDirectory))
    if (-not (Get-ChildItem -LiteralPath $inputPath -Filter 'TEST-*.xml' -ErrorAction SilentlyContinue)) {
        throw "No TEST-*.xml results in $inputPath. Run tests using Maven first."
    }
    & mvn '-Djavax.net.ssl.trustStoreType=Windows-ROOT' '-Djavax.net.ssl.trustStore=NONE' "-Dreport.input=$inputPath" "-Dreport.output=$outputPath" 'surefire-report:report-only'
    $reportExit = $LASTEXITCODE
    if ($reportExit -eq 0) { Write-Host "HTML: $outputPath\surefire-report.html" }
} finally {
    Pop-Location
}
exit $reportExit
