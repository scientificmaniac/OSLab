# 调研与教材映射

## 课程范围

参考清华大学出版社的[版次与内容说明](https://www.tup.tsinghua.edu.cn/bookscenter/book_08804101.html?cbt=2024)及[完整目录](https://www.tup.tsinghua.edu.cn/bookscenter/bookcatalog?id=08804101)。郁红英、王磊、王宁宁、武磊、李春强编著，《计算机操作系统（第4版·微课视频版）》，2022 年，ISBN 9787302577614。

本项目依据公开的章节结构和知识范围组织期末复习。未取得或导入教师专属资料、微课、课后习题和配套解答。所有知识卡、题目、解析、模拟参数和图形均独立编写。页码可能随印次变化，站内按节号定位。覆盖第 0～10 章的 55 个二级节号。首页优先排列原有第 2～8 章，另设基础与引论、系统实例。第 11 章系统安全暂未纳入。

| 学习模块 | 节号范围 | 动手验证 |
|---|---|---|
| 基础与引论 | 第 0、1 章 | 中断与系统调用、寻址与多核加速算例 |
| 进程管理 | 2.1～2.4 | 阻塞与唤醒、抢占、非法状态转换 |
| 同步与通信 | 3.1～3.6 | 缓冲区 P/V、有界信箱阻塞语义 |
| 调度与死锁 | 4.1～4.5 | 同一组进程切换调度策略，试分配与安全性检查 |
| 存储管理 | 第 5、6 章 | 动态分区、分页地址、驻留集和页面淘汰 |
| 设备管理 | 7.1～7.5 | 比较同一请求队列的磁头轨迹 |
| 文件管理 | 8.1～8.6 | 固定磁盘布局，对比分配策略、碎片与额外块 |
| 系统实例 | 第 9、10 章 | Windows 工作集、Linux 进程与文件描述符 |

系统实例另核对了 [Windows 工作集](https://learn.microsoft.com/en-us/windows/win32/memory/working-set)、[IRP](https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/i-o-request-packets)、[Linux VFS](https://www.kernel.org/doc/html/latest/filesystems/vfs.html) 与 [fork](https://man7.org/linux/man-pages/man2/fork.2.html) 的公开说明。

第 3.5 节用两个实际场景讨论锁的选择。关于 Windows 进程内临界区的边界和 Linux 原始自旋锁的规则，可另查 [Microsoft Learn](https://learn.microsoft.com/en-us/windows/win32/sync/critical-section-objects) 和 [Linux 内核文档](https://docs.kernel.org/locking/locktypes.html)。节号覆盖表示有对应知识卡和练习，未逐一讲解所有三级标题。

## 开源设计调研

先阅读以下项目的公开介绍、文档和示例，再确定本站结构。未引入其实现、题目或视觉素材。

| 参考对象 | 观察 | 本项目的选择 |
|---|---|---|
| [OSTEP homework](https://github.com/remzi-arpacidusseau/ostep-homework) 和 [调度练习说明](https://github.com/remzi-arpacidusseau/ostep-homework/tree/master/cpu-sched) | 可以先做题，再以相同输入求解核对 | 动态题保留完整参数与题目快照。错题复做不换数据，解析能跳转对应推演 |
| [OScope](https://github.com/SwayamprakashPatro/OScope) | 模拟逻辑输出帧序列，播放器负责呈现 | 用 TypeScript 纯函数产生不可依赖界面的轨迹和可判分指标。不同算法共用步进、回退和跳转，视图按数据结构区分 |
| [OS Simulator](https://github.com/Rudr-1705/OS-Simulator) | 浏览器直接操作多类算法，按操作系统主题组织 | 将实验关联到教材节号，学习、练习、回看错因互通。保留无需账户的静态部署能力 |
| [OSched](https://github.com/pulge/os-scheduling) | 甘特图和磁盘折线配合统计量 | 一份输入在多种策略下核对结果，说明平局、回绕、片末入队等边界约定 |

选型以可解释性和离线可运行的计算为先。出题只使用本地选题规则与参数化场景，无模型密钥或远程推理依赖。讲解与各实验的约定是本项目的教学模型，其他课堂口径下需先核对再比较数值。
