import { Check, Pause, Play, RotateCcw, X } from 'lucide-react'
import {
  CLOCK_TIMER_PRESETS,
  clockTimerReadoutLabel,
  clockTimerStatusOf,
  formatClockTimerTime,
  isClockTimerCounting,
  type ClockTimerPresetId,
  type ClockTimerSnapshot
} from '../../shared/clock-timer'
import { t } from '../../shared/i18n'
import type { Language } from '../../shared/types'
import { cn } from '../lib/utils'
import { SHORTCUT_KEYS, withShortcutHint } from '../shortcuts'
import { ICON_OUTLINE, ICON_PRIMARY, ON_BAR } from './ViewParts'

/**
 * Clock mode's countdown controls, shared by the normal window and the mini
 * bar so both offer the same actions with the same names. The variant picks
 * the Tailwind classes (each sized for where it sits) and, for the presets,
 * whether the full label is available at all.
 */
type Variant = 'window' | 'mini'

// The BEM names are hooks for the checks and carry no rules of their own.
const PRESET =
  'h-7 min-w-7 rounded-control border border-border-strong px-1.5 text-xs text-fg transition hover:bg-fg/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary'

const CLASSES = {
  window: {
    // `relative` is the containing block for the empty done span below.
    controls: 'ctimer__controls relative flex items-center justify-center gap-1.5',
    controlsIdle: 'ctimer__controls ctimer__controls--idle contents',
    readout:
      'ctimer__readout mr-1 min-w-18 shrink-0 text-center text-xl font-bold leading-none text-bright-fg tabular-nums',
    readoutPaused: 'ctimer__readout--paused text-muted',
    toggle: `ctimer__icon ctimer__icon--primary ${ICON_PRIMARY}`,
    icon: `ctimer__icon ${ICON_OUTLINE}`,
    // Empty, it stays mounted as a live region but out of flow, so it adds
    // neither height nor a gap to the row.
    done: 'ctimer__done text-sm font-bold leading-none text-bright-fg empty:absolute',
    dismiss: `ctimer__icon ctimer__icon--primary ${ICON_PRIMARY}`,
    presets: 'ctimer__presets flex flex-wrap justify-center gap-1',
    preset: PRESET
  },
  mini: {
    // Neither the controls nor the presets may shrink: the day-progress
    // blocks are the part of the bar that gives way.
    controls: 'mini-bar__controls relative flex shrink-0 items-center gap-1',
    controlsIdle: 'mini-bar__controls mini-bar__controls--idle contents',
    // Drawn like the clock's own digits beside it, so the two read as one row
    // of times; beside the paired clock it follows that clock's smaller size
    // (the bar carries data-pair then).
    readout:
      'mini-bar__readout shrink-0 whitespace-nowrap text-2xl font-bold leading-none text-bright-fg tabular-nums group-data-pair/bar:text-lg',
    readoutPaused: 'mini-bar__readout--paused text-muted',
    toggle: cn('mini-bar__toggle mini-bar__toggle--small', ICON_PRIMARY, ON_BAR),
    icon: cn('mini-bar__icon-btn', ICON_OUTLINE, ON_BAR),
    // Empty, out of flow: it neither takes width from the blocks nor adds a gap.
    done: 'mini-bar__ctimer mini-bar__ctimer--done shrink-0 whitespace-nowrap text-sm font-bold leading-none text-bright-fg empty:absolute',
    dismiss: cn('mini-bar__toggle mini-bar__toggle--small', ICON_PRIMARY, ON_BAR),
    presets: 'mini-bar__presets flex shrink-0 items-center gap-0.5',
    preset: cn('mini-bar__icon-btn mini-bar__preset', PRESET, 'tabular-nums', ON_BAR)
  }
} as const

interface ClockTimerControlsProps {
  variant: Variant
  clockTimer: ClockTimerSnapshot | null
  language: Language
  onToggle: () => void
  onReset: () => void
  onCancel: () => void
  onDismiss: () => void
}

/**
 * The running timer's row: remaining time, pause/resume, reset and cancel —
 * or, once it has finished, the done badge and its acknowledgement.
 */
