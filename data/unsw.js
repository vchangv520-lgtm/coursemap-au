// UNSW 3779, Sydney, 2027 T1 intake. The four study sequences below use the
// faculty's transition PDFs. T1–T3 reflect 2027 offerings. The S1/S2 flags
// permit planning only. UNSW has not confirmed later-year availability.
const handbook = 'https://www.handbook.unsw.edu.au/undergraduate/'
const majorUrl = code => handbook + 'specialisations/2027/' + code
const core = [
  'COMP1511', 'MATH1081', 'MATH1141', 'COMP1521', 'COMP1531', 'MATH1241',
  'COMP2521', 'COMP2511', 'COMP3821', 'COMP4920', 'COMP3900'
]

function unit(name, zh, terms, desc, rules = {}) {
  return {
    name, zh, credit: 6, desc,
    terms: [...Array.from(terms, n => 'T' + n), 'S1', 'S2'],
    ...rules
  }
}

const courses = {
  // 66 UOC core and two-part thesis for the Flex-Semester calendar
  COMP1511: unit('Programming Fundamentals', '编程基础', '123',
    '把实际问题拆成可执行的步骤，再用 C 语言实现。练习编译、组织代码、编写测试与定位错误，学习如何让程序便于阅读和维护。'),
  MATH1081: unit('Discrete Mathematics', '离散数学', '123',
    '用集合、数论、逻辑与证明、组合计数和图论描述离散问题。通过构造反例、证明命题和解释推理过程，打下分析算法的数学基础。', { note: '建议具备 NSW HSC Mathematics Advanced 或同等水平。后续 COMP3821 要求本课至少 70 分。' }),
  MATH1141: unit('Higher Mathematics 1A', '高等数学 1A', '13',
    '从连续性、微分与黎曼积分理解函数行为，练习用定理证明结论。代数部分学习向量、矩阵和高斯消元，并用 Maple 辅助计算。', { note: '假定具备 NSW HSC Mathematics Extension 1 和 2 或同等基础。衔接 MATH1241 需达到 CR。' }),
  COMP1521: unit('Computer Systems Fundamentals', '计算机系统基础', '123',
    '追踪高级语言程序在机器上的执行过程，理解数据表示、底层指令与内存。学习操作系统提供的抽象和并发概念，为进一步学习系统课程做准备。', { pre: ['COMP1511'] }),
  COMP1531: unit('Software Engineering Fundamentals', '软件工程基础', '123',
    '在小组项目中分析需求、设计接口、实现并部署 Web 应用。用敏捷迭代、版本管理和自动化测试协调多人的开发工作。', { pre: ['COMP1511'] }),
  MATH1241: unit('Higher Mathematics 1B', '高等数学 1B', '12',
    '学习偏导数、积分技巧、微分方程、级数和概率分布。通过向量空间、线性变换与特征值进一步理解抽象线性代数。', { pre: ['MATH1141'], note: '本方案要求 MATH1141 至少达到 Credit（CR，65 分）。手册还列出其他等效入学路径。' }),
  COMP2521: unit('Data Structures and Algorithms', '数据结构与算法', '123',
    '比较不同数据结构在查找、插入和遍历时的代价。结合编程实验与理论分析，练习为实际任务选择结构、实现算法并解释效率。', { pre: ['COMP1511'], note: '后续 COMP3821 要求本课至少 70 分。' }),
  COMP2511: unit('Software Design and Architecture', '软件设计与架构', '123',
    '用面向对象编程和常见设计模式组织较大的程序。练习重构、测试和描述组件关系，在不同需求下比较可复用性与维护成本。', { pre: ['COMP1531', 'COMP2521'] }),
  COMP3821: unit('Extended Algorithm Design and Analysis', '进阶算法设计与分析', '3',
    '用分治、贪心与动态规划解决图和字符串问题，研究线性规划与难解问题之间的归约。训练证明算法正确性并估算时间和空间成本。', { pre: ['MATH1081', 'COMP2521'], note: '3779 学生需要 MATH1081 和 COMP2521 两门各至少 70 分。未达标时请向学院确认路径。' }),
  COMP4920: unit('Professional Issues and Ethics in Information Technology', '信息技术职业伦理', '13',
    '结合真实计算机应用案例，辨析技术决策中的伦理主张与职业责任。运用规范伦理学构建论证，评估不同方案对相关群体的影响。', { note: '此前需完成至少 18 UOC 的 COMP 课程。' }),
  COMP3900: unit('Computer Science Project', '计算机科学项目', '123',
    '围绕真实需求开发软件解决方案，把算法与数据结构落实到可以演示的产品中。练习协作开发、调试、性能优化和交付成果。', { pre: ['COMP1531', 'COMP2521'], min: 102, note: '需在读符合条件的计算机方向。3779 的四个方向均属此列。' }),
  COMP4940: unit('Computer Science Thesis A', '计算机科学荣誉论文 A', '3',
    '与导师确定研究问题，梳理文献并识别尚未解决的问题。制定实验或系统开发计划，以研讨报告和初步研究报告说明后续工作。', { pre: core, min: 120, note: '启动论文需 WAM 至少 65、累计至少 120 UOC，且已完成 66 UOC 共同核心和 30 UOC 三级及以上计算机选修。成绩与选修归类需向学院确认。' }),
  COMP4941: unit('Computer Science Thesis B', '计算机科学荣誉论文 B', '',
    '延续论文 A 的研究，实现系统或执行实验，检验结果并分析局限。学期末提交完整论文并报告研究成果，本课占标准学期的一半学分。', { pre: ['COMP4940'], credit: 12, note: '按 2027 T1 入学过渡表采用两段式论文，2030 实际开课安排待确认。' }),

  // Computing and advanced computing electives
  COMP2111: unit('Foundations of Formal Methods', '形式化方法基础', '2',
    '从谓词逻辑出发，用形式语言精确描述程序的行为。通过语法、语义与逻辑推理分析规格说明和实现是否一致。', { pre: ['MATH1081', 'COMP1511'] }),
  COMP3110: unit('Machine Learning Engineering', '机器学习工程', '3',
    '把机器学习模型接入实际产品，设计可持续运行的数据与服务流程。实践数据清理、云端部署、模型监控和系统扩展。', { pre: ['COMP1531'], note: '建议具备人工智能基础知识。' }),
  COMP3153: unit('Algorithmic Verification', '算法验证', '3',
    '学习如何用数学模型描述软件行为，通过自动化分析检验系统是否满足指定性质。理解验证工具能发现哪些常规测试容易漏掉的问题。', { pre: ['MATH1081', 'COMP2111'] }),
  COMP3161: unit('Concepts of Programming Languages', '程序设计语言原理', '3',
    '比较命令式、面向对象、函数式和并行编程范式。结合形式语义、类型、多态和自动内存管理，研究语言设计对实现的影响。', { pre: ['COMP2521'] }),
  COMP3222: unit('Digital Circuits and Systems', '数字电路与系统', '1',
    '从基本逻辑元件搭建数字系统，用 VHDL 描述硬件结构与行为。通过 FPGA 原型板实现并验证电路，衔接计算机体系结构与嵌入式设计。', { pre: ['COMP1521'] }),
  COMP3231: unit('Operating Systems', '操作系统', '2',
    '从操作系统内部理解应用如何使用处理器、内存和存储设备。结合实现任务，分析进程、并发同步和资源管理的设计取舍。', { pre: ['COMP1521', 'COMP2521'] }),
  COMP3311: unit('Database Systems', '数据库系统', '12',
    '将业务需求转化为关系数据库结构，设计查询并检查数据一致性。结合应用开发，理解关系模型、数据库设计和管理系统的实现原理。', { pre: ['COMP2521'] }),
  COMP3331: unit('Computer Networks and Applications', '计算机网络与应用', '123',
    '从应用通信追踪数据如何在互联网中传输，理解寻址、路由交换与可靠传输。结合实验分析流量控制、拥塞和网络协议的行为。', { pre: ['COMP2521'] }),
  COMP3411: unit('Artificial Intelligence', '人工智能', '13',
    '以智能体如何决策为线索，学习搜索、知识表示、不确定性推理和优化。进一步接触神经网络、强化学习、视觉和语言处理的实际应用。', { pre: ['COMP2521'] }),
  COMP3421: unit('Computer Graphics', '计算机图形学', '3',
    '用游戏引擎搭建二维、三维和虚拟现实场景。探索坐标变换、相机、网格、纹理与光照如何共同决定最终画面。', { pre: ['COMP2511'] }),
  COMP3431: unit('Robotic Software Architecture', '机器人软件架构', '3',
    '比较规划、学习与控制方法如何驱动智能体选择动作。将部分软件架构实现在机器人上，检验系统能否在实际环境中运作。', { pre: ['COMP2521'], note: '需 WAM 至少 70。' }),
  COMP3453: unit('Applied Cryptography', '应用密码学', '1',
    '理解加密和身份认证在数据保护中的作用。通过应用场景辨析安全需求，学习如何正确选择和使用既有保护机制。', { pre: ['MATH1081', 'COMP2521'] }),
  COMP4128: unit('Programming Challenges', '程序设计挑战', '2',
    '在时间和资源限制下分析复杂编程题，训练快速识别问题结构并选择可行算法。综合运用动态规划、图算法、数学与数据结构完成实现。', { pre: ['COMP3821'] }),
  COMP4141: unit('Theory of Computation', '计算理论', '1',
    '用自动机、形式语言和图灵机研究哪些问题可以计算。通过归约、停机问题和复杂度类别，区分可判定性与计算成本。', { pre: ['MATH1081', 'COMP2521'] }),
  COMP4161: unit('Advanced Topics in Software Verification', '软件验证进阶', '3',
    '学习交互式定理证明工具的原理，用机器检查形式化证明。练习把系统性质写成规格并逐步验证，接触自动推理的研究问题。', { min: 48 }),
  COMP4337: unit('Securing Fixed and Wireless Networks', '有线与无线网络安全', '1',
    '学习互联网架构和无线通信协议如何影响网络安全。对比有线与无线环境下的安全需求，评估访问控制和通信保护措施。', { pre: ['COMP3331'] }),
  COMP4418: unit('Knowledge Representation and Reasoning', '知识表示与推理', '2',
    '把排课、投票或逻辑谜题转化为一组可计算的事实和约束。学习选择合适的表示方法，并用推理系统寻找和验证候选解。', { pre: ['COMP3411'] }),
  COMP6080: unit('Web Front-End Programming', 'Web 前端编程', '13',
    '使用 HTML、CSS、JavaScript 和声明式框架构建交互界面。实践异步网络请求、可访问性、用户体验设计和前端测试。', { pre: ['COMP1531', 'COMP2521'] }),
  COMP6131: unit('Software Security Analysis', '软件安全分析', '2',
    '研究自动化源代码分析与形式化验证的基本思想。理解静态分析在软件质量保证中的适用范围，评估工具报告的可靠性。', { pre: ['MATH1081', 'COMP2521'], note: '先修 COMP6771 或 COMP2521 至少 70 分，另需 MATH1081。' }),
  COMP6420: unit('Hardware Security', '硬件安全', '1',
    '研究计算平台如何建立对底层硬件的信任。由印刷电路板到集成电路，比较不同组件的安全属性与保障方法。', { pre: ['COMP1521', 'COMP3222'], note: '建议已有基础安全知识。' }),
  COMP6441: unit('Security Engineering and Cyber Security', '安全工程与网络安全', '3',
    '分析案例中系统设计、运行与维护环节的安全取舍。运用工程原则识别风险，理解监控和持续改进如何支持系统防护。', { exclude: ['COMP6841'], min: 30 }),
  COMP6443: unit('Web Application Security and Testing', 'Web 应用安全与测试', '1',
    '理解浏览器的安全模型以及 Web 应用中的常见风险。学习如何在开发与质量保证流程中采用安全编码、审查和测试规范。', { exclude: ['COMP6843'], pre: [['COMP6441', 'COMP6841']] }),
  COMP6445: unit('Digital Forensics', '数字取证', '3',
    '结合专业规范和法律程序，研究如何保存、解释与评估数字证据。练习整理发现并撰写可供非技术读者理解的专业报告。', { exclude: ['COMP6845'], pre: [['COMP6441', 'COMP6841']] }),
  COMP6447: unit('System and Software Security Assessment', '系统与软件安全评估', '3',
    '通过案例理解软件系统中的风险来源与安全模型。比较防护策略的演进，练习评估设计选择与安全保障措施。', { pre: [['COMP6441', 'COMP6841']], note: 'COMP6841 至少 65 分，或 COMP6441 至少 75 分。' }),
  COMP6713: unit('Natural Language Processing', '自然语言处理', '1',
    '研究如何让计算机处理具有多重含义的文本。围绕语言歧义，比较规则、统计和神经网络三类方法的表示与判断机制。', { pre: ['COMP3411'] }),
  COMP6714: unit('Information Retrieval and Web Search', '信息检索与网页搜索', '3',
    '研究搜索系统如何把查询与大量文档匹配，并依据相关性对结果排序。比较不同检索模型，分析结果质量与计算效率的取舍。', { pre: [['COMP2521', 'COMP1531', 'COMP2041'], ['COMP2521', 'MATH1081']], note: '先修途径为 COMP2521，或 MATH1081 加上 COMP1531 与 COMP2041 中的任一门。' }),
  COMP6841: unit('Extended Security Engineering and Cyber Security', '进阶安全工程与网络安全', '3',
    '在安全工程基础上加入更深入的技术内容和自主项目。结合真实系统案例，从设计、维护与监测角度评估防护方案。', { exclude: ['COMP6441'], pre: ['COMP2521'], min: 30, note: '假定具备编程、内存和函数调用基础。' }),
  COMP6843: unit('Extended Web Application Security and Testing', '进阶 Web 应用安全与测试', '1',
    '在 Web 应用安全基础上进一步研究浏览器与服务端的信任边界。结合开发与测试实践评估防护措施，理解安全规范的实施成本。', { exclude: ['COMP6443'], pre: [['COMP6441', 'COMP6841']] }),
  COMP6845: unit('Extended Digital Forensics and Incident Response', '进阶数字取证与事件响应', '3',
    '结合数字取证和事件响应，研究如何保全、分析和解释证据。练习形成可复核的事件记录并面向不同读者呈现调查结论。', { exclude: ['COMP6445'], pre: [['COMP6441', 'COMP6841']] }),
  COMP9313: unit('Big Data Management', '大数据管理', '23',
    '学习把大规模数据拆分到多台机器上存储和处理。以 Hadoop、MapReduce 和 Spark 为例，分析分布式算法的效率与扩展能力。', { pre: ['COMP2521', 'COMP3311'] }),
  COMP9315: unit('Database Systems Implementation', '数据库系统实现', '1',
    '深入关系数据库管理系统内部，理解数据结构与算法如何支撑存储、索引和查询执行。分析不同实现对应用性能的影响。', { pre: ['COMP2521', 'COMP3311'] }),
  COMP9334: unit('Capacity Planning of Computer Systems and Networks', '系统与网络容量规划', '1',
    '用排队模型解释服务器和网络中的等待时间。结合离散事件仿真与整数规划，估计容量需求并比较系统设计方案。', { pre: ['COMP1511'] }),
  COMP9417: unit('Machine Learning', '机器学习', '123',
    '从理论与数据实验两方面研究分类、回归和无监督学习。比较线性模型、近邻、决策树、核方法和集成模型，练习严谨评估泛化表现。', { pre: [['COMP2521', 'COMP1531', 'COMP2041'], ['COMP2521', 'MATH1081']], note: '先修途径为 COMP2521，或 MATH1081 加上 COMP1531 与 COMP2041 中的任一门。' }),
  COMP9418: unit('Advanced Machine Learning', '高级机器学习', '2',
    '研究有向和无向概率图模型如何表达变量之间的依赖。对比精确推断与近似推断，并学习从数据估计模型参数和结构。', { pre: ['COMP9417'] }),
  COMP9444: unit('Neural Networks and Deep Learning', '神经网络与深度学习', '23',
    '从感知机、前馈网络和反向传播理解深度学习。探讨卷积网络、序列模型和生成模型在图像、语言等任务中的应用。', { pre: ['COMP2521'] }),
  COMP9517: unit('Computer Vision', '计算机视觉', '123',
    '研究如何从图像与视频中提取可供决策的信息。结合物理模型、统计方法和机器学习，开发面向真实场景的视觉应用。', { pre: ['COMP2521'] }),
  COMP9727: unit('Recommender Systems', '推荐系统', '2',
    '研究如何从大量商品或内容中筛选符合用户需求的结果。比较个性化推荐方法，分析推荐质量、信息过载与用户决策的关系。', { pre: ['COMP2521'], note: '建议具备线性代数、机器学习和基础统计知识。' }),
  COMP3131: unit('Programming Languages and Compilers', '程序设计语言与编译器', '1',
    '从语言的语法规则出发，研究编译器前端如何分析程序并生成目标指令。用 Java 实现一个把类 C 语言翻译为 Java 字节码的编译器。', { pre: ['COMP2511'] }),
  COMP3511: unit('Human Computer Interaction', '人机交互', '2',
    '访谈和观察用户，把使用情境转化为设计需求。应用界面与视觉设计原则制作交互原型，再通过可用性评估发现需要改进的地方。', { min: 48 }),
  COMP9242: unit('Advanced Operating Systems', '高级操作系统', '3',
    '在操作系统基础上进一步研究现代系统的设计、实现技术与研究问题。讨论不同底层架构如何支持网络、嵌入式和实时应用。', { pre: ['COMP3231'], note: '先修 COMP3231 或 COMP3891，成绩至少 75 分。' }),
  COMP9312: unit('Data Analytics for Graphs', '图数据分析', '23',
    '研究如何在大规模稀疏图上高效实现搜索和路径算法。比较外存、分布式与多核方案，并接触图神经网络的节点分类和链接预测。', { pre: ['COMP2521', 'COMP3311'] }),
  COMP9319: unit('Web Data Compression and Search', '网页数据压缩与搜索', '2',
    '面向网页和结构化文本设计紧凑的数据表示。分析压缩、索引与快速查询之间的取舍，研究如何兼顾设备存储空间和搜索效率。', { pre: ['COMP2521'] }),
  COMP9321: unit('Data Services Engineering', '数据服务工程', '23',
    '把不同来源的数据接入 Web 服务，设计抽取、转换、清理与聚合的流程。通过软件接口向其他应用提供数据及分析结果。', { pre: [['COMP1531', 'COMP2041'], 'COMP3311'] }),
  COMP9447: unit('Security Engineering Workshop', '安全工程工作坊', '3',
    '围绕一个新兴的网络安全专题开展实践研讨。授课教师或行业专家根据当年主题组织活动，具体内容需查看课程大纲。', { pre: [['COMP6441', 'COMP6841']] }),

  // Listed by the 2027 specialisations with no 2027 teaching period.
  // Keep these out of the samples and allow them only in unconfirmed future years.
  COMP3141: unit('Software System Design and Implementation', '软件系统设计与实现', '',
    '在开发案例中练习用形式化方法描述设计，把规格转化为可维护的系统。通过项目比较工具辅助开发、测试与设计复用的方法。', { pre: ['COMP2521'], note: '2027 手册未列开课期。未来是否开设请先向学院确认。' }),
  COMP3151: unit('Foundations of Concurrency', '并发基础', '',
    '比较共享内存与消息传递模型，分析线程如何用锁、屏障与信号量协调操作。结合并发程序和经典同步问题，练习证明安全性与活性。', { pre: ['COMP1521', 'COMP2521'], note: '2027 手册未列开课期。未来是否开设请先向学院确认。' }),
  COMP4121: unit('Advanced Algorithms', '高级算法', '',
    '在算法设计基础上继续学习随机化数据结构、顺序统计与图算法。借助马尔可夫链和 PageRank 等例子，理解概率方法在实际系统中的作用。', { pre: ['COMP3821'], note: '2027 手册未列开课期。未来是否开设请先向学院确认。' }),
  COMP6451: unit('Cryptocurrency and Distributed Ledger Technologies', '数字货币与分布式账本', '',
    '从电子支付与商业协作的需要出发，讨论多个参与者如何共同维护交易记录。比较分布式账本的架构、信任条件及应用限制。', { pre: ['COMP2521'], note: '2027 手册未列开课期。未来是否开设请先向学院确认。' }),
  COMP6741: unit('Algorithms for Intractable Problems', '难解问题的算法', '',
    '研究当精确求解代价过高时如何选择方案。比较近似求解、限定输入范围与允许更长运行时间等思路之间的取舍。', { pre: ['COMP3821'], note: '2027 手册未列开课期。未来是否开设请先向学院确认。' }),
  COMP6448: unit('Security Engineering Masterclass', '安全工程专题研讨', '',
    '由访问专家围绕特定安全工程主题安排讲座和研讨。课程可能采用集中教学或常规面授，内容取决于当次教学安排。', { pre: [['COMP6441', 'COMP6841']], note: '需授课教师同意。2027 手册未列开课期，未来是否开设请先向学院确认。' }),
  COMP9491: unit('Applied Artificial Intelligence', '应用人工智能', '',
    '通过项目把视觉、语言处理、深度学习或知识推理等不同方法整合到同一系统中。围绕实际需求开发解决方案并评估效果。', { pre: ['COMP3411'], note: '需 WAM 至少 70，并提前完成 COMP9444、COMP9417、COMP9517 和 COMP4418 中至少两门。2027 手册未列开课期，未来是否开设请先向学院确认。' }),

  // Additional discipline, free and general education choices
  COMP2041: unit('Software Construction: Techniques and Tools', '软件构建工具与技术', '12',
    '用 Unix 工具、Shell 和 Python 处理文件和自动化开发任务。结合 Git、依赖管理和容器技术，构建可以让其他人配置和部署的软件。', { pre: ['COMP1511'] }),
  TELE4641: unit('Network Security and Privacy', '网络安全与隐私', '3',
    '从通信网络的角度研究消息完整性、机密性与隐私。比较不同网络层的防护措施以及它们对通信系统设计的影响。', { pre: ['COMP3331'] }),
  MATH2011: unit('Several Variable Calculus', '多元微积分', '1',
    '研究多元函数的极限、连续性、梯度和极值。借助拉格朗日乘子法、重积分与坐标变换处理几何与优化问题。', { exclude: ['MATH2019'], pre: ['MATH1241'] }),
  MATH2019: unit('Engineering Mathematics 2E', '工程数学 2E', '1',
    '围绕工程实例学习偏微分、向量代数、重积分与常微分方程。分析曲面、向量场和二元函数极值，选择合适的计算方法。', { exclude: ['MATH2011'], pre: ['MATH1241'] }),
  MATH2501: unit('Linear Algebra', '线性代数', '2',
    '深入学习向量空间、线性映射、投影与最小二乘。通过对角化和若尔当标准形，理解矩阵函数及线性微分方程组。', { pre: ['MATH1241'] }),
  MATH2801: unit('Theory of Statistics', '统计理论', '2',
    '从概率分布、随机变量与中心极限定理出发，研究样本如何反映总体。使用统计软件练习参数估计、置信区间和假设检验。', { pre: ['MATH1241'] }),
  MATH3161: unit('Optimization', '最优化', '1',
    '将资源分配等决策问题转化为约束或无约束优化模型。学习凸性、对偶与最优性条件，比较牛顿法、共轭梯度法等数值方法。', { pre: ['MATH2011', 'MATH2501'], note: '这里使用 MATH2011 与 MATH2501 合计 12 UOC 的先修路径。其他组合见手册。' }),
  MATH3171: unit('Linear and Discrete Optimization Modelling', '线性与离散优化建模', '3',
    '分析物流、排程或能源分配中的目标和限制，建立线性、锥或离散优化模型。比较不同建模方式的计算成本与可行性。', { pre: ['MATH2011', 'MATH2501'], note: '这里使用 MATH2011 与 MATH2501 的先修路径。其他组合见手册。' }),
  MATH3411: unit('Information, Codes and Ciphers', '信息论与编码', '3',
    '以熵衡量信息量，研究数据压缩和纠错码的基本原理。用数论与有限域解释编码结构，了解信息传输与保护之间的联系。', { pre: [['MATH1081', 'MATH1241']], note: '若通过 MATH1241 满足先修，需至少达到 CR。也可凭 MATH1081 满足要求。' }),
  PHYS1121: unit('Physics 1A', '物理学 1A', '123',
    '以微积分描述运动、力、能量与碰撞，分析温度、气体和热力学第一定律。通过振动和声波理解波动现象。', { exclude: ['PHYS1131'], co: ['MATH1141'], note: '假定具备 HSC Physics 和 Mathematics Extension 1 或同等水平。' }),
  PHYS1131: unit('Higher Physics 1A', '高等物理学 1A', '123',
    '用定量方法研究质点运动、转动、碰撞与能量守恒，进而分析热学和波动。课程覆盖与普通物理 1A 相近的主题，考核难度更高。', { exclude: ['PHYS1121'], co: ['MATH1141'], note: '假定具备 HSC Physics 和 Mathematics Extension 1 或同等水平。' }),
  PHYS1160: unit('Introduction to Astronomy', '天文学导论', '123',
    '从太阳系和系外行星一直讨论到恒星、星系与宇宙演化。学习天文观测如何支持科学解释，并练习面向不同受众讲述发现。'),
  PSYC1001: unit('Psychology 1A', '心理学 1A', '12',
    '了解心理学如何研究人的行为，讨论发展、情绪、社会文化、人格与身心健康。通过阅读研究和书面作业，练习提出问题与评价证据。'),
  PSYC1011: unit('Psychology 1B', '心理学 1B', '23',
    '从脑、感觉器官和神经系统理解行为，讨论认知、学习与知觉。结合实验研究、课堂展示与写作，分析不同证据的解释力。', { note: '无需先完成 PSYC1001。' }),
  PSYC1028: unit('Psychology of Human Centred Design', '以人为本的设计心理学', '3',
    '考察认知科学如何解释灵感、创造力与产品创新。围绕具体用户问题提出方案，借助构思和原型制作评估设计。'),
  PSYC1062: unit('Psychological Science of Wellbeing', '幸福感心理学', '2',
    '研究自我管理、目标设定与应对挫折的心理机制。通过反思学习过程和日常情境，评估不同策略的研究依据与适用范围。'),
  ECON1101: unit('Microeconomics 1', '微观经济学 1', '123',
    '从稀缺资源和激励出发，比较个人、企业和政府的决策。用经济学工具分析政策怎样影响市场结果与不同群体的福利。'),
  ECON1102: unit('Macroeconomics 1', '宏观经济学 1', '12',
    '用模型与证据分析总产出、就业、通胀、利率和汇率之间的关系。比较财政政策与货币政策如何影响经济运行。'),
  ARTS1360: unit('Truth and Human Existence: Introduction to Philosophy', '哲学导论', '2',
    '围绕真理、知识、现实与人的存在，比较古典及当代哲学家的论证。讨论科学、宗教和社会组织如何影响人对世界的理解。'),
  ARTS1690: unit('The Structure of Language', '语言结构', '1',
    '从语音与音系到构词和句法，学习如何描述一种语言的结构。用英语及其他语言的真实材料分析词义和语境。'),
  ARTS1691: unit('The Use of Language', '语言的使用', '3',
    '研究人如何交流、习得语言，以及语言如何随历史和社会情境变化。比较不同地区的实际用语，分析语言共性和差异。'),
  EDST1101: unit('Educational Psychology', '教育心理学', '3',
    '探索认知与记忆如何发展，考察已有知识对思考和解决问题的影响。结合学习过程，讨论教学方法背后的心理学原理。'),
}

