import { courses, counts, mathMinor } from './unsw-records.js'

// Extra course annotations are original summaries of the relevant unit pages.
// The hand-authored study paths have their own teaching notes in unsw.js.
const annotations = {
  COMP1010: ['计算思维导论','通过 Python 编程把实际问题表示为计算任务，学习如何把问题拆成可执行步骤。'],
  COMP1337: ['网络安全基础','介绍数字系统、信息资产与常见风险，讨论安全团队的职责和防护原则。'],
  COMP1911: ['计算入门 1A','面向非计算机专业学生的编程入门，学习如何用代码表达问题、测试与改进程序。'],
  COMP1939: ['网络安全工作坊 1','结合受控实践任务，训练安全评估中的职业规范、协作与记录能力。'],
  COMP2020: ['人工智能基础','从逻辑、线性代数、概率统计和机器学习入手，理解人工智能如何表示信息并作出判断。'],
  COMP2121: ['微处理器与接口','学习微处理器架构、汇编语言和输入输出接口，理解软件如何控制外部设备。'],
  COMP2218: ['以人为中心的安全设计','研究人类行为与数字系统之间的关系，评估安全设计是否适合真实用户。'],
  COMP2949: ['网络安全工作坊 2','综合运用已有系统与安全知识，围绕防护需求完成实践项目并评估结果。'],
  COMP3121: ['算法设计与分析','比较分治、贪心和动态规划方法，解释算法正确性、性能与适用范围。'],
  COMP3142: ['软件测试与质量保证','在有限预算和时间内设计测试方法，比较测试结果和质量指标对软件交付决策的意义。'],
  COMP3211: ['计算机体系结构','研究指令、微处理器以及软件与硬件之间的接口，理解系统设计如何影响程序性能。'],
  COMP3443: ['Web 应用安全与测试','研究浏览器和网络服务的安全边界，结合质量保证流程评估 Web 软件的设计。'],
  COMP3444: ['隐私工程','分析机构如何收集和使用个人数据，讨论将隐私需求落实到软件设计的办法。'],
  COMP3445: ['数字取证','学习如何记录和保存数字证据，结合专业规范分析证据与报告的可信度。'],
  COMP3446: ['云安全','研究云基础设施的安全架构与运营要求，了解监测、治理和事件响应的协作方式。'],
  COMP3601: ['嵌入式系统设计项目','在预算和里程碑约束下协作开发嵌入式系统，整合软件、数字电路与电子工程知识。'],
  COMP3891: ['进阶操作系统','分析进程、线程、文件系统、内存与调度，并在教学操作系统中实现扩展组件。'],
  COMP3901: ['专题项目 A','跟随导师开展小型研究或软件开发，围绕一个开放问题制定计划并评估成果。'],
  COMP3902: ['专题项目 B','在导师指导下完成更大规模的独立研究或系统开发，检验技术选择并说明结果。'],
  COMP3959: ['网络安全综合项目','通过综合实践考察协作、判断和专业沟通能力，展示网络安全学位的学习成果。'],
  COMP4336: ['移动数据网络','学习无线传播、调制和移动通信网络原理，比较 Wi-Fi、蜂窝网络与物联网协议。'],
  COMP4431: ['游戏设计工作坊','通过游戏原型研究玩法、叙事和交互，分析哪些规则能产生乐趣并保持游戏平衡。'],
  COMP4511: ['用户界面设计与构建','在已有的人机交互知识上实现界面项目，并检验可用性与设计目标是否一致。'],
  COMP4601: ['硬件加速设计项目','通过高层次综合和 FPGA 原型，设计加速器并比较性能、功耗与硬件资源消耗。'],
  COMP4930: ['工程研究论文 A'], COMP4931: ['工程研究论文 B'],
  COMP4951: ['工程研究论文 A'], COMP4952: ['工程研究论文 B'], COMP4953: ['工程研究论文 C'],
  COMP4961: ['计算机科学论文 A'], COMP4962: ['计算机科学论文 B'], COMP4963: ['计算机科学论文 C'],
  COMP6452: ['区块链软件架构','分析分布式账本在应用架构中承担的角色，比较数据共享、业务协作与运维方面的设计选择。'],
  COMP6721: ['程序设计与形式化方法','研究如何用结构化设计和可解释的推理让程序易于维护，讨论多种程序正确性标准。'],
  COMP6733: ['物联网实验设计','通过传感器、低功耗通信与信号处理实验，研究设备如何收集、融合和解释环境数据。'],
  COMP6752: ['并发系统建模','比较不同并发模型如何表达通信、同步和状态变化，分析系统是否具备预期行为。'],
  COMP6991: ['Rust 与现代编程','用 Rust 探索类型、多态、并发和内存安全，比较编程语言设计对开发、测试与维护的影响。'],
  COMP9243: ['分布式系统','从客户端与服务端的协作出发，研究分布式存储、并发控制、容错与恢复机制。'],
  COMP9301: ['网络安全项目','围绕自选的安全研究或系统开发问题，在导师指导下提出方案并评估成果。'],
  COMP9302: ['网络安全项目 B','在导师指导下开展较大规模的安全研究或开发项目，训练独立研究与成果沟通。'],
  COMP9332: ['网络路由与交换','研究分组网络的路由和交换结构，比较有连接与无连接网络中的算法及协议。'],
  ELEC3114: ['控制系统','学习用数学模型描述动态系统，分析反馈、稳定性和控制器设计对系统响应的影响。'],
  MMAN3200: ['线性系统与控制','学习动态系统建模、反馈和稳定性分析，探讨这些方法在流量控制和温度调节等系统中的应用。'],
  MTRN4030: ['工程系统优化方法','围绕制造与机电系统的设计学习梯度法、线性规划和二次规划，比较不同求解方法的适用范围。'],
  PSYC1111: ['心理与行为测量','学习如何提出可以验证的心理学问题，比较研究设计，并用描述性统计分析观察数据。'],
  PSYC2001: ['心理研究方法 2','用推断统计研究实验和相关性数据，讨论假设检验、区间估计以及统计功效。'],
  PSYC2071: ['知觉与认知','研究感觉编码、知觉组织、物体识别、注意力和记忆，比较解释心理过程的主要模型。'],
  PSYC3221: ['视觉与大脑','从理论、生理和计算三个角度研究视觉，分析大脑如何从感官信息中理解环境。'],
  MATH1131: ['数学 1A'], MATH1231: ['数学 1B'],
  MATH2069: ['数学 2A','通过工程和物理问题学习向量微积分和复分析，研究空间曲线与多元函数优化。'],
  MATH2089: ['数值方法与统计','讨论计算机处理实数时的近似误差，学习数值求导与积分，并用统计方法分析工程数据。'],
  MATH2099: ['数学 2B','从向量空间、正交化和矩阵分解出发，学习线性代数在微分方程中的应用，并修读概率统计。'],
  MATH2111: ['高等多元微积分','把单变量函数的极限与连续性推广到多变量映射，进一步研究可微性、梯度与积分。'],
  MATH2121: ['微分方程理论与应用','从一年级微分方程扩展到常微分方程和偏微分方程，学习判断方程的类型与选择求解方法。'],
  MATH2221: ['高等微分方程理论与应用','从常系数方程过渡到变系数二阶方程，研究偏微分方程和边值条件对解的影响。'],
  MATH2241: ['大气与海洋动力学导论','从运动方程出发建立简化模型，分析大气和海洋环流，判断不同物理假设对模型的影响。'],
  MATH2301: ['数学计算','用 MATLAB 和 Python 实验浮点数运算，研究非线性方程、数值积分和初值问题的近似解。'],
  MATH2400: ['有限数学','学习与计算机科学相关的整数和模运算，从例子出发理解有限数学中的结构和规律。'],
  MATH2521: ['复分析','学习全纯函数、泰勒和洛朗级数、复积分与留数，理解柯西定理的条件和应用。'],
  MATH2601: ['高等线性代数','深入研究向量空间、基、维数和线性变换，并比较实数和复数向量空间中的内积。'],
  MATH2621: ['高等复分析','研究解析函数、级数展开、复积分与留数的理论，学习如何严格论证复分析中的结论。'],
  MATH2701: ['抽象代数与分析基础','讨论公理化思想如何改变数学论证，学习通过定义与公理建立代数和分析的理论。'],
  MATH3041: ['现实系统数学建模','选取日常生活与自然现象中的问题，明确假设、构建数学模型，并判断模型能回答哪些问题。'],
  MATH3051: ['应用实分析与泛函分析','学习应用数学中常用的实分析与泛函分析基础，理解研究函数及其所在空间的基本方法。'],
  MATH3101: ['科学与工程计算数学','用有限差分法和有限元法近似求解椭圆型和抛物型偏微分方程，讨论数值结果的可靠性。'],
  MATH3121: ['数学方法与偏微分方程','针对工程和自然科学中的微分方程选择数学方法，研究傅里叶变换等工具如何简化问题。'],
  MATH3191: ['数据科学数学优化','从现代优化技术的数学基础出发，理解数据科学中目标函数和求解方法之间的关系。'],
  MATH3201: ['动力系统与混沌','在难以写出显式解的非线性系统中，利用几何性质解释解的演化和长期行为。'],
  MATH3261: ['流体、海洋与气候','用流体力学模型研究地球气候系统，分析大气和海洋环流的动力机制。'],
  MATH3311: ['金融计算数学','使用 MATLAB 或 Python 开发数值程序，讨论舍入误差如何影响金融、保险和风险管理中的模型计算。'],
  MATH3371: ['数值线性代数','研究科学和统计计算软件中的矩阵算法，分析算法的计算原理、适用条件和潜在局限。'],
  MATH3431: ['数论','学习整除性、素数、剩余类环和整数的加法性质，练习数论论证。'],
  MATH3511: ['变换、群与几何','从三角形和欧氏几何入手，通过几何变换与群解释对称性及几何关系。'],
  MATH3531: ['拓扑与微分几何','研究曲线和曲面在连续变化或可微变化中保持不变的性质，比较拓扑与微分几何的视角。'],
  MATH3560: ['数学史','追溯重要数学发现的背景，探究提出问题的动机和数学家形成新思路的过程。'],
  MATH3570: ['微积分基础','从极限的精确定义出发，用证明和反例辨别函数的连续性与可微性。'],
  MATH3611: ['高等分析','把微积分中的极限和连续性推广到更一般的度量空间，用严格论证比较不同空间中的收敛。'],
  MATH3701: ['高等拓扑与微分几何','从曲线与曲面入手，分别用连续映射与可微结构刻画空间的几何特征。'],
  MATH3711: ['高等代数','围绕群等现代代数结构建立抽象推理方法，理解数学中的对称性。'],
  MATH6781: ['生物数学','通过微分方程和数据分析研究生物与生物医学现象，讨论模型假设、观测和预测的关系。'],
  MATH5425: ['图论','用图表示网络中成员之间的关系，研究组合结构及其在计算机科学和统计学中的应用。'],
  MATH5505: ['组合数学','学习现代组合数学中的理论和证明方法，练习用组合论证解决问题。具体专题以开课年为准。'],
  MATH5515: ['纯数学专题 A','研究生纯数学专题，每次开课的具体内容由数学与统计学院公布。'],
  MATH5525: ['纯数学专题 B','不定期开设的研究生纯数学专题，研究题目随开课年份调整。'],
  MATH5535: ['纯数学专题 C','研究生纯数学专题，开课年份和具体主题须查阅数学与统计学院公告。'],
  ENGG2600: ['跨年级工程项目 1','加入不同年级学生组成的研究团队，通过长期协作完成工程项目。计算机方向可按手册中的专业条件申请。'],
  ENGG3600: ['跨年级工程项目 2','在跨年级团队中参与持续性的工程研究，把专业知识应用到项目决策与协作中。'],
  ENGG4600: ['跨年级工程项目 3','在跨年级工程项目中承担高年级任务，结合学科知识推进项目并参与团队合作。']
}
for (const [code, [zh, about]] of Object.entries(annotations)) {
  const course = courses[code]
  if (!course) continue
  course.zh = zh
  if (about) course.desc = about + course.desc.replace(/^课程简介提及[^。]+。/, '')
}

