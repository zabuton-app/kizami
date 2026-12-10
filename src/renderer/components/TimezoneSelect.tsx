import * as SelectPrimitive from '@radix-ui/react-select'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { t, type MessageKey } from '../../shared/i18n'
import {
  isCuratedZone,
  TIMEZONE_OPTIONS,
  TIMEZONE_REGIONS,
  type SecondaryTimeZone,
  type TimezoneOption,
  type TimezoneRegion
} from '../../shared/timezones'
import type { Language } from '../../shared/types'

interface TimezoneSelectProps {
  /** The trigger's id, for the row label and the UI checks. */
  id?: string
  language: Language
  value: SecondaryTimeZone
  onSelect: (zone: SecondaryTimeZone) => void
}

/** One rendered group: a region and the catalog entries listed under it. */
export interface TimezoneGroup {
  readonly region: TimezoneRegion
  readonly options: readonly TimezoneOption[]
}

/**
 * Split the catalog into the select's groups, in `TIMEZONE_REGIONS` order.
 * Derived rather than hand-written so a city added to the catalog cannot be
 * missing from the control. Regions with no entries are dropped, because an
 * empty group renders as a heading with nothing under it.
 */
export function groupByRegion(options: readonly TimezoneOption[]): readonly TimezoneGroup[] {
  return TIMEZONE_REGIONS.map((region) => ({
    region,
    options: options.filter((option) => option.region === region)
  })).filter((group) => group.options.length > 0)
}

// The catalog is a module constant, so the grouping is computed once rather
// than on every settings render.
const GROUPS = groupByRegion(TIMEZONE_OPTIONS)

/**
 * Value of the leading "not set" item. Radix Select reserves the empty string
 * (it clears the selection), so "not set" has a value of its own that maps
 * back to `null`.
 */
const NONE_VALUE = 'none'

/**
 * The comparison-timezone control: the series Select, its items grouped by
 * region.
 *
 * The "not set" item maps to `null`, never `undefined`: a settings patch
 * reads an omitted key as "leave this alone", so `undefined` would keep the
 * previously chosen city instead of clearing it.
 */
export function TimezoneSelect({
  id,
  language,
  value,
  onSelect
}: TimezoneSelectProps): React.JSX.Element {
  return (
    <Select
      value={value ?? NONE_VALUE}
      onValueChange={(next) => onSelect(isCuratedZone(next) ? next : null)}
    >
      <SelectTrigger
        id={id}
        className="min-w-36 shrink-0"
        // The visible row label is a plain span, as on every other settings
        // row, so the control names itself here.
        aria-label={t(language, 'settings.secondaryTimeZone')}
      >
        <SelectValue />
      </SelectTrigger>
      {/* Above the settings modal, which is z-50 too. */}
      <SelectContent className="z-[60]">
        <SelectItem value={NONE_VALUE}>{t(language, 'timezone.none')}</SelectItem>
        {GROUPS.map((group) => (
          <SelectGroup key={group.region}>
            <SelectPrimitive.Label className="px-2 pb-1 pt-2 text-xs font-semibold text-muted">
              {t(language, `timezone.region.${group.region}` as MessageKey)}
            </SelectPrimitive.Label>
            {group.options.map((option) => (
              // data-zone: Radix keeps the item value off the DOM, and the UI
              // checks read the catalog out of the open list.
              <SelectItem key={option.zone} value={option.zone} data-zone={option.zone}>
                {t(language, option.labelKey)}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  )
}
