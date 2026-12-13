param(
    [string]$BaseUrl = "https://movie.pfxsoft.com.vn",
    [string]$ApiUrl = "https://movie-api.pfxsoft.com.vn",
    [ValidateSet('all','core','readonly')]
    [string]$Suite = 'all'
)
$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
$previousCa = $env:NODE_EXTRA_CA_CERTS
try {
    New-Item -ItemType Directory -Force target | Out-Null
    $pem = Get-ChildItem Cert:\CurrentUser\Root, Cert:\LocalMachine\Root | ForEach-Object {
        "-----BEGIN CERTIFICATE-----`n" + [Convert]::ToBase64String($_.RawData, [Base64FormattingOptions]::InsertLineBreaks) + "`n-----END CERTIFICATE-----"
    }
    $caPath = Join-Path (Get-Location) 'target/windows-ca.pem'
    [IO.File]::WriteAllText($caPath, ($pem -join "`n"), [Text.Encoding]::ASCII)
    $env:NODE_EXTRA_CA_CERTS = $caPath
    # Keep each HTML report scoped to one run; preserve previous XML separately.
    $reportsPath = Join-Path $PSScriptRoot 'target\surefire-reports'
    if (Test-Path -LiteralPath $reportsPath) {
        $archivePath = Join-Path $PSScriptRoot ('target\surefire-archive\' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
        New-Item -ItemType Directory -Force $archivePath | Out-Null
        Move-Item -LiteralPath $reportsPath -Destination $archivePath
    }
    $selector = switch ($Suite) {
        'core' { 'suites.CoreTestSuite' }
        'readonly' { 'suites.ReadOnlyExcelSuite' }
        default { 'suites.ExcelTestSuite' }
    }
    & mvn '-Djavax.net.ssl.trustStoreType=Windows-ROOT' '-Djavax.net.ssl.trustStore=NONE' "-Dbase.url=$BaseUrl" "-Dapi.url=$ApiUrl" "-Dtest=$selector" '-DforkCount=0' test
    $testExit = $LASTEXITCODE
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'generate-report.ps1')
    $reportExit = $LASTEXITCODE
    if ($testExit -eq 0 -and $reportExit -ne 0) { $testExit = $reportExit }
} finally {
    $env:NODE_EXTRA_CA_CERTS = $previousCa
    Pop-Location
}
exit $testExit
