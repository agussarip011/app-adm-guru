Option Explicit

Dim fso, shell, baseDir, desktopDir, shortcutPath, targetVbs, sc
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

baseDir = fso.GetParentFolderName(WScript.ScriptFullName)
desktopDir = shell.SpecialFolders("Desktop")
shortcutPath = fso.BuildPath(desktopDir, "SI-GURU AI (Lokal Rust).lnk")
targetVbs = fso.BuildPath(baseDir, "BUKA-SI-GURU-RUST.vbs")

Set sc = shell.CreateShortcut(shortcutPath)
sc.TargetPath = fso.BuildPath(shell.ExpandEnvironmentStrings("%SystemRoot%"), "System32\wscript.exe")
sc.Arguments = """" & targetVbs & """"
sc.WorkingDirectory = baseDir
sc.Description = "Buka SI-GURU AI Lokal (Backend Rust Tanpa Jendela Hitam)"
sc.IconLocation = shell.ExpandEnvironmentStrings("%SystemRoot%") & "\System32\SHELL32.dll,21"
sc.Save

MsgBox "Shortcut Desktop 'SI-GURU AI (Lokal Rust)' berhasil dibuat!" & vbCrLf & vbCrLf & _
    "Mulai sekarang cukup klik 2x ikon tersebut di Desktop untuk membuka aplikasi tanpa jendela hitam.", _
    vbInformation, "SI-GURU AI"
