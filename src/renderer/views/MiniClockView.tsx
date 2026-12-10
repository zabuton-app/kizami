import { useEffect, useState } from 'react'
import {
  buildClockRows,
  DAY_BLOCKS,
  DAY_MS,
  formatClockDate,
  formatShiftLabel,
  msIntoDay,
  WEEKDAY_KEYS
} from '../../shared/clock'
import {
  clockTimerStatusOf,
  type ClockTimerPresetId,
  type ClockTimerSnapshot
} from '../../shared/clock-timer'
import { t } from '../../shared/i18n'
import { filledBlocks } from '../../shared/timer-logic'
import { TIMEZONE_OPTIONS, type SecondaryTimeZone } from '../../shared/timezones'
import { type ClockFormat, type Language } from '../../shared/types'
import type { ClockShiftProps } from '../App'
import { ClockTimerControls, ClockTimerPresets } from '../components/ClockTimerControls'
import { ExpandButton, MINI_BAR, MINI_TIME, NO_DRAG, ProgressBlocks } from '../components/ViewParts'
import { cn } from '../lib/utils'

interface MiniClockViewProps {
  clockFormat: ClockFormat
  language: Language
  secondaryTimeZone: SecondaryTimeZone
  clockTimer: ClockTimerSnapshot | null
  shift: ClockShiftProps
  onStartClockTimer: (preset: ClockTimerPresetId) => void
  onToggleClockTimer: () => void
  onResetClockTimer: () => void
  onCancelClockTimer: () => void
  onDismissClockTimer: () => void
  onExitMini: () => void
}

/**
 * Clock mode's mini bar: the clock rows, the day-progress blocks, the
 * countdown timer's presets or controls, the date and the expand button.
 * Escape-to-expand is handled by App and dragging by the bar itself, same as
 * the timer bar.
 *
 * The bar is WINDOW_MINI_CLOCK_SIZE (wider than the timer bar, to fit the
 * countdown controls) and only 58px tall, so a second zone has no room beside
 * the first.
 * Each row is drawn as a stacked cell instead — a small label line above the
 * time — which costs width only up to the wider of a zone's own label and its
 * own time, and gives the shift amount somewhere to live without adding an
 * element of its own (2.6, 4.4).
 */
