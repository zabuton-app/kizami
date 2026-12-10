import { Maximize2 } from 'lucide-react'
import { cn } from '../lib/utils'

/**
 * The pieces the timer and clock views and the mini bar share, so they keep
 * one look: the header (a phase chip and the session count), the progress
 * strip, the task line and the icon buttons. The BEM class names are hooks
 * for the E2E checks (tools/ui-checks), not styles.
 */

/**
 * The view's root. It is a size container, so the big time can scale with the
 * panel's width (the panel narrows with the window, down to WINDOW_MIN_SCALE).
 */
export const VIEW_ROOT = 'timer @container flex flex-1 flex-col items-center gap-5 px-6 pb-5 pt-4'

/** The large time readout's shared look; each view picks its size. */
export const BIG_TIME = 'timer__time font-bold leading-none text-bright-fg tabular-nums'

interface ViewHeaderProps {
  phase: string
  session: number
  sessionsPerCycle: number
}

export function ViewHeader({
  phase,
  session,
  sessionsPerCycle
}: ViewHeaderProps): React.JSX.Element {
  return (
    <div className="timer__header flex items-center justify-between gap-2 self-stretch">
      <span className="timer__phase truncate rounded-control bg-primary/15 px-2 py-1 text-xs font-medium text-fg">
        {phase}
      </span>
      <span className="timer__session shrink-0 text-xs text-muted tabular-nums">
        {session} / {sessionsPerCycle}
      </span>
    </div>
  )
}

/**
 * The series' compact (h-7) icon buttons, shared by the timer views' controls
 * and the mini bar. The ring offset is drawn in the panel's color; the mini
 * bar, which sits on the frame color, swaps it with cn().
 */
export const ICON_BUTTON =
  'flex size-7 shrink-0 items-center justify-center rounded-control transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg'
export const ICON_PRIMARY = `${ICON_BUTTON} bg-primary text-primary-foreground hover:bg-primary/90`
export const ICON_OUTLINE = `${ICON_BUTTON} border border-border-strong text-fg hover:bg-fg/10`

/* --- The mini bar ---------------------------------------------------------- */

/**
 * The mini bar's root: one row filling the window, which is also the window's
 * drag handle (mini mode has no title bar). `group/bar` and `data-pair` let
 * the countdown readout follow the paired clock's smaller digits.
 */
export const MINI_BAR =
  'mini-bar group/bar relative flex h-full min-w-0 items-center gap-2 rounded-window border border-border bg-chrome px-3 text-fg [-webkit-app-region:drag]'

/** The mini bar's time; the paired clock overrides the size with cn(). */
export const MINI_TIME =
  'mini-bar__time shrink-0 whitespace-nowrap text-2xl font-bold leading-none text-bright-fg tabular-nums'

/**
 * Opts an element out of the mini bar's drag region: a dragged region
 * swallows clicks and wheel events before they reach the DOM.
 */
export const NO_DRAG = '[-webkit-app-region:no-drag]'

/**
 * For anything focusable on the mini bar: out of the drag region, and the
 * focus ring offset in the bar's frame color rather than the panel's. Merge
 * with cn() so it replaces ICON_BUTTON's offset color.
 */
export const ON_BAR = `ring-offset-chrome ${NO_DRAG}`

/** The mini bar's way back to the normal window, a ghost button like the title bar's. */
export function ExpandButton({
  label,
  onClick
}: {
  label: string
  onClick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      className={cn(
        'mini-bar__icon-btn',
        ICON_BUTTON,
        'text-muted hover:bg-fg/10 hover:text-fg',
        ON_BAR
      )}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <Maximize2 className="size-4" aria-hidden="true" />
    </button>
  )
}

const BLOCK_CLASSES = {
  // The strip's width is capped rather than following the count, so a
  // phase's ten blocks and a day's twelve make gauges of the same size.
  window: {
    strip: 'timer__blocks flex w-full max-w-66 gap-1',
    block: 'timer__block h-1.5 flex-1',
    empty: 'bg-overlay'
  },
  // The bar's only flexible part: it takes the width the fixed controls leave
  // and is what gives way, so the buttons never get pushed out of the window.
  // Each block is capped instead, as the leftover width varies with the mode.
  // The gaps are halved: the paired hh:mm:ss clock beside the presets leaves
  // the clock bar only a few pixels per block (tools/ui-checks/mini-bar-width).
  mini: {
    strip: 'mini-bar__blocks flex min-w-0 flex-1 gap-0.5 overflow-hidden',
    block: 'mini-bar__block h-1.5 min-w-0 max-w-5 flex-1 basis-0',
    // The bar sits on the frame color, which bg-overlay all but matches.
    empty: 'bg-fg/15'
  }
} as const

interface ProgressBlocksProps {
  count: number
  filled: number
  variant?: keyof typeof BLOCK_CLASSES
}

/**
 * Thin segments, filled from the left. Filled ones carry `data-filled` for
 * the checks.
 */
export function ProgressBlocks({
  count,
  filled,
  variant = 'window'
}: ProgressBlocksProps): React.JSX.Element {
  const classes = BLOCK_CLASSES[variant]
  return (
    <div data-slot="progress-blocks" className={classes.strip}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          data-filled={i < filled ? '' : undefined}
          className={cn(classes.block, 'rounded-full', i < filled ? 'bg-primary' : classes.empty)}
        />
      ))}
    </div>
  )
}

export function TaskLine({ label, task }: { label: string; task: string }): React.JSX.Element {
  return (
    <div className="timer__task max-w-full truncate text-xs text-muted">
      {label}: {task}
    </div>
  )
}
