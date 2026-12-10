// Settings: a whole number nudged by one between two bounds. kizami's own
// control (guideline 03 has no stepper criterion), built from the series
// Button so it sits with the other controls.
import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface StepperProps {
  value: number
  min: number
  max: number
  /** Shown after the value, such as "min"; empty for a bare count. */
  unit: string
  onChange: (next: number) => void
}

export function Stepper({ value, min, max, unit, onChange }: StepperProps): React.JSX.Element {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        variant="outline"
        size="icon"
        className="size-8"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        aria-label="Decrease"
      >
        <Minus />
      </Button>
      <span className="min-w-12 text-center text-sm tabular-nums text-fg">
        {value}
        {unit}
      </span>
      <Button
        variant="outline"
        size="icon"
        className="size-8"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label="Increase"
      >
        <Plus />
      </Button>
    </div>
  )
}
