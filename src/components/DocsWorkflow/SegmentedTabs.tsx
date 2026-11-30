import React, { useRef } from 'react'
import styles from './styles.module.css'

interface Props<T extends string> {
  label: string
  panelId: string
  options: readonly (readonly [T, string])[]
  value: T
  onChange: (value: T) => void
}

export default function SegmentedTabs<T extends string>({
  label,
  panelId,
  options,
  value,
  onChange,
}: Props<T>) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = options.length - 1
    let next: number
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = index === last ? 0 : index + 1
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        next = index === 0 ? last : index - 1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = last
        break
      default:
        return
    }
    event.preventDefault()
    const target = options[next]?.[0]
    if (target !== undefined) onChange(target)
    tabs.current[next]?.focus()
  }

  return (
    <div className={styles.segmented} role="tablist" aria-label={label}>
      {options.map(([key, text], index) => (
        <button
          key={key}
          type="button"
          role="tab"
          ref={(button) => { tabs.current[index] = button }}
          id={`${panelId}-${key}`}
          aria-controls={panelId}
          aria-selected={value === key}
          tabIndex={value === key ? 0 : -1}
          className={styles.segBtn}
          data-active={value === key}
          onKeyDown={event => handleKeyDown(event, index)}
          onClick={() => onChange(key)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}
