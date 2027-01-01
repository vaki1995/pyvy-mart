@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Chua cai Node.js. Tai ban LTS tai https://nodejs.org roi chay lai. & pause & exit /b 1)
if not exist .data mkdir .data
fc /b phien-ban.txt .data\phien-ban.txt >nul 2>nul
if not errorlevel 1 if exist .next\BUILD_ID if exist node_modules goto chay
echo Dang cai dat ban moi, cho vai phut...
rem Don cac trang cua ban 1 neu chep de len thu muc cu. Du lieu trong .data giu nguyen.
for %%d in ("app\(tiem)" "app\dang-nhap" "app\thiet-lap" ".next") do if exist %%d rmdir /s /q %%d
for %%f in (components\ban-hang.tsx components\menu.tsx components\tim-hang.tsx) do if exist %%f del /q %%f
call npm ci || (pause & exit /b 1)
if exist .data\da-nhap.txt goto caidat
if not exist du-lieu\hang.json goto caidat
echo Dang nhap hang hoa, cho vai phut...
call npm run nhap-hang-hoa -- du-lieu/hang.json kingfoodmart du-lieu/anh || (pause & exit /b 1)
echo xong> .data\da-nhap.txt
:caidat
if exist du-lieu\cai-dat.json call npm run nhap-cai-dat -- du-lieu/cai-dat.json || (pause & exit /b 1)
call npm run build || (pause & exit /b 1)
copy /y phien-ban.txt .data\phien-ban.txt >nul
:chay
start "" cmd /c "timeout /t 4 >nul & start http://localhost:3000/quan-ly"
call npm start
pause
