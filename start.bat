@echo off

:: ---- Show something immediately so we know the script ran ----
echo.
echo   ==============================================
echo     MockInterview - Starting...
echo   ==============================================
echo.

:: ---- Check Python ----
echo   [1] Checking Python...
where python >nul 2>&1
if errorlevel 1 (
    echo   [FAIL] Python not found
    pause
    exit /b 1
)
python --version 2>&1

:: ---- Check Node ----
echo   [2] Checking Node.js...
where node >nul 2>&1
if errorlevel 1 (
    echo   [FAIL] Node.js not found
    pause
    exit /b 1
)
node --version 2>&1

:: ---- Check API Key ----
echo   [3] Checking DEEPSEEK_API_KEY...
:: Try reading from system env first
if not defined DEEPSEEK_API_KEY (
    :: Try reading from .env file
    for /f "tokens=2 delims==" %%a in ('findstr "DEEPSEEK_API_KEY" "%~dp0backend\.env" 2^>nul') do (
        set DEEPSEEK_API_KEY=%%a
    )
)
python -c "import os; exit(0 if os.environ.get('DEEPSEEK_API_KEY') else 1)" >nul 2>&1
if errorlevel 1 (
    echo        [WARN] Not set - LLM calls will fail
    echo        Set it via: setx DEEPSEEK_API_KEY sk-xxx
    echo        Or create backend\.env with: DEEPSEEK_API_KEY=sk-xxx
) else (
    echo        Configured
)

:: ---- Install backend ----
echo   [4] Installing backend dependencies...
cd /d "%~dp0backend"
pip install -r requirements.txt -q 2>&1
if errorlevel 1 (
    echo        pip -q failed, retrying...
    pip install -r requirements.txt
)
echo        Done.

:: ---- Install frontend ----
echo   [5] Installing frontend dependencies...
cd /d "%~dp0frontend"
call npm install --silent 2>&1
if errorlevel 1 (
    echo        npm --silent failed, retrying...
    call npm install
)
echo        Done.

:: ---- Kill existing processes on target ports (restart-safe) ----
echo   [6] Freeing ports 8080 and 5173...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8080 " ^| findstr "LISTENING" 2^>nul') do (
    echo        Killing PID %%a on port 8080
    taskkill /pid %%a /f >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 " ^| findstr "LISTENING" 2^>nul') do (
    echo        Killing PID %%a on port 5173
    taskkill /pid %%a /f >nul 2>&1
)
echo        Done.

:: ---- Start backend ----
echo   [7] Starting backend on http://localhost:8080 ...
cd /d "%~dp0backend"
start "Backend-8080" cmd /k "title Backend:8080 && python main.py"

:: ---- Start frontend ----
echo   [8] Starting frontend on http://localhost:5173 ...
cd /d "%~dp0frontend"
start "Frontend-5173" cmd /k "title Frontend:5173 && npx vite --port 5173"

echo.
echo   ==============================================
echo     Backend  http://localhost:8080
echo     Frontend http://localhost:5173
echo   ==============================================
echo.
echo   Close the server windows to stop.
echo   Or press any key here to force-kill all.
pause >nul

taskkill /fi "WINDOWTITLE eq Backend-8080*" /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq Frontend-5173*" /f >nul 2>&1
echo   Stopped.
pause
