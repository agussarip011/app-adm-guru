Option Explicit

Dim fso, shell, baseDir, exePath, buildBat, logPath, urlApp, i
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = baseDir
exePath = fso.BuildPath(baseDir, "target\release\siguru-rust-backend.exe")
buildBat = fso.BuildPath(baseDir, "BUILD-RELEASE-EXE.bat")
logPath = fso.BuildPath(baseDir, "server-last.log")
urlApp = "http://127.0.0.1:8787/"

Sub PrependPathIfExists(procEnv, dirPath)
    If fso.FolderExists(dirPath) Then
        Dim curPath
        curPath = procEnv("PATH")
        If InStr(1, curPath, dirPath, vbTextCompare) = 0 Then
            procEnv("PATH") = dirPath & ";" & curPath
        End If
    End If
End Sub

Sub InjectMinGwPathIfFound()
    On Error Resume Next
    Dim procEnv, localApp, wingetPkgDir, wingetLinks, subFolder, mingwBin
    Set procEnv = shell.Environment("Process")
    localApp = shell.ExpandEnvironmentStrings("%LOCALAPPDATA%")
    wingetLinks = fso.BuildPath(localApp, "Microsoft\WinGet\Links")
    wingetPkgDir = fso.BuildPath(localApp, "Microsoft\WinGet\Packages")

    PrependPathIfExists procEnv, wingetLinks
    PrependPathIfExists procEnv, "C:\mingw64\bin"
    PrependPathIfExists procEnv, "C:\msys64\mingw64\bin"

    If fso.FolderExists(wingetPkgDir) Then
        For Each subFolder In fso.GetFolder(wingetPkgDir).SubFolders
            If Left(LCase(subFolder.Name), 21) = "brechtsanders.winlibs" Then
                mingwBin = fso.BuildPath(subFolder.Path, "mingw64\bin")
                PrependPathIfExists procEnv, mingwBin
            End If
        Next
    End If
    Err.Clear
    On Error GoTo 0
End Sub

Function IsServerAlive()
    On Error Resume Next
    Dim http
    Set http = CreateObject("WinHttp.WinHttpRequest.5.1")
    http.SetTimeouts 400, 600, 600, 800
    http.Open "GET", "http://127.0.0.1:8787/api/health?t=" & Int(Timer), False
    http.Send
    If Err.Number = 0 And http.Status = 200 Then
        IsServerAlive = True
    Else
        IsServerAlive = False
    End If
    Err.Clear
    On Error GoTo 0
End Function

Function ReadDiagSnippet(filePath)
    On Error Resume Next
    If Not fso.FileExists(filePath) Then
        ReadDiagSnippet = ""
        Exit Function
    End If
    Dim ts, txt
    Set ts = fso.OpenTextFile(filePath, 1, False)
    txt = Trim(ts.ReadAll())
    ts.Close
    If Len(txt) > 500 Then txt = Left(txt, 500) & "..."
    ReadDiagSnippet = txt
    Err.Clear
    On Error GoTo 0
End Function

InjectMinGwPathIfFound

If Not IsServerAlive() Then
    If Not fso.FileExists(exePath) Then
        Dim ans
        ans = MsgBox("File server Rust (.exe) belum di-build." & vbCrLf & vbCrLf & _
            "Klik YES untuk membangun siguru-rust-backend.exe sekarang (cukup 1 kali saja). Setelah selesai, aplikasi akan langsung terbuka tanpa jendela hitam.", _
            vbYesNo + vbQuestion, "SI-GURU AI — Siapkan Backend Rust")
        If ans = vbYes Then
            shell.Run """" & buildBat & """", 1, True
        End If
        If Not fso.FileExists(exePath) Then
            WScript.Quit 1
        End If
    End If

    ' Jalankan server Rust di latar belakang (0 = sembunyikan jendela CMD/hitam sepenuhnya)
    shell.Run """" & exePath & """", 0, False

    ' Tunggu maksimal 5 detik sampai server Rust siap menerima koneksi
    For i = 1 To 25
        If IsServerAlive() Then Exit For
        WScript.Sleep 200
    Next
End If

If Not IsServerAlive() Then
    ' Tangkap log diagnostik singkat ke server-last.log jika gagal menyala
    On Error Resume Next
    shell.Run "cmd.exe /c """"" & exePath & """ > """ & logPath & """ 2>&1""", 0, False
    WScript.Sleep 900
    On Error GoTo 0
End If

If IsServerAlive() Then
    shell.Run urlApp, 1, False
Else
    Dim diagMsg
    diagMsg = ReadDiagSnippet(logPath)
    If diagMsg <> "" Then
        MsgBox "Server Rust belum merespons di port 8787." & vbCrLf & vbCrLf & _
            "Catatan log:" & vbCrLf & diagMsg & vbCrLf & vbCrLf & _
            "Klik 2x JALANKAN-BACKEND-RUST.bat untuk melihat detailnya.", vbExclamation, "SI-GURU AI"
    Else
        MsgBox "Server Rust belum merespons di port 8787." & vbCrLf & vbCrLf & _
            "Kemungkinan DLL MinGW belum terbaca atau port sedang diblokir. Klik 2x JALANKAN-BACKEND-RUST.bat sekali untuk melihat pesan error aslinya.", vbExclamation, "SI-GURU AI"
    End If
End If
