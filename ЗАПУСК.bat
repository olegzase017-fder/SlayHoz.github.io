@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo.
echo  ========================================
echo   ЛесХоз — запуск локального сервера
echo  ========================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo  Node.js не найден на компьютере.
    echo.
    echo  1. Откройте в браузере: https://nodejs.org/
    echo  2. Скачайте LTS ^(рекомендуется^)
    echo  3. Установите ^(Далее - Далее - Готово^)
    echo  4. Закройте это окно и снова дважды нажмите ЗАПУСК.bat
    echo.
    pause
    exit /b 1
)

if not exist node_modules (
    echo  Первый запуск: устанавливаю зависимости...
    call npm install
    if errorlevel 1 (
        echo  Ошибка npm install
        pause
        exit /b 1
    )
    echo.
)

echo  Сервер запускается...
echo  Откройте в браузере:  http://localhost:3000
echo.
echo  Чтобы остановить — закройте это окно или нажмите Ctrl+C
echo.

start "" "http://localhost:3000/login.html"
call npm start
