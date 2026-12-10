import { isCssThemeFileName } from './css-theme-file'
import { asThemeId } from './themes'
import { isCuratedZone, type SecondaryTimeZone } from './timezones'
import {
  CLOCK_FORMATS,
  DEFAULT_SETTINGS,
  SETTINGS_LIMITS,
  TIME_DISPLAY_MODES,
  TRAY_ICON_IDS,
  type CandyMigration,
  type ClockFormat,
  type Language,
  type Settings,
  type TimeDisplayMode,
  type TrayIconId
} from './types'

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function asTaskName(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  return value.slice(0, SETTINGS_LIMITS.taskNameMaxLength)
}

function asLanguage(value: unknown, fallback: Language): Language {
  return value === 'ja' || value === 'en' ? value : fallback
}

function asTrayIconId(value: unknown, fallback: TrayIconId): TrayIconId {
  return typeof value === 'string' && (TRAY_ICON_IDS as readonly string[]).includes(value)
    ? (value as TrayIconId)
    : fallback
}

function asTimeDisplayMode(value: unknown, fallback: TimeDisplayMode): TimeDisplayMode {
  return typeof value === 'string' && (TIME_DISPLAY_MODES as readonly string[]).includes(value)
    ? (value as TimeDisplayMode)
    : fallback
}

function asClockFormat(value: unknown, fallback: ClockFormat): ClockFormat {
  return typeof value === 'string' && (CLOCK_FORMATS as readonly string[]).includes(value)
    ? (value as ClockFormat)
    : fallback
}

/**
 * Validate a stored or patched comparison timezone. `null` is a real choice
 * ("not set"), not a missing value: falling back on it would leave the user
 * unable to turn the comparison row off once a zone had been picked. A zone
 * the catalog no longer offers falls back, since nothing could select it again.
 */
export function asSecondaryTimeZone(
  value: unknown,
  fallback: SecondaryTimeZone
): SecondaryTimeZone {
  if (value === null) return null
  return isCuratedZone(value) ? value : fallback
}

/** A stored pick that is not a plain theme file name reads as none. */
function asCssTheme(value: unknown): string | null {
  return isCssThemeFileName(value) ? value : null
}

/**
 * A stored object that lacks the field (or holds garbage) predates #25 and
 * still owes the one-time candy migration. Without a stored object at all
 * (a new install) the base value, 'done', applies.
 */
function asCandyMigration(
  value: unknown,
  hasStored: boolean,
  fallback: CandyMigration
): CandyMigration {
  if (value === 'pending' || value === 'done') return value
  return hasStored ? 'pending' : fallback
}

/**
 * Coerce arbitrary (possibly corrupted) data into a valid Settings object.
 * Out-of-range numbers are clamped; wrong types fall back to defaults.
 */
export function sanitizeSettings(input: unknown, base: Settings = DEFAULT_SETTINGS): Settings {
  const hasStored = typeof input === 'object' && input !== null
  const raw = (hasStored ? input : {}) as Record<string, unknown>
  return {
    workMinutes: clampInt(
      raw.workMinutes,
      SETTINGS_LIMITS.workMinutes.min,
      SETTINGS_LIMITS.workMinutes.max,
      base.workMinutes
    ),
    shortBreakMinutes: clampInt(
      raw.shortBreakMinutes,
      SETTINGS_LIMITS.shortBreakMinutes.min,
      SETTINGS_LIMITS.shortBreakMinutes.max,
      base.shortBreakMinutes
    ),
    longBreakMinutes: clampInt(
      raw.longBreakMinutes,
      SETTINGS_LIMITS.longBreakMinutes.min,
      SETTINGS_LIMITS.longBreakMinutes.max,
      base.longBreakMinutes
    ),
    sessionsPerCycle: clampInt(
      raw.sessionsPerCycle,
      SETTINGS_LIMITS.sessionsPerCycle.min,
      SETTINGS_LIMITS.sessionsPerCycle.max,
      base.sessionsPerCycle
    ),
    autoStart: asBoolean(raw.autoStart, base.autoStart),
    taskName: asTaskName(raw.taskName, base.taskName),
    language: asLanguage(raw.language, base.language),
    theme: asThemeId(raw.theme, base.theme),
    miniMode: asBoolean(raw.miniMode, base.miniMode),
    trayIcon: asTrayIconId(raw.trayIcon, base.trayIcon),
    trayTime: asBoolean(raw.trayTime, base.trayTime),
    timeDisplay: asTimeDisplayMode(raw.timeDisplay, base.timeDisplay),
    clockMode: asBoolean(raw.clockMode, base.clockMode),
    clockFormat: asClockFormat(raw.clockFormat, base.clockFormat),
    secondaryTimeZone: asSecondaryTimeZone(raw.secondaryTimeZone, base.secondaryTimeZone),
    cssTheme: asCssTheme(raw.cssTheme),
    customCss: raw.customCss === true,
    candyMigration: asCandyMigration(raw.candyMigration, hasStored, base.candyMigration)
  }
}

/**
 * Apply a renderer patch on top of current settings, clamping every field.
 * `cssTheme` and `customCss` are dropped: they change only through their own
 * IPC, which checks the pick against the themes folder (see
 * `applyMainSettingsUpdate`). `candyMigration` can only move to 'done'.
 */
export function applySettingsUpdate(current: Settings, patch: unknown): Settings {
  const raw = (typeof patch === 'object' && patch !== null ? patch : {}) as Record<string, unknown>
  const rest = { ...raw }
  delete rest.cssTheme
  delete rest.customCss
  delete rest.candyMigration
  return sanitizeSettings(
    { ...current, ...rest, ...(raw.candyMigration === 'done' ? { candyMigration: 'done' } : {}) },
    current
  )
}

/** Apply a change made by main itself, for the fields a renderer patch cannot touch. */
export function applyMainSettingsUpdate(
  current: Settings,
  patch: Partial<Pick<Settings, 'cssTheme' | 'customCss'>>
): Settings {
  return sanitizeSettings({ ...current, ...patch }, current)
}

/** Map an OS locale string to a supported UI language. */
export function detectLanguage(locale: string): Language {
  return locale.toLowerCase().startsWith('ja') ? 'ja' : 'en'
}