for (const [code, course] of Object.entries(courses)) {
  course.url = handbook + 'courses/2027/' + code
}

// Only courses with 2027 undergraduate Handbook records are listed. A course
// used towards a named requirement cannot also be counted as a free elective.
const codes = Object.keys(courses)
const computing = codes.filter(code => /^COMP[3469]/.test(code) &&
  !core.includes(code) && !['COMP4940', 'COMP4941'].includes(code))
const upper = computing.filter(code => /^COMP[469]/.test(code))
const general = codes.filter(code => /^(ARTS|PSYC|ECON|EDST)|^PHYS1160$/.test(code))
const free = codes.filter(code => !core.includes(code) && !code.startsWith('COMP494'))

const required = (code, type = '必修') => ({ code, type })
const choice = (type, options) => code => ({ code, type, options })
const elective = choice('自由选修', free)
const gen = choice('通识', general)
const comp = choice('计算选修', computing)
const adv = choice('高阶选修', upper)
const ai = choice('方向选修', [
  'COMP3110', 'COMP3431', 'COMP4418', 'COMP6713', 'COMP9417',
  'COMP9418', 'COMP9444', 'COMP9491', 'COMP9517', 'COMP9727'
])
const theory = choice('方向选修', [
  'COMP3141', 'COMP3151', 'COMP3153', 'COMP3161', 'COMP3453', 'COMP4121',
  'COMP4141', 'COMP4161', 'COMP4418', 'COMP6451', 'COMP6741'
])
const secCore = choice('方向必修', ['COMP6441', 'COMP6841'])
const secSet = choice('指定选修', ['COMP6445', 'COMP6447', 'COMP6845'])
const sec = choice('方向选修', [
  'COMP3453', 'COMP4337', 'COMP6131', 'COMP6420', 'COMP6443',
  'COMP6445', 'COMP6448', 'COMP6843', 'COMP6845', 'COMP9447', 'MATH3411', 'TELE4641'
])
const firstYear = code => [
  [required('COMP1511'), required('MATH1081'), required('MATH1141')],
  [required('COMP1521'), required('COMP1531'), required('MATH1241')],
  [required('COMP2521'), elective(code)]
]
const thesisYear = (a, b, c, d, e) => [
  [required('COMP4940', '荣誉论文'), a, b, c],
  [required('COMP4941', '荣誉论文'), d, e]
]

