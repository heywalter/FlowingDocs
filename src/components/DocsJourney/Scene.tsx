import React, { useEffect, useRef, useState } from 'react'
import type { Locale } from './model'
import styles from './styles.module.css'

type Props = { running: boolean, reduced: boolean, locale: Locale }

interface StreamPaths {
  p1: string
  p2: string
  p3: string
  p4: string
  p5: string
  p6: string
}

const EMPTY_PATHS: StreamPaths = { p1: '', p2: '', p3: '', p4: '', p5: '', p6: '' }

/**
 * Vector pipeline connection streams aligned to the real DOM edges of
 * Source -> Engine -> Browser cards so connectors never overlap card content.
 */
export default function Scene({ running, reduced }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [paths, setPaths] = useState<StreamPaths>(EMPTY_PATHS)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const updatePaths = () => {
      const parent = container.parentElement
      if (!parent) return

      const sourceEl = parent.querySelector<HTMLElement>('[data-pipeline-node="source"]')
      const engineEl = parent.querySelector<HTMLElement>('[data-pipeline-node="engine"]')
      const resultEl = parent.querySelector<HTMLElement>('[data-pipeline-node="result"]')
      if (!sourceEl || !engineEl || !resultEl) {
        setPaths(EMPTY_PATHS)
        return
      }

      const parentRect = parent.getBoundingClientRect()
      const srcRect = sourceEl.getBoundingClientRect()
      const engRect = engineEl.getBoundingClientRect()
      const resRect = resultEl.getBoundingClientRect()

      const col1Right = srcRect.right - parentRect.left
      const col2Left = engRect.left - parentRect.left
      const col2Right = engRect.right - parentRect.left
      const col3Left = resRect.left - parentRect.left

      // Hide horizontal connectors whenever responsive/container queries wrap the 3 cards.
      const gap1 = col2Left - col1Right
      const gap2 = col3Left - col2Right
      const sameRow = Math.abs(srcRect.top - engRect.top) < 24 && Math.abs(engRect.top - resRect.top) < 24
      if (!sameRow || gap1 < 12 || gap2 < 12) {
        setPaths(EMPTY_PATHS)
        return
      }

      const cardTop = srcRect.top - parentRect.top
      const cardHeight = srcRect.height

      const y1 = cardTop + cardHeight * 0.28
      const y2 = cardTop + cardHeight * 0.48
      const y3 = cardTop + cardHeight * 0.68

      const engTop = engRect.top - parentRect.top
      const engHeight = engRect.height
      const engineMidY = engTop + engHeight * 0.48

      const c1 = Math.max(8, gap1 * 0.48)
      const p1 = `M ${col1Right} ${y1} C ${col1Right + c1} ${y1}, ${col2Left - c1} ${engineMidY - 18}, ${col2Left} ${engineMidY - 18}`
      const p2 = `M ${col1Right} ${y2} C ${col1Right + c1} ${y2}, ${col2Left - c1} ${engineMidY}, ${col2Left} ${engineMidY}`
      const p3 = `M ${col1Right} ${y3} C ${col1Right + c1} ${y3}, ${col2Left - c1} ${engineMidY + 18}, ${col2Left} ${engineMidY + 18}`

      const resTop = resRect.top - parentRect.top
      const resHeight = resRect.height
      const targetY1 = resTop + resHeight * 0.30
      const targetY2 = resTop + resHeight * 0.48
      const targetY3 = resTop + resHeight * 0.66

      const c2 = Math.max(8, gap2 * 0.48)
      const p4 = `M ${col2Right} ${engineMidY - 14} C ${col2Right + c2} ${engineMidY - 14}, ${col3Left - c2} ${targetY1}, ${col3Left} ${targetY1}`
      const p5 = `M ${col2Right} ${engineMidY} C ${col2Right + c2} ${engineMidY}, ${col3Left - c2} ${targetY2}, ${col3Left} ${targetY2}`
      const p6 = `M ${col2Right} ${engineMidY + 14} C ${col2Right + c2} ${engineMidY + 14}, ${col3Left - c2} ${targetY3}, ${col3Left} ${targetY3}`

      setPaths({ p1, p2, p3, p4, p5, p6 })
    }

    updatePaths()
    const ro = new ResizeObserver(updatePaths)
    ro.observe(container.parentElement || container)
    window.addEventListener('resize', updatePaths)

    return () => {
      ro.disconnect()
      window.removeEventListener('resize', updatePaths)
    }
  }, [])

  return (
    <div ref={containerRef} className={styles.scene} aria-hidden="true">
      {paths.p1 && (
        <svg className={styles.pipelineSvg} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="streamGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--journey-stream-start, #8f85f3)" stopOpacity="0.4" />
              <stop offset="50%" stopColor="var(--journey-stream-mid, #6344ff)" stopOpacity="0.85" />
              <stop offset="100%" stopColor="var(--journey-stream-end, #a855f7)" stopOpacity="0.4" />
            </linearGradient>
            <linearGradient id="streamGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--journey-stream-mid, #6344ff)" stopOpacity="0.4" />
              <stop offset="50%" stopColor="var(--journey-stream-pulse, #38bdf8)" stopOpacity="0.85" />
              <stop offset="100%" stopColor="var(--journey-stream-end, #10b981)" stopOpacity="0.45" />
            </linearGradient>
          </defs>

          <path d={paths.p1} className={styles.channelBase} />
          <path d={paths.p2} className={styles.channelBase} />
          <path d={paths.p3} className={styles.channelBase} />
          <path d={paths.p4} className={styles.channelBase} />
          <path d={paths.p5} className={styles.channelBase} />
          <path d={paths.p6} className={styles.channelBase} />

          <path
            d={paths.p1}
            className={`${styles.streamLine} ${running ? styles.streamingFast : styles.streamingIdle}`}
            stroke="url(#streamGrad1)"
          />
          <path
            d={paths.p2}
            className={`${styles.streamLine} ${running ? styles.streamingFast : styles.streamingIdle}`}
            stroke="url(#streamGrad1)"
          />
          <path
            d={paths.p3}
            className={`${styles.streamLine} ${running ? styles.streamingFast : styles.streamingIdle}`}
            stroke="url(#streamGrad1)"
          />

          <path
            d={paths.p4}
            className={`${styles.streamLine} ${running ? styles.streamingFast : styles.streamingIdle}`}
            stroke="url(#streamGrad2)"
          />
          <path
            d={paths.p5}
            className={`${styles.streamLine} ${running ? styles.streamingFast : styles.streamingIdle}`}
            stroke="url(#streamGrad2)"
          />
          <path
            d={paths.p6}
            className={`${styles.streamLine} ${running ? styles.streamingFast : styles.streamingIdle}`}
            stroke="url(#streamGrad2)"
          />

          {!reduced && (
            <>
              <circle r={running ? '3.5' : '2.6'} fill="#8167ff" className={styles.particle}>
                <animateMotion path={paths.p1} dur={running ? '1s' : '3.2s'} repeatCount="indefinite" />
              </circle>
              <circle r={running ? '3.5' : '2.6'} fill="#a855f7" className={styles.particle}>
                <animateMotion path={paths.p2} dur={running ? '1s' : '3.2s'} begin={running ? '0.2s' : '0.8s'} repeatCount="indefinite" />
              </circle>
              <circle r={running ? '3.5' : '2.6'} fill="#6344ff" className={styles.particle}>
                <animateMotion path={paths.p3} dur={running ? '1s' : '3.2s'} begin={running ? '0.4s' : '1.6s'} repeatCount="indefinite" />
              </circle>

              <circle r={running ? '3.5' : '2.6'} fill="#10b981" className={styles.particle}>
                <animateMotion path={paths.p4} dur={running ? '1s' : '3.2s'} begin={running ? '0.15s' : '0.6s'} repeatCount="indefinite" />
              </circle>
              <circle r={running ? '3.5' : '2.6'} fill="#38bdf8" className={styles.particle}>
                <animateMotion path={paths.p5} dur={running ? '1s' : '3.2s'} begin={running ? '0.35s' : '1.4s'} repeatCount="indefinite" />
              </circle>
              <circle r={running ? '3.5' : '2.6'} fill="#10b981" className={styles.particle}>
                <animateMotion path={paths.p6} dur={running ? '1s' : '3.2s'} begin={running ? '0.55s' : '2.2s'} repeatCount="indefinite" />
              </circle>
            </>
          )}
        </svg>
      )}
    </div>
  )
}
