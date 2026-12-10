import { useState, type ReactNode } from 'react'
import { Monitor, Moon, Sun, X, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { TimezoneSelect } from '@/components/TimezoneSelect'
import type { CssThemes } from '@/hooks/useCssThemes'
import type { CustomCss } from '@/hooks/useCustomCss'
import { useTheme, type AppearancePreference } from '@/themes/ThemeProvider'
import { t, type MessageKey } from '../../../shared/i18n'
import {
  SETTINGS_LIMITS,
  type Language,
  type Settings as SettingsData
} from '../../../shared/types'
import { AboutSection } from './AboutSection'
import { CssThemeSection } from './CssThemeSection'
import { CustomCssSection } from './CustomCssSection'
import { SettingsModal, SETTINGS_MODAL_TITLE_ID } from './SettingsModal'
import { Stepper } from './Stepper'
import { ThemeSection } from './ThemeSection'
import { UpdateSection } from './UpdateSection'

interface SettingsProps {
  settings: SettingsData
  language: Language
  cssThemes: CssThemes
  customCss: CustomCss
  onUpdate: (patch: Partial<SettingsData>) => void
  onClose: () => void
}

/** The language names, each in its own language. */
const LANGUAGES: ReadonlyArray<readonly [Language, string]> = [
  ['ja', '日本語'],
  ['en', 'English']
]

const APPEARANCE_OPTIONS: ReadonlyArray<readonly [AppearancePreference, LucideIcon, MessageKey]> = [
  ['light', Sun, 'settings.appearance.light'],
  ['dark', Moon, 'settings.appearance.dark'],
  ['system', Monitor, 'settings.appearance.system']
]

const DURATION_FIELDS: ReadonlyArray<{
  key: 'workMinutes' | 'shortBreakMinutes' | 'longBreakMinutes'
  labelKey: MessageKey
}> = [
  { key: 'workMinutes', labelKey: 'settings.workMinutes' },
  { key: 'shortBreakMinutes', labelKey: 'settings.shortBreakMinutes' },
  { key: 'longBreakMinutes', labelKey: 'settings.longBreakMinutes' }
]

const TASK_NAME_ID = 'settings-task-name'

/**
 * One settings row (guideline 03): the label on the left, the control on the
 * right. In a narrow window (280px) a control that no longer fits beside its
 * label wraps under it, kept at the right, rather than squeezing either.
 */
function Row({
  label,
  description,
  children
}: {
  label: ReactNode
  description?: ReactNode
  children: ReactNode
}): React.JSX.Element {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3">
      <div className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold text-bright-fg">{label}</span>
        {description && <span className="text-xs text-muted">{description}</span>}
      </div>
      <div className="ml-auto flex shrink-0">{children}</div>
    </section>
  )
}

/** A small heading over a group of kizami's own rows. */
function GroupHeading({ children }: { children: ReactNode }): React.JSX.Element {
  return <h3 className="pt-4 text-xs font-semibold text-muted first:pt-0">{children}</h3>
}