const tracks = [
  {
    id: 'ai', name: 'Artificial Intelligence', zh: '人工智能', url: majorUrl('COMPIH'),
    note: 'COMPIH 要求 COMP3411、18 UOC 人工智能指定选修、24 UOC 计算选修和 12 UOC 高阶选修。三个选修类别合计至少 30 UOC 须为 COMP4、6 或 9 开头的课。',
    plan: [
      firstYear('PSYC1011'),
      [
        [required('COMP2511'), comp('COMP3311'), elective('MATH2011'), gen('PSYC1001')],
        [required('COMP3821'), required('COMP4920'), required('COMP3411', '方向必修'), gen('ARTS1691')]
      ],
      [
        [comp('COMP9417'), comp('COMP3331'), elective('MATH2501'), elective('COMP3231')],
        [required('COMP3900'), comp('COMP3110'), elective('MATH2801'), adv('COMP9313')]
      ],
      thesisYear(elective('COMP4141'), ai('COMP9517'), ai('COMP9418'), adv('COMP4418'), ai('COMP9444'))
    ]
  },
  {
    id: 'cs', name: 'Computer Science', zh: '计算机科学', url: majorUrl('COMPCH'),
    note: 'COMPCH 是学校默认方向。共同核心之外须完成 30 UOC 计算选修、30 UOC 高阶选修和 18 UOC 论文。高阶选修需为向本科生开放的 COMP4、6 或 9 系列课程。',
    plan: [
      firstYear('PSYC1028'),
      [
        [required('COMP2511'), comp('COMP3311'), elective('MATH2011'), gen('ECON1101')],
        [required('COMP4920'), comp('COMP3331'), elective('MATH2501'), gen('ARTS1360')]
      ],
      [
        [required('COMP3821'), comp('COMP3231'), elective('COMP6080'), elective('COMP3411')],
        [required('COMP3900'), comp('COMP3421'), comp('COMP9313'), elective('MATH2801')]
      ],
      thesisYear(adv('COMP4128'), adv('COMP9315'), adv('COMP9334'), adv('COMP4161'), adv('COMP9417'))
    ]
  },
  {
    id: 'theory', name: 'Theoretical Computer Science', zh: '理论计算机科学', url: majorUrl('COMPTH'),
    note: 'COMPTH 要求 COMP2111、18 UOC 理论方向指定选修、24 UOC 计算选修与 12 UOC 高阶选修。三个选修类别合计至少 30 UOC 须为 COMP4、6 或 9 系列。',
    plan: [
      firstYear('ARTS1691'),
      [
        [required('COMP2511'), comp('COMP3311'), elective('MATH2011'), gen('ARTS1690')],
        [required('COMP3821'), required('COMP4920'), required('COMP2111', '方向必修'), gen('ARTS1360')]
      ],
      [
        [comp('COMP9315'), comp('COMP3231'), elective('MATH2501'), elective('COMP3331')],
        [required('COMP3900'), comp('COMP9313'), elective('MATH2801'), theory('COMP3153')]
      ],
      thesisYear(theory('COMP4141'), adv('COMP9334'), adv('COMP4128'), theory('COMP4161'), elective('COMP3161'))
    ]
  },
  {
    id: 'security', name: 'Security Engineering', zh: '安全工程', url: majorUrl('COMPYH'),
    note: 'COMPYH 核心二选一。另需 6 UOC 指定安全选修、12 UOC 其他安全选修、24 UOC 计算选修和 12 UOC 高阶选修，选修合计至少 30 UOC 来自 COMP4、6 或 9 系列。过渡表列 1131、1231 和 3121，示例保留手册必修的 MATH1141、MATH1241 和 COMP3821，请向学院复核。',
    plan: [
      firstYear('PHYS1121'),
      [
        [required('COMP2511'), elective('MATH2011'), comp('COMP3331'), gen('PSYC1001')],
        [required('COMP3821'), required('COMP4920'), secCore('COMP6841'), gen('ECON1101')]
      ],
      [
        [comp('COMP3311'), comp('COMP3231'), elective('MATH2501'), elective('COMP3222')],
        [required('COMP3900'), comp('COMP9313'), adv('COMP6080'), elective('MATH2801')]
      ],
      thesisYear(sec('COMP4337'), sec('COMP6443'), elective('COMP9334'), secSet('COMP6445'), adv('COMP4161'))
    ]
  }
]

