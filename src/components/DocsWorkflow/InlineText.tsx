import React from 'react'
import styles from './styles.module.css'

export default function InlineText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g)
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code key={`${index}-${part}`} className={styles.inlineCode}>
              {part.slice(1, -1)}
            </code>
          )
        }
        return <React.Fragment key={`${index}-${part}`}>{part}</React.Fragment>
      })}
    </>
  )
}
