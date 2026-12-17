@echo off
setlocal
call "%SANDLINE_VCVARS%" >nul
if errorlevel 1 exit /b 1
pushd "%~dp0..\.qa\windows" || exit /b 1
rc.exe /nologo /fo Sandline.res ..\..\desktop\Sandline.rc
if errorlevel 1 exit /b 1
cl.exe /nologo /std:c++17 /utf-8 /O2 /MT /EHsc /W4 /DUNICODE /D_UNICODE /Ibuild\native\include ..\..\desktop\Sandline.cpp Sandline.res /Fe:Sandline.exe /link /SUBSYSTEM:WINDOWS /DYNAMICBASE /NXCOMPAT /OPT:REF /OPT:ICF build\native\x64\WebView2LoaderStatic.lib ole32.lib oleaut32.lib user32.lib shell32.lib shlwapi.lib version.lib advapi32.lib gdi32.lib
if errorlevel 1 exit /b 1
popd
