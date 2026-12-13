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
    $selector = switch ($Suite) {
        'core' { 'HomeTest,BookingTest,VoucherTest,ApiTest,AdminLoginTest,AdminAreaTest' }
        'readonly' { 'suites.ReadOnlyExcelSuite' }
        default { 'suites.ExcelTestSuite' }
    }
    & mvn '-Djavax.net.ssl.trustStoreType=Windows-ROOT' '-Djavax.net.ssl.trustStore=NONE' "-Dbase.url=$BaseUrl" "-Dapi.url=$ApiUrl" "-Dtest=$selector" '-DforkCount=0' test
    $testExit = $LASTEXITCODE
} finally {
    $env:NODE_EXTRA_CA_CERTS = $previousCa
    Pop-Location
}
exit $testExit
