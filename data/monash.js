import {completedBefore} from '../schedule.js'
// Monash C3002, Clayton, 2027 S1. Future offerings are indicative.
// English titles, credits and requisite facts come from each linked unit page.
// Chinese summaries and example plans are independently written.
const handbook = 'https://handbook.monash.edu/2027/'
const program = handbook + 'courses/C3002'
const cs = handbook + 'aos/CPSC-MAJ'
const ds = handbook + 'aos/DASC-MAJ'

function unit(code, name, zh, desc, rules = {}) {
  return {name, zh, desc, url: handbook + 'units/' + code, credit: 6, ...rules}
}

const courses = {
  // Part A • Foundation studies
  FIT1045: unit('FIT1045', 'Software development 1: Programming foundations', '编程基础',
    '把实际问题拆成可以执行的步骤，用变量、控制流、数组和函数构建小程序。练习描述算法、划分模块，并通过测试与调试定位错误。按 2027 手册，学习项目档案占 100%，另有课堂测验。', {terms: ['S1', 'S2']}),
  FIT1047: unit('FIT1047', 'Computing systems 1: Foundations and operations', '计算机系统基础',
    '从处理器、内存和文件系统出发，了解程序如何运行和联网。使用 Linux 命令行和容器搭建环境，观察进程、资源与服务的关系。按 2027 手册，提交学习档案并参加测试，只评通过或不通过。', {terms: ['S1', 'S2']}),
  FIT1059: unit('FIT1059', 'Artificial intelligence: Concepts and tools for impact', '人工智能概念与工具',
    '从多个学科的案例观察 AI 如何影响个人、组织和环境。通过个人与团队实验检验工具的实际效果，讨论使用边界与社会责任。按 2027 手册，完成两个项目，只评通过或不通过，不计入 WAM。', {terms: ['S1', 'S2']}),
  MAT1003: unit('MAT1003', 'Mathematics for algorithms and models', '算法与模型数学',
    '学习向量、矩阵、极限、微积分与多变量函数。用分类、优化和仿真实例解释计算模型中的变化，并在公式、图形和数值结果之间建立联系。按 2027 手册，每周测验占 35%，作业占 15%，期末考试占 50%。', {terms: ['S1', 'S2'], note: '假设已满足 VCE Mathematical Methods 或 Specialist Mathematics 第 3、4 单元至少 25 分，或获学校认定的同等资格。与 ENG1005 互斥。'}),
  FIT1066: unit('FIT1066', 'Responsible use of data in the age of AI', 'AI 时代的数据责任',
    '从收集和治理到清洗、重塑和验证，判断真实数据是否适合训练模型。结合授权、偏见、知识产权与数据主权问题，说明数据可以怎样使用。按 2027 手册，学习项目档案占 100%。', {terms: ['S2'], pre: [['FIT1045', 'FIT1056'], ['FIT1059', 'FIT1061']]}),
  FIT1061: unit('FIT1061', 'Artificial intelligence algorithm foundations', '人工智能算法基础',
    '了解语言、视觉和智能决策中的基本问题与求解方式。通过分类和优化的小型实验，把线性代数、向量微积分用到 AI 算法中。按 2027 手册，学习档案占 100%，课堂编程测试也须达标才能通过。', {terms: ['S1', 'S2'], pre: ['FIT1045']}),

  // Part B • Specialist studies
  FIT2115: unit('FIT2115', 'Data structures and algorithms 1', '数据结构与算法 I',
    '实现栈、队列、树、堆和散列表，学习抽象数据类型与递归。结合复杂度分析和运行实验，解释不同表示方法的时间与空间代价。按 2027 手册，学习档案占 100%，另有理论测试。', {terms: ['S1', 'S2'], pre: ['FIT1045']}),
  FIT2111: unit('FIT2111', 'Symbolic artificial intelligence and machine learning', '符号 AI 与机器学习',
    '用状态、目标和约束描述问题，比较启发式搜索、逻辑推理与自动规划。进一步用监督、无监督和强化学习方法解决任务，评估模型的表现与泛化能力。按 2027 手册，三阶段项目分别占 15%、20%、50%，课堂测试占 15%。', {terms: ['S1', 'S2'], pre: ['FIT1061', ['MAT1003', 'FIT2115']]}),
  FIT2112: unit('FIT2112', 'Deep learning', '深度学习',
    '学习反向传播与优化，比较卷积、循环网络和 Transformer 如何表示数据。训练并评估模型，分析泛化、鲁棒性及误差来源。', {terms: ['S2'], pre: [['FIT2132', 'FIT2115'], ['FIT2132', 'FIT1061']], note: '可先修 FIT2132，或先完成 FIT2115 和 FIT1061。示例采用后一条路径。'}),
  FIT2132: unit('FIT2132', 'Reasoning with data', '数据推理',
    '使用 Python 或 R 整理数据、绘图并计算描述统计量。结合抽样、概率模型和线性预测，讨论不确定性、参数估计及如何评价拟合结果。', {terms: ['S2'], pre: ['FIT1045']}),
  FIT3226: unit('FIT3226', 'Agentic and distributed AI: Multi-agent systems, swarms and artificial life', '多智能体与分布式 AI',
    '设计能独立决策、协商与协作的智能体。用群体行为和人工生命案例，考察局部规则如何通过反馈产生复杂的整体行为。', {pre: [['FIT1061', 'FIT2131']], future: true}),
  FIT3191: unit('FIT3191', 'Generative artificial intelligence', '生成式人工智能',
    '从文本表示、上下文嵌入和序列建模过渡到大语言模型、变分自编码器、对抗网络和扩散模型。比较不同架构在对话、翻译与多模态任务中的效果及风险。', {pre: ['FIT3234', 'FIT2112'], note: '单科手册仍要求 FIT2004 和 FIT2112。FIT2004 已停开，暂按学院其他项目的替换表预排 FIT3234，须请 C3002 负责人核准。', future: true}),
  FIT3192: unit('FIT3192', 'Emerging and advanced topics in artificial intelligence', '人工智能前沿专题',
    '研究多智能体交互、量子机器学习、认知系统及规划与学习的结合。比较这些方法的假设和适用场景，讨论它们如何支持机器人等系统适应环境。', {pre: ['FIT3234', 'FIT2111'], note: '单科手册仍要求 FIT2004 和 FIT2111。FIT2004 已停开，暂按学院其他项目的替换表预排 FIT3234，须请 C3002 负责人核准。', future: true}),
  FIT3203: unit('FIT3203', 'Embodied artificial intelligence', '具身人工智能',
    '把感知、传感器融合、动作规划和学习策略串联为机器人决策系统。考察智能体怎样在动态、不确定的环境中建立世界模型并采取行动。按 2027 手册，强化学习智能体占 30%，多智能体寻路占 20%，博弈论与决策占 50%。', {terms: ['S2'], pre: ['FIT2111', 'FIT3234']}),
  FIT3233: unit('FIT3233', 'Optimisation and reinforcement learning', '优化与强化学习',
    '从目标函数、约束与梯度优化出发，学习智能体如何依据环境反馈改进策略。比较探索与利用、训练效率与任务表现之间的取舍。', {pre: ['FIT2111', 'FIT2115'], future: true}),
  FIT4047: unit('FIT4047', 'Computational modelling and simulation', '计算建模与仿真',
    '比较连续与离散、确定性与随机建模方法。使用科学计算工具构建、验证和可视化模拟，解释模型选择如何影响对复杂系统的判断。', {pre: ['FIT2115', ['MAT1830', 'MAT1003']], future: true}),
  FIT5240: unit('FIT5240', 'Quantum computing', '量子计算',
    '用计算机科学的视角理解量子信息和量子电路。通过模拟器与编程工具实现并测试算法，比较经典、量子及混合计算模型。', {pre: ['FIT2115', 'MAT1003'], future: true}),

  // Listed by the degree, but subject to additional unit-level restrictions.
  FIT4008: unit('FIT4008', 'Reading unit', '专题研读',
    '与导师确定阅读清单、课题目标和研究安排。根据选题开展文献分析、理论研究或实验，提交论文、综述或等效项目报告。', {terms: ['S1', 'S2'], note: '单科手册的准入项目未列 C3002，且须学院审批。此模拟未假设已获特批。', restricted: true}),
  FIT5216: unit('FIT5216', 'Modelling discrete optimisation problems', '离散优化问题建模',
    '将实际决策转化为变量、集合、函数和约束，比较不同建模方式。学习如何表达时间关系，调试模型并交给优化工具求解。', {note: '须先修 FIT5047、FIT5197、FIT5201、FIT5215 或 FIT5222 之一，当前计划未覆盖这些研究生先修课。', restricted: true, future: true}),
  FIT5239: unit('FIT5239', 'Deep tech entrepreneurship', '前沿科技创业',
    '识别适合技术创业的真实需求，研究投资人如何衡量技术价值。围绕 AI 等产品设计定价、商业策略和支持业务扩展的技术架构。按 2027 手册，原型及市场评估占 25%，产品与商业模式占 40%，创业路演占 15%，其余为测验和贡献记录。', {terms: ['S1'], min: 48, note: '单科手册目前仅列若干硕士项目，C3002 学生的选课资格须由学院另行确认。', restricted: true}),

  // Part C • Practice, including the selected IBL route
  FIT2120: unit('FIT2120', 'Artificial intelligence in practice: Project practices and management', 'AI 项目管理',
    '在学生运营的团队中确定项目目标、拆分任务和跟踪依赖关系。练习记录进展、评估风险和回应反馈，为后续两期 AI 项目做准备。', {pre: ['FIT2119'], note: 'C3002 手册及 FIT3208 的先修条款采用 FIT2120。学院选课指南和早期路线图写作 FIT2130，注册前请核实。', future: true}),
  FIT3208: unit('FIT3208', 'Artificial intelligence in practice: Project 1', 'AI 实践项目 I',
    '在学生运营的团队内承担真实 AI 产品或服务的开发工作，独立负责一部分技术交付。参与团队协作及新成员面试和入职，记录个人贡献。', {pre: ['FIT2120'], future: true}),
  FIT3209: unit('FIT3209', 'Artificial intelligence in practice: Project 2', 'AI 实践项目 II',
    '独立完成 AI 项目的关键交付并评估其影响。结合专业实践证据展示个人能力，协助团队改进流程并向后续成员交接。', {pre: ['FIT3208'], future: true}),
  FIT4048: unit('FIT4048', 'Computing in practice: Advanced project 1', '高级实践项目 I',
    '在团队项目中找出值得研究的技术问题或证据缺口。梳理已有方案，设计应用研究计划，考虑如何用原型、实验或实际数据比较可选方案。', {pre: [['FIT3209', 'FIT3045']], min: 138, note: '须已完成学位内的指定实践课。2027 单科页仅列 S2，学院换课表提示后续可能有双学期开课，2030 S1 须复核。'}),
  FIT4049: unit('FIT4049', 'Computing in practice: Advanced project 2', '高级实践项目 II',
    '延续高级实践项目，实施研究并比较方案表现。综合实验数据和用户需求，向团队说明结论、限制及对实际产品的影响。', {pre: ['FIT4048'], future: true}),
  FIT2108: unit('FIT2108', 'Industry based learning seminar', 'IBL 行业研讨会',
    '由企业合作伙伴介绍 IT 岗位、工作流程与行业期望。作为实习前准备参加系列研讨会，不计入学位总学分。', {credit: 0, terms: ['S1'], note: '仅限获录取的 IBL 学生，须在实习前参加。'}),
  FIT3201: unit('FIT3201', 'Industry-based learning onboarding (8 weeks)', 'IBL 入职培训 · 8 周',
    '在合作企业全职参加八周入职培训。熟悉团队工具、开发框架和工作流程，随后连续进入 FIT3045 的正式岗位。', {credit: 0, pre: ['FIT1045'], min: 72, exclude: ['FIT3202'], note: '须获 IBL 许可，累计至少 60 cp 为 FIT 或 MAT。列在二年级 S2 末表示随后假期的入职安排，手册教学期为 T1 或 T3。'}),
  FIT3202: unit('FIT3202', 'Industry-based learning onboarding (4 weeks)', 'IBL 入职培训 · 4 周',
    '在合作企业全职参加四周入职培训。掌握岗位所需的语言、工具和组织流程，随后连续进入 FIT3045 的正式岗位。', {credit: 0, pre: ['FIT1045'], min: 72, exclude: ['FIT3201'], note: '须获 IBL 许可，累计至少 60 cp 为 FIT 或 MAT。列在二年级 S2 末表示随后假期的入职安排，手册教学期为 T1 或 T3。'}),
  FIT3045: unit('FIT3045', 'Industry-based learning', 'IBL 企业全职实习',
    '在 IT 学院的合作企业全职工作，由导师和同事指导完成实际任务。结合入职培训形成连续 16 或 20 周的实践，持续反思并记录专业发展。按 2027 手册，企业中期和终期评价共占 50%，学习档案占 15%，汇报演示占 20%，报告占 15%。', {credit: 18, pre: [['FIT3201', 'FIT3202'], 'FIT2108'], min: 72, note: '需通过 IBL 遴选并获许可，至少 60 cp 为 FIT 或 MAT。实习期间不可同时上校内课程。学位按三年级 S1 预留，手册教学期为 T2 或 T4，实际起止由企业和学院安排。'}),

  // Part D • Research
  FIT5125: unit('FIT5125', 'IT research and innovation methods', 'IT 研究与创新方法',
    '比较 IT 研究与产品创新中的不同研究范式，练习设计研究、选择方法和评价新服务。讨论负责任研究，并用短视频等形式传达结果。按 2027 手册，两次书面作业各占 40%，测验占 20%。', {terms: ['S1', 'S2']}),
  FIT4045: unit('FIT4045', 'Computing research project 1', '计算研究项目 I',
    '确定荣誉研究课题，查阅论文与技术资料，形成可检验的研究问题。拟订研究计划，选择适用的实验、原型评估或实证方法并启动调查。', {note: '开始前须已修满 24 cp 三级 FIT 课程。', future: true}),
  FIT4046: unit('FIT4046', 'Computing research project 2', '计算研究项目 II',
    '继续第一阶段的研究，完成实验、数据分析与结果解释。梳理证据及其局限，写成荣誉论文或等效研究成果。', {pre: ['FIT4045'], future: true}),

  // Part E • Selected Clayton electives and additional major units
  FIT2119: unit('FIT2119', 'Computing in practice: Professional practice', '计算机职业实践',
    '加入学生运营的团队，准备申请材料并参与岗位选择。了解项目协作、沟通、技术伦理和企业运作，开始承担真实产品的交付任务。', {min: 36, note: '须先修满 36 cp 的 FIT 课程。此处按路线图预留自由选修学分，项目制后续的 FIT2120 需要本课。', future: true}),
  MAT1830: unit('MAT1830', 'Discrete mathematics for computer science', '计算机离散数学',
    '学习集合、关系、逻辑、证明、计数与离散概率。用这些工具描述算法、推理递归过程，并分析计算问题中的可能性。按 2027 手册，每周测验占 35%，作业占 15%，期末考试占 50%。', {terms: ['S1', 'S2'], note: '假设 VCE Mathematical Methods 或 Specialist Mathematics 第 3、4 单元原始分至少 25，或持获认可的同等资格。'}),
  FIT3234: unit('FIT3234', 'Data structures and algorithms 2', '数据结构与算法 II',
    '进一步学习图算法、高级数据结构、递归和数值算法。通过形式化证明与复杂度分析，比较不同设计在最好、平均和最坏情况下的开销。按 2027 手册，学习档案占 100%。', {terms: ['S1', 'S2'], pre: ['MAT1830', 'FIT2115'], note: '学院在 BCS 与 BSE 换课表中用本课替代已停开的 FIT2004，两课不可兼修。C3002 的替代资格仍须确认。'}),
  FIT1050: unit('FIT1050', 'Web development', '网页开发',
    '用 HTML、CSS 和 JavaScript 组织内容、布局与交互。围绕导航、兼容性、性能和无障碍体验设计网站，并测试不同用户的使用效果。按 2027 手册，网站规划和开发各占 30%，其余为课堂活动、视频演示和反思报告。', {terms: ['S1']}),
  FIT1056: unit('FIT1056', 'Creating software with AI', 'AI 辅助软件开发',
    '从用户需求出发编写软件规格，指导 AI 工具生成、测试并改进应用。通过跨学科团队项目检验方案的实用性、公平性与可访问性。按 2027 手册，编程概念占 20%，两次项目交付分别占 30% 和 50%。', {terms: ['S1', 'S2']}),
  FIT1057: unit('FIT1057', 'Introduction to cybersecurity', '网络安全导论',
    '认识保护系统、网络和数据所需的基础知识。分析风险、隐私和治理责任，练习向不同背景的听众解释安全问题。按 2027 手册，课后反思占 15%，安全评估与展示占 25%，伦理分析与政策设计各占 30%。', {terms: ['S1']}),
  FIT1060: unit('FIT1060', 'Human understanding and AI navigation', '以人为本的 AI 设计',
    '从人如何感知和使用技术出发，学习以人为本的计算与设计思维。通过团队练习评估 AI 工具能否满足不同群体的需要，并保留人的决策权。按 2027 手册，测试占 20%，课堂参与占 10%，两次作业分别占 30% 和 40%。', {terms: ['S2']}),
  FIT1062: unit('FIT1062', 'Data management', '数据管理',
    '把实际需求转换为关系数据模型，建立数据库结构、约束和事务。练习使用查询语言读取和更新记录，理解数据完整性与后续分析的关系。按 2027 手册，学习项目档案占 100%，另有课堂测试。', {terms: ['S1', 'S2']}),
  FIT2086: unit('FIT2086', 'Modelling for data analysis', '数据分析建模',
    '比较线性回归、逻辑回归与贝叶斯分类，学习抽样、概率分布和估计。通过模拟与交叉验证分析偏差、方差和样本量对预测结果的影响。按 2027 手册，三次作业共占 50%，期末考核占 50%。', {terms: ['S2'], pre: ['FIT1045', 'MAT1830']}),
  FIT2096: unit('FIT2096', 'Games programming', '游戏编程',
    '使用面向对象的 C++ 编写游戏循环和交互机制。将物理、三维渲染、智能体与动态界面连接起来，理解游戏引擎不同组件之间的关系。按 2027 手册，学习项目档案占 100%，含能力达标要求。', {terms: ['S1'], pre: ['FIT1045']}),
  FIT2102: unit('FIT2102', 'Programming paradigms', '编程范式',
    '用命令式、面向对象、函数式和声明式方法实现同一问题。考察类型、状态、副作用和求值策略，比较代码的表达能力与可维护性。按 2027 手册，函数响应式编程和 Haskell 作业各占 30%，其余为测验和课堂练习。', {terms: ['S2'], pre: [['FIT1045', 'FIT2115']]}),
  FIT2107: unit('FIT2107', 'Software verification and validation', '软件验证与确认',
    '根据可靠性、可用性和安全性要求设计模块及系统测试。运用自动化、代码评审和静态分析工具，评估开发过程中的软件质量。按 2027 手册，提交学习项目档案并满足能力要求，只评通过或不通过。', {terms: ['S2'], pre: [['FIT1045', 'FIT2133']]}),
  FIT2114: unit('FIT2114', 'Systems thinking and dynamics for decision support', '系统动力学与决策',
    '用反馈、延迟和相互依赖关系解释组织中的复杂问题。建立动态模型比较干预方案，观察意外后果，并据此设计决策支持工具。按 2027 手册，测验占 10%，个人项目占 30%，两次小组项目共占 60%。', {terms: ['S2'], pre: ['FIT1045']}),
  FIT2121: unit('FIT2121', 'System architecture and integration', '系统架构与集成',
    '分析计算机如何借助 API 和服务实现跨系统协作。追踪组件间的数据流，识别信任边界，并评估架构选择对系统可靠性和安全性的影响。按 2027 手册，学习档案占 100%。', {terms: ['S2'], pre: ['FIT1047']}),
  FIT2131: unit('FIT2131', 'Practical artificial intelligence application and development', 'AI 应用开发',
    '比较符号系统、机器学习与深度学习在聊天、推荐和机器人任务中的表现。用现代工具搭建小型 AI 应用，并分析偏见、治理与可解释性。按 2027 手册，学习项目档案占 100%。', {terms: ['S2'], pre: ['FIT1045'], co: [['FIT1059', 'FIT1061']]}),
  FIT2133: unit('FIT2133', 'Software development 2: Object and data modelling', '对象与数据建模',
    '用 UML 类图和交互图描述对象的职责与协作。学习封装、继承和多态，把需求变成便于维护且支持数据持久化的软件。按 2027 手册，学习项目档案占 100%。', {terms: ['S2'], pre: ['FIT1045']}),
  FIT2134: unit('FIT2134', 'Computing systems 2: Architecture and operating systems', '计算机架构与操作系统',
    '从处理器、汇编与内存层次追踪程序的实际执行。结合线程、调度、同步和虚拟内存分析性能与正确性，理解硬件与操作系统的分工。', {pre: ['FIT1045', 'FIT1047'], future: true}),
  FIT2165: unit('FIT2165', 'Computer networks', '计算机网络',
    '学习分层通信、寻址、路由与传输协议，理解数据如何跨网络到达目的地。通过分析流量、接入方式和可扩展性解释网络的实际表现。按 2027 手册，问题求解占 60%，应用练习和实验各占 20%。', {terms: ['S1', 'S2'], pre: ['FIT1047']}),
  FIT2173: unit('FIT2173', 'Software security', '软件安全',
    '在软件设计、开发、测试和部署各阶段分析安全需求。结合实例练习安全编码与质量检查，并将安全维护纳入完整的开发流程。按 2027 手册，两次作业合占 65%，课堂测试占 35%。', {terms: ['S1'], pre: ['FIT1045']}),
  FIT2175: unit('FIT2175', 'Usability', '可用性设计',
    '学习界面设计与人机交互原理，制作从草图到交互演示的不同保真度原型。借助专家评审和用户测试发现问题，考虑多样化的使用环境。按 2027 手册，用户分析及两轮原型设计共占 80%，演示与测验各占 10%。', {terms: ['S1'], pre: [['FIT1045', 'FIT1056', 'FIT1060']]}),
  FIT2179: unit('FIT2179', 'Data visualisation', '数据可视化',
    '比较信息图形和交互式可视化如何帮助人们理解数据。分析现有设计的效果，并选择实际领域的数据制作可视化作品。按 2027 手册，工作室任务占 15%，课堂测试占 35%，两次可视化作品各占 25%。', {terms: ['S1'], pre: [['FIT1045', 'FIT2115']]}),
  FIT3143: unit('FIT3143', 'Parallel computing', '并行计算',
    '比较共享内存与消息传递模型，理解并发、多线程与同步。面向集群和分布式计算环境设计并行算法，并解释性能表现。按 2027 手册，实验占 30%，应用课占 20%，解题测验占 50%。', {terms: ['S2'], pre: ['FIT3234']}),
  FIT3146: unit('FIT3146', 'Maker lab', '创客实验室',
    '围绕感兴趣的问题选择技术并制作原型。通过研究、动手测试和反复改进，形成可以展示的作品并说明设计决策。按 2027 手册，按任务汇编的作品集占 100%。', {terms: ['S1'], pre: ['FIT1045'], min: 90}),
  FIT3154: unit('FIT3154', 'Advanced data analysis', '高级数据分析',
    '比较回归、支持向量机、决策树、随机森林、聚类和神经网络等统计学习方法。结合数据类型和评价指标选择模型，讨论学习理论与大数据场景。按 2027 手册，三次作业共占 40%，期末考核占 60%。', {terms: ['S2'], pre: ['FIT2086']}),
  FIT3155: unit('FIT3155', 'Advanced data structures and algorithms', '高级数据结构与算法',
    '从摊还分析深入到高效搜索、排序及树、字符串和图算法。面对规模较大的编程任务，比较不同数据结构的空间开销与计算效率。按 2027 手册，两次作业各占 20%，期末考核占 60%。', {terms: ['S1', 'S2'], pre: ['FIT3234']}),
  FIT3158: unit('FIT3158', 'Business decision modelling', '商业决策建模',
    '使用线性和非线性规划、预测及模拟方法建立定量决策模型。通过电子表格求解并解释结果，形成面向业务问题的建议。按 2027 手册，测验和两次作业共占 50%，期末考核占 50%。', {terms: ['S2'], pre: [['FIT2086', 'ETC1000']], note: '须先修满 24 cp 的二、三级 FIT 或商经课程，并具备线性代数、正态分布与回归基础。'}),
  FIT3178: unit('FIT3178', 'iOS app development', 'iOS 应用开发',
    '使用 Swift、原生框架和 Xcode 构建 iOS 应用。实现界面、数据存储、联网和传感器功能，并在模拟器中测试交互。按 2027 手册，学习项目档案占 100%，含能力达标要求。', {terms: ['S2'], pre: ['FIT1045'], note: '须先修满 24 cp 的二、三级 FIT 课程。'}),
  FIT3229: unit('FIT3229', 'Bayesian modelling and inference', '贝叶斯建模与推断',
    '从先验分布、后验估计与预测分布出发，学习贝叶斯回归和高斯过程。在精确推断不可行时，比较马尔可夫链蒙特卡洛和变分推断等计算方法。', {pre: ['FIT2086'], future: true, note: '学院换课表预告自 2028 年起在 S1 开设。'}),
  FIT3232: unit('FIT3232', 'Compiler engineering', '编译器工程',
    '沿着词法、语法、语义分析和中间表示追踪程序的翻译过程。通过构建编译器组件理解优化、运行时组织和代码生成如何影响执行效率。', {pre: ['FIT2115'], future: true}),
  FIT3235: unit('FIT3235', 'Theory of computation 1: Models of computation', '计算理论 I',
    '研究自动机、文法、形式语言和图灵机，比较不同计算模型能够识别的语言。练习构造模型和形式化证明，理解计算能力的边界。', {pre: ['FIT2115', 'MAT1830'], future: true}),
  FIT3236: unit('FIT3236', 'Theory of computation 2: Complexity and intractability', '计算理论 II',
    '研究判定、函数、枚举和计数问题的计算复杂性。借助归约、完全性与复杂性类别比较求解难度，了解随机化和量子计算模型。', {pre: ['FIT3235'], future: true}),
  ATS1310: unit('ATS1310', 'Extreme earth! The geography of disasters', '灾害地理学',
    '以山火、洪水和地震等极端事件为例，研究自然过程和社会条件如何共同塑造风险。比较不同地区的预防、应急和恢复策略。按 2027 手册，案例分析占 20%，论文和多媒体作品各占 30%，测验占 20%。', {terms: ['S1']}),
  ATS1835: unit('ATS1835', 'Introduction to Philosophy: Knowledge, freedom and the self', '哲学导论',
    '围绕知识、自由意志、语言与自我等问题比较哲学观点。学习辨别论证的前提与结论，评估相互竞争的解释并提出自己的主张。按 2027 手册，口头汇报和课堂测试各占 20%，论文与播客各占 30%。', {terms: ['S2']}),
  ECC1000: unit('ECC1000', 'Principles of microeconomics', '微观经济学原理',
    '用供需、均衡和成本模型分析个人与企业如何决策。比较不同市场结构下的定价和竞争，并了解行为经济学和博弈论的基本思想。按 2027 手册，练习占 20%，演示占 30%，考试占 50%。', {terms: ['S1', 'S2'], note: '建议具备相当于 VCE 十二年级的数学基础。'}),
  ECC1100: unit('ECC1100', 'Principles of macroeconomics', '宏观经济学原理',
    '学习如何解释通胀、失业和经济增长指标以及它们之间的联系。结合经济周期研究财政政策与货币政策的作用和局限。按 2027 手册，测验占 20%，练习占 10%，展示占 20%，考试占 50%。', {terms: ['S1', 'S2'], note: '建议具备相当于 VCE 十二年级的数学基础。'}),
  ETC1000: unit('ETC1000', 'Business and economic statistics', '商业与经济统计',
    '用图表和统计量描述商业数据，学习概率、抽样与回归分析。通过置信区间和假设检验说明推断的不确定性。按 2027 手册，练习、测验和项目各占 20%，考试占 40%。', {terms: ['S1', 'S2'], note: '建议具备相当于 VCE 十二年级高阶数学的基础。'}),
  ETC1010: unit('ETC1010', 'Introduction to data analysis', '数据分析导论',
    '用代码读取和整理不同格式的真实数据，制作图表并检验分析思路。将结果转换为口头和书面的决策依据。按 2027 手册，项目占 30%，测验占 20%，考试占 50%。', {terms: ['S1', 'S2'], pre: ['ETC1000'], note: '建议具备相当于 VCE 十二年级高阶数学的基础。'}),
  ETC3550: unit('ETC3550', 'Applied forecasting', '应用预测',
    '学习时间序列的整理、分解、指数平滑和 ARIMA 模型。使用 R 比较预测结果，分析回归误差中的自相关如何影响判断。按 2027 手册，练习占 10%，项目占 30%，考试占 60%。', {terms: ['S2'], pre: ['FIT2086'], note: '建议具备相当于 VCE 十二年级高阶数学的基础。'}),
  MGC1010: unit('MGC1010', 'Introduction to management', '管理学导论',
    '通过案例分析企业如何组织人员、作出决策并解决管理问题。结合研究证据与文化背景，评价不同管理方式的效果和伦理影响。按 2027 手册，练习和项目各占 30%，学习档案占 40%。', {terms: ['S1', 'S2']}),
  MKC1200: unit('MKC1200', 'Principles of marketing', '市场营销原理',
    '了解营销在企业中的作用以及组织如何识别顾客需求。用基础营销概念分析市场变化和客户选择，探讨如何设计合适的产品与服务。按 2027 手册，练习和展示各占 30%，考试占 40%。', {terms: ['S1', 'S2']}),
}

