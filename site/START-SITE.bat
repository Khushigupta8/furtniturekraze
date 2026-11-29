@echo off
rem Opens the FurnitureKraze site on a local web server.
rem The 3D models only load over http://, not by double-clicking the HTML files.
cd /d "%~dp0"
start "" http://localhost:8080/index.html
python -m http.server 8080
