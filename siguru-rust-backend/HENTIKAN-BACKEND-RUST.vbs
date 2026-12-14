Option Explicit

Dim shell, exitCode
Set shell = CreateObject("WScript.Shell")

exitCode = shell.Run("taskkill /F /IM siguru-rust-backend.exe", 0, True)

If exitCode = 0 Then
    MsgBox "Backend Rust SI-GURU AI di latar belakang berhasil dihentikan.", vbInformation, "SI-GURU AI"
Else
    MsgBox "Backend Rust SI-GURU AI sedang tidak berjalan.", vbInformation, "SI-GURU AI"
End If
