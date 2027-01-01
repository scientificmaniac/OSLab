import { useState, useRef } from 'react'
import { Database, Download, FileJson, HardDrive, Upload, Trash2, Library, ArrowRight } from 'lucide-react'
import { parseBank, maxBytes, type Pack } from '../course/import'
import { removePack } from '../course/study'
import { original } from '../course/original'
import { types } from '../course/questions'
import { moduleFor, modules, topicsOf } from '../course/topics'
import { asset, Dialog, Heading, Icon, useApp } from './app'
export default function Bank() {
  const { p, set, notify, settings } = useApp()
  const [error, warn] = useState(''),
    [pending, preview] = useState<Pack>(),
    [del, remove] = useState<Pack>()
  const input = useRef<HTMLInputElement>(null)
  async function read(file: File) {
    warn('')
    try {
      if (file.size > maxBytes) throw Error('题库文件不能超过 512 KiB')
      const pack = parseBank(await file.text())
      if (p.packs.some((b) => b.id === pack.id))
        throw Error('该题库 ID 已存在，请使用其他 ID 或先移除旧题库。')
      if (new TextEncoder().encode(JSON.stringify([...p.packs, pack])).length > 1024 * 1024)
        throw Error('本地题库总大小上限为 1 MiB。')
      preview(pack)
    } catch (e) {
      warn((e as Error).message)
    }
  }
  function add(pack: Pack) {
    if (p.packs.some((b) => b.id === pack.id)) {
      warn('该题库已存在')
      preview(undefined)
      return
    }
    set({ ...p, packs: [...p.packs, pack] })
    preview(undefined)
    notify('题库已加入本地练习')
  }
  return (
    <>
      <Heading title="题库管理" info="内置题目均为原创。导入文件只在本机浏览器解析，不上传到服务器。">
        <button className="btn" onClick={settings}>
          <HardDrive />
          学习备份与恢复
        </button>
      </Heading>
      <div className="quiz-layout">
        <div className="stack">
          <section className="card pad">
            <div className="between">
              <h2>
                <Library />
                内置原创题
              </h2>
              <span className="tag">{original.length} 道固定题</span>
            </div>
            <p>另有 10 类可以变换参数的算法题，在智能练习中选择“算法出题”。</p>
            {modules.map((m) => (
              <a className="summary-row" key={m.id} href={'#/practice/' + m.id}>
                <span className="row">
                  <Icon name={m.id} size={30} />
                  {m.title}
                </span>
                <small>
                  {topicsOf(m.id).length} 个知识点 ·{' '}
                  {original.filter((q) => moduleFor(q.topic).id === m.id).length} 题<ArrowRight size={15} />
                </small>
              </a>
            ))}
          </section>
          <section className="card pad">
            <h2>
              <HardDrive />
              本地题库
            </h2>
            {!p.packs.length && (
              <p>还没有导入题库。可直接选择教材完整版 JSON，或用示例模板编写自己的题目。</p>
            )}
            {p.packs.map((pack) => (
              <div className="summary-row" key={pack.id}>
                <div>
                  <b>
                    {pack.name} · {pack.questions.length} 题
                  </b>
                  <small>
                    {pack.source}　{pack.rights}
                  </small>
                  {pack.format === 'oslab-bank-extended' && (
                    <small>
                      {pack.chapters.filter((c) => c.total).length} 个章节或试卷 · 可按章和题型练习
                    </small>
                  )}
                </div>
                <div className="row">
                  <a className="text-btn" href={'#/practice?pack=' + encodeURIComponent(pack.id)}>
                    练习
                  </a>
                  <button className="icon" aria-label={'移除' + pack.name} onClick={() => remove(pack)}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
        <section className="card pad stack import">
          <h2>
            <Database />
            导入题库
          </h2>
          <button
            className="upload"
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              if (e.dataTransfer.files[0]) void read(e.dataTransfer.files[0])
            }}
          >
            <Upload />
            <b>选择或拖入 JSON 文件</b>
            <small>单文件 ≤ 512 KiB · 标准包 300 题 / 教材包 1000 题</small>
          </button>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            aria-label="上传题库"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void read(f)
              e.target.value = ''
            }}
          />
          {window.oslabTextbook && (
            <button
              className="btn"
              onClick={() => void read(new File([window.oslabTextbook!], 'textbook.json'))}
            >
              重新导入随附教材
            </button>
          )}
          {error && (
            <p className="warn" role="alert">
              {error}
            </p>
          )}
          <a className="btn" href={asset('example-bank.json')} download="example-bank.json">
            <Download size={16} />
            下载原创示例
          </a>
          <a className="btn" href={asset('oslab-bank.schema.json')} download="oslab-bank.schema.json">
            <FileJson size={16} />
            JSON Schema v1
          </a>
          <small>
            支持标准题库与教材完整版（.extended.json），含单选、多选、判断、填空和数值计算。只导入有权使用的题目，请勿公开私有教材。
          </small>
        </section>
      </div>
      {pending && (
        <Dialog title="确认导入题库" close={() => preview(undefined)}>
          <div className="stack">
            <h3>
              {pending.name} · {pending.questions.length} 题
            </h3>
            <p>
              来源　{pending.source}
              <br />
              授权　{pending.rights}
            </p>
            <div className="callout">
              <p>
                {Object.entries(types)
                  .map(
                    ([type, label]) =>
                      [label, pending.questions.filter((q) => q.type === type).length] as const,
                  )
                  .filter(([, n]) => n)
                  .map(([label, n]) => label + ' ' + n)
                  .join(' · ')}
              </p>
              {pending.format === 'oslab-bank-extended' && (
                <p>
                  按教材章节记录成绩，不计入具体小节。{pending.chapters.filter((c) => c.total).length}{' '}
                  个章节或试卷有题。
                </p>
              )}
              <b>首题预览</b>
              <p>{pending.questions[0].stem}</p>
            </div>
            <button className="btn primary" onClick={() => add(pending)}>
              确认有权使用并导入
            </button>
          </div>
        </Dialog>
      )}
      {del && (
        <Dialog title="移除本地题库" close={() => remove(undefined)}>
          <p>将移除“{del.name}”、相关错题和包含这些题目的当前试卷，历史汇总数字保留。该操作无法撤销。</p>
          <div className="actions">
            <button className="btn" onClick={() => remove(undefined)}>
              取消
            </button>
            <button
              className="btn danger"
              onClick={() => {
                set(removePack(p, del.id))
                remove(undefined)
              }}
            >
              确认移除
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
