; Kurulum dosyası: makensis kur.nsi (önce: npx electron-builder --win dir --config electron-builder.json)
Unicode true
!include MUI2.nsh
!define AD "Void's Browser"
!define EXE "Void's Browser.exe"
!define KAYIT "Software\Microsoft\Windows\CurrentVersion\Uninstall\VoidsBrowser"
!ifndef SURUM
  !define SURUM "0.4.1"
!endif
Name "${AD}"
OutFile "dist/VoidsBrowser-Kur-${SURUM}.exe"
InstallDir "$LOCALAPPDATA\Programs\VoidsBrowser"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "varlik/ikon.ico"
!define MUI_UNICON "varlik/ikon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"

Section
  nsExec::Exec 'taskkill /IM "${EXE}"'
  Pop $0
  ${If} $0 == 0
    Sleep 2500
  ${EndIf}
  RMDir /r "$INSTDIR\resources"
  SetOutPath "$INSTDIR"
  File /r "dist/win-unpacked/*.*"
  WriteUninstaller "$INSTDIR\Kaldir.exe"
  CreateShortcut "$DESKTOP\${AD}.lnk" "$INSTDIR\${EXE}"
  CreateShortcut "$SMPROGRAMS\${AD}.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KAYIT}" "DisplayName" "${AD}"
  WriteRegStr HKCU "${KAYIT}" "DisplayVersion" "${SURUM}"
  WriteRegStr HKCU "${KAYIT}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KAYIT}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
SectionEnd

Section Uninstall
  nsExec::Exec 'taskkill /F /IM "${EXE}"'
  Pop $0
  Delete "$DESKTOP\${AD}.lnk"
  Delete "$SMPROGRAMS\${AD}.lnk"
  RMDir /r "$LOCALAPPDATA\Programs\VoidsBrowser"
  DeleteRegKey HKCU "${KAYIT}"
SectionEnd
