' Lark launcher — double-click lark.bat or this file
' Shows only the Electron window (no console)

Option Explicit

Dim sh, fso, here, electron, distIndex, distMain, logFile, rc
Dim nodeDir, nodeExe, npmCmd, envPath
Dim lockFile, installedMarker

Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

here = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = here
logFile = sh.ExpandEnvironmentStrings("%TEMP%") & "\lark_launch.log"

electron = here & "\node_modules\electron\dist\electron.exe"
distIndex = here & "\dist\index.html"
distMain = here & "\dist-electron\main.js"
lockFile = here & "\package-lock.json"
' npm rewrites this whenever it changes the tree; reliable "installed at" stamp.
installedMarker = here & "\node_modules\.package-lock.json"

' Newest DateLastModified under a folder tree, or 0 if absent.
Function NewestMTime(folderPath)
  Dim f, sub_, fl, t, best
  best = 0
  If Not fso.FolderExists(folderPath) Then
    NewestMTime = 0
    Exit Function
  End If
  Set f = fso.GetFolder(folderPath)
  For Each fl In f.Files
    t = fl.DateLastModified
    If t > best Then best = t
  Next
  For Each sub_ In f.SubFolders
    t = NewestMTime(sub_.Path)
    If t > best Then best = t
  Next
  NewestMTime = best
End Function

Function FileMTime(p)
  If fso.FileExists(p) Then
    FileMTime = fso.GetFile(p).DateLastModified
  Else
    FileMTime = 0
  End If
End Function

Function Newer(a, b)
  If a > b Then Newer = a Else Newer = b
End Function

' True when dist\ is missing or older than any input that feeds it.
Function BuildIsStale()
  Dim builtAt, srcAt
  If (Not fso.FileExists(distIndex)) Or (Not fso.FileExists(distMain)) Then
    BuildIsStale = True
    Exit Function
  End If
  ' Oldest artifact decides: a half-finished build must still count as stale.
  builtAt = FileMTime(distIndex)
  If FileMTime(distMain) < builtAt Then builtAt = FileMTime(distMain)

  srcAt = NewestMTime(here & "\src")
  srcAt = Newer(srcAt, NewestMTime(here & "\electron"))
  srcAt = Newer(srcAt, FileMTime(here & "\index.html"))
  srcAt = Newer(srcAt, FileMTime(here & "\vite.config.ts"))
  srcAt = Newer(srcAt, FileMTime(here & "\package.json"))

  BuildIsStale = (srcAt > builtAt)
End Function

' True when package-lock.json moved ahead of the installed tree.
Function InstallIsStale()
  If Not fso.FileExists(electron) Then
    InstallIsStale = True
    Exit Function
  End If
  If Not fso.FileExists(lockFile) Then
    InstallIsStale = False
    Exit Function
  End If
  If Not fso.FileExists(installedMarker) Then
    InstallIsStale = False
    Exit Function
  End If
  InstallIsStale = (FileMTime(lockFile) > FileMTime(installedMarker))
End Function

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

' Install/build take tens of seconds. Run them in a visible console with a
' banner, otherwise a double-click looks like nothing happened.
Function RunVisible(banner, cmd)
  RunVisible = sh.Run("cmd /c title Lark - " & banner & " && echo " & banner & _
                      " && echo. && " & cmd, 1, True)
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

If InstallIsStale() Then
  rc = RunVisible("installing dependencies, please wait...", _
                  """" & npmCmd & """ install > """ & logFile & """ 2>&1")
  If rc <> 0 Or Not fso.FileExists(electron) Then
    MsgBox "npm install failed." & vbCrLf & "Log: " & logFile, vbCritical, "Lark"
    WScript.Quit 1
  End If
End If

' Rebuild whenever sources moved ahead of dist\, so `git pull` + double-click
' never silently launches the previous build.
If BuildIsStale() Then
  rc = RunVisible("code changed - rebuilding, please wait...", _
                  """" & npmCmd & """ run build > """ & logFile & """ 2>&1")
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
