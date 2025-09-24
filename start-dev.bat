@echo off
REM HackHive Development Server Startup Script for Windows

echo 🚀 Starting HackHive Development Environment...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo 📦 Installing frontend dependencies...
    npm install
)

if not exist "backend\node_modules" (
    echo 📦 Installing backend dependencies...
    cd backend
    npm install
    cd ..
)

REM Check if .env file exists in backend
if not exist "backend\.env" (
    echo ⚠️  Backend .env file not found. Creating from example...
    copy "backend\.env.example" "backend\.env"
    echo 📝 Please update backend\.env with your database configuration
)

echo 🌐 Starting development servers...
echo    Frontend: http://localhost:5173
echo    Backend:  http://localhost:4000
echo.
echo Press Ctrl+C to stop both servers

REM Start both servers
npm run dev:full