const sumUoc = list => list.reduce((sum, item) => sum + item.course.credit, 0)

function validate({ entries, track }) {
  const issues = []
  const before = item => entries.filter(o => o.index < item.index)
  for (const item of entries) {
    if (item.code === 'COMP4920' && sumUoc(before(item).filter(o => o.code.startsWith('COMP'))) < 18) {
      issues.push('COMP4920 之前须完成至少 18 UOC 的 COMP 课程')
    }
    if (item.code === 'COMP9491' && sumUoc(before(item).filter(o =>
      ['COMP9444', 'COMP9417', 'COMP9517', 'COMP4418'].includes(o.code))) < 12) {
      issues.push('COMP9491 之前须完成 COMP9444、COMP9417、COMP9517 和 COMP4418 中的至少两门')
    }
    if (item.code === 'COMP4940' && sumUoc(before(item).filter(o =>
      Number(o.code[4])>=3 && (o.course.pools?o.course.pools.includes('comp')||o.course.pools.includes('upper'):computing.includes(o.code)) && o.type !== '方向必修')) < 30) {
      issues.push('COMP4940 之前须修完至少 30 UOC 三级及以上计算机选修，可提前修读更多高年级 COMP 课')
    }
  }
  // Reserve 30 UOC for upper-level electives. Check the cap on other courses
  // so that a partially completed plan never gets stuck on a final core slot.
  const eligible = entries.filter(o => ['计算选修', '高阶选修', '方向选修', '指定选修'].includes(o.type))
  const electiveBudget = track.id === 'cs' ? 60 : 54
  if (sumUoc(eligible.filter(o => !(o.course.pools?o.course.pools.includes('upper'):upper.includes(o.code)))) > electiveBudget - 30) {
    issues.push('计算、方向及高阶选修中至少 30 UOC 应为 COMP4、COMP6 或 COMP9 系列，自由选修和必修不计入此项')
  }
  return issues
}

