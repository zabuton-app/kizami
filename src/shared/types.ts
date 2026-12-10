import type { AboutInfo } from './about'
import type { ClockTimerPresetId, ClockTimerSnapshot } from './clock-timer'
import { DEFAULT_THEME, type ThemeId } from './themes'
import type { SecondaryTimeZone } from './timezones'

export type Phase = 'work' | 'shortBreak' | 'longBreak'

export type Language = 'ja' | 'en'

/** Selectable tray icon: the current kizami logo or the original tomato. */
export type TrayIconId = 'kizami' | 'tomato'

export const TRAY_ICON_IDS: readonly TrayIconId[] = ['kizami', 'tomato']

export const DEFAULT_TRAY_ICON: TrayIconId = 'kizami'

/** Direction the timer reads: time left in the phase, or time spent in it. */
export type TimeDisplayMode = 'remaining' | 'elapsed'

export const TIME_DISPLAY_MODES: readonly TimeDisplayMode[] = ['remaining', 'elapsed']

export const DEFAULT_TIME_DISPLAY: TimeDisplayMode = 'remaining'

/** How the clock-mode time of day reads: with or without seconds (24-hour). */
export type ClockFormat = 'hhmm' | 'hhmmss'

export const CLOCK_FORMATS: readonly ClockFormat[] = ['hhmm', 'hhmmss']

export const DEFAULT_CLOCK_FORMAT: ClockFormat = 'hhmm'

export interface Settings {
  workMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  sessionsPerCycle: number
  autoStart: boolean
  taskName: string
  language: Language
  theme: ThemeId
  miniMode: boolean
  trayIcon: TrayIconId
  /** Show the running phase's time next to (macOS) or around (elsewhere) the tray icon. */
  trayTime: boolean
  timeDisplay: TimeDisplayMode
  clockMode: boolean
  clockFormat: ClockFormat
  secondaryTimeZone: SecondaryTimeZone
  /**
   * File name of the picked CSS theme in `<userData>/themes/`, or null for
   * none. Changed only through `selectCssTheme`, never by a settings patch.
   */
  cssTheme: string | null
  /** Whether `<userData>/custom.css` is applied. Changed only through `setCustomCssEnabled`. */
  customCss: boolean
  /**
   * One-time move of a candy-color user to the Candy CSS theme (#25):
   * 'pending' for settings stored before the field existed, 'done' otherwise.
   * A settings patch can set it to 'done' but never back to 'pending'.
   */
  candyMigration: CandyMigration
}

export type CandyMigration = 'pending' | 'done'

export const SETTINGS_LIMITS = {
  workMinutes: { min: 5, max: 60 },
  shortBreakMinutes: { min: 1, max: 30 },
  longBreakMinutes: { min: 5, max: 60 },
  sessionsPerCycle: { min: 1, max: 10 },
  taskNameMaxLength: 100
} as const

export const DEFAULT_SETTINGS: Settings = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsPerCycle: 4,
  autoStart: true,
  taskName: '',
  language: 'en',
  theme: DEFAULT_THEME,
  miniMode: false,
  trayIcon: DEFAULT_TRAY_ICON,
  trayTime: true,
  timeDisplay: DEFAULT_TIME_DISPLAY,
  clockMode: false,
  clockFormat: DEFAULT_CLOCK_FORMAT,
  secondaryTimeZone: null,
  cssTheme: null,
  customCss: false,
  candyMigration: 'done'
}

/** Design size of the popup window; the renderer scales down from this. */
export const WINDOW_SIZE = { width: 400, height: 560 } as const

/**
 * Height of the tallest layout at design width once the view's flexible slack
 * is fully collapsed: the title bar plus clock mode with hh:mm, a comparison
 * zone and a running countdown (measured 449, rounded up to 450). The floor
 * is the max over {hh:mm, hh:mm:ss} x {zone, no zone} with the countdown
 * running. Measured: hh:mm + zone 449, hh:mm no zone 444, hh:mm:ss + zone
 * 432; the timer view alone is 364. Shrinking the window height only removes
 * that slack, so this is the height floor. The rail and the content panel's
 * frame sit beside the view, not above it, so they add nothing.
 */
export const WINDOW_MIN_CONTENT_HEIGHT = 450

