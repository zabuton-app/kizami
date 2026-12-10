import { useEffect, useState } from 'react'
import { useMatch, useNavigate } from 'react-router'
import { SHIFT_RESET_MS, wrapShiftHours } from '../shared/clock'
import type { ClockTimerPresetId, ClockTimerSnapshot } from '../shared/clock-timer'
import { t } from '../shared/i18n'
import { detectLanguage } from '../shared/settings'
import type { SecondaryTimeZone } from '../shared/timezones'
import {
  DEFAULT_CLOCK_FORMAT,
  DEFAULT_SETTINGS,
  DEFAULT_TIME_DISPLAY,
  type ClockFormat,
  type Language,
  type Settings,
  type TimeDisplayMode,
  type TimerSnapshot,
  type UpdateStatus
} from '../shared/types'
import { accumulateWheelSteps } from '../shared/wheel-steps'
import { shortcutFor } from './shortcuts'
import { AppShell } from './components/AppShell'
import { KizamiRail, type RailItem } from './components/KizamiRail'
import { TitleBar } from './components/TitleBar'
import { useAppearanceAttribute } from './hooks/useAppearanceAttribute'
import { useCandyMigration } from './hooks/useCandyMigration'
import { useCssThemes } from './hooks/useCssThemes'
import { useCustomCss } from './hooks/useCustomCss'
import { ROUTES } from './routes'
import { Settings as SettingsRoute } from './routes/Settings'
import { ClockView } from './views/ClockView'
import { MiniClockView } from './views/MiniClockView'
import { MiniTimerView } from './views/MiniTimerView'
import { TimerView } from './views/TimerView'

/**
 * Height (CSS px) under which the window can only be physically mini-sized —
 * either mini mode is on, or it was just left and the compositor has not
 * applied the grow yet (Wayland resizes asynchronously). Either way the
 * window is WINDOW_MINI_SIZE.height (58) CSS px, since the mini window
 * tracks the zoom. A normal-mode window bottoms out around 180 CSS px in the
 * worst case (WINDOW_MIN_CONTENT_HEIGHT × ZOOM_MIN ÷ ZOOM_MAX: shrunk to the
 * zoom-0.6 floor, then zoomed to 1.5 — zooming
 * rescales the CSS px but never grows the window). Keeping the threshold
 * well under that worst case is what guarantees zooming the normal view in
 * can never flip it into the mini bar; the mode itself is only ever entered
 * explicitly via settings.miniMode. Raising ZOOM_MAX (popup-window.ts)
 * lowers that worst case — revisit this value if it changes.
 */
const MINI_HEIGHT_THRESHOLD = 120

/**
 * How far the clock display is moved from now, and what it takes to keep
 * moving it. `hours` is always inside the allowed range, wrapping back to
 * zero past either end; `remainder` is the sub-step distance the wheel
 * accumulator carries between events; `nonce` counts inputs so the
 * auto-return timer can restart on one that leaves `hours` alone — a scroll
 * that only accumulates remainder, since every input that reaches a step now
 * moves the clock somewhere.
 */
export interface ShiftState {
  readonly hours: number
  readonly remainder: number
  readonly nonce: number
}

/** What a clock view needs to show the shift and to change it. */
export interface ClockShiftProps {
  readonly shiftHours: number
  readonly onWheelShift: (deltaY: number, deltaMode: number) => void
  readonly onKeyShift: (direction: 1 | -1) => void
}

/**
 * The clock showing the real current time. Reused rather than rebuilt so
 * returning to it is reference-equal and React can skip the re-render.
 */
const NO_SHIFT: ShiftState = { hours: 0, remainder: 0, nonce: 0 }

/**
 * Next state after one wheel event. Written as a pure updater because
 * StrictMode invokes `useState` updaters twice; deriving everything from the
 * passed state keeps the second call identical to the first. `deltaY` is
 * passed through untouched — `accumulateWheelSteps` owns the one sign
 * inversion that makes an upward scroll move the clock forward.
 */
export function shiftByWheel(state: ShiftState, deltaY: number, deltaMode: number): ShiftState {
  const { steps, remainder } = accumulateWheelSteps(state.remainder, deltaY, deltaMode)
  return {
    hours: wrapShiftHours(state.hours + steps),
    remainder,
    nonce: state.nonce + 1
  }
}

/**
 * Next state after one keyboard step, the accessible equivalent of a notch.
 * It drops the wheel remainder: the gesture the remainder belonged to is over,
 * and carrying it would let a later half-notch scroll jump a whole hour.
 */