export function MiniClockView({
  clockFormat,
  language,
  secondaryTimeZone,
  clockTimer,
  shift,
  onStartClockTimer,
  onToggleClockTimer,
  onResetClockTimer,
  onCancelClockTimer,
  onDismissClockTimer,
  onExitMini
}: MiniClockViewProps): React.JSX.Element {
  // The *real* current time, and the only instant this view holds. The date
  // and the day-progress blocks below must keep using it (6.1, 6.2); the
  // shifted instant the rows are drawn from exists only inside
  // `buildClockRows`, so the two can never be mixed up.
  const [realNow, setRealNow] = useState(() => new Date())

  // Same wall-clock derivation as ClockView: every tick reads the clock anew,
  // so the bar is right immediately after sleep or renderer throttling.
  useEffect(() => {
    const sync = (): void => setRealNow(new Date())
    const id = window.setInterval(sync, 1000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  // Same lookup as ClockView: the row builder takes label text rather than
  // resolving messages itself, and a zone missing from the catalog (a
  // downgrade after an entry was removed) drops the comparison cell rather
  // than rendering an unnamed one.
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

  // The clock area's accessible name: every cell's place and time, plus the
  // shift amount when there is one (7.2). A name rather than a live region on
  // purpose — the time changes every second, and announcing that would make
  // the bar unusable with a screen reader.
  const clockLabel = rows
    .map((row) => (row.label === null ? row.time : `${row.label} ${row.time}`))
    .concat(shiftLabel === '' ? [] : [shiftLabel])
    .join(', ')

  // How much of the 24-hour day has passed. Always the real day, never the
  // shifted one (6.1).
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

  const pair = rows.length > 1
  const shifted = shift.shiftHours !== 0

  const expandLabel = t(language, 'titlebar.expand')

  return (
    <div data-slot="mini-bar" className={MINI_BAR} data-pair={pair ? '' : undefined}>
      {/* The clock area is the shift surface: focusable so the keyboard reaches
          it (7.1), and grouped so its cells are announced as one thing (7.2).
          It also opts out of the bar's drag region, or the compositor would
          swallow the wheel events before they reached the DOM (3.6); the rest
          of the bar stays draggable so the window can still be moved.

          Paired, it reserves the label line's height (text-2xs at leading-none,
          11px) as bottom margin: the bar centres the cell, a label stacked on a
          time, which would leave the times half a label below the gauge; a
          centred item splits its margins, so the times land on the gauge's line
          while the label overhangs above. Alone, the label line is empty and
          generates no box, so there is nothing to correct.

          Shifted cells read as "not now" before the amount is read at all
          (4.2, 4.4): the tint grows past the cells as a ring (a spread shadow)
          with the dashed edge just outside it, so neither takes any space and
          nothing moves when the shift starts. */}
      <div
        data-slot="time-display"
        className={cn(
          'mini-bar__clock flex shrink-0 items-end gap-2 rounded-item outline-offset-4 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-primary',
          NO_DRAG,
          pair && 'mini-bar__clock--pair mb-2.75',
          shifted &&
            'mini-bar__clock--shifted bg-primary/15 outline-1 outline-dashed outline-primary ring-4 ring-primary/15'
        )}
        role="group"
        tabIndex={0}
        aria-label={clockLabel}
        onWheel={(event) => {
          // Ctrl+wheel is the app's UI zoom gesture (popup-window.ts), and a
          // trackpad pinch reaches the DOM the same way. Without this guard,
          // zooming over the bar would also spin the clock.
          if (event.ctrlKey) return
          shift.onWheelShift(event.deltaY, event.deltaMode)
        }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
          // Stop the arrow keys from also scrolling the window behind them.
          // Only these two are consumed, so App's Escape binding — which skips
          // an already-handled event — still leaves the bar.
          event.preventDefault()
          shift.onKeyShift(event.key === 'ArrowUp' ? 1 : -1)
        }}
      >
        {rows.map((row) => (
          <div key={row.key} className="mini-bar__cell flex flex-col items-center">
            <span className="mini-bar__cell-label whitespace-nowrap text-2xs font-medium leading-none text-muted">
              {row.label}
              {/* The only live region in the bar: it changes once per input
                  rather than once per second, so announcing it costs nothing,
                  while announcing the clock itself would talk over everything.
                  It is rendered even when empty — a live region has to be in
                  the document before the change for assistive technology to
                  observe it — and an empty one drops its margin, leaving an
                  inline that generates no line box, so the label line
                  collapses and the unset-zone bar does not move (4.3). */}
              {row.key === 'home' && (
                <span
                  className="mini-bar__shift ml-1 font-semibold text-primary tabular-nums empty:ml-0"
                  aria-live="polite"
                >
                  {shiftLabel}
                </span>
              )}
            </span>
            <span className={cn(MINI_TIME, pair && 'text-lg')}>{row.time}</span>
          </div>
        ))}
      </div>
      <ProgressBlocks variant="mini" count={DAY_BLOCKS} filled={dayBlocks} />
      {/* The clock-mode timer, operable from the bar as well: the presets
          while none exists, then in their place the readout and its
          controls. Swapping rather than showing both keeps the bar to one
          line; the controls stay mounted so their completion live region
          exists before the change it announces. */}
      {clockTimerStatusOf(clockTimer) === 'idle' && (
        <ClockTimerPresets variant="mini" language={language} onStart={onStartClockTimer} />
      )}
      <ClockTimerControls
        variant="mini"
        clockTimer={clockTimer}
        language={language}
        onToggle={onToggleClockTimer}
        onReset={onResetClockTimer}
        onCancel={onCancelClockTimer}
        onDismiss={onDismissClockTimer}
      />
      <span className="mini-bar__date shrink-0 whitespace-nowrap text-xs font-medium text-muted">
        {formatClockDate(
          realNow.getMonth() + 1,
          realNow.getDate(),
          t(language, WEEKDAY_KEYS[realNow.getDay()]),
          language
        )}
      </span>
      <ExpandButton label={expandLabel} onClick={onExitMini} />
    </div>
  )
}
