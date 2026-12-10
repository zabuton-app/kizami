import { Fragment, useEffect, useState } from 'react'
import { buildClockRows, DAY_BLOCKS, DAY_MS, formatShiftLabel, msIntoDay } from '../../shared/clock'
import type { ClockTimerPresetId, ClockTimerSnapshot } from '../../shared/clock-timer'
import { t } from '../../shared/i18n'
import { filledBlocks } from '../../shared/timer-logic'
import { TIMEZONE_OPTIONS, type SecondaryTimeZone } from '../../shared/timezones'
import { type ClockFormat, type Language, type TimerSnapshot } from '../../shared/types'
import type { ClockShiftProps } from '../App'
import { ClockTimerControls, ClockTimerPresets } from '../components/ClockTimerControls'
import { BIG_TIME, ProgressBlocks, TaskLine, VIEW_ROOT, ViewHeader } from '../components/ViewParts'
import { cn } from '../lib/utils'

/**
 * The time's size by what it has to fit: the timer view's size for one
 * `hh:mm` row, smaller for the seconds, and smaller again when two rows share
 * the width with their labels and offsets. All scale with the panel width
 * (cqi of the view), so nothing overflows at the minimum window width.
 */
const TIME_SIZE = {
  single: {
    hhmm: 'text-[clamp(2.5rem,26cqi,4.5rem)]',
    hhmmss: 'text-[clamp(1.75rem,19cqi,3.5rem)]'
  },
  pair: {
    hhmm: 'text-[clamp(1.25rem,13cqi,2.5rem)]',
    hhmmss: 'text-[clamp(1rem,11cqi,2rem)]'
  }
} as const

interface ClockViewProps {
  snapshot: TimerSnapshot
  language: Language
  sessionsPerCycle: number
  clockFormat: ClockFormat
  secondaryTimeZone: SecondaryTimeZone
  clockTimer: ClockTimerSnapshot | null
  shift: ClockShiftProps
  onStartClockTimer: (preset: ClockTimerPresetId) => void
  onToggleClockTimer: () => void
  onResetClockTimer: () => void
  onCancelClockTimer: () => void
  onDismissClockTimer: () => void
}

/**
 * Clock mode's normal-window view. It mirrors the timer view's layout — the
 * header, card, controls and task line all stay in place —
 * while the card shows the time of day and how much of the 24-hour day has
 * passed. Where the timer view has start/skip, clock mode offers its own
 * countdown timer: preset buttons, and a remaining readout with a cancel
 * while one runs. The pomodoro timer keeps running untouched in the main
 * process; the snapshot is only read for the labels the timer view would
 * show.
 */
