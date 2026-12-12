@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title Sandline
pushd "%~dp0" || goto :failed
if not exist "package-lock.json" goto :incomplete
if not exist "src\main.js" goto :incomplete
if not exist "package.json" goto :incomplete
if not exist "index.html" goto :incomplete

echo [1/3] 正在检查 Node.js 和 npm...
call :check_node
if not errorlevel 1 goto :dependencies

rem Use a project-local Node distribution when the system runtime is missing or too old.
set "ARCH=%PROCESSOR_ARCHITECTURE%"
if defined PROCESSOR_ARCHITEW6432 set "ARCH=%PROCESSOR_ARCHITEW6432%"
if /i "%ARCH%"=="AMD64" (
  set "PLATFORM=x64"
  set "EXPECTED=97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc"
) else if /i "%ARCH%"=="ARM64" (
  set "PLATFORM=arm64"
  set "EXPECTED=e182bd1026a6811c5ef22d8380dcc0bbb78006f752ee911f830f9b418e0da22f"
) else (
  echo 请使用 64 位 Windows 系统。
  goto :failed
)
set "NODE_DIST=node-v24.24.0-win-%PLATFORM%"
set "PATH=%CD%\.runtime\%NODE_DIST%;%PATH%"
call :check_node
if not errorlevel 1 goto :dependencies

echo 正在从 nodejs.org 下载便携版 Node.js 并校验文件，请稍候...
powershell.exe -NoLogo -NoProfile -NonInteractive -Command ^
  "$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue';" ^
  "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12;" ^
  "$root = [IO.Directory]::CreateDirectory((Join-Path $PWD '.runtime')).FullName;" ^
  "$zip = Join-Path $root ($env:NODE_DIST + '.zip');" ^
  "Invoke-WebRequest -UseBasicParsing -Uri ('https://nodejs.org/dist/v24.24.0/' + $env:NODE_DIST + '.zip') -OutFile $zip -TimeoutSec 240;" ^
  "$sha = [Security.Cryptography.SHA256]::Create(); $file = [IO.File]::OpenRead($zip);" ^
  "try { $digest = [BitConverter]::ToString($sha.ComputeHash($file)).Replace('-', '') } finally { $file.Dispose(); $sha.Dispose() };" ^
  "if ($digest -ne $env:EXPECTED) { throw 'Node.js SHA-256 mismatch' };" ^
  "Add-Type -AssemblyName System.IO.Compression.FileSystem;" ^
  "[IO.Compression.ZipFile]::ExtractToDirectory($zip, $root);" ^
  "Remove-Item -LiteralPath $zip"
if errorlevel 1 goto :runtime_error
call :check_node
if errorlevel 1 goto :runtime_error

:dependencies
echo [2/3] 正在检查游戏依赖...
fc.exe /b "package-lock.json" "node_modules\.sandline-lock" >nul 2>&1
if errorlevel 1 goto :install
node --input-type=module -e "import 'vite'; import 'three';" >nul 2>&1
if not errorlevel 1 goto :play

:install
echo.
echo 还没有安装游戏依赖：从 GitHub 下载的压缩包里不含 node_modules 目录。
echo 现在自动安装 Three.js 和 Vite，只需联网一次，请稍候...
echo.
set "NODE_USE_SYSTEM_CA=1"
call npm.cmd ci --include=dev --include=optional --no-audit --no-fund --registry=https://registry.npmjs.org
if errorlevel 1 (
  echo.
  echo 依赖安装失败，请检查网络连接后重新运行；校园网或公司网络可以换手机热点再试。
  goto :failed
)
echo.
echo 依赖安装完成，以后启动无需再联网。
copy /y "package-lock.json" "node_modules\.sandline-lock" >nul

:play
echo [3/3] 正在启动游戏，请保留此窗口。若浏览器未打开，请访问下方 Local 地址。
node "node_modules\vite\bin\vite.js" --host 127.0.0.1 --open
if errorlevel 1 goto :failed
popd
exit /b 0

:check_node
node -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit(major===20&&minor>=19||major===22&&minor>=12||major>22?0:1)" >nul 2>&1
if errorlevel 1 exit /b 1
call npm.cmd --version >nul 2>&1
exit /b %errorlevel%

:incomplete
echo 游戏文件不完整，请先解压整个 ZIP 压缩包，再双击 start.bat。
goto :failed

:runtime_error
echo Node.js 准备失败。请检查网络或手动安装 Node.js 24 后重试。

:failed
echo 启动失败，请查看上方提示。
pause
exit /b 1