const vip = ['ENGG2600', 'ENGG3600', 'ENGG4600']
const sum = entries => entries.reduce((total, item) => total + item.course.credit, 0)

// Each inner array is an accepted combination. A slash separates choices
// within one component. Apply the mark only to the route that uses it.
const paths = {
  MATH3101: [['2011/2111','2121/2221'], ['2019','2089'], ['2069','2099']],
  MATH3121: [['2011/2111','2121/2221'], ['2019','2089'], ['2069','2099']],
  MATH3161: [['2011/2111','2501/2601'], ['2019','2089'], ['2069','2099']],
  MATH3171: [['2011/2111','2501/2601'], ['2018/2019','2089'], ['2069','2099']],
  MATH3231: [['2501/2601','2801/2901'], ['2018/2019','2089'], ['2069','2099']],
  MATH3261: [['2011/2111/2121/2221'], ['2019','2089'], ['2069','2099']],
  MATH6781: [['2121/2221'], ['2019','2089'], ['2069','2099']]
}
for (const [code, alternatives] of Object.entries(paths)) {
  if (!courses[code]) continue
  const readable = alternatives.map(parts => parts.map(part => 'MATH' + part).join(' + ')).join('，或 ')
  courses[code].requirement = [courses[code].requirement, '先修组合为 ' + readable,
    code==='MATH3161'?'旧课 MATH2510 折抵请另核实。':''].filter(Boolean).join('。')
}

