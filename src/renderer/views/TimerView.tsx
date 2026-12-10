import { t } from '../../shared/i18n'
import { displaySec, formatTime } from '../../shared/timer-logic'
import {
  PROGRESS_BLOCKS,
  type Language,
  type TimeDisplayMode,
  type TimerSnapshot
} from '../../shared/types'
import { BIG_TIME, ProgressBlocks, TaskLine, VIEW_ROOT, ViewHeader } from '../components/ViewParts'
import { cn } from '../lib/utils'
import { SHORTCUT_KEYS, withShortcutHint } from '../shortcuts'

/** Start/Pause and Skip: the series' default button height (h-9). */
const BUTTON =
  'h-9 rounded-control text-sm font-medium transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg'

interface TimerViewProps {
  snapshot: TimerSnapshot
  language: Language
  timeDisplay: TimeDisplayMode
  sessionsPerCycle: number
  onToggle: () => void
  onSkip: () => void
}

const PHASE_KEY = {
  work: 'phase.work',
  shortBreak: 'phase.shortBreak',
  longBreak: 'phase.longBreak'
} as const

export function TimerView({
  snapshot,
  language,
  timeDisplay,
  sessionsPerCycle,
  onToggle,
  onSkip
}: TimerViewProps): React.JSX.Element {
  const toggleLabel = snapshot.running
    ? t(language, 'timer.pause')
    : snapshot.fresh
      ? t(language, 'timer.start')
      : t(language, 'timer.resume')

  const taskName = snapshot.taskName || t(language, 'timer.defaultTask')

  return (
    <div data-slot="timer-view" className={VIEW_ROOT}>
      <ViewHeader
        phase={t(language, PHASE_KEY[snapshot.phase])}
        session={snapshot.session}
        sessionsPerCycle={sessionsPerCycle}
      />
      <div className="timer__card my-auto flex flex-col items-center justify-center gap-5 self-stretch">
        <div data-slot="time-display" className={cn(BIG_TIME, 'text-[clamp(2.5rem,26cqi,4.5rem)]')}>
          {formatTime(displaySec(snapshot.remainingSec, snapshot.totalSec, timeDisplay))}
        </div>
        <ProgressBlocks count={PROGRESS_BLOCKS} filled={snapshot.filledBlocks} />
      </div>
      <div data-slot="view-controls" className="timer__buttons flex gap-2">
        <button
          type="button"
          className={cn(BUTTON, 'bg-primary px-6 text-primary-foreground hover:bg-primary/90')}
          data-variant="primary"
          aria-keyshortcuts={SHORTCUT_KEYS.toggle}
          title={withShortcutHint(toggleLabel, SHORTCUT_KEYS.toggle)}
          onClick={onToggle}
        >
          {toggleLabel}
        </button>
        <button
          type="button"
          className={cn(BUTTON, 'border border-border-strong px-4 text-fg hover:bg-fg/10')}
          data-variant="outline"
          aria-keyshortcuts={SHORTCUT_KEYS.skip}
          title={withShortcutHint(t(language, 'timer.skip'), SHORTCUT_KEYS.skip)}
          onClick={onSkip}
        >
          {t(language, 'timer.skip')}
        </button>
      </div>
      <TaskLine label={t(language, 'timer.taskLabel')} task={taskName} />
    </div>
  )
}
