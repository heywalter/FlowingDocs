import React from 'react'
import InlineText from './InlineText'
import styles from './styles.module.css'

type Locale = 'zh' | 'en'

export default function TroubleshootingEntryCompare({ locale = 'zh' }: { locale?: Locale }) {
  const tr = (zh: string, en: string) => (locale === 'zh' ? zh : en)

  return (
    <figure className={styles.widget} aria-label={tr('排错词条组织方式并排对照', 'Side-by-side comparison of troubleshooting entry styles')}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{tr('排错词条对照', 'Entry comparison')}</span>
          <h3 className={styles.title}>{tr('按模块笼统说明 vs 按报错现象分流定位', 'Module summary vs symptom-based diagnosis')}</h3>
          <p className={styles.subtitle}>
            {tr(
              '同一类数据库连接失败问题：左侧按内部模块泛泛描述，右侧用真实报错串作入口并区分只读排查与有风险修复。',
              'The same database connection failure: left summarizes vaguely by internal module; right anchors on the literal error string and separates read-only triage from disruptive fixes.',
            )}
          </p>
        </div>
      </div>

      <div className={styles.chatCompare}>
        <div className={`${styles.chatCard} ${styles.chatCardBad}`}>
          <span className={styles.controlLabel}>{tr('反例 · 按内部模块笼统说明', 'Before · Grouped vaguely by module')}</span>

          <div className={styles.chatBubble}>
            <strong style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.9rem' }}>
              {tr('3.2 网络与连接模块异常', '3.2 Network and Connection Module Issues')}
            </strong>
            <p style={{ margin: 0, color: 'var(--dw-muted-strong)', fontSize: '0.82rem' }}>
              {tr(
                '当客户端连接数据库出现异常时，可能是数据库服务未启动、安全组防火墙拦截，或者连接数打满导致。请检查服务端状态与网络配置，必要时修改最大连接数并重启数据库服务即可恢复。',
                'If clients fail to connect, the service might be stopped, blocked by a firewall, or out of connections. Check server status and network rules, or increase max connections and restart the database if needed.',
              )}
            </p>
          </div>

          <div className={`${styles.infoBox} ${styles.infoBoxWarn}`}>
            <div className={styles.infoBoxTitle}>{tr('读者卡在哪里？', 'Where readers get stuck')}</div>
            <ul className={styles.bulletList}>
              <li>
                <InlineText text={tr('正文没有真实错误码（如 `ERROR 2003` / `1040`），搜报错原文搜不到这一节。', 'Omits exact error strings (`ERROR 2003` / `1040`), so search misses this section.')} />
              </li>
              <li>{tr('把“连接超时”和“连接数满”混在一起，没给区分原因的只读检查命令。', 'Lumps network timeouts together with pool exhaustion without read-only diagnostic commands.')}</li>
              <li>{tr('直接建议“重启数据库”，未提醒会导致线上存量事务中断。', 'Suggests restarting the server without warning about active traffic interruption.')}</li>
            </ul>
          </div>
        </div>

        <div className={`${styles.chatCard} ${styles.chatCardGood}`}>
          <span className={styles.controlLabel}>{tr('推荐 · 报错原文入口 + 只读定位', 'After · Exact error string + read-only triage')}</span>

          <div className={styles.errorBanner}>
            ERROR 2003 (HY000): Can&apos;t connect to MySQL server on &apos;10.0.4.12:3306&apos; (110)
          </div>

          <div className={styles.riskRow}>
            <span className={styles.riskSafe}>{tr('第 1 步 · 只读快速分流（不影响业务）', 'Step 1 · Read-only triage (zero impact)')}</span>
          </div>

          <table className={styles.miniTable} style={{ marginTop: 0 }}>
            <thead>
              <tr>
                <th>{tr('客户端检查', 'Check command')}</th>
                <th>{tr('返回结果', 'Output')}</th>
                <th>{tr('指向原因', 'Likely cause')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>nc -vz 10.0.4.12 3306</code></td>
                <td><code>timed out</code></td>
                <td>{tr('防火墙/安全组丢包 → 查 3306 规则', 'Firewall / ACL drop → check inbound 3306')}</td>
              </tr>
              <tr>
                <td><code>nc -vz 10.0.4.12 3306</code></td>
                <td><code>refused</code></td>
                <td>
                  <InlineText text={tr('进程未起或绑错 `bind_address` → 上主机查进程', 'Service down or wrong `bind_address` → check host')} />
                </td>
              </tr>
            </tbody>
          </table>

          <div className={styles.chatReply} style={{ background: 'var(--dw-amber-soft)', color: 'var(--dw-amber)' }}>
            <strong>{tr('风险前置：', 'Risk labeled first: ')}</strong>
            <InlineText
              text={tr(
                '修改 `bind_address` 需重启实例并会断开当前会话，请先切流或在维护窗口执行。',
                'Changing `bind_address` requires restarting the instance and drops active sessions; drain traffic first.',
              )}
            />
          </div>
        </div>
      </div>
    </figure>
  )
}
