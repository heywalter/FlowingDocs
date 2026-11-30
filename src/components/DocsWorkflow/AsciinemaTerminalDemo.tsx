import React, { useEffect, useState } from 'react'
import InlineText from './InlineText'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

const CAST_HEADER = {
  version: 2,
  width: 74,
  height: 16,
  title: 'MySQL non-interactive login & query demo',
}

const CAST_EVENTS: readonly (readonly [number, 'o', string])[] = [
  [0.0, 'o', '$ '],
  [0.35, 'o', 'mysql --defaults-extra-file=./test.cnf\n'],
  [0.95, 'o', 'Welcome to the MySQL monitor.  Commands end with ; or \\g.\nServer version: 8.4.3 MySQL Community Server\n\nmysql> '],
  [1.65, 'o', 'SELECT VERSION();\n'],
  [2.15, 'o', '+-----------+\n| VERSION() |\n+-----------+\n| 8.4.3     |\n+-----------+\n1 row in set (0.00 sec)\n\nmysql> '],
  [3.05, 'o', 'SHOW VARIABLES LIKE \'max_execution_time\';\n'],
  [3.65, 'o', '+--------------------+-------+\n| Variable_name      | Value |\n+--------------------+-------+\n| max_execution_time | 0     |\n+--------------------+-------+\n1 row in set (0.01 sec)\n\nmysql> '],
  [4.55, 'o', 'EXIT;\n'],
  [4.9, 'o', 'Bye\n$ '],
]

const DURATION = CAST_EVENTS[CAST_EVENTS.length - 1]?.[0] ?? 4.9

const RAW_CAST_PREVIEW = [
  JSON.stringify(CAST_HEADER),
  ...CAST_EVENTS.map(ev => JSON.stringify(ev)),
].join('\n')

function formatClock(sec: number): string {
  const whole = Math.floor(sec)
  const tenths = Math.floor((sec - whole) * 10)
  return `0:${String(whole).padStart(2, '0')}.${tenths}`
}

export default function AsciinemaTerminalDemo({ locale = 'zh' }: { locale?: Locale }) {
  const [elapsed, setElapsed] = useState<number>(DURATION)
  const [playing, setPlaying] = useState<boolean>(false)
  const [speed, setSpeed] = useState<1 | 2>(1)
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  useEffect(() => {
    if (!playing) return
    const tickMs = 50
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + (tickMs / 1000) * speed
        if (next >= DURATION) {
          setPlaying(false)
          return DURATION
        }
        return next
      })
    }, tickMs)
    return () => window.clearInterval(timer)
  }, [playing, speed])

  const renderedText = CAST_EVENTS
    .filter(([ts]) => ts <= elapsed + 0.001)
    .map(([, , chunk]) => chunk)
    .join('')

  function handlePlayToggle() {
    if (playing) {
      setPlaying(false)
      return
    }
    if (elapsed >= DURATION - 0.05) {
      setElapsed(0)
    }
    setPlaying(true)
  }

  return (
    <section className={styles.widget} aria-label={tr('asciinema 可复制终端录制回放演示', 'Interactive copyable asciinema-style terminal playback demo')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('可复制终端回放示意', 'Copyable terminal playback')}</span>
          <h3 className={styles.title}>{tr('模拟 MySQL 登录与查询：随时暂停，直接选中复制命令', 'Simulated MySQL CLI session: pause anytime and copy text directly')}</h3>
          <p className={styles.subtitle}>
            <InlineText
              text={tr(
                '与 GIF 像素动画不同，asciinema 以纯文本 `.cast` 事件流回放终端输出，读者可直接拖选命令或查询结果复制。',
                'Unlike pixel-based GIFs, asciinema replays a plain-text `.cast` event stream so readers can select and copy commands or output directly.',
              )}
            />
          </p>
        </div>
      </div>

      <div className={styles.termFrame}>
        <div className={styles.termBar}>
          <span className={styles.windowDots} aria-hidden="true">
            <span className={styles.windowDot} />
            <span className={styles.windowDot} />
            <span className={styles.windowDot} />
          </span>
          <span>mysql-login-demo.cast · asciicast v2</span>
          <span className={styles.termCopyTip}>
            {tr('终端文字可直接拖选复制', 'Selectable & copyable text')}
          </span>
        </div>

        <pre className={styles.termScreen}>
          <code>{renderedText}</code>
          {playing && <span className={styles.termCursor} aria-hidden="true" />}
        </pre>

        <div className={styles.termControls}>
          <button type="button" className={styles.termBtn} onClick={handlePlayToggle}>
            {playing
              ? tr('暂停', 'Pause')
              : elapsed >= DURATION - 0.05
                ? tr('从头播放', 'Replay')
                : tr('继续播放', 'Play')}
          </button>

          <input
            type="range"
            className={styles.termScrub}
            aria-label={tr('回放进度', 'Playback timeline')}
            min={0}
            max={DURATION}
            step={0.1}
            value={elapsed}
            onChange={(event) => {
              setPlaying(false)
              setElapsed(Number(event.target.value))
            }}
          />

          <span className={styles.termTime}>
            {formatClock(elapsed)}
            {' / '}
            {formatClock(DURATION)}
          </span>

          <button
            type="button"
            className={styles.termBtn}
            onClick={() => setSpeed(prev => (prev === 1 ? 2 : 1))}
            aria-label={tr('切换倍速', 'Toggle playback speed')}
          >
            {`${speed}x`}
          </button>
        </div>
      </div>

      <details className={styles.castDetails}>
        <summary>{tr('查看底层 .cast 纯文本格式（JSON Lines，可直接放进 Git）', 'Inspect the underlying .cast plain-text format (JSON Lines, Git-friendly)')}</summary>
        <pre><code>{RAW_CAST_PREVIEW}</code></pre>
      </details>

      <p className={styles.takeaway}>
        <InlineText
          text={tr(
            '示例使用 `--defaults-extra-file=./test.cnf` 演示本地测试实例的非交互登录；在真实文档站引入 `asciinema-player` 后，播放效果与此处一致，且文件体积通常只有几 KB。',
            'This example uses `--defaults-extra-file=./test.cnf` for non-interactive login against a test instance. Real `asciinema-player` embeds work the same way while keeping `.cast` files to a few kilobytes.',
          )}
        />
      </p>
    </section>
  )
}