// Unit pages flag several units as unavailable in the 2027 rollout year.
// Don't infer permanent non-availability from that flag.
for (const course of Object.values(courses)) {
  if (course.future) {
    course.desc += '该课 2027 年暂不开设，后续开课学期需以当年通知为准。'
  }
}

const electives = [
  'FIT1050', 'FIT1056', 'FIT1057', 'FIT1060', 'FIT1062', 'FIT2086', 'FIT2096',
  'FIT2102', 'FIT2107', 'FIT2114', 'FIT2121', 'FIT2131', 'FIT2133', 'FIT2134',
  'FIT2165', 'FIT2173', 'FIT2175', 'FIT2179', 'FIT3143', 'FIT3146', 'FIT3154',
  'FIT3155', 'FIT3158', 'FIT3178', 'FIT3229', 'FIT3232', 'FIT3235', 'FIT3236',
  'ATS1310', 'ATS1835', 'ECC1000', 'ECC1100', 'ETC1000', 'ETC1010', 'ETC3550',
  'MGC1010', 'MKC1200'
]
const single = (code, type = '必修') => ({code, type})
const choose = (code, type, options) => ({code, type, options})
const free = code => choose(code, '自由选修', electives)
const specialist = () => choose('FIT4047', '专业选修', ['FIT4047', 'FIT5240', 'FIT4008', 'FIT5216', 'FIT5239'])
const csElective = code => choose(code, '主修选修', ['FIT3143', 'FIT3232', 'FIT3235', 'FIT3236'])
const majorUnit = code => single(code, '主修必修')
const practice = code => single(code, '实践')
const research = code => single(code, '荣誉')
const ai = code => single(code, '专业必修')