export function ClockView({
  snapshot,
  language,
  sessionsPerCycle,
  clockFormat,
  secondaryTimeZone,
  clockTimer,
  shift,
  onStartClockTimer,
  onToggleClockTimer,
  onResetClockTimer,
  onCancelClockTimer,
  onDismissClockTimer
}: ClockViewProps): React.JSX.Element {
  // Deliberately named for what it is: the *real* current time. It is the only
  // instant this view holds, and the day-progress blocks below must keep using
  // it (6.1, 6.3). The shifted instant the rows are drawn from is never a
  // variable here — it exists only inside `buildClockRows`, which derives it
  // from `realNow` on every render, so the two can never be mixed up.
  const [realNow, setRealNow] = useState(() => new Date())

  // Re-derive from the wall clock on every tick instead of accumulating
  // intervals, so a throttled or suspended renderer is correct again on its
  // first tick after waking. visibilitychange closes the gap where the
  // window becomes visible before the throttled interval fires.
  useEffect(() => {
    const sync = (): void => setRealNow(new Date())
    const id = window.setInterval(sync, 1000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  // A city's label lives in the catalog and follows the interface language, so
  // it is resolved here and handed to the pure row builder as text — the same
  // convention `formatClockDate`'s weekday label follows. A zone that is not
  // in the catalog (a downgrade after an entry was removed) simply drops the
  // comparison row rather than rendering an unnamed one.
  const secondaryOption =
    secondaryTimeZone === null
      ? undefined
      : TIMEZONE_OPTIONS.find((option) => option.zone === secondaryTimeZone)

  const rows = buildClockRows({
    now: realNow,
    shiftHours: shift.shiftHours,
    format: clockFormat,
    homeLabel: t(language, 'clock.home'),
    secondary:
      secondaryOption === undefined
        ? null
        : { zone: secondaryOption.zone, label: t(language, secondaryOption.labelKey) }
  })

  // Empty while the clock is live, which is what removes both indications at
  // zero shift (4.3).
  const shiftLabel = formatShiftLabel(shift.shiftHours, t(language, 'clock.hourUnit'))

  // The card's accessible name: every row's place and time, plus the shift
  // amount when there is one (7.2). It is a name rather than a live region on
  // purpose — the time changes every second, and announcing that would make
  // the view unusable with a screen reader.
  const clockLabel = rows
    .map((row) => {
      if (row.label === null) {
        return row.time
      }
      // The offset is part of what the row says, so it belongs in the name a
      // screen reader reads rather than being visual-only.
      return row.offset === null
        ? `${row.label} ${row.time}`
        : `${row.label} ${row.time} ${row.offset}`
    })
    .concat(shiftLabel === '' ? [] : [shiftLabel])
    .join(', ')

  // How much of the 24-hour day has passed, in a twelve-block strip so a block
  // is exactly two hours (empty at midnight, half full at noon). Always the
  // real day, never the shifted one (6.1).
  const dayBlocks = filledBlocks(
    DAY_MS -
      msIntoDay(
        realNow.getHours(),
        realNow.getMinutes(),
        realNow.getSeconds(),
        realNow.getMilliseconds()
      ),
    DAY_MS,
    DAY_BLOCKS
  )

  const taskName = snapshot.taskName || t(language, 'timer.defaultTask')

  const pair = rows.length > 1
  const shifted = shift.shiftHours !== 0

  return (
    <div data-slot="clock-view" className={VIEW_ROOT}>
      <ViewHeader
        phase={t(language, 'clock.mode')}
        session={snapshot.session}
        sessionsPerCycle={sessionsPerCycle}
      />
      {/* The card is the shift surface: focusable so the keyboard reaches it
          (7.1), and grouped so its rows are announced as one thing (7.2).
          The top padding is the shift badge's line, so showing it never moves
          the clock. The auto margins center it in the free height. */}
      <div
        className="timer__card timer__card--clock relative my-auto flex flex-col items-center justify-center gap-5 self-stretch rounded-card pb-3 pt-6 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
        role="group"
        tabIndex={0}
        aria-label={clockLabel}
        onWheel={(event) => {
          // Ctrl+wheel is the app's UI zoom gesture (popup-window.ts), and a
          // trackpad pinch reaches the DOM the same way. Verified against the
          // built app: without this guard, zooming over the card also spun the
          // clock three hours.
          if (event.ctrlKey) return
          shift.onWheelShift(event.deltaY, event.deltaMode)
        }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
          // Stop the arrow keys from also scrolling the window behind them.
          event.preventDefault()
          shift.onKeyShift(event.key === 'ArrowUp' ? 1 : -1)
        }}
      >
        {/* The only live region in the view: the badge changes once per input
            rather than once per second, so announcing it costs nothing, while
            announcing the clock itself would talk over everything. It is
            rendered even when empty — a live region has to be in the document
            before the change for assistive technology to observe it — so the
            empty badge only drops its padding and fill (4.3). */}
        <span
          className="timer__shift absolute right-1 top-1 rounded-item bg-primary/15 px-1.5 py-0.5 text-2xs font-medium text-fg tabular-nums empty:bg-transparent empty:p-0"
          aria-live="polite"
        >
          {shiftLabel}
        </span>
        {/* Shifted rows read as "not now" before the badge is read at all
            (4.2). The padding is there in both states, so the tint and the
            dashed edge appear without moving the rows. The time-display slot
            sits on the rows rather than on each time, so it is one element
            whether or not a comparison zone is shown. */}
        <div
          data-slot="time-display"
          className={cn(
            'timer__rows max-w-full rounded-card px-3 py-2',
            pair
              ? 'timer__rows--pair grid grid-cols-[minmax(0,auto)_auto_auto] items-baseline justify-center gap-x-2 gap-y-1'
              : 'flex flex-col items-center',
            shifted && 'timer__rows--shifted bg-primary/15 outline-1 outline-dashed outline-primary'
          )}
        >
          {rows.map((row) => (
            // Fragments rather than a wrapper element: the two-row layout is a
            // grid over the labels and the times, so the cells have to be
            // direct children for the times to line up.
            <Fragment key={row.key}>
              {row.label !== null && (
                <span className="timer__row-label truncate text-right text-xs text-muted">
                  {row.label}
                </span>
              )}
              <div className={cn(BIG_TIME, TIME_SIZE[pair ? 'pair' : 'single'][clockFormat])}>
                {row.time}
              </div>
              {/* Rendered on both rows so the grid stays rectangular and the
                  times keep lining up; the home row is the datum, so its cell
                  is empty rather than reading "0:00" against itself. */}
              {row.label !== null && (
                <span className="timer__row-offset whitespace-nowrap text-xs text-muted tabular-nums">
                  {row.offset ?? ''}
                </span>
              )}
            </Fragment>
          ))}
        </div>
        <ProgressBlocks count={DAY_BLOCKS} filled={dayBlocks} />
      </div>
      {/* Presets on the first row, and below them — only once a timer
          exists — its readout and controls. The height floor
          (WINDOW_MIN_CONTENT_HEIGHT) is measured with both rows showing, so
          the task line stays on screen at the minimum window height. */}
      <div
        data-slot="view-controls"
        className="ctimer @container flex flex-col items-center gap-2 self-stretch"
      >
        <ClockTimerPresets variant="window" language={language} onStart={onStartClockTimer} />
        <ClockTimerControls
          variant="window"
          clockTimer={clockTimer}
          language={language}
          onToggle={onToggleClockTimer}
          onReset={onResetClockTimer}
          onCancel={onCancelClockTimer}
          onDismiss={onDismissClockTimer}
        />
      </div>
      <TaskLine label={t(language, 'timer.taskLabel')} task={taskName} />
    </div>
  )
}
