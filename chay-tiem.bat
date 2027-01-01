@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Chua cai Node.js. Tai ban LTS tai https://nodejs.org roi chay lai. & pause & exit /b 1)
if not exist node_modules (call npm ci || (pause & exit /b 1))
if not exist .data\da-nhap.txt if exist du-lieu\hang.json (echo Dang nhap hang hoa, cho vai phut... & call npm run nhap-hang-hoa -- du-lieu/hang.json kingfoodmart du-lieu/anh || (pause & exit /b 1)
echo xong> .data\da-nhap.txt)
if not exist .next\BUILD_ID (call npm run build || (pause & exit /b 1))
start "" cmd /c "timeout /t 4 >nul & start http://localhost:3000"
call npm start
pause