// Exactly 8 additional 6 cp slots. A cross-counted course appears only once.
// The two CS overlaps are MAT1003/FIT2115. For DS they are MAT1003/FIT2132.
function makePlan(major, ibl) {
  const isCS = major === 'cs'
  const isDS = major === 'ds'
  const y1 = [
    [single('FIT1045'), single('FIT1047'), single('FIT1059'), single('MAT1003')],
    [single('FIT1066'), single('FIT1061'), ai('FIT2115'), major ? majorUnit('MAT1830') : free('FIT1062')]
  ]
  const y2 = [
    [
      single('FIT2119', '自由选修'), ai('FIT2111'),
      isCS ? majorUnit('FIT3234') : single(major ? 'FIT3234' : 'MAT1830', '自由选修'),
      isCS ? majorUnit('FIT2134') : isDS ? majorUnit('FIT2179') : free('FIT2179')
    ],
    [
      ibl ? ai('FIT3226') : practice('FIT2120'), ai('FIT2112'), ai('FIT2132'),
      isCS ? majorUnit('FIT2102') : isDS ? majorUnit('FIT2086') : single('FIT3234', '自由选修')
    ]
  ]
  // The onboarding period starts after Y2 S2. It is shown in that planning
  // block so the engine can enforce prior completion before FIT3045.
  if (ibl) {
    y2[0].push(practice('FIT2108'))
    y2[1].push(choose('FIT3202', '实习准备', ['FIT3202', 'FIT3201']))
  }
  const y3 = ibl ? [
    [practice('FIT3045')],
    [
      ai('FIT3192'), ai('FIT3203'), ai('FIT3233'),
      isCS ? csElective('FIT3143') : isDS ? majorUnit('FIT3154') : free('FIT3143'),
      isCS ? csElective('FIT3235') : isDS ? single('ETC3550', '主修选修') : free('FIT2102')
    ]
  ] : [
    [
      practice('FIT3208'), ai('FIT3191'), ai('FIT3192'),
      isCS ? csElective('FIT3235') : isDS ? single('FIT3229', '主修选修') : free('FIT3155')
    ],
    [practice('FIT3209'), ai('FIT3203'), ai('FIT3233'), isDS ? majorUnit('FIT3154') : ai('FIT3226')]
  ]
  const y4 = [
    [
      research('FIT4045'), practice('FIT4048'), ibl ? ai('FIT3191') : research('FIT5125'),
      ibl ? (isDS ? single('FIT3229', '主修选修') : research('FIT5125')) : (isDS ? specialist() : free('FIT2175'))
    ],
    [
      research('FIT4046'), practice('FIT4049'), isDS && !ibl ? ai('FIT3226') : specialist(),
      ibl ? (isDS ? research('FIT5125') : free('FIT3178'))
          : (isCS ? csElective('FIT3143') : isDS ? single('ETC3550', '主修选修') : free('FIT3143'))
    ]
  ]
  return [y1, y2, y3, y4]
}

