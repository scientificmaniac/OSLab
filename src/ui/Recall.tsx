import { useState } from 'react'
import { Eye, EyeOff, Printer, ChevronRight } from 'lucide-react'
import { coreModules, moduleFor } from '../course/topics'
import { Heading, Icon } from './app'

const cards = [
  [
    '2.1',
    '并发与并行怎么区分？',
    '并发强调同一时段交替或重叠推进。并行要求同一时刻在多个执行单元上同时运行。',
  ],
  [
    '2.2',
    '进程为什么要先就绪？',
    '阻塞等事件，就绪等 CPU。唤醒让阻塞变就绪，调度才让就绪变运行。抢占使运行回到就绪。',
  ],
  [
    '2.4',
    '同进程线程共享哪些内容？',
    '通常共享代码、全局数据、堆和打开文件。程序计数器、寄存器现场和栈各自保留。',
  ],
  [
    '3.1',
    '信号量何时阻塞、何时唤醒？',
    '记录型 P 先减，结果 < 0 时等待。V 先加，结果 ≤ 0 时唤醒一名等待者。负值的绝对值为等待数。',
  ],
  [
    '3.2',
    '空缓冲初值与操作顺序？',
    'empty = 容量，full = 0，mutex = 1。先 P 资源再 P 互斥，操作后 V 互斥再 V 另一资源。',
  ],
  ['3.6', '信箱满与信箱空各影响谁？', '满时发送、空时接收可能受阻。阻塞调用等待，非阻塞调用立即返回状态。'],
  [
    '4.1',
    '周转、响应、等待如何算？',
    '周转 = 完成 − 到达。带权周转 = 周转 ÷ 服务。响应 = 首次运行 − 到达。无 I/O 时等待 = 周转 − 服务。',
  ],
  [
    '4.2',
    'SJF、SRTF、RR、HRRN 如何选择？',
    'SJF 看就绪任务的服务时长。SRTF 选剩余最短，可抢占。RR 取队首。HRRN 取 1 + 等待 ÷ 服务的最大值。',
  ],
  [
    '4.4',
    '银行家安全序列怎么找？',
    'Need = Max − Allocation。Work 初值取可用量。找未完成且 Need ≤ Work 的进程，Work 加回其 Allocation。无法继续不一定已经死锁。',
  ],
  [
    '5.3',
    '页式地址如何变换？',
    '页号 = ⌊地址 ÷ 页大小⌋，偏移取余。物理地址 = 块号 × 页大小 + 偏移。1 KiB = 1024 B。',
  ],
  [
    '5.4',
    '如何判断段内越界？',
    '段号合法后还需 0 ≤ 偏移 < 段长。物理地址 = 段基址 + 偏移。段页式先找段对应的页表。',
  ],
  [
    '6.2',
    '缺页和置换如何区分？',
    '装入空框也计缺页。换出时 FIFO 看装入先后，LRU 回顾上次访问，OPT 看最远下次使用。缺页率 = 缺页数 ÷ 访问数。',
  ],
  [
    '7.2',
    '中断、DMA 与通道怎么区分？',
    '中断通知 CPU，DMA 可成块搬运，通道能独立执行一组 I/O 指令。DMA 仍需 CPU 设置参数。',
  ],
  [
    '7.4',
    '磁盘移动与旋转延迟怎么算？',
    '从起点开始累加相邻柱面差的绝对值。转速 r RPM 时平均旋转等待为 30000 ÷ r ms。SCAN 到端点，LOOK 到最远请求。',
  ],
  [
    '7.5',
    '理想双缓冲处理 n 块耗时？',
    '两独立阶段单块耗时分别为 a、b。总耗时 = a + (n − 1) × max(a,b) + b，忽略切换开销。',
  ],
  [
    '8.2',
    '定长记录如何定位？',
    '不跨块时每块记录数 m = ⌊块长 ÷ 记录长⌋。从 0 编号，记录 i 在逻辑块 ⌊i ÷ m⌋，块内序号为 i mod m。',
  ],
  [
    '8.3',
    '硬链接与符号链接有什么差别？',
    '硬链接提供同一 inode 的另一个名字。符号链接保存路径，目标移走后可能失效。',
  ],
  [
    '8.4',
    '数据块、索引与位图怎么算？',
    '数据块数 = ⌈文件长 ÷ 块长⌉。索引容量 = ⌊块长 ÷ 指针长⌋。N 个块的位图至少需要 ⌈N ÷ 8⌉ 字节。',
  ],
]
export default function Recall() {
  const [hidden, set] = useState<string[]>([])
  return (
    <section className="recall">
      <Heading back="" title="考前速查" info="先遮住答案，试着复述。点击问题核对答案，点击节号回到知识点。">
        <div className="actions">
          <button className="btn" onClick={() => window.print()}>
            <Printer size={16} />
            打印完整版
          </button>
          <button className="btn primary" onClick={() => set(hidden.length ? [] : cards.map(([id]) => id))}>
            {hidden.length ? <Eye /> : <EyeOff />}
            {hidden.length ? '显示全部' : '遮住答案'}
          </button>
        </div>
      </Heading>
      <div className="recall-grid">
        {coreModules.map((m) => (
          <section key={m.id} className="card pad">
            <h2>
              <Icon name={m.id} size={34} />
              {m.title}
            </h2>
            {cards
              .filter(([id]) => moduleFor(id).id === m.id)
              .map(([id, question, answer]) => (
                <div key={id}>
                  <div className="between">
                    <button
                      aria-expanded={!hidden.includes(id)}
                      onClick={() =>
                        set(hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id])
                      }
                    >
                      {question}
                    </button>
                    <a className="text-btn" href={'#/learn/' + id}>
                      {id}
                      <ChevronRight size={14} />
                    </a>
                  </div>
                  <p className={hidden.includes(id) ? 'covered' : ''}>{answer}</p>
                </div>
              ))}
          </section>
        ))}
      </div>
    </section>
  )
}
