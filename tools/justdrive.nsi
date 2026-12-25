Unicode True
!include "MUI2.nsh"
!include "x64.nsh"
Name "JustDrive ${VERSION}"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\JustDrive"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "../apps/desktop/icon.ico"
!define MUI_UNICON "../apps/desktop/icon.ico"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\JustDrive"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Se requiere Windows de 64 bits."
    Abort
  ${EndIf}
FunctionEnd

Section "JustDrive"
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "${ROOT}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\JustDrive.lnk" "$INSTDIR\JustDrive.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "JustDrive"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\JustDrive.exe"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  Delete "$SMPROGRAMS\JustDrive.lnk"
  !include "${MANIFEST}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
