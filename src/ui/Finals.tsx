import { BookOpenCheck, Calculator, FilePenLine, Timer } from 'lucide-react'
import { calculations, essays, papers, paperQuestions } from '../course/finals'
import { session } from '../course/study'
import {
  calculationOf,
  earned,
  essayOf,
  partCorrect,
  possible,
  type Answer,
  type Question,
} from '../course/questions'
import { Heading, useApp } from './app'

export function Finals() {
  const { p, start } = useApp()
  return (
    <>
      <Heading
        back="revision"
        backText="期末复习"
        title="大题与模拟卷"
        info="先独立作答，再核对中间步骤和得分点。全程在本机保存。"
      >
        {p.current && (
          <a className="btn" href="#/session">
            {p.current.ended ? '查看上次结果' : '继续上次答题'}
          </a>
        )}
      </Heading>
      <div className="stack">
        <section className="card pad stack">
          <h2>
            <Timer />
            限时模拟 · 60 分钟
          </h2>
          <p>
            每卷 100 分。单选 6 题、多选 2 题、判断 2 题共 20 分，综合计算 4 题共 60 分，主观题 2 题共 20
            分。交卷后按要点自评，失分题进入错题本。
          </p>
          <div className="paper-picker">
            {papers.map((paper, i) => (
              <button
                key={paper.name}
                onClick={() => start(session(paperQuestions(paper), 'exam', paper.name, 60))}
              >
                <b>{paper.name}</b>
                <span>{i ? '抢占调度、页面置换、磁盘与缓冲' : '时间片轮转、银行家、分页与文件索引'}</span>
                <strong>开始答卷 →</strong>
              </button>
            ))}
          </div>
        </section>
        <div className="case-picker">
          {[calculations, essays].map((items, i) => (
            <section key={i} className="card pad stack">
              <h2>
                {i ? <FilePenLine /> : <Calculator />}
                {i ? '主观题自评' : '综合计算'} · {items.length} 题
              </h2>
              <small>
                {i
                  ? '先写出答案并锁定，再对照 5 个得分点自评，每项 2 分。'
                  : '每题 3 个数值小问，独立计分，每问 5 分。可在演算区保留过程。'}
              </small>
              <div>
                {items.map((q) => (
                  <button
                    className="case-entry"
                    key={q.id}
                    onClick={() => start(session([q], 'practice', q.title))}
                  >
                    <span>{q.topic}</span>
                    <b>{q.title}</b>
                    <BookOpenCheck size={18} />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  )
}

type FormProps = { value?: Answer; change?: (a: Answer) => void; locked: boolean }
export function Calculation({
  q,
  value,
  change,
  locked,
}: FormProps & { q: Extract<Question, { type: 'calculation' }> }) {
  const a = calculationOf(value) ?? { values: q.answer.map(() => ''), work: '' }
  return (
    <div className="stack calculation">
      {q.parts.map((part, i) => {
        const ok = partCorrect(q.answer[i], a.values[i])
        return (
          <div key={i} className="calc-part">
            <label>
              <span>
                （{i + 1}）{part.label} · 5 分
              </span>
              <span className="calc-field">
                <input
                  type="text"
                  aria-label={part.label}
                  inputMode="decimal"
                  maxLength={40}
                  value={a.values[i]}
                  disabled={locked}
                  placeholder="填写数值"
                  onChange={(e) =>
                    change?.({
                      ...a,
                      values: a.values.map((v, j) => (j === i ? e.target.value.replace('。', '.') : v)),
                    })
                  }
                />
                {part.unit}
              </span>
            </label>
            {locked && (
              <p>
                <b className={ok ? 'green-text' : 'red-text'}>
                  {ok ? '答对 +5' : '未得分'} · {q.answer[i]} {part.unit}
                </b>
                <br />
                {part.solution}
              </p>
            )}
          </div>
        )
      })}
      <label>
        演算过程（选填，不计分）
        <textarea
          maxLength={3000}
          rows={3}
          value={a.work}
          disabled={locked}
          onChange={(e) => change?.({ ...a, work: e.target.value })}
          placeholder="记下时间线、矩阵或中间算式，交卷后可对照查看"
        />
      </label>
      {!locked && <small>只填十进制数值，无需单位。各小问独立判分，空白或无效数值不得分。</small>}
    </div>
  )
}

export function Essay({
  q,
  value,
  change,
  locked,
}: FormProps & { q: Extract<Question, { type: 'essay' }> }) {
  const a = essayOf(value) ?? { text: '' }
  const checks = a.checks ?? []
  return (
    <div className="stack essay">
      <label>
        你的作答
        <textarea
          maxLength={3000}
          rows={6}
          value={a.text}
          readOnly={locked || !!a.checks}
          placeholder="分点作答，可写伪代码。提交后对照参考答案自评。"
          onChange={(e) => change?.({ text: e.target.value })}
        />
      </label>
      {(locked || a.checks) && (
        <>
          <div className="model-answer">
            <h3>参考作答</h3>
            <p>{q.answer}</p>
          </div>
          <fieldset className="rubric">
            <legend>
              按要点自评 · {earned(q, value)} / {possible(q)} 分
            </legend>
            {!locked && (
              <small>答案已锁定。只勾选自己写出的要点，同义表达也计分。没有命中可直接确认 0 分。</small>
            )}
            {q.rubric.map((item, i) => (
              <label key={item}>
                <input
                  type="checkbox"
                  checked={checks.includes(i)}
                  disabled={locked}
                  onChange={(e) =>
                    change?.({
                      ...a,
                      checks: e.target.checked ? [...checks, i] : checks.filter((n) => n !== i),
                    })
                  }
                />
                <span>{item}</span>
                <small>2 分</small>
              </label>
            ))}
          </fieldset>
        </>
      )}
    </div>
  )
}
