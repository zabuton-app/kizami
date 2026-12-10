import { cn } from '../lib/utils'

/**
 * The pieces the timer and clock views share, so the two modes keep one
 * layout: the header (a phase chip and the session count), the progress
 * strip and the task line. The BEM class names are hooks for the E2E checks
 * (tools/ui-checks), not styles.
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

interface ProgressBlocksProps {
  count: number
  filled: number
}

/**
 * Thin segments, filled from the left. The strip's width is capped rather than
 * following the count, so a phase's ten blocks and a day's twelve make gauges
 * of the same size. Filled ones carry `data-filled` for the checks.
 */
export function ProgressBlocks({ count, filled }: ProgressBlocksProps): React.JSX.Element {
  return (
    <div className="timer__blocks flex w-full max-w-66 gap-1">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          data-filled={i < filled ? '' : undefined}
          className={cn(
            'timer__block h-1.5 flex-1 rounded-full',
            i < filled ? 'bg-primary' : 'bg-overlay'
          )}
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