/** Smallest allowed popup width, as a fraction of the design width. */
export const WINDOW_MIN_SCALE = 0.7

/**
 * Fixed size of the popup in mini mode (at zoom factor 1). Mini mode is a
 * single horizontal bar: the width matches the design, the height fits one
 * row of controls (the toggle button plus the bar's padding and border).
 */
export const WINDOW_MINI_SIZE = { width: 380, height: 58 } as const

/**
 * Mini size in clock mode: the same single-row height, widened so the
 * countdown timer's presets or controls fit beside the clock and the date.
 */
export const WINDOW_MINI_CLOCK_SIZE = { width: 520, height: WINDOW_MINI_SIZE.height } as const

export const PROGRESS_BLOCKS = 10

/**
 * Internal timer state held by the main process only (never persisted).
 * While running, `endsAt` is the wall-clock end time of the current phase
 * and `remainingMs` is stale; while paused, `remainingMs` is authoritative
 * and `endsAt` is null. `totalMs` is captured when the phase is entered so a
 * settings change cannot rewrite the progress of an already-started phase.
 */
export interface TimerState {
  phase: Phase
  session: number
  running: boolean
  /** Whether this phase has ever been started. */
  started: boolean
  endsAt: number | null
  remainingMs: number
  /** Duration assigned when this phase was entered (or changed while fresh). */
  totalMs: number
}

/** Display-ready snapshot pushed to the renderer over IPC. */
export interface TimerSnapshot {
  phase: Phase
  session: number
  running: boolean
  /** True until the current phase has been started for the first time. */
  fresh: boolean
  remainingSec: number
  totalSec: number
  filledBlocks: number
  taskName: string
  language: Language
}

/**
 * Persisted update-check state, stored separately from `Settings` so that
 * `lastCheckedAt` — which backs the throttle — cannot be rewritten from the
 * renderer the way settings can.
 */
export interface UpdateState {
  autoCheck: boolean
  /** Normalized (no leading "v"). Null when nothing is being skipped. */
  skippedVersion: string | null
  /** Epoch ms of the last *successful* check; drives the throttle. */
  lastCheckedAt: number | null
}

export const DEFAULT_UPDATE_STATE: UpdateState = {
  autoCheck: true,
  skippedVersion: null,
  lastCheckedAt: null
}

/** Skip auto-checks for this long after a successful one. */
export const UPDATE_CHECK_THROTTLE_MS = 6 * 60 * 60 * 1000

/**
 * Outcome of a single check. A failed check is represented by `null` rather
 * than by this shape, so "up to date" and "couldn't check" stay distinct.
 */
export interface UpdateCheckResult {
  current: string
  latest: string
  available: boolean
  url: string
  name: string | null
  publishedAt: string | null
}

/** Current update state as the renderer needs it (badge + settings screen). */
export interface UpdateStatus {
  currentVersion: string
  autoCheck: boolean
  /** Whether to show the badge: a newer, non-skipped version was detected. */
  available: boolean
  latestVersion: string | null
  url: string | null
}

export const IPC = {
  timerGetSnapshot: 'timer:getSnapshot',
  timerToggle: 'timer:toggle',
  timerSkip: 'timer:skip',
  timerSnapshot: 'timer:snapshot',
  settingsGet: 'settings:get',
  settingsUpdate: 'settings:update',
  settingsChanged: 'settings:changed',
  windowHide: 'window:hide',
  updateGetStatus: 'update:getStatus',
  updateCheck: 'update:check',
  updateSetAutoCheck: 'update:setAutoCheck',
  updateSkip: 'update:skip',
  updateChanged: 'update:changed',
  shellOpenExternal: 'shell:openExternal',
  aboutInfo: 'about:info',
  aboutOpenUrl: 'about:openUrl',
  clockTimerGetSnapshot: 'clockTimer:getSnapshot',
  clockTimerStart: 'clockTimer:start',
  clockTimerToggle: 'clockTimer:toggle',
  clockTimerReset: 'clockTimer:reset',
  clockTimerCancel: 'clockTimer:cancel',
  clockTimerDismiss: 'clockTimer:dismiss',
  clockTimerSnapshot: 'clockTimer:snapshot',
  cssThemesGet: 'cssThemes:get',
  cssThemesSelect: 'cssThemes:select',
  cssThemesOpenFolder: 'cssThemes:openFolder',
  cssThemesInstallBundled: 'cssThemes:installBundled',
  cssThemesChanged: 'cssThemes:changed',
  customCssGet: 'customCss:get',
  customCssSetEnabled: 'customCss:setEnabled',
  customCssOpen: 'customCss:open',
  customCssChanged: 'customCss:changed'
} as const

