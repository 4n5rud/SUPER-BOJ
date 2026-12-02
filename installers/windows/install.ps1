param(
    [Parameter(Mandatory = $true)]
    [string]$ExtensionId,
    [Parameter(Mandatory = $true)]
    [string]$Binary
)

$ErrorActionPreference = 'Stop'
$hostName = 'com.superboj.core'
$dataDirectory = Join-Path $env:LOCALAPPDATA 'SUPER_BOJ'
$binDirectory = Join-Path $dataDirectory 'bin'
$binaryPath = Join-Path $binDirectory 'super-boj-core.exe'
$isFirefox = $ExtensionId -ceq 'super-boj@4n5rud.github.io'
if (!$isFirefox -and $ExtensionId -cnotmatch '^[a-p]{32}$') {
    throw 'Use a Chrome extension ID or super-boj@4n5rud.github.io.'
}
$manifestDirectory = if ($isFirefox) { Join-Path $dataDirectory 'firefox' } else { $dataDirectory }
$manifestPath = Join-Path $manifestDirectory "$hostName.json"
$vendor = if ($isFirefox) { 'Mozilla' } else { 'Google\Chrome' }
$registration = "HKCU:\Software\$vendor\NativeMessagingHosts\$hostName"
$source = Get-Item -LiteralPath $Binary
if ($source.PSIsContainer) { throw 'Select the native host .exe file.' }
New-Item -ItemType Directory -Force -Path @($binDirectory, $manifestDirectory) | Out-Null
$stagedBinary = Join-Path $binDirectory ("install-{0}.exe" -f [guid]::NewGuid())
$stagedManifest = Join-Path $dataDirectory ("install-{0}.json" -f [guid]::NewGuid())
try {
    Copy-Item -LiteralPath $source.FullName -Destination $stagedBinary
    $probe = & $stagedBinary doctor | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0 -or $probe.language -ne 'rust') {
        throw 'The native host failed its doctor command.'
    }
    $manifest = @{
        name = $hostName
        description = 'SUPER_BOJ Local Native Engine'
        path = $binaryPath
        type = 'stdio'
    }
    if ($isFirefox) {
        $manifest.allowed_extensions = @($ExtensionId)
    } else {
        $manifest.allowed_origins = @("chrome-extension://$ExtensionId/")
    }
    [IO.File]::WriteAllText($stagedManifest, ($manifest | ConvertTo-Json), [Text.UTF8Encoding]::new($false))
    Move-Item -LiteralPath $stagedBinary -Destination $binaryPath -Force
    Move-Item -LiteralPath $stagedManifest -Destination $manifestPath -Force
    New-Item -Path $registration -Force | Out-Null
    Set-Item -LiteralPath $registration -Value $manifestPath
    if ((Get-Item -LiteralPath $registration).GetValue('') -cne $manifestPath) {
        throw 'Native Messaging registration could not be verified.'
    }
    Write-Output "Installed native binary. Manifest: $manifestPath"
} finally {
    foreach ($temporary in @($stagedBinary, $stagedManifest)) {
        if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary -Force }
    }
}
