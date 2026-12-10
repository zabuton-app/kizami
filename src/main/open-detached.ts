import { shell } from 'electron'
import { spawn } from 'node:child_process'

// Ported from meguri (electron/ipc/shell.ts openDetached) in kizami's style
// (formatting, console instead of meguri's logger). Deliberately not a
// verbatim copy, so unlike the copied files it is not in .prettierignore.
// Launch an external file/URL in a fully detached child process.
// shell.openPath leaves the spawned process attached to Electron's process
// tree; on Wayland/Hyprland that makes the launched app's window a child of
// the app and blocks it until the external app closes.
// Windows uses shell.openPath directly: ShellExecuteExW doesn't reproduce the
// child-process attachment issue, and routing through cmd.exe /c start would
// open a command-injection surface for filenames containing &/|/^/( etc.
export function openDetached(target: string): void {
  if (process.platform === 'win32') {
    void shell.openPath(target)
    return
  }
  const cmd = process.platform === 'darwin' ? 'open' : 'xdg-open'
  const child = spawn(cmd, [target], { detached: true, stdio: 'ignore' })
  child.on('error', (e) => {
    console.error('[openDetached] failed to launch', cmd, target, e)
  })
  child.unref()
}