const iblNote = '须获 IBL 录取及超修许可。三年级 S1 全职实习 18 cp，S2 超修至 30 cp。'
const csNote = 'CPSC-MAJ 与学位共享 MAT1003 和 FIT2115，另修 6 门主修课。'
const dsNote = 'DASC-MAJ 与学位共享 MAT1003 和 FIT2132，另修 6 门主修课。'
const tracks = [
  {
    id: 'project', zh: '人工智能算法与模型 · 项目制', name: 'AI Practice',
    note: '校内项目制。用 3 个自由选修位补齐实践与算法先修，另外 5 个自由选修位可自选。FIT2004 的替代资格待学院确认。',
    url: program, plan: makePlan(null, false)
  },
  {
    id: 'ibl', zh: '人工智能算法与模型 · IBL', name: 'Industry-based Learning',
    note: iblNote, url: program, plan: makePlan(null, true)
  },
  {
    id: 'cs', zh: '项目制 + 计算机科学主修', name: 'AI Practice + Computer Science',
    note: csNote, url: cs, plan: makePlan('cs', false)
  },
  {
    id: 'ds', zh: '项目制 + 数据科学主修', name: 'AI Practice + Data Science',
    note: dsNote, url: ds, plan: makePlan('ds', false)
  },
  {
    id: 'ibl-cs', zh: 'IBL + 计算机科学主修', name: 'Industry-based Learning + Computer Science',
    note: csNote + iblNote, url: cs, plan: makePlan('cs', true)
  },
  {
    id: 'ibl-ds', zh: 'IBL + 数据科学主修', name: 'Industry-based Learning + Data Science',
    note: dsNote + iblNote, url: ds, plan: makePlan('ds', true)
  }
]

