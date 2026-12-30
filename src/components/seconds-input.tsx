import { Input } from '@/components/ui/input'
import { useTranslations } from 'next-intl'
import { forwardRef, type ComponentPropsWithoutRef } from 'react'

const MIN = 0
const MAX = 500

interface SecondsInputProps extends Omit<
  ComponentPropsWithoutRef<'input'>,
  'value' | 'onChange' | 'type'
> {
  value: number
  onChange: (value: number) => void
}

export const SecondsInput = forwardRef<HTMLInputElement, SecondsInputProps>(
  function SecondsInput({ value, onChange, ...props }, ref) {
    const t = useTranslations('COMPONENTS.seconds-input')
    return (
      <Input
        ref={ref}
        placeholder={t('placeholder', { min: MIN, max: MAX })}
        className="w-24"
        {...props}
        type="number"
        min={MIN}
        max={MAX}
        step={1}
        value={value}
        onChange={(e) => {
          const v = Number(e.target.value)
          if (v >= MIN && v <= MAX) {
            onChange(v)
          }
        }}
      />
    )
  }
)
