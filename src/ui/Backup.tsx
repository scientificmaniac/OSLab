import { useRef, useState, useEffect } from 'react'
import { Download, Upload, Archive } from 'lucide-react'
import { exportBackup, maxBackupBytes, parseBackup, type Backup } from '../course/backup'
import { day, type Profile } from '../course/study'
import { useApp } from './app'

function summary(p: Profile) {
  return (
    '目标 ' +
    p.target +
    ' 题 · 已学 ' +
    p.completed.length +
    ' 节 · 错题记录 ' +
    Object.keys(p.wrong).length +
    ' 条 · 题库 ' +
    p.packs.length +
    ' 个 · 最近练习 ' +
    p.recent.length +
    ' 次'
  )
}
export default function BackupPanel({ restore }: { restore: (backup: Backup) => void }) {
  const { p } = useApp()
  const [preview, show] = useState<Backup>()
  const [error, warn] = useState('')
  const [loading, busy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const alertRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (error) alertRef.current?.focus()
    else if (preview) previewRef.current?.focus()
  }, [preview, error])
  function download() {
    warn('')
    const blob = new Blob([exportBackup(p)], { type: 'application/json' })
    if (blob.size > maxBackupBytes) warn('该备份超过当前 12 MiB 恢复上限，仍可下载存档。')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'OSLab-' + day() + '.oslab.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  async function read(file: File) {
    warn('')
    show(undefined)
    busy(true)
    try {
      if (file.size > maxBackupBytes) throw Error('备份不能超过 12 MiB。')
      show(parseBackup(await file.text()))
    } catch (e) {
      warn((e as Error).message)
    } finally {
      busy(false)
    }
  }
  const from = preview?.profile
  return (
    <section className="stack backup-panel">
      <h3>
        <Archive />
        学习备份
      </h3>
      <small>
        包含学习记录、设置、答卷、演算草稿和导入题库。备份是明文
        JSON，请妥善保管，只恢复自己有权使用的内容。
      </small>
      <div className="actions">
        <button className="btn" onClick={download}>
          <Download />
          导出学习备份
        </button>
        <button className="btn" disabled={loading} onClick={() => input.current?.click()}>
          <Upload />
          {loading ? '正在检查…' : '选择备份恢复'}
        </button>
        <input
          type="file"
          aria-label="选择学习备份"
          ref={input}
          hidden
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void read(file)
          }}
        />
      </div>
      {error && (
        <p ref={alertRef} tabIndex={-1} className="warn" role="alert">
          {error}
        </p>
      )}
      {preview && from && (
        <div
          className="stack backup-preview"
          ref={previewRef}
          tabIndex={-1}
          role="region"
          aria-label="恢复预览"
        >
          <h3>恢复预览</h3>
          {preview.version === 1 && <small>已兼容读取 v1 备份，下一次导出为 v2。</small>}
          {preview.migrated > 0 && <small>已匹配 {preview.migrated} 道修订题，保留作答与历史成绩。</small>}
          {from.schedule && (
            <small>
              复习计划至 {from.schedule.exam}，每天 {from.target} 题。
            </small>
          )}
          <p>
            <b>当前记录</b>
            <br />
            {summary(p)}
          </p>
          <p>
            <b>备份于 {new Date(preview.exportedAt).toLocaleString('zh-CN')}</b>
            <br />
            {summary(from)}
          </p>
          {from.current && (
            <p>
              答卷　{from.current.name} ·{' '}
              {from.current.ended ? '已结束' : from.current.submitted ? '待自评' : '未完成'}
            </p>
          )}
          {from.current?.deadline && !from.current.ended && !from.current.submitted && (
            <small>
              沿用原截止时间 {new Date(from.current.deadline).toLocaleString('zh-CN')}，超时会自动交卷。
            </small>
          )}
          <p className="warn">恢复会整体替换当前记录，包括未完成的答卷和本地题库。建议先导出当前备份。</p>
          <div className="actions">
            <button
              className="btn"
              onClick={() => {
                show(undefined)
                warn('')
              }}
            >
              取消恢复
            </button>
            <button
              className="btn danger"
              onClick={() => {
                try {
                  restore(preview)
                } catch (e) {
                  warn((e as Error).message)
                }
              }}
            >
              确认覆盖并恢复
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