export default {
  id: 'unsw', code: '3779', name: 'Bachelor of Advanced Computer Science (Honours)',
  total: 192, unit: 'UOC', url: handbook + 'programs/2027/3779',
  sources: [
    { label: '四方向过渡课表', url: 'https://www.unsw.edu.au/engineering/student-life/student-resources/progression-checksheets' },
    { label: '暑冬学期负荷限制', url:'https://www.unsw.edu.au/student/managing-your-studies/key-dates/academic-calendar/flex-semester' },
    { label: '2028 年校历转换', url:'https://www.unsw.edu.au/academic-calendar-transition/faqs' },
    { label: '学期转换与 myPlan', url: 'https://www.unsw.edu.au/student/managing-your-studies/resources/myplan' },
    { label: '2027 课程时间表', url: 'https://timetable.unsw.edu.au/2027/' },
    { label: '数学辅修 MATHC2', url: majorUrl('MATHC2') },
    ...tracks.map(t => ({
      label: t.zh + ' · 过渡表 PDF',
      url: 'https://www.unsw.edu.au/content/dam/pdfs/engineering/general/course-progression/2026-flex-semester-transition/2026-11-3779-' +
        t.url.split('/').pop().toLowerCase() + '-2027-t1.pdf'
    }))
  ],
  rules: [
    '2027 年 2 月按 Term 1 入学，首年为 T1、T2、T3，示例分别修 18、18、12 UOC。2028 年起采用 Flex-Semester，每年两个主学期，标准负荷各 24 UOC。S1 和 S2 仅为模拟排期，2028 年开课信息将在 2027 年 9 月开放选课前确认。',
    '四个方向选一。总计 192 UOC，其中方向 144、自由选修 36、通识 12。通识课从工程学院以外具有 General Education 标记的课程中选择，MATH 与 DATA 不可计入。可搜索 2027 目录，按教学地点和选课条件核实。',
    '须维持 WAM 至少 65，低于门槛将转入 3778。MATH1241 要求前序数学课达到 CR，COMP3821 要求离散数学和数据结构各至少 70 分。模拟按已达到标注的单科与均分门槛排课。',
    '启动论文前须达到 WAM 65，已修至少 120 UOC，含 66 UOC 共同核心和 30 UOC 三级以上计算机选修。示例在前三年就安排了足额的计算类选修。若改用自由选修中的高年级 COMP 课满足此条件，模拟会计入，学院认定需另行确认。',
    '2027 方向手册仍列三段式 COMP4961 至 4963。按本届官方过渡表，2030 年改排 COMP4940（6 UOC）和 COMP4941（12 UOC）。请在论文申请前复核。',
    '自由选修可用于数学辅修 MATHC2。辅修有独立的 36 UOC 要求，含 12 UOC 一年级数学核心与至少 24 UOC 指定数学选修。可添加数学辅修并检查组别，核心重叠学分如何处理需另行确认。'
  ],
  courses, tracks, validate
}
