$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$work = Join-Path $PWD '.qa\windows'
New-Item -Path $work -ItemType Directory -Force | Out-Null
$vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
$vs = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if (!$vs) { throw 'Install Visual Studio C++ Build Tools and the Windows SDK.' }
$env:SANDLINE_VCVARS = Join-Path $vs 'VC\Auxiliary\Build\vcvars64.bat'

$version = '1.0.4402.50'
$hash = 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'
$archive = Join-Path $work 'webview2.zip'
if (!(Test-Path -LiteralPath $archive)) {
    Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $archive
}
$digest = [Security.Cryptography.SHA256]::Create()
$file = [IO.File]::OpenRead($archive)
try {
    if ([BitConverter]::ToString($digest.ComputeHash($file)).Replace('-','') -ne $hash) {
        throw 'WebView2 package checksum mismatch.'
    }
} finally { $file.Dispose(); $digest.Dispose() }
tar.exe -xf $archive -C $work build/native/include/WebView2.h build/native/x64/WebView2LoaderStatic.lib LICENSE.txt NOTICE.txt
if ($LASTEXITCODE) { throw 'SDK extraction failed.' }
node desktop/bundle.mjs --desktop
if ($LASTEXITCODE) { throw 'Offline bundling failed.' }
& "$PSScriptRoot\icon.ps1" -Destination (Join-Path $work 'tank.ico')
& "$PSScriptRoot\compile.cmd"
if ($LASTEXITCODE) { throw 'Windows compilation failed.' }
Copy-Item -LiteralPath (Join-Path $work 'Sandline.exe') -Destination '.\Sandline.exe' -Force
Copy-Item -LiteralPath (Join-Path $work 'game.html') -Destination '.\Sandline.html' -Force
Get-Item -LiteralPath '.\Sandline.exe', '.\Sandline.html' | Select-Object FullName,Length
