@echo off
REM ClimaBR - abre o app pelo servidor local (necessario para o login do Google funcionar)
REM Coloque este arquivo DENTRO da pasta do PWA (junto com o index.html) e clique duas vezes nele.
REM Nao feche esta janela preta enquanto estiver usando o app.
cd /d "%~dp0"
echo Abrindo o ClimaBR em http://localhost:8901 ...
echo Nao feche esta janela enquanto estiver usando o app.
start http://localhost:8901
python -m http.server 8901
if errorlevel 1 (
  echo.
  echo O comando "python" nao foi encontrado. Tentando com "py"...
  py -m http.server 8901
)
if errorlevel 1 (
  echo.
  echo NAO CONSEGUI INICIAR O SERVIDOR.
  echo Reinstale o Python marcando a caixinha "Add python.exe to PATH" na primeira tela.
  echo Depois clique duas vezes neste arquivo novamente.
)
pause
