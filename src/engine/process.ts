import { check, field, integer, tokens, type Lab, type Step, type Operation } from './core'
export const stateNames = ['新建', '就绪', '运行', '阻塞', '终止']
const transitions: Record<string, [number, number, string]> = {
  接纳: [0, 1, '所需资源就位，进入就绪队列等待处理机。'],
  调度: [1, 2, '调度程序选中该进程，恢复现场后占用 CPU。'],
  抢占: [2, 1, '进程仍有运行条件，但需要让出 CPU，重新排队。'],
  等待: [2, 3, '运行中的进程请求 I/O 或等待其他事件，主动让出 CPU。'],
  唤醒: [3, 1, '所等事件完成。进程重新具备运行条件，仍需调度才能执行。'],
  退出: [2, 4, '进程结束，占用的资源由系统回收。'],
}
export const processLab: Lab = {
  id: 'process',
  topic: '2.2',
  name: '进程状态转换',
  description: '追踪一个进程从创建到退出的五种状态。',
  rule: '五状态模型，初态为新建。一次只处理一个事件，若事件不合法则停在原状态，指出原因。',
  fields: [
    field('events', '事件流', '空格分隔，最多 24 项。可用事件为接纳、调度、抢占、等待、唤醒、退出。'),
  ],
  presets: {
    'I/O 等待': { events: '接纳 调度 等待 唤醒 调度 抢占 调度 退出' },
    时间片用尽: { events: '接纳 调度 抢占 调度 抢占 调度 退出' },
    错误唤醒: { events: '接纳 调度 等待 调度' },
  },
  run({ events }) {
    let state = 0,
      runs = 0,
      blocks = 0
    const steps: Step[] = [
      {
        title: '创建进程',
        why: '操作系统为进程建立控制块 PCB。此时进程处于新建态。',
        visual: { type: 'states', state },
      },
    ]
    for (const event of tokens(events)) {
      check(Object.hasOwn(transitions, event), `无法识别事件「${event}」`)
      const [previous, next, why] = transitions[event]
      if (previous !== state) {
        steps.push({
          title: `无法执行「${event}」`,
          why: `当前为${stateNames[state]}态。「${event}」的起点应为${stateNames[previous]}态，本次停止推演。`,
          visual: { type: 'states', state },
        })
        break
      }
      state = next
      if (state === 2) runs++
      if (state === 3) blocks++
      steps.push({
        title: `${event} · ${stateNames[previous]} → ${stateNames[state]}`,
        why,
        visual: { type: 'states', state, previous },
        stats: [
          ['当前状态', stateNames[state]],
          ['获得 CPU', runs + ' 次'],
          ['发生阻塞', blocks + ' 次'],
        ],
      })
    }
    return {
      steps,
      metrics: { runs, blocks, state },
      summary: `停在${stateNames[state]}态，共获得 CPU ${runs} 次，阻塞 ${blocks} 次。`,
    }
  },
}

