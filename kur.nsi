; Kurulum dosyası: makensis kur.nsi (önce: npx electron-builder --win dir --config electron-builder.json)
Unicode true
!include MUI2.nsh
!include FileFunc.nsh
!include LogicLib.nsh
!define AD "Void's Browser"
!define EXE "Void's Browser.exe"
!define KAYIT "Software\Microsoft\Windows\CurrentVersion\Uninstall\VoidsBrowser"
!define YENI "$LOCALAPPDATA\Programs\VoidsBrowser-yeni"
!define ESKI "$LOCALAPPDATA\Programs\VoidsBrowser-eski"
!ifndef SURUM
  !define SURUM "0.7.1"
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

; Aynı anda iki kurulum birbirini bozmasın (elle kurarken kapanan tarayıcı da kendi güncellemesini başlatabilir).
Function .onInit
  System::Call 'kernel32::CreateMutex(p 0, i 0, t "VoidsBrowserKur") p .r1 ?e'
  Pop $0
  ${If} $0 = 183
    MessageBox MB_OK|MB_ICONINFORMATION "Kurulum zaten sürüyor, bitmesini bekle." /SD IDOK
    SetErrorLevel 5
    Quit
  ${EndIf}
FunctionEnd

Section
  ; Önce yeni klasöre açılır, sonra tek hamlede yer değiştirilir: yarıda kesilirse eski sürüm bozulmaz.
  RMDir /r "${YENI}"
  RMDir /r "${ESKI}"
  ClearErrors
  SetOutPath "${YENI}"
  File /r "dist/win-unpacked/*.*"
  WriteUninstaller "${YENI}\Kaldir.exe"
  SetOutPath "$TEMP"
  IfErrors 0 +4
    RMDir /r "${YENI}"
    SetErrorLevel 2
    Abort "Dosyalar yazılamadı."

  ; /S tek başına: tarayıcı kapanırken gelen güncelleme. Bu arada yeniden açıldıysa kapatma, bir dahaki kapanışa kalsın.
  ${GetParameters} $3
  ClearErrors
  ${GetOptions} $3 "/AC" $4
  StrCpy $5 "ac"
  ${If} ${Errors}
    StrCpy $5 ""
  ${EndIf}
  ${IfNot} ${Silent}
  ${OrIf} $5 == "ac"
    nsExec::Exec `taskkill /IM "${EXE}"`
    Pop $0
  ${EndIf}

  ; Çalışan programın klasörü taşınamaz; taşınabildiyse tarayıcı kapanmıştır (en çok 20 sn beklenir).
  ${If} ${FileExists} "$INSTDIR\*.*"
    StrCpy $1 0
    ${Do}
      ClearErrors
      Rename "$INSTDIR" "${ESKI}"
      ${IfNot} ${Errors}
        ${ExitDo}
      ${EndIf}
      Sleep 500
      IntOp $1 $1 + 1
      ${If} $1 >= 40
        RMDir /r "${YENI}"
        SetErrorLevel 3
        MessageBox MB_OK|MB_ICONEXCLAMATION "${AD} açık kaldığı için kurulamadı. Kapatıp tekrar dene." /SD IDOK
        Abort "Tarayıcı açık."
      ${EndIf}
    ${Loop}
  ${EndIf}
  ClearErrors
  Rename "${YENI}" "$INSTDIR"
  ${If} ${Errors}
    Sleep 1500
    ClearErrors
    Rename "${YENI}" "$INSTDIR"
    ${If} ${Errors}
      Rename "${ESKI}" "$INSTDIR"
      RMDir /r "${YENI}"
      SetErrorLevel 4
      Abort "Kurulamadı, eski sürüm duruyor."
    ${EndIf}
  ${EndIf}
  RMDir /r "${ESKI}"
  SetOutPath "$INSTDIR"
  CreateShortcut "$DESKTOP\${AD}.lnk" "$INSTDIR\${EXE}"
  CreateShortcut "$SMPROGRAMS\${AD}.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KAYIT}" "DisplayName" "${AD}"
  WriteRegStr HKCU "${KAYIT}" "DisplayVersion" "${SURUM}"
  WriteRegStr HKCU "${KAYIT}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KAYIT}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
  ${If} $5 == "ac"
    Exec `"$INSTDIR\${EXE}"`
  ${EndIf}
SectionEnd

Section Uninstall
  nsExec::Exec `taskkill /F /IM "${EXE}"`
  Pop $0
  Delete "$DESKTOP\${AD}.lnk"
  Delete "$SMPROGRAMS\${AD}.lnk"
  ; Kapanan tarayıcı dosyaları bırakana kadar dener (en çok 20 sn).
  SetOutPath "$TEMP"
  StrCpy $1 0
  ${Do}
    RMDir /r "$LOCALAPPDATA\Programs\VoidsBrowser"
    ${IfNot} ${FileExists} "$LOCALAPPDATA\Programs\VoidsBrowser\${EXE}"
      ${ExitDo}
    ${EndIf}
    Sleep 500
    IntOp $1 $1 + 1
  ${LoopUntil} $1 >= 40
  RMDir /r "${YENI}"
  RMDir /r "${ESKI}"
  DeleteRegKey HKCU "${KAYIT}"
SectionEnd
