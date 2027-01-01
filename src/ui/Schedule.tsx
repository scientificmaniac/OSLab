import { useState } from 'react'
import { CalendarDays, ArrowRight, ChevronRight } from 'lucide-react'
import { day, session } from '../course/study'
import { doneToday, timetable, type Task } from '../course/schedule'
import { topicById } from '../course/topics'
import { Progress, useApp } from './app'

function groups(tasks: Task[]) {
  const result = new Map<string, string[]>()
  for (const { reason, q } of tasks) {
    if (!result.has(reason)) result.set(reason, [])
    result.get(reason)!.push(q.chapterName ?? topicById[q.topic].title)
  }
  return Array.from(result, ([reason, items]) => ({
    reason,
    count: items.length,
    titles: [...new Set(items)],
  }))
}

export default function Schedule() {
  const { p, set, start } = useApp()
  const today = day()
  const [editing, edit] = useState(false)
  const [current, ...next] = timetable(p)
  const done = doneToday(p).length
  const batch = current?.tasks.slice(0, 30) ?? []
  const resume = p.current && !p.current.ended && p.current.name === '每日复习 · ' + today
  return (
    <section className="card pad stack study-schedule">
      <div className="between">
        <h2>
          <CalendarDays />
          考前每日任务
        </h2>
        {current && (
          <button className="text-btn" onClick={() => edit(!editing)}>
            {editing ? '取消' : '调整计划'}
          </button>
        )}
      </div>
      {!current || editing ? (
        <>
          <p>
            {p.schedule && !current && '上次计划已结束。'}
            选好考试日期，每天优先订正到期错题，再按掌握度补弱、练新题。
          </p>
          <form
            className="schedule-form"
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              set({
                ...p,
                target: Number(form.get('target')),
                schedule: { exam: String(form.get('exam')), date: today, done: doneToday(p) },
              })
              edit(false)
            }}
          >
            <label>
              考试日期
              <input
                type="date"
                name="exam"
                required
                min={today}
                max="9999-12-31"
                defaultValue={current ? p.schedule?.exam : day(new Date(), 6)}
              />
            </label>
            <label>
              每日目标（题）
              <input type="number" name="target" required min="1" max="200" defaultValue={p.target} />
            </label>
            <button className="btn primary">{current ? '保存调整' : '生成计划'}</button>
          </form>
          <small>
            题量与学习设置同步。从生成计划起，任意练习中完整作答并判分的题目计入当天任务，同题每天只计一次。
          </small>
          {editing && (
            <button
              className="text-btn"
              onClick={() => {
                set({ ...p, schedule: undefined })
                edit(false)
              }}
            >
              结束计划，保留学习记录
            </button>
          )}
        </>
      ) : (
        <>
          <div>
            <div className="between">
              <b>
                {today === p.schedule?.exam ? '考试当天' : '今天'} · 已完成 {done} / {p.target} 题
              </b>
              <small>{p.schedule?.exam} 考试</small>
            </div>
            <Progress value={Math.min(done, p.target)} total={p.target} />
          </div>
          {resume && (
            <a className="btn primary" href="#/session">
              继续今日任务 <ChevronRight />
            </a>
          )}
          {!resume && batch.length > 0 && (
            <>
              <div>
                {groups(batch).map(({ reason, count, titles }) => (
                  <div key={reason} className="schedule-item">
                    <div>
                      <strong>{reason}</strong>
                      <p>
                        {titles.slice(0, 3).join('、')}
                        {titles.length > 3 ? ' 等 ' + titles.length + ' 项' : ''}
                      </p>
                    </div>
                    <b>{count} 题</b>
                  </div>
                ))}
              </div>
              <button
                className="btn primary"
                onClick={() =>
                  start(
                    session(
                      batch.map((t) => t.q),
                      'practice',
                      '每日复习 · ' + today,
                    ),
                  )
                }
              >
                开始今日任务 · {batch.length} 题 <ArrowRight />
              </button>
            </>
          )}
          {done >= p.target ? (
            <p>今天的计划已完成。{next.length ? '明天再来复习。' : '可以回看错题和考前速查。'}</p>
          ) : (
            <small>每轮最多 30 题。完整作答并判分后计入进度，同一题每天只计一次。</small>
          )}
          {next.length > 0 && (
            <details>
              <summary>接下来 {next.length} 天的安排</summary>
              <small>每次打开都按最新记录滚动预排一周，最多排到考试当天。未完成的到期题会顺延。</small>
              {next.map((d) => (
                <div className="schedule-next" key={d.date}>
                  <b>
                    {d.date}
                    {d.date === p.schedule?.exam ? ' · 考试当天' : ''}
                  </b>
                  {groups(d.tasks).map(({ reason, count, titles }) => (
                    <p key={reason}>
                      {reason} {count} 题 · {titles.slice(0, 2).join('、')}
                      {titles.length > 2 ? '等' : ''}
                    </p>
                  ))}
                  {d.tasks.length < p.target && <p>当天再补充 {p.target - d.tasks.length} 道算法题</p>}
                </div>
              ))}
            </details>
          )}
        </>
      )}
    </section>
  )
}