export function shiftByDirection(state: ShiftState, direction: 1 | -1): ShiftState {
  return {
    hours: wrapShiftHours(state.hours + direction),
    remainder: 0,
    nonce: state.nonce + 1
  }
}

export function App(): React.JSX.Element | null {
  const [snapshot, setSnapshot] = useState<TimerSnapshot | null>(null)
  const [settings, setSettings] = useState<Settings | null>(null)
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null)
  // Settings is a route of its own (#18); the main view is the root, showing
  // the timer or the clock as settings.clockMode says.
  const settingsOpen = useMatch(ROUTES.settings) !== null
  const navigate = useNavigate()
  // Owned here rather than in a clock view so it survives the swap between the
  // mini bar and the normal window: the main process only calls setSize(), so
  // App is never remounted and the shift is carried across (3.7). It is also
  // never written to settings and never crosses IPC, which is what makes a
  // restart start unshifted and leaves the timer alone (3.9, 5.4, 5.5).
  const [shift, setShift] = useState<ShiftState>(NO_SHIFT)
  // The countdown lives in the main process; this is only its latest
  // display snapshot, so hiding or swapping the window never touches it.
  const [clockTimer, setClockTimer] = useState<ClockTimerSnapshot | null>(null)
  // The user stylesheets, in the order they apply: the CSS theme, then
  // custom.css. Mounted here, once, since App outlives every view; the
  // settings view gets their state and controls as props.
  useAppearanceAttribute()
  const cssThemes = useCssThemes()
  const customCss = useCustomCss()
  // Moves a user of an old built-in candy theme to its CSS theme, once.
  useCandyMigration(settings, setSettings)

  useEffect(() => {
    void window.kizami.getSnapshot().then(setSnapshot)
    void window.kizami.getSettings().then(setSettings)
    // The startup check may land before or after this mounts, so read the
    // current verdict and also subscribe for a later one.
    void window.kizami.getUpdateStatus().then(setUpdateStatus)
    void window.kizami.getClockTimer().then(setClockTimer)
    const offSnapshot = window.kizami.onSnapshot(setSnapshot)
    const offSettings = window.kizami.onSettingsChanged(setSettings)
    const offUpdate = window.kizami.onUpdateChanged(setUpdateStatus)
    const offClockTimer = window.kizami.onClockTimerSnapshot(setClockTimer)
    return () => {
      offSnapshot()
      offSettings()
      offUpdate()
      offClockTimer()
    }
  }, [])

  const startClockTimer = (preset: ClockTimerPresetId): void =>
    void window.kizami.startClockTimer(preset).then(setClockTimer)
  // Shared by the buttons and the keyboard shortcuts, so both stay one action.
  const togglePomodoro = (): void => void window.kizami.toggle().then(setSnapshot)
  const skipPomodoro = (): void => void window.kizami.skip().then(setSnapshot)
  const toggleClockTimer = (): void => void window.kizami.toggleClockTimer().then(setClockTimer)
  const resetClockTimer = (): void => void window.kizami.resetClockTimer().then(setClockTimer)
  const cancelClockTimer = (): void => void window.kizami.cancelClockTimer().then(setClockTimer)
  const dismissClockTimer = (): void => void window.kizami.dismissClockTimer().then(setClockTimer)

  const language: Language =
    settings?.language ?? snapshot?.language ?? detectLanguage(navigator.language)

  const timeDisplay: TimeDisplayMode = settings?.timeDisplay ?? DEFAULT_TIME_DISPLAY

  const sessionsPerCycle = settings?.sessionsPerCycle ?? DEFAULT_SETTINGS.sessionsPerCycle

  const miniMode = settings?.miniMode ?? false

  const clockMode = settings?.clockMode ?? false

  const clockFormat: ClockFormat = settings?.clockFormat ?? DEFAULT_CLOCK_FORMAT

  const secondaryTimeZone: SecondaryTimeZone =
    settings?.secondaryTimeZone ?? DEFAULT_SETTINGS.secondaryTimeZone

  // A shifted clock returns to now on its own, so a tray-resident window is
  // never left showing a time that is not the current one (5.1). The nonce is
  // in the dependencies so any input restarts the wait, including one that
  // leaves the hour where it was (5.2), while the once-a-second display tick
  // lives in the views and cannot disturb it. Nothing is scheduled while the
  // clock is already live, so scrolling back to zero ends the shift at once
  // instead of after a leftover wait.
  useEffect(() => {
    if (shift.hours === 0) return
    const id = window.setTimeout(() => setShift(NO_SHIFT), SHIFT_RESET_MS)
    return () => window.clearTimeout(id)
  }, [shift.hours, shift.nonce])

  // Leaving clock mode discards the shift eagerly, so coming back shows the
  // current time rather than a stale moment (5.3). Re-setting the same
  // constant is reference-equal, so the common case bails out of re-rendering.
  useEffect(() => {
    if (!clockMode) setShift(NO_SHIFT)
  }, [clockMode])

  // Mini mode has no settings entry point, so leaving it must always land on
  // the timer — even if miniMode was turned on while the settings view was
  // open (e.g. a settings broadcast from the main process).
  useEffect(() => {
    if (miniMode && settingsOpen) void navigate(ROUTES.main, { replace: true })
  }, [miniMode, settingsOpen, navigate])

  // The main process resizes the window and tells the renderer in the same
  // turn, but the compositor applies the resize asynchronously (Wayland). If
  // the normal view rendered right away it would lay out inside the mini
  // window's 58px height and spill out of it. So keep showing the bar until the
  // window has actually grown back.
  //
  // The threshold sits above the tallest mini window (WINDOW_MINI_SIZE.height
  // at the maximum zoom) and below the shortest normal one, so zooming the
  // normal view out never trips it.
  const [windowIsMiniSized, setWindowIsMiniSized] = useState(
    () => window.innerHeight < MINI_HEIGHT_THRESHOLD
  )
  useEffect(() => {
    const sync = (): void => setWindowIsMiniSized(window.innerHeight < MINI_HEIGHT_THRESHOLD)
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [])

  // Only the exit direction needs the guard: entering mini mode shrinks the
  // window, and the bar fits the old size just fine in the meantime.
  const showMiniBar = miniMode || windowIsMiniSized

  // Mini mode draws no title bar, so Escape stands in for the expand button
  // and returns to the normal window. It reads as backing out of the bar
  // rather than as dismissing the app, and the window can still be put away
  // from the tray or from the normal view's close button.
  //
  // Only bound in mini mode: the normal view has the buttons, and a global
  // binding would swallow the Escape that cancels an IME conversion in the
  // settings form.
  useEffect(() => {
    if (!showMiniBar) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented) {
        void window.kizami.updateSettings({ miniMode: false }).then(setSettings)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showMiniBar])

  // Timer shortcuts (see shortcuts.ts): Space / S for the pomodoro timer,
  // Space / R for clock mode's countdown. Bound on the timer and clock views
  // and in the mini bar, never in settings, where the keys are typing.
  const shortcutsActive = showMiniBar || !settingsOpen
  useEffect(() => {
    if (!shortcutsActive) return
    // Whether the focused element was reached from the keyboard, sampled as
    // focus arrives: Chromium turns :focus-visible on for whatever is focused
    // as soon as any key goes down, so reading it inside keydown cannot tell
    // a tabbed-to button from a clicked one. Seeded from whatever already has
    // focus when the binding (re)starts, e.g. after switching modes.
    let keyboardFocused = document.activeElement?.matches(':focus-visible') ?? false
    const onFocusIn = (event: FocusEvent): void => {
      keyboardFocused = event.target instanceof Element && event.target.matches(':focus-visible')
    }
    // Clicking the element that already has focus fires no focusin, so a
    // tabbed-to button that is then clicked would otherwise keep Space.
    const onPointerDown = (): void => {
      keyboardFocused = false
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented) return
      const action = shortcutFor(event, clockMode)
      if (action === null) return
      const target = event.target
      if (target instanceof HTMLElement) {
        if (target.isContentEditable || target.closest('input, textarea, select') !== null) {
          return
        }
        // Space is how the keyboard presses a focused button, so a button the
        // user tabbed to keeps it. A button that only holds focus because it
        // was clicked gives it up: otherwise Space right after clicking a
        // preset would restart that preset instead of pausing it.
        if (action === 'toggle' && keyboardFocused && target.closest('button') !== null) {
          return
        }
      }
      // Also keeps Space from pressing a mouse-focused button or scrolling.
      // Auto-repeats of a held key are swallowed too but do nothing: left
      // alone, the button's own Space handling would press it on key up.
      event.preventDefault()
      if (event.repeat) return
      if (clockMode) {
        if (action === 'toggle') toggleClockTimer()
        if (action === 'reset') resetClockTimer()
      } else {
        if (action === 'toggle') togglePomodoro()
        if (action === 'skip') skipPomodoro()
      }
    }
    window.addEventListener('focusin', onFocusIn)
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('focusin', onFocusIn)
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [shortcutsActive, clockMode])

  // Mini mode is a single bar with no title bar: the bar itself is the drag
  // handle, Escape leaves the bar for the normal window, and the tray icon is
  // what puts the window away. The wrapper paints nothing, so the window stays
  // transparent around the bar's rounded corners.
  if (showMiniBar) {
    return (
      <div className="app--mini h-full">
        {clockMode ? (
          <MiniClockView
            clockFormat={clockFormat}
            language={language}
            secondaryTimeZone={secondaryTimeZone}
            clockTimer={clockTimer}
            onStartClockTimer={startClockTimer}
            onToggleClockTimer={toggleClockTimer}
            onResetClockTimer={resetClockTimer}
            onCancelClockTimer={cancelClockTimer}
            onDismissClockTimer={dismissClockTimer}
            shift={{
              shiftHours: shift.hours,
              onWheelShift: (deltaY, deltaMode) =>
                setShift((s) => shiftByWheel(s, deltaY, deltaMode)),
              onKeyShift: (direction) => setShift((s) => shiftByDirection(s, direction))
            }}
            onExitMini={() =>
              void window.kizami.updateSettings({ miniMode: false }).then(setSettings)
            }
          />
        ) : (
          snapshot && (
            <MiniTimerView
              snapshot={snapshot}
              language={language}
              timeDisplay={timeDisplay}
              onToggle={togglePomodoro}
              onSkip={skipPomodoro}
              onExitMini={() =>
                void window.kizami.updateSettings({ miniMode: false }).then(setSettings)
              }
            />
          )
        )}
      </div>
    )
  }

  const active: RailItem = settingsOpen ? 'settings' : clockMode ? 'clock' : 'timer'
  const selectMain = (clock: boolean): void => {
    void navigate(ROUTES.main, { replace: true })
    void window.kizami.updateSettings({ clockMode: clock }).then(setSettings)
  }

  return (
    <AppShell
      titleBar={
        <TitleBar
          language={language}
          title={t(language, `rail.${active}`)}
          showMini={!settingsOpen}
          onToggleMini={() =>
            void window.kizami.updateSettings({ miniMode: true }).then(setSettings)
          }
          onClose={() => void window.kizami.hideWindow()}
        />
      }
      rail={
        <KizamiRail
          language={language}
          active={active}
          updateAvailable={updateStatus?.available ?? false}
          onSelectTimer={() => selectMain(false)}
          onSelectClock={() => selectMain(true)}
          onOpenSettings={() =>
            void navigate(settingsOpen ? ROUTES.main : ROUTES.settings, { replace: true })
          }
        />
      }
    >
      {clockMode
        ? snapshot && (
            <ClockView
              snapshot={snapshot}
              language={language}
              sessionsPerCycle={sessionsPerCycle}
              clockFormat={clockFormat}
              secondaryTimeZone={secondaryTimeZone}
              clockTimer={clockTimer}
              onStartClockTimer={startClockTimer}
              onToggleClockTimer={toggleClockTimer}
              onResetClockTimer={resetClockTimer}
              onCancelClockTimer={cancelClockTimer}
              onDismissClockTimer={dismissClockTimer}
              shift={{
                shiftHours: shift.hours,
                onWheelShift: (deltaY, deltaMode) =>
                  setShift((s) => shiftByWheel(s, deltaY, deltaMode)),
                onKeyShift: (direction) => setShift((s) => shiftByDirection(s, direction))
              }}
            />
          )
        : snapshot && (
            <TimerView
              snapshot={snapshot}
              language={language}
              timeDisplay={timeDisplay}
              sessionsPerCycle={sessionsPerCycle}
              onToggle={togglePomodoro}
              onSkip={skipPomodoro}
            />
          )}
      {/* Settings opens over the main view, which stays mounted behind it. */}
      {settingsOpen && settings && (
        <SettingsRoute
          settings={settings}
          language={language}
          cssThemes={cssThemes}
          customCss={customCss}
          onUpdate={(patch) => void window.kizami.updateSettings(patch).then(setSettings)}
          onClose={() => void navigate(ROUTES.main, { replace: true })}
        />
      )}
    </AppShell>
  )
}