/** One file in <userData>/themes. */
export interface CssThemeEntry {
  /** File name inside the themes directory, e.g. "cyberpunk.css". */
  file: string
  /** From a leading `@name` comment, else the file name without .css. */
  name: string
}

/** CSS theme files the user can pick, and the picked one's contents. */
export interface CssThemesState {
  /** Sorted by display name. */
  themes: CssThemeEntry[]
  /** The picked file, or null for none (also while the file is missing). */
  selected: string | null
  /** Contents of the picked file; null when none is picked. */
  css: string | null
  /** Absolute path of the themes folder. */
  dir: string
}

/** The user stylesheet: whether it is on, where it lives, and what it holds. */
export interface CustomCssState {
  enabled: boolean
  /** Absolute path of custom.css, shown so the user knows where to look. */
  path: string
  /** File contents; null while disabled or when the file does not exist. */
  css: string | null
}

/** Payload of the customCss:changed event. */
export interface CustomCssChanged {
  css: string | null
}

/** API surface exposed to the renderer via the preload bridge. */
export interface KizamiApi {
  getSnapshot(): Promise<TimerSnapshot>
  toggle(): Promise<TimerSnapshot>
  skip(): Promise<TimerSnapshot>
  getSettings(): Promise<Settings>
  updateSettings(patch: Partial<Settings>): Promise<Settings>
  hideWindow(): Promise<void>
  onSnapshot(callback: (snapshot: TimerSnapshot) => void): () => void
  onSettingsChanged(callback: (settings: Settings) => void): () => void
  getUpdateStatus(): Promise<UpdateStatus>
  /** Resolves to null when the check could not complete (never rejects). */
  checkForUpdate(): Promise<UpdateCheckResult | null>
  setUpdateAutoCheck(enabled: boolean): Promise<UpdateStatus>
  skipUpdateVersion(version: string): Promise<UpdateStatus>
  openReleasePage(url: string): Promise<void>
  onUpdateChanged(callback: (status: UpdateStatus) => void): () => void
  aboutInfo(): Promise<AboutInfo>
  /** Opens a URL from the fixed About allow-list (`ABOUT_URLS`); anything else is ignored. */
  openAboutUrl(url: string): Promise<void>
  getClockTimer(): Promise<ClockTimerSnapshot>
  /** An id outside the preset list is ignored and the current snapshot returned. */
  startClockTimer(preset: ClockTimerPresetId): Promise<ClockTimerSnapshot>
  /** Pauses a running timer or resumes a paused one; other states are left as-is. */
  toggleClockTimer(): Promise<ClockTimerSnapshot>
  /** Winds the current timer back to its full duration, paused; an idle timer is left as-is. */
  resetClockTimer(): Promise<ClockTimerSnapshot>
  cancelClockTimer(): Promise<ClockTimerSnapshot>
  dismissClockTimer(): Promise<ClockTimerSnapshot>
  onClockTimerSnapshot(callback: (snapshot: ClockTimerSnapshot) => void): () => void
  getCssThemes(): Promise<CssThemesState>
  /** Rejects a file that is not a plain theme file name in the current listing. */
  selectCssTheme(file: string | null): Promise<CssThemesState>
  openCssThemesFolder(): Promise<void>
  /**
   * Copies the bundled Candy file for an old candy theme into the themes
   * folder (keeping a file already there under that name) and picks it.
   * Rejects an id that is not one of the five candy themes.
   */
  installBundledCssTheme(theme: ThemeId): Promise<CssThemesState>
  onCssThemesChanged(callback: (state: CssThemesState) => void): () => void
  getCustomCss(): Promise<CustomCssState>
  setCustomCssEnabled(enabled: boolean): Promise<CustomCssState>
  /** Creates custom.css from the template if missing (never overwrites), then opens it. */
  openCustomCss(): Promise<void>
  onCustomCssChanged(callback: (change: CustomCssChanged) => void): () => void
}
