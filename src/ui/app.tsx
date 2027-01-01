import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { X, ChevronRight, ArrowLeft } from 'lucide-react'
import type { Profile, Session } from '../course/study'
import type { ModuleId } from '../course/topics'
import type { Scenario } from '../engine'
export function go(path: string) {
  if (location.hash === '#/' + path) window.scrollTo(0, 0)
  else location.hash = '/' + path
}
export function labLink(s: Scenario, step?: number, review = false) {
  const fields = new URLSearchParams(s.params)
  if (step !== undefined) fields.set('_step', String(step))
  if (review) fields.set('_from', 'mistakes')
  return 'labs/' + s.lab + '?' + fields
}
declare global {
  interface Window {
    oslabFiles?: Record<string, string>
    oslabTextbook?: string
  }
}
export function asset(path: string) {
  return window.oslabFiles?.[path] ?? './' + path
}
export function art(name: ModuleId | 'logo' | 'valley') {
  return asset('art/' + name + '.png')
}
export function Icon({ name, size = 48 }: { name: ModuleId | 'logo'; size?: number }) {
  return <img className="pixel" src={art(name)} width={size} height={size} alt="" />
}
export const AppContext = createContext<{
  p: Profile
  set: Dispatch<SetStateAction<Profile>>
  start: (s: Session) => void
  settings: () => void
  notify: (s: string) => void
}>(null!)
export const useApp = () => useContext(AppContext)
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dialog-content">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Heading({
  title,
  info,
  back,
  backText = '学习首页',
  children,
}: {
  title: string
  info?: string
  back?: string
  backText?: string
  children?: ReactNode
}) {
  return (
    <div className="page-head">
      <div>
        {back !== undefined && (
          <a href={'#/' + back} className="back">
            <ArrowLeft size={16} />
            {backText}
          </a>
        )}
        <h1>{title}</h1>
        {info && <p>{info}</p>}
      </div>
      {children}
    </div>
  )
}
export function Progress({ value, total }: { value: number; total: number }) {
  return (
    <div
      className="track"
      role="progressbar"
      aria-label="进度"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={value}
    >
      <div style={{ width: Math.min((value / total) * 100, 100) + '%' }} />
    </div>
  )
}
export function Tile({
  href,
  icon,
  title,
  info,
}: {
  href: string
  icon: ReactNode
  title: string
  info?: string
}) {
  return (
    <a href={'#/' + href} className="tile">
      {icon}
      <div>
        <strong>{title}</strong>
        {info && <small>{info}</small>}
      </div>
      <ChevronRight size={17} />
    </a>
  )
}
