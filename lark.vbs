' Lark launcher — double-click lark.bat or this file
' Shows only the Electron window (no console)

Option Explicit

Dim sh, fso, here, electron, distIndex, distMain, logFile, rc
Dim nodeDir, nodeExe, npmCmd, envPath

Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

here = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = here
logFile = sh.ExpandEnvironmentStrings("%TEMP%") & "\lark_launch.log"

electron = here & "\node_modules\electron\dist\electron.exe"
distIndex = here & "\dist\index.html"
distMain = here & "\dist-electron\main.js"

Function TryNodeDir(p)
  TryNodeDir = False
  If p = "" Then Exit Function
  If fso.FileExists(p & "\node.exe") And fso.FileExists(p & "\npm.cmd") Then
    nodeDir = p
    nodeExe = p & "\node.exe"
    npmCmd = p & "\npm.cmd"
    TryNodeDir = True
  End If
End Function

Function FindNode()
  FindNode = False
  If TryNodeDir("D:\APP\nodejs") Then FindNode = True : Exit Function
  If TryNodeDir(sh.ExpandEnvironmentStrings("%ProgramFiles%\nodejs")) Then FindNode = True : Exit Function
  If TryNodeDir(sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%\nodejs")) Then FindNode = True : Exit Function
  If TryNodeDir(sh.ExpandEnvironmentStrings("%LOCALAPPDATA%\Programs\nodejs")) Then FindNode = True : Exit Function
  If TryNodeDir("C:\Program Files\nodejs") Then FindNode = True : Exit Function
  If TryNodeDir("C:\Program Files (x86)\nodejs") Then FindNode = True : Exit Function

  ' Last resort: resolve via where, but skip Cursor helper node
  On Error Resume Next
  Dim out, lines, i, line, folder
  out = sh.Exec("cmd /c where node").StdOut.ReadAll()
  On Error GoTo 0
  lines = Split(out, vbCrLf)
  For i = 0 To UBound(lines)
    line = Trim(lines(i))
    If Len(line) > 0 Then
      If InStr(1, line, "\cursor\", vbTextCompare) = 0 And InStr(1, line, "\Cursor\", vbTextCompare) = 0 Then
        If fso.FileExists(line) Then
          folder = fso.GetParentFolderName(line)
          If TryNodeDir(folder) Then FindNode = True : Exit Function
        End If
      End If
    End If
  Next
End Function

Function RunHidden(cmd)
  RunHidden = sh.Run("cmd /c " & cmd, 0, True)
End Function

If Not FindNode() Then
  MsgBox "Node.js not found." & vbCrLf & vbCrLf & _
         "Install LTS from https://nodejs.org/" & vbCrLf & _
         "Then reopen Lark.", vbCritical, "Lark"
  WScript.Quit 1
End If

' Prefer real Node/npm on PATH for this process
envPath = sh.Environment("PROCESS")("PATH")
sh.Environment("PROCESS")("PATH") = nodeDir & ";" & envPath

' Set by VS Code / Cursor terminals. Electron would degrade to a plain Node
' process and never open a window. Covers double-clicking this .vbs directly.
On Error Resume Next
sh.Environment("PROCESS").Remove("ELECTRON_RUN_AS_NODE")
On Error GoTo 0
sh.Environment("PROCESS")("ELECTRON_MIRROR") = "https://npmmirror.com/mirrors/electron/"

If Not fso.FileExists(electron) Then
  rc = RunHidden("""" & npmCmd & """ install > """ & logFile & """ 2>&1")
  If rc <> 0 Or Not fso.FileExists(electron) Then
    MsgBox "npm install failed." & vbCrLf & "Log: " & logFile, vbCritical, "Lark"
    WScript.Quit 1
  End If
End If

If (Not fso.FileExists(distIndex)) Or (Not fso.FileExists(distMain)) Then
  rc = RunHidden("""" & npmCmd & """ run build > """ & logFile & """ 2>&1")
  If rc <> 0 Or Not fso.FileExists(distIndex) Or Not fso.FileExists(distMain) Then
    MsgBox "Build failed." & vbCrLf & "Log: " & logFile, vbCritical, "Lark"
    WScript.Quit 1
  End If
End If

If Not fso.FileExists(electron) Then
  MsgBox "electron.exe missing:" & vbCrLf & electron, vbCritical, "Lark"
  WScript.Quit 1
End If

sh.Run """" & electron & """ """ & here & """", 1, False
WScript.Quit 0
