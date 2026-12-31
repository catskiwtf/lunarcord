@echo off
setlocal enabledelayedexpansion
title Lunarcord Installer

set "REPO_URL=https://github.com/catskiwtf/lunarcord.git"
set "ZIP_FALLBACK_URL=https://github.com/catskiwtf/lunarcord/archive/refs/heads/main.zip"
set "INSTALL_DIR=%USERPROFILE%\Lunarcord"
set "ZIP_FILE=%TEMP%\lunarcord-download.zip"
set "EXTRACT_DIR=%TEMP%\lunarcord-extract"

:: These let the build skip "git rev-parse"/"git remote" entirely, so it
:: works the same whether we got here via git clone or a plain zip download.
set "EQUICORD_HASH=lunarcord-release"
set "EQUICORD_REMOTE=catskiwtf/lunarcord"

echo.
echo  == Lunarcord Installer ==
echo.

:: ---------------------------------------------------------------------
:: Check for Node.js
:: ---------------------------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
    echo Node.js is not installed.
    where winget >nul 2>nul
    if errorlevel 1 (
        echo Please install Node.js 22+ from https://nodejs.org, then run this again.
        pause
        exit /b 1
    )
    echo Installing Node.js via winget...
    winget install --id OpenJS.NodeJS.LTS -e --source winget
    echo.
    echo Node.js was just installed. Please close this window and re-run install-lunarcord.bat
    echo so the new PATH takes effect.
    pause
    exit /b 0
)

:: ---------------------------------------------------------------------
:: Make sure Discord isn't running, so files aren't locked
:: ---------------------------------------------------------------------
echo Closing Discord if it's running...
taskkill /IM Discord.exe /F >nul 2>nul
taskkill /IM DiscordCanary.exe /F >nul 2>nul
taskkill /IM DiscordPTB.exe /F >nul 2>nul
taskkill /IM DiscordDevelopment.exe /F >nul 2>nul

:: ---------------------------------------------------------------------
:: Get or update the source: git if we have it, otherwise GitHub's zip
:: ---------------------------------------------------------------------
where git >nul 2>nul
if not errorlevel 1 (
    if exist "%INSTALL_DIR%\.git" (
        echo Updating existing Lunarcord checkout...
        pushd "%INSTALL_DIR%"
        git pull
        if errorlevel 1 (
            echo Failed to update. Delete "%INSTALL_DIR%" and re-run this script for a clean install.
            popd
            pause
            exit /b 1
        )
        popd
    ) else (
        echo Downloading Lunarcord via git...
        git clone "%REPO_URL%" "%INSTALL_DIR%"
        if errorlevel 1 (
            echo git clone failed. Check your internet connection.
            pause
            exit /b 1
        )
    )
) else (
    echo Git isn't installed - downloading a zip from GitHub instead...
    if exist "%ZIP_FILE%" del /q "%ZIP_FILE%"
    curl -L -o "%ZIP_FILE%" "%ZIP_FALLBACK_URL%"
    if errorlevel 1 (
        echo Failed to download Lunarcord. Check your internet connection.
        pause
        exit /b 1
    )

    if exist "%EXTRACT_DIR%" rmdir /s /q "%EXTRACT_DIR%"
    mkdir "%EXTRACT_DIR%"
    tar -xf "%ZIP_FILE%" -C "%EXTRACT_DIR%"
    if errorlevel 1 (
        echo Failed to extract the downloaded zip. Try running this script again.
        pause
        exit /b 1
    )

    if exist "%INSTALL_DIR%" rmdir /s /q "%INSTALL_DIR%"
    for /d %%D in ("%EXTRACT_DIR%\*") do move "%%D" "%INSTALL_DIR%" >nul
    rmdir /s /q "%EXTRACT_DIR%" 2>nul
    del /q "%ZIP_FILE%" 2>nul
)

pushd "%INSTALL_DIR%"

:: ---------------------------------------------------------------------
:: Install pnpm, dependencies, build, and inject
:: ---------------------------------------------------------------------
echo.
echo Installing pnpm...
call npm install -g pnpm
if errorlevel 1 (
    echo Failed to install pnpm.
    popd
    pause
    exit /b 1
)

echo.
echo Installing dependencies (this can take a few minutes)...
call pnpm install
if errorlevel 1 (
    echo pnpm install failed.
    popd
    pause
    exit /b 1
)

echo.
echo Building Lunarcord...
call pnpm build --disable-updater
if errorlevel 1 (
    echo Build failed.
    popd
    pause
    exit /b 1
)

echo.
echo Launching the Lunarcord installer...
echo Pick your Discord install in the prompt that appears below.
call pnpm inject

popd

echo.
echo Done! Start Discord to use Lunarcord.
pause