/** A choice among a few fixed values (guideline 03's segmented toggle). */
function Segmented<T extends string>({
  value,
  options,
  onChange
}: {
  value: T
  options: ReadonlyArray<{ value: T; label: string; icon?: LucideIcon }>
  onChange: (next: T) => void
}): React.JSX.Element {
  return (
    <div className="flex shrink-0 overflow-hidden rounded-control border border-border">
      {options.map(({ value: option, label, icon: Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={
            'flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-sm transition ' +
            (value === option
              ? 'bg-primary text-primary-foreground'
              : 'bg-bg text-muted hover:text-fg')
          }
        >
          {/* Dropped in a narrow window, where the three labels alone just fit. */}
          {Icon && <Icon className="size-4 @max-[17.5rem]:hidden" />}
          {label}
        </button>
      ))}
    </div>
  )
}

/**
 * The settings route: the series modal over the main view, which stays
 * mounted behind it. Sections in the series order (guideline 03): Language,
 * kizami's own settings, Appearance, Theme, Update, About.
 */
export function Settings({
  settings,
  language,
  cssThemes,
  customCss,
  onUpdate,
  onClose
}: SettingsProps): React.JSX.Element {
  const { preference, setPreference } = useTheme()
  const unit = t(language, 'settings.minutesUnit')

  // The task name must not be a controlled mirror of `settings`: onUpdate
  // round-trips through IPC and writes the value back asynchronously, which
  // cancels an in-flight IME composition on every keystroke. The input owns
  // its draft locally and only pushes changes outward.
  const [taskDraft, setTaskDraft] = useState(settings.taskName)

  return (
    <SettingsModal onClose={onClose}>
      <header className="flex items-center gap-3 border-b border-border bg-bg px-4 py-2.5">
        <span id={SETTINGS_MODAL_TITLE_ID} className="text-sm font-semibold text-bright-fg">
          {t(language, 'settings.title')}
        </span>
        <Button
          variant="ghost"
          size="compact"
          className="ml-auto"
          onClick={onClose}
          title={`${t(language, 'settings.close')} (Esc)`}
        >
          <X />
        </Button>
      </header>
      <ScrollArea className="min-h-0 flex-1" viewportClassName="p-4 pb-6">
        {/* A container, so the appearance icons can go in a narrow window. */}
        <div className="@container flex flex-col">
          <Row label={t(language, 'settings.language')}>
            <Select
              value={settings.language}
              onValueChange={(next) => onUpdate({ language: next as Language })}
            >
              <SelectTrigger
                className="min-w-28 shrink-0"
                aria-label={t(language, 'settings.language')}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="z-[60]">
                {LANGUAGES.map(([id, label]) => (
                  <SelectItem key={id} value={id}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>

          {/* kizami's own settings */}
          <div className="flex flex-col py-4">
            <GroupHeading>{t(language, 'settings.group.timer')}</GroupHeading>
            {DURATION_FIELDS.map((field) => (
              <Row key={field.key} label={t(language, field.labelKey)}>
                <Stepper
                  value={settings[field.key]}
                  min={SETTINGS_LIMITS[field.key].min}
                  max={SETTINGS_LIMITS[field.key].max}
                  unit={unit}
                  onChange={(next) => onUpdate({ [field.key]: next })}
                />
              </Row>
            ))}
            <Row label={t(language, 'settings.sessionsPerCycle')}>
              <Stepper
                value={settings.sessionsPerCycle}
                min={SETTINGS_LIMITS.sessionsPerCycle.min}
                max={SETTINGS_LIMITS.sessionsPerCycle.max}
                unit=""
                onChange={(next) => onUpdate({ sessionsPerCycle: next })}
              />
            </Row>
            <Row label={t(language, 'settings.autoStart')}>
              <Switch
                checked={settings.autoStart}
                onCheckedChange={(next) => onUpdate({ autoStart: next })}
                aria-label={t(language, 'settings.autoStart')}
              />
            </Row>
            <Row label={t(language, 'settings.timeDisplay')}>
              <Segmented
                value={settings.timeDisplay}
                options={[
                  { value: 'remaining', label: t(language, 'timeDisplay.remaining') },
                  { value: 'elapsed', label: t(language, 'timeDisplay.elapsed') }
                ]}
                onChange={(next) => onUpdate({ timeDisplay: next })}
              />
            </Row>
            {/* The task name is the timer's label: a full-width field under
                its label, guideline 03's exception for wide controls. */}
            <section className="flex flex-col gap-2 border-b border-border py-3">
              <label htmlFor={TASK_NAME_ID} className="text-sm font-semibold text-bright-fg">
                {t(language, 'settings.taskName')}
              </label>
              <input
                id={TASK_NAME_ID}
                type="text"
                className="h-8 w-full rounded-control border border-border-strong bg-bg px-2 text-sm text-fg outline-none placeholder:text-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring"
                value={taskDraft}
                maxLength={SETTINGS_LIMITS.taskNameMaxLength}
                placeholder={t(language, 'timer.defaultTask')}
                onChange={(event) => {
                  setTaskDraft(event.target.value)
                  onUpdate({ taskName: event.target.value })
                }}
              />
            </section>

            <GroupHeading>{t(language, 'settings.group.clock')}</GroupHeading>
            <Row label={t(language, 'settings.clockFormat')}>
              <Segmented
                value={settings.clockFormat}
                options={[
                  { value: 'hhmm', label: t(language, 'clockFormat.hhmm') },
                  { value: 'hhmmss', label: t(language, 'clockFormat.hhmmss') }
                ]}
                onChange={(next) => onUpdate({ clockFormat: next })}
              />
            </Row>
            <Row label={t(language, 'settings.secondaryTimeZone')}>
              <TimezoneSelect
                id="settings-secondary-zone"
                language={language}
                value={settings.secondaryTimeZone}
                onSelect={(zone) => onUpdate({ secondaryTimeZone: zone })}
              />
            </Row>

            <GroupHeading>{t(language, 'settings.group.tray')}</GroupHeading>
            <Row label={t(language, 'settings.trayIcon')}>
              <Segmented
                value={settings.trayIcon}
                options={[
                  { value: 'kizami', label: t(language, 'trayIcon.kizami') },
                  { value: 'tomato', label: t(language, 'trayIcon.tomato') }
                ]}
                onChange={(next) => onUpdate({ trayIcon: next })}
              />
            </Row>
            <Row label={t(language, 'settings.trayTime')}>
              <Switch
                checked={settings.trayTime}
                onCheckedChange={(next) => onUpdate({ trayTime: next })}
                aria-label={t(language, 'settings.trayTime')}
              />
            </Row>
          </div>

          <Row label={t(language, 'settings.appearance')}>
            <Segmented
              value={preference}
              options={APPEARANCE_OPTIONS.map(([value, icon, key]) => ({
                value,
                icon,
                label: t(language, key)
              }))}
              onChange={setPreference}
            />
          </Row>

          <ThemeSection language={language} cssThemes={cssThemes} />
          <CssThemeSection language={language} cssThemes={cssThemes} />
          <CustomCssSection language={language} customCss={customCss} />

          <UpdateSection language={language} />
          <AboutSection language={language} />
        </div>
      </ScrollArea>
    </SettingsModal>
  )
}