function validate({entries,track,plan}) {
  const issues = []
  const marks = plan?.marks ?? {}
  const selected = entries.filter(o => o.type === '方向选修' && courses[o.code]?.approval)
  if (selected.length > 1) issues.push('方向选修最多用一门获批替代课。')
  for (const {code, index, year} of entries) {
    const c = courses[code]
    if (!c) continue
    const pass = subject=>!Number.isFinite(marks[subject]) || marks[subject]>=(c.passMarks?.[subject]||0)
    if (c.passMarks && !paths[code]) {
      for (const clause of c.pre || []) {
        const used=[clause].flat().filter(k=>entries.some(e=>e.index<index&&e.code===k))
        if(used.length && !used.some(pass))
          issues.push(code+' 先修成绩不足。'+used.map(k=>k+' 至少 '+c.passMarks[k]+' 分').join('，或 ')+'。')
      }
    }
    if (['COMP3901','COMP3902'].includes(code)) {
      const previous=entries.filter(e=>e.index<index)
      if (track && track.id!=='cs' && !previous.some(e=>e.code==='COMP3821'))
        issues.push(code+' 需先修完当前方向前两年核心课 COMP3821。')
      if (Number.isFinite(marks.cseWam) && marks.cseWam<80)
        issues.push(code+' 要求 COMP、SENG 或 BINF 科目的 WAM 至少 80。')
    }
    if(c.creditPaths?.length){
      const prior=entries.filter(o=>o.index<index)
      const complete=rule=>sum(prior.filter(o=>
        (!rule.prefix||rule.prefix.some(p=>o.code.startsWith(p)))&&
        (!rule.level||+o.code[4]===rule.level)&&
        (!rule.units||rule.units.includes(o.code))&&
        (!rule.faculty||o.course.faculty===rule.faculty)
      ))>=rule.uoc
      if(!c.creditPaths.some(path=>path.every(complete)))issues.push(code+' 未满足学分条件。'+c.requirement)
    }
    if (c.wam && Number.isFinite(marks.wam) && marks.wam < c.wam)
      issues.push(code+' 要求 WAM 至少 '+c.wam+'。')
    if (c.minimumExclusive && Number.isFinite(marks.wam) && marks.wam <= c.minimumExclusive)
      issues.push(code+' 要求 WAM 高于 '+c.minimumExclusive+'。')
    if (['COMP9301','COMP9302'].includes(code) && year !== 2030)
      issues.push(code+' 须安排在本方案的最后学年。')
    if (code === 'COMM3202') {
      const completed = entries.filter(o => o.index < index && ['COMM3101','COMM2101'].includes(o.code))
      if (sum(completed) < 12)
        issues.push('COMM3202 须先完成第一阶段实习的全部 12 UOC。')
    }
    if (code === 'COMM3614') {
      const prior = entries.filter(o => o.index < index)
      if (sum(prior) < 48 && !prior.some(o => ['INFS2822','COMP1010'].includes(o.code)))
        issues.push('COMM3614 须先修满 48 UOC，或先修 INFS2822 或 COMP1010。')
    }
    if (['TABL2731','TABL3761','MGMT3001'].includes(code)) {
      const prior = entries.filter(o => o.index < index)
      const alternatives = code === 'MGMT3001'
        ? ['MGMT1001','COMM1100','COMM1120','COMM1170'] : ['TABL1710','TABL2710']
      if (!prior.some(o => alternatives.includes(o.code)) &&
          sum(prior.filter(o => o.course.faculty === 'UNSW Business School')) < 12)
        issues.push(code+' 须先完成对应基础科目或 12 UOC 商学院课程。')
    }
    if (code === 'INFS3020') {
      const prior = entries.filter(o => o.index < index)
      if (sum(prior.filter(o => o.code.startsWith('INFS'))) < 30 &&
          !['COMM1190','COMM2501','COMM2822','COMM3050','COMM3501'].every(k=>prior.some(o=>o.code===k)))
        issues.push('INFS3020 须先完成 30 UOC 的 INFS 课程或指定五门 COMM 课程。')
    }
    if (code === 'BEIL6013' && year !== 2029)
      issues.push('BEIL6013 须在第三学年修读。')
    for (const level of c.levelNeeds||[]) {
      const prior = entries.filter(o=>o.index < index && o.code[4] === level)
      if (sum(prior)<6) issues.push(code+' 须先完成至少 6 UOC 的 Level '+level+' 课程。')
    }
    if (c.levelCredit) {
      const [prefix, target] = c.levelCredit
      const before = entries.filter(o => o.index < index)
      const eligible = before.filter(o => prefix.length === 1 ? o.code[4] === prefix : o.code.startsWith(prefix))
      const label = prefix.length === 1 ? 'Level ' + prefix : prefix + ' 系列'
      if (sum(eligible) < target)
        issues.push(code+' 须先修至少 '+target+' UOC 的 '+label+' 课程。')
      if (paths[code] && !paths[code].some(path => path.every(part =>
        part.split('/').some(x => pass('MATH'+x)&&before.some(o => o.code === 'MATH' + x)))))
        issues.push(code+' 尚未满足任一完整数学先修组合及其成绩门槛。'+c.requirement)
      if (['MATH3611','MATH3701','MATH3711'].includes(code)) {
        // Use a separately supplied average if present, otherwise only infer it
        // from a complete set of prior Level 2 mathematics marks.
        const average = Number.isFinite(marks.math2Average) ? marks.math2Average :
          (eligible.length && eligible.every(e=>Number.isFinite(marks[e.code])) ?
            eligible.reduce((n,e)=>n+e.course.credit*marks[e.code],0)/sum(eligible):undefined)
        if (average<70) issues.push(code+' 要求此前二级数学平均成绩至少 70。')
      }
    }
  }

  const projects = entries.filter(o => vip.includes(o.code))
  for (const code of ['COMM3101','COMM3202']) {
    const group = entries.filter(o => o.code === code)
    if (!group.length) continue
    if (new Set(group.map(o => o.index)).size < group.length)
      issues.push(code+' 须分两期注册。')
    if (sum(entries) === 192 && group.length !== 2)
      issues.push(code+' 未修满两期共 12 UOC，请先在另一个学期腾出同类课位，再分两期选入。')
  }
  const cap = track?.id === 'theory' ? 6 : 18
  if (sum(projects.filter(o => o.type === '计算选修')) > cap)
    issues.push('该方向计入计算选修的跨年级工程项目最多 '+cap+' UOC。')
  if (new Set(projects.map(o => o.index)).size < projects.length)
    issues.push('同一学期只能参加一个跨年级工程项目。')
  for (const code of vip) {
    const group = projects.filter(o => o.code === code)
    if (!group.length) continue
    if (group.length > 3 || new Set(group.map(o => o.year)).size > 1)
      issues.push(code+' 按目前规则只可在同一历年连续注册三期。')
    if (sum(entries) === 192 && group.length !== 3)
      issues.push(code+' 未完成整组 6 UOC，不能只计入部分学分。')
  }
  return issues
}