export const buffer: Lab = {
  id: 'buffer',
  topic: '3.2',
  name: '生产者与消费者',
  description: '观察 P、V 操作与缓冲区中的等待和唤醒。',
  rule: 'P 先减 1，负则阻塞；V 先加 1，非正则唤醒。每项代表一个新线程，先申请资源再互斥访问。当前线程释放后，优先让被唤醒者继续，等待队列先进先出。',
  fields: [
    field('size', '缓冲区容量', '1～8，初始为空'),
    field('events', '操作序列', 'P 代表一次生产请求，C 代表一次消费请求。用空格分隔，最多 18 项。'),
  ],
  presets: {
    先消费后生产: { size: '3', events: 'C P P C P' },
    满缓冲等待: { size: '2', events: 'P P P C C C' },
    连续消费: { size: '3', events: 'P C C C P' },
  },
  run(p) {
    const size = integer(p.size, 1, 8),
      items: number[] = [],
      steps: Step[] = []
    const sem = { empty: size, full: 0, mutex: 1 }
    type Task = { name: string; produce: boolean }
    const waiting: Task[] = []
    let counter = 0,
      blocked = 0
    type Action = Extract<Operation, { type: 'buffer' }>['active']
    const snap = (
      title: string,
      why: string,
      actor?: string,
      active?: Action,
      item?: number,
      woke?: string,
    ) =>
      steps.push({
        title,
        why,
        operation:
          actor && active
            ? { type: 'buffer', actor, active, item, woke, waiting: waiting.map((t) => t.name) }
            : undefined,
        visual: {
          type: 'slots',
          slots: Array.from({ length: size }, (_, i) => items[i] ?? '—'),
          caption: 'FIFO 缓冲区 · 左侧先取出',
        },
        stats: [
          ['empty', sem.empty],
          ['full', sem.full],
          ['mutex', sem.mutex],
          ['阻塞队列', waiting.map((t) => t.name).join('、') || '无'],
        ],
      })
    snap(
      '初始化信号量',
      'empty 计空位，full 计产品，mutex 保护缓冲区。资源已被预订但尚未操作时，信号量与实际数量会短暂不同。',
    )
    function execute(task: Task, woken = false) {
      const { name, produce } = task
      const take = produce ? 'empty' : 'full',
        give = produce ? 'full' : 'empty'
      if (!woken) {
        sem[take]--
        const wait = sem[take] < 0
        if (wait) {
          waiting.push(task)
          blocked++
        }
        snap(
          `${name} · P(${take})`,
          `${take} 减 1 后为 ${sem[take]}。${wait ? '资源不足，进入阻塞队列，不占用互斥锁。' : '成功预订一个' + (produce ? '空位。' : '产品。')}`,
          name,
          'reserve',
        )
        if (wait) return
      }
      sem.mutex--
      snap(
        `${name} · P(mutex)`,
        (woken ? '唤醒后从原 P 操作之后继续，无需重复申请。' : '') + '进入临界区。',
        name,
        'lock',
      )
      const product = produce ? ++counter : items.shift()
      if (produce) items.push(product!)
      snap(
        name + (produce ? ' · 放入产品' : ' · 取出产品'),
        `当前有 ${items.length} 件产品。此时仍持有互斥锁。`,
        name,
        produce ? 'insert' : 'remove',
        product,
      )
      sem.mutex++
      snap(`${name} · V(mutex)`, '退出临界区，先释放互斥锁。', name, 'release')
      sem[give]++
      const wake = sem[give] <= 0 ? waiting.shift() : undefined
      snap(
        `${name} · V(${give})`,
        `${give} 加 1。${wake ? '把资源交给被唤醒的 ' + wake.name + '。' : '暂无等待该资源的线程。'}`,
        name,
        'signal',
        undefined,
        wake?.name,
      )
      if (wake) execute(wake, true)
    }
    tokens(p.events.toUpperCase(), 18).forEach((v, i) => {
      check(v === 'P' || v === 'C', '请求只支持 P（生产）和 C（消费）')
      execute({ name: v + (i + 1), produce: v === 'P' })
    })
    return {
      steps,
      metrics: { blocked, waiting: waiting.length, items: items.length, empty: sem.empty, full: sem.full },
      summary: `共发生 ${blocked} 次阻塞，仍等待 ${waiting.length} 个线程，缓冲区剩 ${items.length} 件产品。`,
    }
  },
}
export const mail: Lab = {
  id: 'mail',
  topic: '3.6',
  name: '有界信箱通信',
  description: '比较阻塞与非阻塞方式下的收发结果。',
  rule: '单个 FIFO 信箱，每条指令来自独立进程。满时发送、空时接收，按所选策略等待或立即失败。有接收者等待时直接交付。',
  fields: [
    field('algo', '通信方式', undefined, ['阻塞', '非阻塞']),
    field('size', '信箱容量', '1～8'),
    field('events', '请求序列', 'S 表示发送新消息，R 表示接收，空格分隔'),
  ],
  presets: {
    空信箱接收: { algo: '阻塞', size: '2', events: 'R S S R S' },
    溢出重试: { algo: '非阻塞', size: '2', events: 'S S S R S R R R' },
  },
  run(p) {
    const size = integer(p.size, 1, 8),
      queue: string[] = [],
      waiting: string[] = [],
      steps: Step[] = []
    let delivered = 0,
      failed = 0,
      seq = 0
    const snap = (title: string, why: string, actor?: string, deliveredMessage?: string, refused = false) =>
      steps.push({
        title,
        why,
        visual: {
          type: 'slots',
          slots: Array.from({ length: size }, (_, i) => queue[i] ?? '—'),

          caption: '信箱 · 从左侧接收',
        },
        operation: actor
          ? { type: 'mail', actor, waiting: [...waiting], delivered: deliveredMessage, refused }
          : undefined,
        stats: [
          ['已交付', delivered],
          ['失败', failed],
          ['等待', waiting.join('、') || '无'],
        ],
      })
    snap('创建信箱', '信箱暂时没有消息。')
    tokens(p.events.toUpperCase()).forEach((v, i) => {
      check(v === 'S' || v === 'R', '请求只支持 S 和 R')
      const send = v === 'S',
        id = send ? 'M' + ++seq : 'R' + (i + 1)
      const title = send ? '发送 ' + id : '接收请求 ' + id
      let why = ''
      let deliveredMessage: string | undefined
      const failures = failed
      if ((send && queue.length === size) || (!send && !queue.length)) {
        const block = p.algo === '阻塞'
        if (block) waiting.push(id)
        else failed++
        why = (send ? '信箱已满' : '信箱为空') + (block ? '，请求进入等待队列。' : '，立即返回失败。')
      } else if (send) {
        if (waiting.length) {
          delivered++
          deliveredMessage = id
          why = `${id} 直接交付给等待中的 ${waiting.shift()}。`
        } else {
          queue.push(id)
          why = `${id} 加入信箱尾部。`
        }
      } else {
        delivered++
        deliveredMessage = queue.shift()
        why = `收到队首消息 ${deliveredMessage}。`
        if (waiting.length) {
          const m = waiting.shift()!
          queue.push(m)
          why += `唤醒等待的发送进程，${m} 进入信箱。`
        }
      }
      snap(title, why, id, deliveredMessage, failed > failures)
    })
    return {
      steps,
      metrics: { delivered, failed, waiting: waiting.length },
      summary: `成功交付 ${delivered} 条消息，${waiting.length} 个请求仍在等待，${failed} 个请求失败。`,
    }
  },
}
