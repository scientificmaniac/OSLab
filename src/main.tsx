import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  House,
  FlaskConical,
  NotebookPen,
  BookMarked,
  Database,
  Search,
  Moon,
  Sun,
  Settings2,
  HardDrive,
  BookOpen,
  ArrowUpRight,
  Timer,
} from 'lucide-react'
import { day, dueNow, finish, initial, mistakes, type Profile, type Session } from './course/study'
import { modules, topics } from './course/topics'
import { labIds } from './engine'
import { AppContext, go, Icon, Dialog } from './ui/app'
import { Learn, Finder } from './ui/Learn'
import Home from './ui/Home'
import Revision from './ui/Revision'
import { Finals } from './ui/Finals'
import Recall from './ui/Recall'
import { LabList, Player } from './ui/Labs'
import { Practice, Quiz, Review } from './ui/Practice'
import Bank from './ui/Bank'
import BackupPanel from './ui/Backup'
import { restoreBackup } from './course/backup'
import { parseBank } from './course/import'
import './styles/base.css'
import './styles/home.css'
import './styles/pages.css'
import './styles/labs.css'
import './styles/quiz.css'
import './styles/revision.css'
import './styles/finals.css'

const storeKey = 'oslab.profile.v1'
const nav = [
  ['', House, '学习首页'],
  ['labs', FlaskConical, '算法实验室'],
  ['practice', NotebookPen, '智能练习'],
  ['mistakes', BookMarked, '错题本'],
  ['bank', Database, '题库管理'],
] as const
function load(): Profile {
  const value = localStorage.getItem(storeKey)
  if (!value)
    return window.oslabTextbook ? { ...initial(), packs: [parseBank(window.oslabTextbook)] } : initial()
  const data: Profile = JSON.parse(value)
  if (
    !data.days ||
    !data.wrong ||
    !Array.isArray(data.packs) ||
    !Array.isArray(data.completed) ||
    !data.topics ||
    !data.seen ||
    !data.recent
  )
    throw Error()
  return data
}
function App() {
  const [route, routeTo] = useState(location.hash)
  const [view, query = ''] = route.replace(/^#\/?/, '').split('?')
  const [page, id] = view.split('/')
  const [dialog, show] = useState<'find' | 'settings' | null>(null)
  const [replace, confirm] = useState<Session>()
  const [toast, notify] = useState('')
  const [storageError, warn] = useState('')
  const unreadable = useRef(false)
  const [p, set] = useState<Profile>(() => {
    try {
      return load()
    } catch {
      unreadable.current = true
      return initial()
    }
  })
  const [today, refresh] = useState(day())
  const [target, change] = useState(String(p.target))
  const active = p.current && !p.current.ended ? p.current : undefined
  const due = mistakes(p).filter((m) => dueNow(m, today)).length
  useEffect(() => {
    const onRoute = () => {
      routeTo(location.hash)
      show(null)
      confirm(undefined)
      window.scrollTo(0, 0)
    }
    const shortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show('find')
      }
    }
    const sync = (e: StorageEvent) => {
      if (e.key === storeKey)
        try {
          set(load())
        } catch {
          warn('另一页的记录无法读取，请检查浏览器存储。')
        }
    }
    window.addEventListener('hashchange', onRoute)
    window.addEventListener('keydown', shortcut)
    window.addEventListener('storage', sync)
    const timer = setInterval(() => refresh(day()), 15000)
    return () => {
      window.removeEventListener('hashchange', onRoute)
      window.removeEventListener('keydown', shortcut)
      window.removeEventListener('storage', sync)
      clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = p.dark ? 'dark' : 'light'
    if (unreadable.current) {
      warn('无法读取学习记录，当前仅在本页暂存，原记录未覆盖。')
      return
    }
    try {
      const raw = JSON.stringify(p)
      if (localStorage.getItem(storeKey) !== raw) localStorage.setItem(storeKey, raw)
      warn('')
    } catch {
      warn('本地存储空间不足或不可用，本次改动只在当前页面保留。')
    }
  }, [p])
  const deadline = active?.submitted ? undefined : active?.deadline
  useEffect(() => {
    if (!deadline) return
    function checkTime() {
      if (deadline && Date.now() >= deadline)
        set((old) => (old.current?.deadline === deadline ? finish(old) : old))
    }
    checkTime()
    const i = setInterval(checkTime, 500)
    document.addEventListener('visibilitychange', checkTime)
    return () => {
      clearInterval(i)
      document.removeEventListener('visibilitychange', checkTime)
    }
  }, [deadline])
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => notify(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])
  const begin = (s: Session) => {
    set((old) => ({ ...old, current: s }))
    confirm(undefined)
    go('session')
  }
  const start = (s: Session) => {
    if (active) confirm(s)
    else begin(s)
  }
  const selected =
    page === 'learn' || page === 'recall'
      ? ''
      : page === 'session' || page === 'revision' || page === 'finals'
        ? 'practice'
        : page
  const lab = labIds.find((k) => id === k)
  const mod = modules.find((m) => m.id === id)
  const topic = topics.find((t) => t.id === id)
  const close = () => show(null)
  const settings = () => {
    change(String(p.target))
    show('settings')
  }
  const content =
    page === 'finals' ? (
      <Finals />
    ) : page === 'revision' ? (
      <Revision />
    ) : page === 'recall' ? (
      <Recall />
    ) : page === 'learn' && topic ? (
      <Learn id={id} />
    ) : page === 'labs' ? (
      lab ? (
        <Player key={route} id={lab} query={query} />
      ) : (
        <LabList />
      )
    ) : page === 'practice' ? (
      <Practice key={route} module={mod?.id} pack={new URLSearchParams(query).get('pack')} />
    ) : page === 'session' && p.current ? (
      <Quiz key={p.current.started} s={p.current} />
    ) : page === 'mistakes' ? (
      <Review key={route} due={id === 'due'} />
    ) : page === 'bank' ? (
      <Bank />
    ) : (
      <Home />
    )
  return (
    <AppContext.Provider value={{ p, set, notify, start, settings }}>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        跳到正文
      </a>
      <header className="header">
        <div className="wrap top">
          <a href="#/" className="brand">
            <Icon name="logo" size={40} />
            OS<span>Lab</span>
          </a>
          <nav aria-label="主导航">
            {nav.map(([path, I, title]) => (
              <a href={'#/' + path} key={path} aria-current={selected === path ? 'page' : undefined}>
                <I size={18} />
                {title}
                {path === 'mistakes' && due > 0 && <span className="badge">{due}</span>}
              </a>
            ))}
          </nav>
          <div className="tools">
            <button className="icon" title="搜索 (Ctrl + K)" aria-label="搜索" onClick={() => show('find')}>
              <Search />
            </button>
            <button
              className="icon"
              title={p.dark ? '浅色模式' : '深色模式'}
              aria-label={p.dark ? '浅色模式' : '深色模式'}
              onClick={() => set({ ...p, dark: !p.dark })}
            >
              {p.dark ? <Sun /> : <Moon />}
            </button>
            <i />
            <button className="icon" title="学习设置" aria-label="学习设置" onClick={settings}>
              <Settings2 />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap" id="main" tabIndex={-1}>
        {storageError && (
          <p role="alert" className="warn">
            {storageError}
          </p>
        )}
        {(active?.deadline || active?.submitted) && page !== 'session' && (
          <a href="#/session" className="notice">
            <Timer size={17} />
            {active.submitted ? '已交卷，继续主观题自评' : '模拟考试正在计时，返回答题'}
          </a>
        )}
        {content}
      </main>
      <footer className="wrap">
        <a
          href="https://www.tup.tsinghua.edu.cn/bookscenter/bookcatalog?id=08804101"
          target="_blank"
          rel="noreferrer"
        >
          <BookOpen size={15} />
          参考郁红英等《计算机操作系统（第4版·微课视频版）》
          <ArrowUpRight size={14} />
        </a>
        <span>
          <HardDrive size={15} />
          {storageError ? '本页暂存' : '学习数据保存在本机'}
        </span>
      </footer>
      {dialog === 'find' && <Finder close={close} />}
      {dialog === 'settings' && (
        <Dialog title="学习设置" close={close}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              set({ ...p, target: Number(target) })
              close()
              notify('学习目标已更新')
            }}
          >
            <label>
              每日答题目标（1～200 题）
              <input
                required
                type="number"
                min="1"
                max="200"
                value={target}
                onChange={(e) => change(e.target.value)}
              />
            </label>
            <p>
              进度按本地日期统计。练习提交后计入，模拟考试在交卷后统一计入。可用 Ctrl + K 搜索章节和实验。
            </p>
            <p>数据保存在此浏览器的当前站点下。清除站点数据或使用隐私窗口可能丢失记录。</p>
            <button className="btn primary">保存设置</button>
          </form>
          <BackupPanel
            restore={(backup) => {
              const next = restoreBackup(backup, localStorage, storeKey)
              unreadable.current = false
              set(next)
              close()
              confirm(undefined)
              go(next.current && !next.current.ended ? 'session' : '')
              notify('已恢复学习备份')
            }}
          />
        </Dialog>
      )}
      {replace && (
        <Dialog title="已有未完成的答题" close={() => confirm(undefined)}>
          <p>开始新练习会替换当前答题进度。已判分的记录和错题会保留。</p>
          <div className="actions">
            <button
              className="btn primary"
              onClick={() => {
                confirm(undefined)
                go('session')
              }}
            >
              继续上次答题
            </button>
            <button
              className="btn"
              onClick={() => {
                const now = Date.now()
                begin({
                  ...replace,
                  started: now,
                  deadline: replace.deadline ? now + replace.deadline - replace.started : undefined,
                })
              }}
            >
              替换并开始
            </button>
          </div>
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </AppContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
