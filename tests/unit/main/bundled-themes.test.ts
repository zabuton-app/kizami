// The bundled Candy themes: which file each old candy theme moves to, and the
// cssThemes:installBundled handler, which copies the file without ever
// overwriting one already there and then picks it.
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BrowserWindow, IpcMainInvokeEvent } from 'electron'
import { bundledTheme } from '../../../src/main/bundled-themes'
import { registerUserCssIpc } from '../../../src/main/ipc'
import type { SettingsStore } from '../../../src/main/settings-store'
import { applyMainSettingsUpdate } from '../../../src/shared/settings'
import {
  DEFAULT_SETTINGS,
  IPC,
  type CssThemesState,
  type Settings
} from '../../../src/shared/types'

const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  app: { isPackaged: true },
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) =>
      handlers.set(channel, handler)
  },
  shell: { openExternal: vi.fn(), openPath: vi.fn() },
  protocol: { registerSchemesAsPrivileged: vi.fn(), handle: vi.fn() },
  net: { fetch: vi.fn() },
  screen: {},
  BrowserWindow: class {}
}))

describe('bundledTheme', () => {
  it.each([
    ['candy', 'candy.css'],
    ['nightPudding', 'candy.css'],
    ['strawberryMilk', 'strawberry-milk.css'],
    ['melonSoda', 'melon-soda.css'],
    ['grapeGummy', 'grape-gummy.css']
  ])('maps %s to %s', (id, file) => {
    const theme = bundledTheme(id)
    expect(theme.file).toBe(file)
    expect(theme.css).toMatch(/@name /)
  })

  it.each(['gruvbox', '', 'constructor', null, 3])('rejects %s', (id) => {
    expect(() => bundledTheme(id)).toThrow()
  })
})

describe('cssThemes:installBundled', () => {
  let userData = ''
  let stop: () => void = () => {}
  let settings: Settings

  const mainFrame = { url: 'app://bundle/index.html' }
  const webContents = { send: vi.fn(), mainFrame }
  const popup = Object.assign(new EventEmitter(), {
    isDestroyed: () => false,
    webContents
  }) as unknown as BrowserWindow
  const event = { sender: webContents, senderFrame: mainFrame } as unknown as IpcMainInvokeEvent

  const install = (id: unknown): CssThemesState =>
    handlers.get(IPC.cssThemesInstallBundled)!(event, id) as CssThemesState

  beforeEach(() => {
    webContents.send.mockClear()
    userData = fs.mkdtempSync(path.join(os.tmpdir(), 'kizami-bundled-themes-'))
    settings = { ...DEFAULT_SETTINGS }
    const store = {
      get: () => settings,
      updateFromMain: (patch: Partial<Pick<Settings, 'cssTheme' | 'customCss'>>) =>
        (settings = applyMainSettingsUpdate(settings, patch))
    } as unknown as SettingsStore
    stop = registerUserCssIpc(store, popup, userData)
  })

  afterEach(() => {
    stop()
    fs.rmSync(userData, { recursive: true, force: true })
  })

  it('copies the file into the themes folder and picks it', () => {
    const state = install('melonSoda')
    const file = path.join(userData, 'themes', 'melon-soda.css')
    expect(fs.readFileSync(file, 'utf8')).toBe(bundledTheme('melonSoda').css)
    expect(state.selected).toBe('melon-soda.css')
    expect(state.themes.map((t) => t.name)).toEqual(['Melon Soda'])
    expect(settings.cssTheme).toBe('melon-soda.css')
    expect(webContents.send).toHaveBeenCalledWith(IPC.settingsChanged, settings)
  })

  it('keeps a file the user already has under that name', () => {
    install('candy')
    const file = path.join(userData, 'themes', 'candy.css')
    fs.writeFileSync(file, '/* @name My Candy */\nbody { color: red; }')
    const state = install('nightPudding')
    expect(fs.readFileSync(file, 'utf8')).toBe('/* @name My Candy */\nbody { color: red; }')
    expect(state.selected).toBe('candy.css')
    // No watch event comes for a kept file, so the state is pushed.
    expect(webContents.send).toHaveBeenLastCalledWith(IPC.cssThemesChanged, state)
  })

  it('rejects an unknown id and changes nothing', () => {
    expect(() => install('../custom')).toThrow()
    // The folder itself may exist: the themes watcher creates it.
    const themesDir = path.join(userData, 'themes')
    expect(fs.existsSync(themesDir) ? fs.readdirSync(themesDir) : []).toEqual([])
    expect(settings.cssTheme).toBeNull()
  })
})
