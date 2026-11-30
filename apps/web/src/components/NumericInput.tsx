import { decimalOnly, digitsOnly } from '../lib/validation'

type Props = {
  value: string
  onChange: (value: string) => void
  mode?: 'int' | 'decimal' | 'phone'
  maxLength?: number
  min?: number
  required?: boolean
  placeholder?: string
  disabled?: boolean
}

/** Blocks letters; phone/int/decimal only. */
export default function NumericInput({
  value,
  onChange,
  mode = 'decimal',
  maxLength,
  min,
  required,
  placeholder,
  disabled
}: Props) {
  return (
    <input
      type="text"
      inputMode={mode === 'decimal' ? 'decimal' : 'numeric'}
      pattern={mode === 'decimal' ? '[0-9]*[.]?[0-9]*' : '[0-9]*'}
      value={value}
      required={required}
      placeholder={placeholder}
      disabled={disabled}
      min={min}
      onChange={(e) => {
        const raw = e.target.value
        if (mode === 'phone' || mode === 'int') onChange(digitsOnly(raw, maxLength ?? (mode === 'phone' ? 10 : undefined)))
        else onChange(decimalOnly(raw))
      }}
      onKeyDown={(e) => {
        if (['e', 'E', '+', '-', ','].includes(e.key)) e.preventDefault()
      }}
    />
  )
}
