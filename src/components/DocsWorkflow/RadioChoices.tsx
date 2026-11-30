import React, { useId } from 'react'
import styles from './styles.module.css'

type LayoutMode = 'pills' | 'segmented' | 'stack'

interface Props<T extends string> {
  label: string
  options: readonly (readonly [T, string])[]
  value: T
  onChange: (value: T) => void
  segmented?: boolean
  layout?: LayoutMode
}

export default function RadioChoices<T extends string>({
  label,
  options,
  value,
  onChange,
  segmented = false,
  layout,
}: Props<T>) {
  const name = useId()
  const mode: LayoutMode = layout ?? (segmented ? 'segmented' : 'pills')
  const groupClass = mode === 'segmented'
    ? styles.segmented
    : mode === 'stack'
      ? styles.stackChoices
      : styles.pillRow
  const itemClass = mode === 'segmented'
    ? styles.segBtn
    : mode === 'stack'
      ? `${styles.pill} ${styles.stackOption}`
      : styles.pill

  return (
    <div role="radiogroup" aria-label={label} className={groupClass}>
      {options.map(([key, text]) => (
        <label key={key} className={itemClass} data-active={value === key}>
          <input
            className={styles.choiceInput}
            type="radio"
            name={name}
            value={key}
            checked={value === key}
            onChange={() => onChange(key)}
          />
          {text}
        </label>
      ))}
    </div>
  )
}
