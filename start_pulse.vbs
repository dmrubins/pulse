Set WshShell = CreateObject("WScript.Shell")
Set FSO = CreateObject("Scripting.FileSystemObject")
CurrentDir = FSO.GetParentFolderName(WScript.ScriptFullName)

' Start Backend (Server)
WshShell.CurrentDirectory = CurrentDir & "\server"
WshShell.Run "npm start", 0, False

' Start Frontend (Client)
WshShell.CurrentDirectory = CurrentDir & "\client"
WshShell.Run "npm run dev -- --host", 0, False

' Give it a moment to initialize then open browser
WScript.Sleep 3000
WshShell.Run "http://localhost:3000"

Set WshShell = Nothing
Set FSO = Nothing