const sum = rows => rows.reduce((cp, item) => cp + item.course.credit, 0)
const level = ({code,course}) => course.level || Number(code[3])
function validate({track,entries,full=sum(entries)===192}) {
  const issues = []
  if (sum(entries.filter(e => level(e) === 1)) > 60) issues.push('一级课程合计不得超过 60 cp')
  for (const {index, code, course, year, term} of entries) {
    const before = entries.filter(e => completedBefore(e,index))
    if (course.restricted) issues.push(code + ' · ' + course.note)
    if (code === 'FIT3229' && term !== 'S1') issues.push('学院换课表预告 FIT3229 自 2028 年起在 S1 开设')
    if (course.future && year === 2027) issues.push(code + ' 在 2027 年不开设')
    if (course.level>=4 && courses[code] && year<2030 && code.startsWith('FIT')) issues.push(code + ' 在本方案中须进入第四年荣誉阶段后修读')
    if (code === 'FIT2119' && sum(before.filter(e => e.code.startsWith('FIT'))) < 36) {
      issues.push('FIT2119 之前须修满 36 cp 的 FIT 课程')
    }
    if (code === 'FIT4045' && sum(before.filter(e => /^FIT3/.test(e.code))) < 24) {
      issues.push('FIT4045 之前须修满 24 cp 的三级 FIT 课程')
    }
    if (code === 'FIT3178' && sum(before.filter(e => /^FIT[23]/.test(e.code))) < 24) {
      issues.push('FIT3178 之前须修满 24 cp 的二、三级 FIT 课程')
    }
    if (code === 'FIT3158' && !course.thresholds?.some(rule=>rule.selector==='FIT/BusEco') && sum(before.filter(e => /^(FIT|ETC|ECC|MGC|MKC)[23]/.test(e.code))) < 24) {
      issues.push('FIT3158 之前须修满 24 cp 的二、三级 FIT 或商经课程')
    }
    if (['FIT3201', 'FIT3202', 'FIT3045'].includes(code) &&
        sum(before.filter(e => /^(FIT|MAT)/.test(e.code))) < 60) {
      issues.push(code + ' 之前须修满 60 cp 的 FIT 或 MAT 课程')
    }
  }
  // Missing slots are a draft, so graduation minima apply only to a full plan.
  if (full) {
    if (sum(entries.filter(e => level(e) === 3)) < 36) issues.push('三级课程至少须有 36 cp')
    if (sum(entries.filter(e => level(e) >= 4)) < 36) issues.push('四级及以上课程至少须有 36 cp')
  }
  return issues
}

