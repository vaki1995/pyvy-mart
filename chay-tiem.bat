@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not defined PORT set PORT=3000
if "%~1"=="tiep" goto tiep
netstat -ano -p tcp | findstr /r /c:":%PORT% .*LISTENING" >nul && (echo Tiem dang chay o cua so khac. Dong cua so do roi mo lai file nay de lay ban moi. & start "" http://localhost:%PORT%/quan-ly & pause & exit /b 0)
where node >nul 2>nul || (echo Chua cai Node.js. Tai ban LTS tai https://nodejs.org roi chay lai. & pause & exit /b 1)
rem Lay code moi tu GitHub. Mat mang thi chay ban dang co. Ca khoi nam trong ngoac vi git co the thay chinh file nay.
if exist .git (
  echo Dang xem co ban moi khong...
  git pull --ff-only || echo Chua lay duoc ban moi. Van chay ban dang co.
  call "%~f0" tiep
  exit /b
)
:tiep
if not exist .data mkdir .data
set "BAN="
set "CU="
if exist .git for /f %%h in ('git rev-parse HEAD') do set "BAN=%%h"
if not defined BAN set /p BAN=<phien-ban.txt
if exist .data\phien-ban.txt set /p CU=<.data\phien-ban.txt
if "%BAN%"=="%CU%" if exist .next\BUILD_ID if exist node_modules goto chay
echo Dang cai dat ban moi, cho vai phut...
rem Giu mot ban sao du lieu truoc khi len ban moi.
if exist .data\pg (robocopy .data\pg .data\pg-truoc /MIR /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 (echo Khong sao luu duoc du lieu, dung lai. & pause & exit /b 1))
rem Don cac trang cua ban 1 neu chep de len thu muc cu. Du lieu trong .data giu nguyen.
for %%d in ("app\(tiem)" "app\dang-nhap" "app\thiet-lap" ".next") do if exist %%d rmdir /s /q %%d
for %%f in (components\ban-hang.tsx components\menu.tsx components\tim-hang.tsx) do if exist %%f del /q %%f
if exist node_modules fc /b package-lock.json .data\package-lock.json >nul 2>nul && goto danhap
call npm ci || (pause & exit /b 1)
copy /y package-lock.json .data\package-lock.json >nul
:danhap
if exist .data\da-nhap.txt goto caidat
if not exist du-lieu\hang.json goto caidat
echo Dang nhap hang hoa, cho vai phut...
call npm run nhap-hang-hoa -- du-lieu/hang.json kingfoodmart du-lieu/anh || (pause & exit /b 1)
echo xong> .data\da-nhap.txt
:caidat
if exist du-lieu\cai-dat.json call npm run nhap-cai-dat -- du-lieu/cai-dat.json || (pause & exit /b 1)
call npm run build || (pause & exit /b 1)
>.data\phien-ban.txt echo %BAN%
:chay
echo.
echo   Quan ly tiem:          http://localhost:%PORT%/quan-ly
echo   Website cua khach:     http://localhost:%PORT%
echo.
start "" cmd /c "timeout /t 4 >nul & start http://localhost:%PORT%/quan-ly"
call npm start
pause