export default {
  courses, areas:[mathMinor], validate, counts,
  sources:[
    {label:'UNSW 成绩等级与分数线',url:'https://www.unsw.edu.au/student/managing-your-studies/academic-life/grades-results-academic-standing/guide'},
    {label:'3779 学位及选修范围',url:'https://www.handbook.unsw.edu.au/undergraduate/programs/2027/3779'},
    {label:'本科选修与跨年级项目',url:'https://www.unsw.edu.au/engineering/student-life/academic-information/electives/undergraduate-electives'},
    {label:'工程学院通识规则',url:'https://www.unsw.edu.au/engineering/student-life/academic-information/electives/general-education'}
  ],
  coverage:[
    '2027 年 3779 本科课程索引共 '+counts.undergraduate+' 条，另列 '+counts.postgraduate+' 门须批准的理论方向研究生替代课。已收录 '+counts.captured+' 条课程详情。',
    '通识筛选返回 '+counts.genSelector+' 门。剔除 MATH、DATA、外地校区及明确受限科目后，保留 '+counts.gen+' 个候选。涉及跨学科内容重叠时以学院认定为准。',
    '按 3779 标准修读路径，'+counts.blocked+' 门只供查阅。另有 '+counts.review+' 门须核对专业、成绩、审批或组合条件。语言分级、学科归属和等效资格以学院认定为准。',
    '自由选修有 '+counts.free+' 个候选，计算选修有 '+counts.comp+' 个，其中 '+counts.upper+' 个可作高阶选修。各类候选有重叠，实际可选范围还取决于修课顺序、成绩和审批。',
    '2027 的 T1、T2、T3 和暑期开课信息来自各课程手册。2028 年及以后两个主学期只用于规划。'
  ]
}
