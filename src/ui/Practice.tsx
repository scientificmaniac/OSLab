import { useEffect, useState } from 'react'
import { Calculation, Essay } from './Finals'
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  BookOpen,
  FlaskConical,
  Check,
  CheckCircle2,
  CircleX,
  Clock3,
  Timer,
  NotebookPen,
  ListChecks,
  History,
  RotateCcw,
  BookMarked,
  Lightbulb,
  Target,
  Shuffle,
} from 'lucide-react'
import { modules, moduleFor, topicById, type ModuleId } from '../course/topics'
import {
  types,
  levels,
  label,
  valid,
  grade,
  earned,
  essayOf,
  possible,
  calculationOf,
  blanksOf,
  blankCorrect,
  display,
  type Answer,
  type Question,
} from '../course/questions'
import {
  assemble,
  day,
  dueNow,
  finish,
  groupFor,
  mark,
  mistakes,
  modes,
  score,
  points,
  session,
  type Plan,
  type Session,
  type Mode,
} from '../course/study'
import { Progress, Heading, Icon, Dialog, useApp, labLink, go } from './app'

export function Practice({ module, pack }: { module?: ModuleId; pack: string | null }) {
  const { p, start } = useApp()
  const extra = p.packs.some(
    (b) =>
      b.format === 'oslab-bank-extended' && b.chapters.some((c) => c.total && !moduleFor(String(c.number))),
  )
  const all: Plan['modules'] = modules.map((m) => m.id)
  if (extra) all.push('extra')
  const selected = p.packs.find((b) => b.id === pack)
  const [mode, setMode] = useState<Exclude<Mode, 'review'>>('practice')
  const [minutes, time] = useState(20)
  const [plan, update] = useState<Plan>({
    modules: module ? [module] : all,
    count: 10,
    difficulty: 'all',
    source: selected ? `pack:${selected.id}` : 'mixed',
    chapter: selected?.format === 'oslab-bank-extended' ? '' : undefined,
  })
  const book = p.packs.find((b) => 'pack:' + b.id === plan.source)
  const [seed, reroll] = useState(() => Date.now())
  const list = assemble(p, plan, seed)
  const active = p.current && !p.current.ended
  const weakest = Object.entries(p.topics)
    .sort(([, a], [, b]) => a.correct / a.total - b.correct / b.total || b.total - a.total)
    .filter(([id, a]) => topicById[id] && a.correct < a.total)
    .slice(0, 4)
  const name =
    book?.format === 'oslab-bank-extended'
      ? (book.chapters.find((c) => String(c.number) === plan.chapter)?.name ?? '教材练习') +
        ' · ' +
        modes[mode]
      : plan.modules.length === 1 && plan.modules[0] !== 'extra'
        ? modules.find((m) => m.id === plan.modules[0])!.title + ' · ' + modes[mode]
        : modes[mode]
  return (
    <>
      <Heading
        title="智能练习"
        info="根据历史正确率和待复习考点，在本机生成练习。每套题优先均衡覆盖所选章节。"
      >
        {p.current && (
          <a className="btn" href="#/session">
            <History size={17} />
            {active ? '继续上次答题' : '查看上次结果'}
          </a>
        )}
      </Heading>
      <div className="quiz-layout">
        <section className="card builder stack">
          <h2>
            <NotebookPen />
            组卷设置
          </h2>
          <div className="mode-grid">
            {(['practice', 'exam'] as const).map((v, i) => (
              <button key={v} aria-pressed={v === mode} onClick={() => setMode(v)}>
                {i ? <Timer /> : <ListChecks />}
                <span>
                  <b>{modes[v]}</b>
                  <small>{i ? '限时作答，交卷后统一判分' : '逐题判分，随时查看解析'}</small>
                </span>
              </button>
            ))}
          </div>
          {book?.format === 'oslab-bank-extended' ? (
            <div className="book-filters">
              <label>
                教材章节
                <select value={plan.chapter} onChange={(e) => update({ ...plan, chapter: e.target.value })}>
                  <option value="">全部章节 · {book.questions.length} 题</option>
                  {book.chapters
                    .filter((c) => c.total)
                    .map((c) => (
                      <option key={c.number} value={c.number}>
                        {c.name} · {c.total} 题
                      </option>
                    ))}
                </select>
              </label>
              <label>
                题型
                <select
                  value={plan.type ?? ''}
                  onChange={(e) => update({ ...plan, type: (e.target.value || undefined) as Plan['type'] })}
                >
                  <option value="">不限题型</option>
                  {[...new Set(book.questions.map((q) => q.type))].map((t) => (
                    <option key={t} value={t}>
                      {types[t]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : (
            <div>
              <div className="between">
                <h3>练习范围</h3>
                <button
                  className="text-btn"
                  onClick={() =>
                    update({
                      ...plan,
                      modules: plan.modules.length === all.length ? [] : all,
                    })
                  }
                >
                  {plan.modules.length === all.length ? '清空选择' : '全选章节'}
                </button>
              </div>
              <div className="module-picker">
                {modules.map((m) => {
                  const on = plan.modules.includes(m.id)
                  return (
                    <button
                      key={m.id}
                      aria-pressed={on}
                      onClick={() =>
                        update({
                          ...plan,
                          modules: on ? plan.modules.filter((id) => id !== m.id) : [...plan.modules, m.id],
                        })
                      }
                    >
                      <Icon name={m.id} size={28} />
                      {m.title}
                      {on && <Check size={15} />}
                    </button>
                  )
                })}
                {extra && plan.source === 'mixed' && (
                  <button
                    aria-pressed={plan.modules.includes('extra')}
                    onClick={() =>
                      update({
                        ...plan,
                        modules: plan.modules.includes('extra')
                          ? plan.modules.filter((id) => id !== 'extra')
                          : [...plan.modules, 'extra'],
                      })
                    }
                  >
                    <BookOpen />
                    教材其他章节与模拟卷
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="options-grid">
            <label>
              题目来源
              <select
                value={plan.source}
                onChange={(e) => {
                  const source = e.target.value as Plan['source']
                  const next = p.packs.find((b) => 'pack:' + b.id === source)
                  update({
                    ...plan,
                    source,
                    type: undefined,
                    chapter: next?.format === 'oslab-bank-extended' ? '' : undefined,
                  })
                }}
              >
                <option value="mixed">智能混合（含导入）</option>
                <option value="original">内置原创题</option>
                <option value="generate">算法出题</option>
                {p.packs.map((b) => (
                  <option key={b.id} value={'pack:' + b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              难度
              <select
                value={plan.difficulty}
                onChange={(e) => update({ ...plan, difficulty: e.target.value as Plan['difficulty'] })}
              >
                <option value="all">不限难度</option>
                <option value="basic">基础</option>
                <option value="advanced">进阶</option>
              </select>
            </label>
            <label>
              题量
              <select value={plan.count} onChange={(e) => update({ ...plan, count: +e.target.value })}>
                {[5, 10, 15, 20, 30].map((n) => (
                  <option key={n} value={n}>
                    {n} 题
                  </option>
                ))}
              </select>
            </label>
            {mode === 'exam' && (
              <label>
                考试时长
                <select value={minutes} onChange={(e) => time(+e.target.value)}>
                  {[5, 10, 20, 30, 45, 60].map((n) => (
                    <option key={n} value={n}>
                      {n} 分钟
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="paper-info">
            <div className="between">
              <b>本卷共 {list.length} 题</b>
              <button className="text-btn" onClick={() => reroll(Date.now())}>
                <Shuffle size={15} />
                换一组
              </button>
            </div>
            <p>
              {list.length
                ? Object.entries(types)
                    .map(([key, v]) => [v, list.filter((q) => q.type === key).length] as const)
                    .filter(([, n]) => n)
                    .map(([v, n]) => v + ' ' + n + ' 题')
                    .join('　')
                : '请选择有可用题目的章节、题源和难度。'}
            </p>
            {list.length > 0 && list.length < plan.count && (
              <small>可用题不足或存在相同题干，已按去重后的实际题量组卷。</small>
            )}
          </div>
          <button
            className="btn primary"
            disabled={!list.length}
            onClick={() => start(session(list, mode, name, minutes))}
          >
            {mode === 'exam' ? '开始考试' : '开始练习'}
            <ArrowRight size={17} />
          </button>
        </section>
        <aside className="stack">
          <a className="btn light" href="#/revision">
            期末复习 · 掌握度与专题突破
            <ArrowRight />
          </a>
          <a className="btn" href="#/finals">
            大题与模拟卷
            <ArrowRight />
          </a>
          <section className="card pad">
            <h2>
              <Target />
              薄弱知识点
            </h2>
            {weakest.length ? (
              weakest.map(([id, c]) => (
                <a key={id} className="summary-row" href={'#/learn/' + id}>
                  <span>{topicById[id].title}</span>
                  <b>{Math.round((100 * c.correct) / c.total)}%</b>
                </a>
              ))
            ) : (
              <p>答题后，这里会按正确率列出需要巩固的知识点。</p>
            )}
          </section>
          <section className="card pad">
            <h2>
              <History />
              最近练习
            </h2>
            {p.recent.length ? (
              p.recent.slice(0, 6).map((s) => (
                <div className="summary-row" key={s.end}>
                  <span>
                    {s.name}
                    <small>
                      {new Date(s.end).toLocaleString('zh-CN', {
                        month: 'numeric',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </small>
                  </span>
                  <b>{s.percent === undefined ? s.score + ' / ' + s.total : s.percent + ' 分'}</b>
                </div>
              ))
            ) : (
              <p>完成一次练习后，回到这里查看答对题数和记录。</p>
            )}
          </section>
        </aside>
      </div>
    </>
  )
}
function QuestionMeta({ q }: { q: Question }) {
  return (
    <div className="meta">
      <span className="tag">{types[q.type]}</span>
      <span>{levels[q.difficulty]}</span>
      <span>{q.chapterName ?? moduleFor(q.topic).title + ' · ' + q.topic}</span>
      {q.scenario && q.type !== 'calculation' && <span>算法生成</span>}
      {possible(q) > 1 && <span>{possible(q)} 分</span>}
      {q.id.startsWith('pack:') && <span>本地导入</span>}
    </div>
  )
}
function Responses({
  q,
  value,
  change,
  locked,
}: {
  q: Question
  value?: Answer
  change?: (a: Answer) => void
  locked: boolean
}) {
  if (q.type === 'calculation') return <Calculation q={q} value={value} locked={locked} change={change} />
  if (q.type === 'essay') return <Essay q={q} value={value} locked={locked} change={change} />
  if (q.type === 'fill') {
    const fields = blanksOf(value) ?? q.answer.map(() => '')
    return (
      <div className="stack">
        <small>按题干顺序填写，全部填对才得分。忽略首尾空格、全半角和字母大小写。</small>
        <div className="fill-fields">
          {fields.map((field, i) => (
            <label key={i}>
              第 {i + 1} 空 {locked && (blankCorrect(q.answer[i], field) ? '✓ 正确' : '· ' + q.answer[i])}
              <input
                disabled={locked}
                maxLength={300}
                value={field}
                onChange={(e) => change?.({ blanks: fields.map((s, j) => (j === i ? e.target.value : s)) })}
              />
            </label>
          ))}
        </div>
      </div>
    )
  }
  if (q.type === 'number')
    return (
      <div>
        <label className="answer-input">
          <input
            type="text"
            aria-label="填写数值"
            inputMode="decimal"
            maxLength={40}
            placeholder="填写数值"
            disabled={locked}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => change?.(e.target.value.replace('。', '.'))}
          />
          {q.unit}
        </label>
        {!locked && (
          <small>
            {value && !valid(q, value)
              ? '请输入十进制数值，无需单位。'
              : q.tolerance
                ? '允许误差 ±' + q.tolerance
                : '若为小数，请填写准确值。'}
          </small>
        )}
      </div>
    )
  const options = q.type === 'boolean' ? ['正确', '错误'] : q.options
  return (
    <div className="answers">
      {options.map((text, i) => {
        const chosen =
          q.type === 'boolean' ? value === (i === 0) : Array.isArray(value) && value.includes(i)
        const correct = locked && (q.type === 'boolean' ? q.answer === (i === 0) : q.answer.includes(i))
        return (
          <button
            key={i}
            className={correct ? 'right' : chosen && locked ? 'wrong' : ''}
            aria-pressed={chosen}
            disabled={locked}
            onClick={() => {
              if (q.type === 'boolean') change?.(i === 0)
              else if (q.type === 'single') change?.([i])
              else {
                const prev = Array.isArray(value) ? value : []
                change?.(chosen ? prev.filter((n) => n !== i) : [...prev, i])
              }
            }}
          >
            <span>{label(i)}</span>
            {text}
            {correct ? (
              <CheckCircle2 size={18} />
            ) : chosen ? (
              locked ? (
                <CircleX size={18} />
              ) : (
                <Check size={18} />
              )
            ) : null}
          </button>
        )
      })}
      {!locked && q.type === 'multiple' && <small>可选多项，全部选对才得分。</small>}
    </div>
  )
}
function Feedback({ q, value, review = false }: { q: Question; value?: Answer; review?: boolean }) {
  const ok = grade(q, value)
  const long = q.type === 'essay' || q.type === 'calculation'
  return (
    <div className={'feedback ' + (ok ? 'ok' : 'bad')}>
      <h3>
        {ok ? <CheckCircle2 /> : <CircleX />}
        {long
          ? (q.type === 'essay' ? '自评' : '本题') + '得分 ' + earned(q, value) + ' / ' + possible(q)
          : ok
            ? '回答正确'
            : valid(q, value)
              ? '回答错误'
              : '未作答'}
      </h3>
      {!long && (
        <p>
          你的答案　<b>{display(q, value)}</b>　　 参考答案　<b>{display(q, q.answer)}</b>
        </p>
      )}
      <p>{q.explanation || '原题库未提供解析，请结合教材核对。'}</p>
      <div className="actions">
        {q.scenario && (
          <a className="btn primary" href={'#/' + labLink(q.scenario, q.step, review)}>
            <FlaskConical size={16} />
            {q.step === undefined ? '用原题参数推演' : '回看第 ' + q.step + ' 步'}
          </a>
        )}
        {topicById[q.topic] && (
          <a className="text-btn" href={'#/learn/' + q.topic}>
            <BookOpen size={16} />
            {topicById[q.topic].title}
            <ChevronRight size={15} />
          </a>
        )}
      </div>
    </div>
  )
}
function Figures({ q }: { q: Question }) {
  return q.images?.map((url, i) => {
    const local = window.oslabFiles?.[url]
    return local ? (
      <img key={i} src={local} className="book-figure" alt={'题图 ' + (i + 1)} />
    ) : (
      <a key={i} className="text-btn" href={url} rel="noreferrer" target="_blank">
        打开题图 {i + 1}（外部链接）
      </a>
    )
  })
}
function Clock({ end }: { end: number }) {
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const i = setInterval(() => tick(Date.now()), 500)
    return () => clearInterval(i)
  }, [])
  const s = Math.max(0, Math.ceil((end - now) / 1000))
  return (
    <b className={s < 60 ? 'red-text' : ''}>
      <Clock3 size={17} /> 剩余 {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
    </b>
  )
}
export function Quiz({ s }: { s: Session }) {
  const { set, start } = useApp()
  const [ask, confirm] = useState(false)
  const index = s.index,
    q = s.list[index],
    n = s.list.length,
    value = s.answers[index]
  const checked = s.marked.includes(index),
    exam = s.mode === 'exam',
    done = !!s.ended,
    assessing = !!s.submitted && !s.ended
  const essay = essayOf(value)
  const checking = !checked && q.type === 'essay' && !!essay?.checks
  const weighted = s.list.some((item) => possible(item) > 1)
  const filled = (item: Question, i: number) =>
    valid(item, s.answers[i]) || !!calculationOf(s.answers[i])?.values.some((v) => v.trim())
  const detail = points(s)
  const answered = s.list.filter((q, i) => valid(q, s.answers[i])).length
  const missed = s.list.filter((q, i) => !grade(q, s.answers[i]))
  const commit = () => {
    confirm(false)
    set((prev) => finish(prev))
    window.scrollTo(0, 0)
  }
  function edit(patch: Partial<Session>) {
    set((prev) =>
      !prev.current || prev.current.started !== s.started
        ? prev
        : prev.current.deadline &&
            Date.now() >= prev.current.deadline &&
            !prev.current.ended &&
            !prev.current.submitted
          ? finish(prev)
          : { ...prev, current: { ...prev.current, ...patch } },
    )
  }
  const goto = (i: number) => {
    edit({ index: i })
    window.scrollTo(0, 0)
  }
  return (
    <>
      <div className="crumbs">
        <a href="#/practice">
          <ArrowLeft size={16} />
          智能练习
        </a>
        <ChevronRight />
        {s.name}
        {assessing ? ' · 自评中' : done ? ' · 已交卷' : ''}
      </div>
      {assessing && (
        <p className="notice">已交卷，作答已锁定。还需自评 {n - s.marked.length} 题，完成后生成报告。</p>
      )}
      {done && (
        <div className="card report">
          <div className="score">
            {detail.percent}
            <small> 分</small>
          </div>
          <div>
            <h2>{s.deadline && s.ended === s.deadline ? '时间到，已自动交卷' : '已完成本次答题'}</h2>
            <p>
              {weighted ? '卷面 ' + detail.got + ' / ' + detail.total + ' 分 · 满分 ' : '答对 '}
              {score(s)} / {n} 题 · 用时 {Math.ceil((s.ended! - s.started) / 1000)} 秒
              {missed.length ? ' · 错题已收录' : ''}
            </p>
            {weighted && (
              <div className="final-breakdown">
                {(['客观题', '综合计算', '主观题自评'] as const).map((name, k) => {
                  const group = s.list
                    .map((item, i) => ({ item, i }))
                    .filter(
                      ({ item }) => (item.type === 'essay' ? 2 : item.type === 'calculation' ? 1 : 0) === k,
                    )
                  return (
                    group.length > 0 && (
                      <span key={name}>
                        {name} {group.reduce((n, { item, i }) => n + earned(item, s.answers[i]), 0)} /{' '}
                        {group.reduce((n, { item }) => n + possible(item), 0)}
                      </span>
                    )
                  )
                })}
              </div>
            )}
          </div>
          <div className="actions">
            {missed.length > 0 && (
              <button
                className="btn primary"
                onClick={() => {
                  start(session(missed, 'review', '本卷错题'))
                  window.scrollTo(0, 0)
                }}
              >
                <RotateCcw size={16} />
                重练错题
              </button>
            )}
            <a className="btn" href="#/practice">
              重新组卷
            </a>
            <a className="btn" href="#/revision">
              {s.name.startsWith('每日复习 · ') ? '返回每日任务' : '查看掌握度'}
            </a>
          </div>
        </div>
      )}
      {!done && !assessing && s.deadline && (
        <div className="mobile-timer">
          <Clock end={s.deadline} />
          <button
            type="button"
            className="text-btn"
            onClick={() => document.getElementById('answer-sheet')?.focus()}
          >
            答题卡 · {answered}/{n}
          </button>
        </div>
      )}
      <div className="quiz-layout in-session">
        <section className="card question stack">
          <div className="between">
            <QuestionMeta q={q} />
            <b>
              {index + 1} / {n}
            </b>
          </div>
          <h2 className="stem">{q.stem}</h2>
          <Figures q={q} />
          {q.note && <small className="question-rule">{q.note}</small>}
          <Responses
            q={q}
            value={value}
            locked={checked}
            change={(v) => edit({ answers: { ...s.answers, [index]: v } })}
          />
          {checked && <Feedback q={q} value={value} />}
          <div className="between">
            <button className="btn" disabled={!index || assessing} onClick={() => goto(index - 1)}>
              上一题
            </button>
            {checking ? (
              <button
                className="btn primary"
                onClick={() => {
                  set((prev) => mark(prev))
                  window.scrollTo(0, 0)
                }}
              >
                确认自评 · {earned(q, value)} 分
              </button>
            ) : !exam && !checked ? (
              <button
                className="btn primary"
                disabled={!filled(q, index)}
                onClick={() =>
                  q.type === 'essay' && essay
                    ? edit({ answers: { ...s.answers, [index]: { ...essay, checks: [] } } })
                    : set((prev) => mark(prev))
                }
              >
                {q.type === 'essay' ? '锁定并自评' : '提交答案'}
                <Check size={17} />
              </button>
            ) : index < n - 1 ? (
              <button className="btn primary" onClick={() => goto(index + 1)}>
                下一题
                <ArrowRight size={17} />
              </button>
            ) : done ? (
              <button className="btn primary" onClick={() => go('practice')}>
                结束回顾
              </button>
            ) : (
              <button className="btn primary" onClick={() => confirm(true)}>
                交卷评分
              </button>
            )}
          </div>
        </section>
        <aside id="answer-sheet" tabIndex={-1} className="card pad stack answer-sheet">
          <div className="between">
            <h2>
              <ListChecks />
              答题卡
            </h2>
            {!done && !assessing && s.deadline && <Clock end={s.deadline} />}
          </div>
          <div>
            <Progress value={done ? score(s) : exam && !assessing ? answered : s.marked.length} total={n} />
            <small>
              {done
                ? (weighted ? '满分题 ' : '答对 ') + score(s)
                : exam && !assessing
                  ? '已答 ' + answered
                  : '已判 ' + s.marked.length}{' '}
              / {n}
            </small>
          </div>
          <div className="sheet">
            {s.list.map((item, i) => {
              const result = s.marked.includes(i)
              return (
                <button
                  key={i}
                  aria-label={'第 ' + (i + 1) + ' 题'}
                  aria-current={index === i ? 'step' : undefined}
                  className={
                    result
                      ? grade(item, s.answers[i])
                        ? 'correct'
                        : earned(item, s.answers[i])
                          ? 'partial'
                          : 'incorrect'
                      : valid(item, s.answers[i])
                        ? 'filled'
                        : filled(item, i)
                          ? 'partial'
                          : ''
                  }
                  disabled={assessing && result}
                  onClick={() => goto(i)}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          <small>
            {done
              ? '绿色为正确，橙色为部分得分，红色为答错或未作答。点击题号查看解析。'
              : assessing
                ? '请选择尚未自评的题号。'
                : exam
                  ? '考试计时不会因离开页面暂停，到时自动交卷。橙色为未填完整的计算题。'
                  : '进度自动保存，提交答案后可查看解析。'}
          </small>
          {!done && !assessing && (
            <button className="btn stretch" onClick={() => confirm(true)}>
              交卷
            </button>
          )}
        </aside>
      </div>
      {ask && !done && !assessing && (
        <Dialog title="确认交卷" close={() => confirm(false)}>
          <p>
            共 {n} 题，已完整作答 {answered} 题。
            {weighted
              ? '计算题按小问给分，空白不得分。提交后锁定答案，有作答的主观题需逐题自评。'
              : n > answered
                ? '未作答的题目将计为错误并进入错题本。'
                : '交卷后可逐题回顾解析。'}
          </p>
          <div className="actions">
            <button className="btn" onClick={() => confirm(false)}>
              继续作答
            </button>
            <button className="btn primary" onClick={commit}>
              确认交卷
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}

export function Review({ due }: { due: boolean }) {
  const { p, start } = useApp()
  const [tab, choose] = useState(due ? 'due' : 'all'),
    [filter, select] = useState('all')
  const today = day(),
    all = mistakes(p)
  const filtered = all.filter((m) => filter === 'all' || groupFor(m.q.topic) === filter)
  const tabs = [
    ['all', '待掌握', filtered.filter((m) => m.stage < 3)],
    ['due', '今日到期', filtered.filter((m) => dueNow(m, today))],
    ['learned', '已掌握', filtered.filter((m) => m.stage === 3)],
  ] as const
  const list = tabs.find(([k]) => k === tab)![2]
  const [page, setPage] = useState(0),
    offset = Math.min(page, Math.max(0, Math.ceil(list.length / 10) - 1)) * 10
  return (
    <>
      <Heading
        title="错题本"
        info="首次订正后，隔 1 天、再隔 3 天各答对一次即掌握。提前重练不升级，答错重新计次。"
      >
        <button
          className="btn primary"
          disabled={!list.length}
          onClick={() =>
            start(
              session(
                list.slice(offset, offset + 10).map((m) => m.q),
                'review',
                '错题重练',
              ),
            )
          }
        >
          <RotateCcw size={17} />
          重练本页{list.length ? ' · ' + Math.min(10, list.length - offset) + ' 题' : ''}
        </button>
      </Heading>
      <div className="between filters">
        <div className="chips">
          {tabs.map(([key, label, items]) => (
            <button
              key={key}
              aria-pressed={tab === key}
              onClick={() => {
                choose(key)
                setPage(0)
              }}
            >
              {label} {items.length}
            </button>
          ))}
        </div>
        <select
          aria-label="按章节筛选"
          value={filter}
          onChange={(e) => {
            select(e.target.value)
            setPage(0)
          }}
        >
          <option value="all">全部章节</option>
          {all.some((m) => groupFor(m.q.topic) === 'extra') && (
            <option value="extra">教材其他章节与模拟卷</option>
          )}
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </div>
      {!list.length ? (
        <section className="card empty">
          <BookMarked />
          <h2>{!all.length ? '还没有错题' : '这个分组暂时没有题目'}</h2>
          <p>
            {!all.length
              ? '答错的题目会自动收录在这里，保留原题、作答和解析。'
              : '可以切换分组，或开始新练习。'}
          </p>
          <a className="btn primary" href="#/practice">
            去练习
            <ArrowRight size={16} />
          </a>
        </section>
      ) : (
        <div className="stack">
          {list.slice(offset, offset + 10).map((m) => (
            <article className="card pad mistake" key={m.q.id}>
              <div className="between">
                <QuestionMeta q={m.q} />
                <small>
                  错 {m.errors} 次 · {m.stage}/3 ·{' '}
                  {dueNow(m, today) ? '待复习' : m.stage === 3 ? '已掌握' : m.due + ' 复习'}
                </small>
              </div>
              <h3 className="stem">{m.q.stem}</h3>
              <Figures q={m.q} />
              {m.q.note && <small className="question-rule">{m.q.note}</small>}
              <div className="between">
                <details>
                  <summary>
                    <Lightbulb size={16} />
                    上次错因与解析
                  </summary>
                  <Responses q={m.q} value={m.last} locked />
                  <Feedback q={m.q} value={m.last} review />
                </details>
                <button className="btn light" onClick={() => start(session([m.q], 'review', '单题重练'))}>
                  重练
                </button>
              </div>
            </article>
          ))}
          {list.length > 10 && (
            <div className="between">
              <button className="btn" disabled={!offset} onClick={() => setPage(page - 1)}>
                上一页
              </button>
              <span>
                {offset / 10 + 1} / {Math.ceil(list.length / 10)}
              </span>
              <button
                className="btn"
                disabled={offset + 10 >= list.length}
                onClick={() => setPage(page + 1)}
              >
                下一页
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