export default {
  id: 'monash', name: 'Bachelor of Artificial Intelligence Advanced (Honours)',
  code: 'C3002', unit: 'cp', total: 192, url: program,
  sources: [
    {label: '2027 选课指南', url: 'https://www.monash.edu/it/current-students/courses/enrolment/bachelor-of-artificial-intelligence'},
    {label: '2027 课程路线图 PDF', url: 'https://www.monash.edu/__data/assets/pdf_file/0012/4439892/2027-C3002-BAI-Advanced-Honours.pdf'},
    {label: 'IT 学院换课表', url: 'https://www.monash.edu/it/current-students/courses/re-enrolment/undergraduate'},
    {label: '新生必修模块', url: 'https://www.monash.edu/students/new/compulsory-modules'},
    {label: '计算机科学主修', url: cs}, {label: '数据科学主修', url: ds}
  ],
  rules: [
    'Clayton 四年制。C3002 固定学习人工智能算法与模型，无须另选 specialisation。按已满足 MAT1003 的高中数学条件排课。全程须维持至少 70% 的平均成绩，未达标须转入普通人工智能学士。',
    '基础 36、专业 60、实践 30、研究 18、自由选修 48，共 192 cp。一级最多 60 cp，三级至少 36 cp，四级及以上至少 36 cp。专业选修五选一，当前方案可选 FIT4047 或 FIT5240，其他三门有额外先修或准入限制。',
    '可用自由选修加修主修，也可单选课程。默认提供计算机科学、数据科学的预排示例。其他主辅修可按目录自选。IT 主修最多与核心共享两门，学分只计一次。各学院要求另见具体方向。',
    '2027 Handbook 与早期路线图有差异。实践管理按手册用 FIT2120，另以自由选修预留 FIT2119。第四年按手册排 FIT4045、FIT4046、FIT4048、FIT4049 及 FIT5125。后续开课时间和考核方式须逐年核实。',
    'FIT3191 和 FIT3192 仍要求已停开的 FIT2004。此处先排 MAT1830 和 FIT3234，参考学院对 BCS 和 BSE 的替换说明，须向学院确认 C3002 能否同样替代。',
    'IBL 仅限获录取者，用 FIT3045 替代 FIT2120、FIT3208 和 FIT3209。实习前安排零学分研讨会与入职培训，培训列于二年级 S2 末，实际按专用教学期执行。四年完成须获批超修一门或另修暑期课，示例按超修排课。',
    '入学后还须按校方期限完成 Academic Integrity、Respect at Monash、Indigenous Australian Voices 等新生在线模块，不占此处学分位。'
  ],
  courses, tracks, validate
}