export function ClockTimerControls({
  variant,
  clockTimer,
  language,
  onToggle,
  onReset,
  onCancel,
  onDismiss
}: ClockTimerControlsProps): React.JSX.Element {
  const classes = CLASSES[variant]
  const status = clockTimerStatusOf(clockTimer)
  const toggleLabel = withShortcutHint(
    t(language, status === 'paused' ? 'clockTimer.resume' : 'clockTimer.pause'),
    SHORTCUT_KEYS.toggle
  )
  const resetLabel = withShortcutHint(t(language, 'clockTimer.reset'), SHORTCUT_KEYS.reset)
  const cancelLabel = t(language, 'clockTimer.cancel')
  const dismissLabel = t(language, 'clockTimer.dismiss')

  return (
    // Idle, the row holds only the empty live region and `contents` dissolves
    // the row itself, so it adds no height or gap to the layout around it.
    <div className={status === 'idle' ? classes.controlsIdle : classes.controls}>
      {isClockTimerCounting(status) && clockTimer !== null && (
        <>
          {/* role="img" so the label is legal and exposed (a bare span is
              generic and may not be named); not a live region — it changes
              every second, and announcing that would talk over everything.
              Paused, it is dimmed and says so in its name. */}
          <span
            className={cn(classes.readout, status === 'paused' && classes.readoutPaused)}
            role="img"
            aria-label={clockTimerReadoutLabel(
              clockTimer,
              t(language, 'clockTimer.remainingLabel'),
              t(language, 'clockTimer.paused')
            )}
          >
            {formatClockTimerTime(clockTimer.remainingSec)}
          </span>
          <button
            type="button"
            className={classes.toggle}
            data-variant="primary"
            aria-label={toggleLabel}
            aria-keyshortcuts={SHORTCUT_KEYS.toggle}
            title={toggleLabel}
            onClick={onToggle}
          >
            {status === 'paused' ? <ICONS.play /> : <ICONS.pause />}
          </button>
          <button
            type="button"
            className={classes.icon}
            data-variant="outline"
            aria-label={resetLabel}
            aria-keyshortcuts={SHORTCUT_KEYS.reset}
            title={resetLabel}
            onClick={onReset}
          >
            <ICONS.reset />
          </button>
          <button
            type="button"
            className={classes.icon}
            data-variant="outline"
            aria-label={cancelLabel}
            title={cancelLabel}
            onClick={onCancel}
          >
            <ICONS.cancel />
          </button>
        </>
      )}
      {/* Always in the document: a live region only announces changes to a
          region that already existed, so the span stays mounted and only its
          text appears on completion — which is once, and exactly what a
          screen-reader user needs in place of glancing at the window. Empty
          it is taken out of flow (`empty:absolute`). */}
      <span className={classes.done} role="status">
        {status === 'completed' ? t(language, 'clockTimer.done') : ''}
      </span>
      {status === 'completed' && (
        <button
          type="button"
          className={classes.dismiss}
          data-variant="primary"
          aria-label={dismissLabel}
          title={dismissLabel}
          onClick={onDismiss}
        >
          <ICONS.check />
        </button>
      )}
    </div>
  )
}

interface ClockTimerPresetsProps {
  variant: Variant
  language: Language
  onStart: (preset: ClockTimerPresetId) => void
}

/**
 * The preset buttons. Picking one while a timer exists simply replaces it —
 * the main process swaps the countdown atomically. The mini bar (and a narrow
 * window) has room only for the bare minute counts, so there the full label
 * lives on in the accessible name.
 */
export function ClockTimerPresets({
  variant,
  language,
  onStart
}: ClockTimerPresetsProps): React.JSX.Element {
  const classes = CLASSES[variant]
  return (
    <div className={classes.presets} role="group" aria-label={t(language, 'clockTimer.startLabel')}>
      {CLOCK_TIMER_PRESETS.map((preset) => {
        const label = t(language, `clockTimer.preset.${preset.id}`)
        return (
          <button
            key={preset.id}
            type="button"
            className={classes.preset}
            data-variant="outline"
            aria-label={label}
            title={label}
            onClick={() => onStart(preset.id)}
          >
            {variant === 'mini' ? (
              preset.minutes
            ) : (
              // Both forms are rendered and a container query shows one: a
              // narrow panel drops to the bare count so the row stays on one
              // line (.ctimer is the container).
              <>
                <span className="ctimer__preset-label hidden @[17rem]:inline">{label}</span>
                <span className="ctimer__preset-count @[17rem]:hidden" aria-hidden="true">
                  {preset.minutes}
                </span>
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}

const lucideIcon = (Icon: typeof Play) =>
  function LucideIcon(): React.JSX.Element {
    return <Icon className="size-4" aria-hidden="true" />
  }

const ICONS = {
  play: lucideIcon(Play),
  pause: lucideIcon(Pause),
  reset: lucideIcon(RotateCcw),
  cancel: lucideIcon(X),
  check: lucideIcon(Check)
}
