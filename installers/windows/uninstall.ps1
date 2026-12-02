param(
    [ValidateSet('Chrome', 'Firefox')]
    [string]$Browser = 'Chrome'
)

$ErrorActionPreference = 'Stop'
$hostName = 'com.superboj.core'
$dataDirectory = Join-Path $env:LOCALAPPDATA 'SUPER_BOJ'
$chromeRegistration = "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$hostName"
$firefoxRegistration = "HKCU:\Software\Mozilla\NativeMessagingHosts\$hostName"
$chromeManifest = Join-Path $dataDirectory "$hostName.json"
$firefoxManifest = Join-Path $dataDirectory "firefox\$hostName.json"
$binary = Join-Path $dataDirectory 'bin\super-boj-core.exe'
$paths = if ($Browser -eq 'Firefox') { @($firefoxRegistration, $firefoxManifest) } else { @($chromeRegistration, $chromeManifest) }
foreach ($path in $paths) {
    if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Force }
}
if (!(Test-Path -LiteralPath $chromeRegistration) -and !(Test-Path -LiteralPath $firefoxRegistration) -and (Test-Path -LiteralPath $binary)) {
    Remove-Item -LiteralPath $binary -Force
}
Write-Output "Removed $Browser registration. Local data: $dataDirectory"
