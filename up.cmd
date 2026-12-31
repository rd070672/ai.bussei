@echo off
setlocal
set "GIT_PAGER=cat"
cd /d "%~dp0" || exit /b 1
set "DEPS=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies"
where git >nul 2>&1 || set "PATH=%DEPS%\native\git\cmd;%PATH%"
where node >nul 2>&1 || set "PATH=%DEPS%\node\bin;%PATH%"
set "BRANCH="
set "TARGET="
for /f "delims=" %%B in ('git branch --show-current') do set "BRANCH=%%B"
for /f "delims=" %%R in ('git remote get-url --push origin') do set "TARGET=%%R"
if not "%BRANCH%"=="main" (echo Expected main. 1>&2 & exit /b 1)
if not "%TARGET%"=="https://rd070672@github.com/rd070672/ai.bussei.git" (echo Unexpected push target. 1>&2 & exit /b 1)
if /i "%~1"=="--check" (
  git status --short --branch
  if errorlevel 1 exit /b 1
  exit /b 0
)
if /i "%~1"=="--build" (
  node .vitepress/digest.mjs || exit /b 1
  node node_modules/vitepress/bin/vitepress.js build || exit /b 1
  exit /b 0
)
if not "%~1"=="" (echo Usage: .\up [--check ^| --build] & exit /b 2)
git diff --cached --quiet || exit /b 1
set "REMOTE=%BUSSEI_FETCHED_MAIN%"
if defined REMOTE goto fetched
git ls-remote --exit-code --heads origin main >nul
if errorlevel 3 exit /b 1
if errorlevel 2 goto publish
if errorlevel 1 exit /b 1
git fetch --no-tags origin main || exit /b 1
for /f "delims=" %%S in ('git rev-parse FETCH_HEAD') do set "REMOTE=%%S"
if not defined REMOTE exit /b 1
:fetched
git merge-base --is-ancestor "%REMOTE%" HEAD || exit /b 1
:publish
if not exist data\property-additions.json.gz (echo Missing required data/property-additions.json.gz. 1>&2 & exit /b 1)
set "SITE_FILES=src data/elastic-2015.json data/ribbons.json data/composites.json data/glass.json data/diagrams.json.gz data/papers.json data/heusler.json data/steel.json data/thermoelectric.json data/dielectric.json data/history.json data/magnetostriction-public.json data/magnetostriction-rights.json data/xafs-references.json data/xanes-sources.json data/property-additions.json.gz data/lab/*.json.gz scripts tests .vitepress/theme .vitepress/config.mts .vitepress/digest.mjs .vitepress/elastic-datasets.mjs .vitepress/magnetostriction-release.mjs package.json package-lock.json README.md up.cmd test.cmd .github/workflows .gitignore .gitattributes .node-version"
if "%BUSSEI_JA_ONLY%"=="1" (
  git add -- %SITE_FILES% ":(exclude).vitepress/theme/english" || exit /b 1
) else (
  git add -- %SITE_FILES% || exit /b 1
)
git -c core.whitespace=cr-at-eol diff --cached --check || exit /b 1
git diff --cached --quiet
if errorlevel 1 git commit -m "Update AI materials database"
if errorlevel 1 exit /b 1
for /f "delims=" %%S in ('git rev-parse HEAD') do if "%%S"=="%REMOTE%" exit /b 0
git push -u origin main
exit /b %errorlevel%
