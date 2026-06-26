@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ========================================
echo   MockInterview
echo ========================================
echo.

where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [X] 未找到 Python，请先安装 Python 3.12+
    pause
    exit /b 1
)

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [X] 未找到 Node.js，请先安装 Node.js 18+
    pause
    exit /b 1
)

echo [1/4] 安装后端依赖...
cd /d "%~dp0backend"
pip install -r requirements.txt -q
if %errorlevel% neq 0 (
    echo [X] 后端依赖安装失败
    pause
    exit /b 1
)

echo [2/4] 安装前端依赖...
cd /d "%~dp0frontend"
call npm install --silent
if %errorlevel% neq 0 (
    echo [X] 前端依赖安装失败
    pause
    exit /b 1
)

echo [3/4] 启动后端服务 (port 8080)...
cd /d "%~dp0backend"
start "MockInterview-Backend" python main.py

echo [4/4] 启动前端开发服务器 (port 5173)...
cd /d "%~dp0frontend"
start "MockInterview-Frontend" npx vite --port 5173

echo.
echo ========================================
echo   后端: http://localhost:8080
echo   前端: http://localhost:5173
echo ========================================
echo.
echo 按任意键停止所有服务...
pause >nul

taskkill /fi "WINDOWTITLE eq MockInterview-Backend" /f >nul 2>&1
taskkill /fi "WINDOWTITLE eq MockInterview-Frontend" /f >nul 2>&1
echo 已停止所有服务。
