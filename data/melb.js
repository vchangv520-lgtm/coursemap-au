import {completedBefore} from '../schedule.js'
// 2027 Parkville intake. Terms after 2027 project the current sequence.
const hb = 'https://handbook.unimelb.edu.au/2027/'
const catalogue = 'https://study.unimelb.edu.au/find/courses/'
const guide = 'https://science.unimelb.edu.au/students/course-guide-bachelor-of-science/'
const courses = {}
function add(code, name, zh, term, desc, conditions = {}) {
  courses[code] = {
    name, zh, credit: 12.5, level: +code[4], desc,
    terms: term === 12 ? ['S1','S2'] : ['S' + term],
    url: hb + 'subjects/' + code.toLowerCase(), ...conditions,
  }
}
const calc = ['MAST10006','MAST10021']
const linear = ['MAST10007','MAST10022']
const maths = [calc, linear]
const probability = ['MAST20006','MAST20004']
const real = ['MAST20026','MAST20033']
const vector = ['MAST20009','MAST20032']
const algorithm = ['COMP20007','COMP20003']
const programming = ['COMP10001','COMP10002','COMP20005']
const directMath = '须已通过 MAST10005，或 VCE Specialist Mathematics 3/4 达到 29 分或同等水平。请自行核对高中成绩。'
const advanced = '按学院 2027 指南，若以普通微积分 2 和线性代数入读，这两门通常须各达 75 分。进阶课程等效条件须查 Handbook。'
const algNote = '此方案须先取得 25 分 MAST 学分。其他等效或豁免途径请查 Handbook。'

add('SCIE10005',"Today's Science, Tomorrow's World",'当代科学与未来',12,'用气候等跨学科问题练习区分证据、观点和不确定性。小组讨论研究结论如何产生，并向非专业读者解释科学问题。',{note:'首学期必修，按通过与否评定。'})
add('COMP10001','Foundations of Computing','编程基础',12,'用 Python 把问题拆成可测试的小步骤。练习函数、循环、列表和字典，编写能读取、整理和分析数据的小程序。')
add('COMP10002','Foundations of Algorithms','算法基础',12,'用 C 实现查找、排序和常用数据结构。通过指针和内存管理理解程序运行的成本，比较不同算法处理大输入时的表现。',{pre:['COMP10001'],note:'可先修 COMP10001 或 COMP10003，或在「成绩假设」中填写编程能力测试成绩。'})
add('MAST10005','Calculus 1','微积分一',12,'从函数与图像出发，练习求导、积分及其几何意义。引入向量与复数，为后续微积分和线性代数准备工具。',{note:'默认具备 VCE Mathematical Methods 3/4 至少 25 分或同等资格。若已有 Specialist Mathematics 29 分或以上，请先核对适用的数学起点。'})
add('MAST10006','Calculus 2','微积分二',12,'研究级数、微分方程和二元函数。练习用导数、近似与积分分析随时间和空间变化的量。',{note:directMath})
add('MAST10007','Linear Algebra','线性代数',12,'用矩阵和消元法处理线性方程组，研究向量空间、基和线性变换。通过特征值、特征向量解释变换的结构。',{note:directMath})
add('MAST10021','Calculus 2: Advanced','进阶微积分二',2,'以证明和推导为重点深入研究级数、多元微积分和微分方程。练习判断公式的适用条件和误差。',{note:'通常需 Specialist Mathematics 36 分或同等资格，或已修 MAST10005 达到 80 分。请核查实际分数。'})
add('MAST10022','Linear Algebra: Advanced','进阶线性代数',1,'从抽象向量空间研究线性映射、内积和矩阵表示。重视定理的证明以及代数结构和几何直觉之间的联系。',{note:'本方案首学期直接入读须 Specialist Mathematics 36 分或同等资格，后续学期另有大学数学成绩路径。'})
add('PSYC10003','Mind, Brain & Behaviour 1','认知心理学基础',1,'从感知、注意、学习和记忆出发，探讨大脑处理信息的方式。通过实验设计与研究报告练习评价心理学证据。')
add('PSYC10004','Mind, Brain and Behaviour 2','发展与社会心理学',2,'考察人的发展、个体差异与社会互动。结合心理学实验学习如何用统计结果支持或质疑假设。')
add('ENGR10004','Engineering Technology and Society','工程技术与社会',1,'从真实需求出发，考虑工程设计的成本、可持续性与社会影响。团队利用传感、计算机辅助设计等工具验证方案。')
add('ENGR10006','Engineering Modelling and Design','工程建模与设计',2,'把工程需求转化为模型和设计参数。小组使用计算工具比较方案，并通过迭代测试检验产品是否满足要求。')
add('EVSC10001','The Global Environment','全球环境',1,'研究岩石、水、大气与生命系统之间的物质和能量循环。用环境观测解释地球系统如何响应气候变化。')
add('ERTH10002','Understanding Planet Earth','认识地球',2,'通过岩石、化石与地貌记录重建地球演变。学习如何从野外观测推断地质过程和古环境。')
add('ATOC10001','Wonders Of The Weather','天气与大气',2,'研究海洋、大气与地表如何塑造天气。学习解释气象图和常见天气现象，评估极端天气的影响。')
add('PHYC10009','Foundations of Physics','基础物理',1,'为物理基础有限的学生介绍运动、力、波和电磁现象。结合实验观察练习建立简化模型和解释误差。',{note:'适合高中未系统学习物理的学生。已具备 VCE Physics 背景请核对是否应选 PHYC10003。'})
add('PHYC10003','Physics 1','物理一',12,'用微积分分析力和运动，并研究引力、振动、波与光。通过实验比较理论预言和测量数据。',{note:'本方案假设已学 VCE Physics 3/4 或同等课程，否则可按资格改选 PHYC10009。'})
add('PHYC10004','Physics 2: Physical Science & Technology','物理二 · 工程与科技',2,'研究流体、电磁场和现代物理现象。通过实验和定量模型理解器件及工程系统的物理基础。',{pre:[['PHYC10003','PHYC10009']]})

add('COMP20003','Algorithms and Data Structures','算法与数据结构',2,'使用数据结构解决查找、排序和图问题。比较不同实现的时间与空间代价，通过实验解释算法在真实数据上的表现。',{pre:[['COMP10002','COMP20005']],note:algNote})
add('COMP20007','Design of Algorithms','算法设计',1,'从图算法、贪心策略到动态规划，练习根据问题结构设计解法。用正确性论证和渐近分析比较不同方案。',{pre:['COMP10002'],note:'需取得 25 分大学数学学分，或修完 ECON10005 并取得 12.5 分大学数学学分。'})
add('COMP20005','Intro. to Numerical Computation in C','C 语言数值计算',12,'学习 C 语言控制结构、数组和函数，编程求解科学与工程中的数值问题。通过测试检查精度与程序可靠性。',{co:[['MAST10005',...calc],linear]})
add('COMP20008','Elements of Data Processing','数据处理基础',12,'从多个来源取得原始数据并处理缺失、噪声及格式冲突。通过查询、汇总和可视化发现数据规律，判断分析是否可靠。',{pre:[['COMP10001','COMP10002']]})
add('INFO20003','Database Systems','数据库系统',12,'将业务需求转化为关系数据库结构，练习建模、规范化和 SQL 查询。理解索引、事务与数据一致性之间的关系。',{pre:[programming]})
add('SWEN20003','Object Oriented Software Development','面向对象软件开发',12,'用对象、类和接口组织较复杂的程序。练习继承、组合和多态，通过设计与实现检验代码的可维护性。',{pre:[['COMP10002','COMP20005']]})
add('MAST20004','Probability 1: Advanced','进阶概率论',12,'用条件概率、随机变量和联合分布构造数学模型。深入学习期望、生成函数以及马尔可夫链等随机过程。',{pre:maths,note:'以 MAST10006、MAST10021 或 MAST10019 作为先修时须取得至少 60 分。'})
add('MAST20006','Probability 1','概率论',12,'从条件概率到常用分布与抽样，理解统计推断背后的随机性。练习计算随机变量的函数、期望和方差。',{pre:maths,note:'采用学院 2027 指南的课程名称。该课也曾称 Probability for Statistics。'})
add('MAST20005','Statistics','统计学',2,'从样本推断总体特征，练习参数估计、区间估计与假设检验。使用统计软件拟合模型，并解释结论的适用范围。',{pre:[probability]})
add('MAST20009','Vector Calculus','向量微积分',12,'研究多元函数、向量场以及曲线和曲面积分。把局部变化和整体通量联系起来，解决物理与几何中的问题。',{pre:maths})
add('MAST20032','Vector Calculus: Advanced','进阶向量微积分',1,'以严谨推导研究多元微分、向量场与积分定理。用几何解释验证坐标变换与积分方法。',{pre:maths,note:advanced})
add('MAST20026','Real Analysis','实分析',12,'从实数性质和极限的精确定义出发，证明数列、级数和连续函数的基本定理。学习构造反例并判断收敛条件。',{pre:maths})
add('MAST20033','Real Analysis: Advanced','进阶实分析',1,'使用更抽象的论证研究收敛、连续、微分和积分。通过证明与反例辨别定理成立的必要条件。',{pre:maths,note:advanced})
add('MAST20022','Group Theory and Linear Algebra','群论与线性代数',2,'用群描述对称性、变换与置换。结合线性代数研究代数结构之间的映射和表示。',{pre:[linear,[...real,'MAST20036']]})
add('MAST20029','Engineering Mathematics','工程数学',12,'综合向量微积分、微分方程、傅里叶级数和拉普拉斯变换。练习描述工程系统响应并求解初值问题。',{pre:maths})
add('MAST20030','Differential Equations','微分方程',2,'用常微分方程和偏微分方程表示动态系统。通过线性方法和边界条件分析振动、扩散等现象。',{pre:[vector,...maths]})
add('MAST20035','Introduction to Operations Research','运筹学导论',2,'把运输、排班与资源配置写成优化问题。学习设定目标和约束，用线性规划和网络方法求解。',{pre:maths})
add('MAST20036','Introduction to Discrete Mathematics','离散数学导论',1,'研究计数、有限结构及图。练习归纳法、组合论证和图算法，分析网络中的连接关系。',{pre:[linear]})

add('COMP30022','IT Project','信息技术毕业项目',2,'围绕客户提出的实际问题，在团队中完成需求分析、系统实现、测试与交付。通过持续沟通和迭代管理项目范围。',{pre:['INFO20003','SWEN30006'],co:['COMP20008'],note:'按计算与软件系统路径，INFO30005 等替代资格未在此模拟。'})
add('COMP30023','Computer Systems','计算机系统',1,'从操作系统和计算机网络两条线理解程序如何运行。通过系统编程研究进程调度、内存管理与网络通信。',{pre:[algorithm]})
add('COMP30024','Artificial Intelligence','人工智能',1,'把规划、博弈和推理任务建模为智能体的决策问题。实现状态空间搜索与启发式策略，比较资源限制下的解法。',{pre:[algorithm]})
add('COMP30026','Models of Computation','计算模型',2,'研究命题逻辑、形式语言、自动机和可计算性。通过形式化证明判断计算模型能识别哪些语言、能解决哪些问题。',{pre:[algorithm]})
add('COMP30027','Machine Learning','机器学习',1,'使用真实数据训练分类和预测模型，设计训练与验证流程。通过误差分析、特征选择和指标比较判断泛化能力。',{pre:['COMP10002','COMP20008']})
add('COMP30019','Graphics and Interaction','图形学与交互',2,'学习坐标变换、投影、光照和实时渲染。把二维与三维图形技术用于交互场景，研究用户输入和视觉反馈。',{pre:[algorithm]})
add('INFO30006','Information Security and Privacy','信息安全与隐私',2,'分析信息系统中的风险、访问控制和隐私影响。比较组织管理与技术防护手段，并根据数据敏感程度选择控制措施。',{pre:[programming]})
add('SWEN30006','Software Modelling and Design','软件建模与设计',12,'将需求转化为软件模型，用 UML 和设计模式表达系统结构与对象协作。比较方案在扩展性、耦合与可测试性上的差异。',{pre:['SWEN20003',[...algorithm,'ENGR30004']]})

add('MAST30001','Stochastic Modelling','随机建模',2,'用随机过程描述随时间变化的系统，例如排队与服务网络。通过转移概率和长期行为分析评估不同模型。',{pre:[real,probability]})
add('MAST30005','Algebra','抽象代数',1,'研究环、域、模和多项式的代数性质。运用同态与商结构比较代数系统，并分析方程的解。',{pre:['MAST20022']})
add('MAST30011','Graph Theory','图论',1,'研究图的连通性、匹配与着色等问题。通过证明和算法分析，解释网络结构如何影响可行解。',{pre:[real],note:'另需完成 COMP20003、COMP20007 之一，或取得 25 分 Level 2 MAST 学分。'})
add('MAST30013','Techniques in Operations Research','运筹学方法',1,'从线性规划延伸到非线性优化和约束问题。小组将实际决策需求写成数学模型，比较求解方法并解释结果。',{pre:['MAST20035']})
add('MAST30020','Probability for Inference','统计推断的概率基础',1,'用测度与积分建立严格的概率论框架，比较随机变量收敛的不同含义。通过极限定理理解统计估计的理论基础。',{pre:[real,probability],note:'若以 MAST20006 入读，学院指南要求该课达到 H2B 或以上。此处不核验成绩。'})
add('MAST30021','Complex Analysis','复分析',12,'研究复函数的可微性、解析性和轮廓积分。运用级数展开和留数定理求积分并分析奇点。',{pre:[real],note:'另需在本课前取得 25 分 Level 2 MAST 学分。'})
add('MAST30022','Decision Making','决策理论',2,'建立对策、不确定性和多目标决策模型。通过博弈与群体选择问题比较不同偏好、信息和约束下的决策。',{pre:[probability,'MAST20035']})
add('MAST30024','Geometry','几何学',1,'从曲面与曲率出发，研究局部几何和整体拓扑的关系。通过具体曲线和曲面练习分类与证明。',{pre:[vector,real]})
add('MAST30025','Linear Statistical Models','线性统计模型',1,'用矩阵表示线性回归与方差分析，理解估计量和检验统计量。通过残差诊断判断模型假设和预测结果是否可信。',{pre:['MAST20005',linear]})
add('MAST30026','Metric and Hilbert Spaces','度量与希尔伯特空间',2,'将极限、连续性和完备性推广到抽象空间。研究内积、正交投影与无限维空间中的逼近问题。',{pre:['MAST20022',real]})
add('MAST30027','Modern Applied Statistics','现代应用统计',2,'结合模拟、贝叶斯推断和分类数据建模处理真实问题。使用统计软件比较模型，解释不确定性和预测效果。',{pre:['MAST30025']})
add('MAST30028','Numerical Methods & Scientific Computing','数值方法与科学计算',2,'编程实现近似求解、插值、拟合和数值积分。通过实验分析误差、稳定性和计算效率，判断解的可靠程度。',{pre:[real,linear],note:'建议有基础编程与调试经验。'})
add('MAST30030','Applied Mathematical Modelling','应用数学建模',1,'用微分方程将交通流、扩散等现象转化为可计算的问题。比较假设和参数选择对解的影响，并解释模型局限。',{pre:['MAST20030',vector]})
add('MAST30031','Methods of Mathematical Physics','数学物理方法',2,'研究特殊函数、对称性等数学工具在物理学中的用途。从具体方程出发推导解，并判断所采用的边界条件。',{pre:['MAST20030',real]})
add('MAST30032','Biological Modelling and Simulation','生物系统建模与仿真',1,'使用数学和计算模型描述种群与生态系统。将模拟结果与观测数据比较，分析模型假设对长期预测的影响。',{pre:['MAST20030']})
add('MAST30034','Applied Data Science','应用数据科学项目',2,'小组围绕实际数据问题制定分析方案，综合使用统计建模和机器学习。完成数据准备、模型验证与结果陈述。',{pre:['COMP30027','MAST30025']})
add('MAST30036','Combinatorics','组合数学',2,'研究如何计数、构造和约束离散对象。通过生成函数、整数分拆与极值图问题练习组合证明。',{pre:[real,'MAST20036']})

add('ELEN20005','Foundations of Electrical Networks','电路基础',12,'从电压、电流和功率出发，分析直流、交流电路及运算放大器。通过仿真和实验测量验证电路模型。',{co:[...maths,'PHYC10004']})
add('ELEN20006','Digital Systems','数字系统',12,'从布尔逻辑到时序电路，学习如何组织数字硬件。使用硬件描述语言实现逻辑模块并测试其行为。',{pre:[...maths,'PHYC10004']})
add('ENGR20004','Engineering Mechanics','工程力学',12,'利用受力图和运动方程研究机械与结构。计算平衡、应力和变形，解释材料和几何形状对性能的影响。',{pre:[...maths,['PHYC10003','PHYC10009']]})
add('ELEN30009','Electrical Network Analysis and Design','电路分析与设计',12,'在时域与频域中分析电路响应，设计放大器和滤波器。比较理论计算、仿真结果和实际测量之间的偏差。',{pre:['ELEN20005']})
add('ELEN30011','Electrical Device Modelling','电气器件建模',12,'用物理定律解释电气器件的工作机制。由实验数据确定模型参数，预测器件在给定条件下的行为。',{pre:['ELEN20005','PHYC10004']})
add('ELEN30012','Signals and Systems','信号与系统',12,'研究连续与离散时间信号，用卷积、傅里叶和拉普拉斯变换描述系统。计算频率响应并判断系统稳定性。',{pre:['ELEN20005',[...real,'MAST20029','MAST20030']],co:[['COMP10002','COMP20007','COMP20005']]})
add('ELEN30013','Electronic System Implementation','电子系统实践',12,'把元件选型、电路设计、制板和嵌入式编程串成完整的工程项目。小组完成组装、调试并记录系统性能。',{pre:[['ELEN20006','ELEN30014'],'ELEN20005']})
add('ELEN30014','Analog and Digital Electronics Concepts','模拟与数字电子学',1,'学习模拟电路和数字逻辑的基本工作原理。通过仿真和硬件实验分析信号传递、处理与控制。',{pre:['ELEN20005']})
add('ENGR30004','Numerical Algorithms in Engineering','工程数值算法',12,'使用树、图和动态规划表示工程计算问题。实现排序与路径搜索，分析算法复杂度及其在实际数据上的表现。',{pre:[['COMP10002','COMP20005'],['MAST20029','MAST20030']],note:'若经微分方程路径入读，还需修完向量微积分。'})
add('MCEN30020','Systems Modelling and Analysis','系统建模与分析',12,'把机械、电气和热系统转化为微分方程与传递函数。通过变换和仿真分析系统在输入变化下的动态响应。',{pre:['ENGR20004','ELEN20005',['MAST20029','MAST20030']]})
add('MCEN30021','Mechanical Systems Design','机械系统设计',12,'根据任务需求选择机械结构、传感器和执行器。通过原型制作与测试，评估机构的可靠性和系统集成效果。',{pre:['ELEN20005','ENGR20004']})

add('ECON10004','Introductory Microeconomics','微观经济学导论',12,'用供需模型解释价格和资源分配，研究消费者与企业如何选择。比较市场竞争、外部性和政策干预的影响。')
add('ECON10003','Introductory Macroeconomics','宏观经济学导论',12,'从产出、就业和通胀指标理解经济周期。讨论利率、汇率以及财政与货币政策如何影响整体经济。',{pre:['ECON10004']})
add('FNCE10002','Principles of Finance','金融学原理',12,'用货币时间价值和贴现现金流评价投资项目。研究风险、收益和融资决策之间的关系。')
add('BLAW10001','Principles of Business Law','商法原理',12,'通过合同、消费者保护和侵权案例理解澳大利亚商业法律框架。练习从判例和法条中辨认商业活动中的责任。')
add('ECON20001','Intermediate Macroeconomics','中级宏观经济学',12,'建立经济增长和短期波动模型，研究开放经济中的利率与汇率。比较不同政策对产出和就业的传导过程。',{pre:['ECON10003']})
add('ECON20002','Intermediate Microeconomics','中级微观经济学',12,'用约束优化分析消费者与厂商的决策。研究市场均衡、策略互动及不完全信息对资源配置的影响。',{pre:['ECON10004']})
add('MGMT20001','Organisational Behaviour','组织行为学',12,'从动机、团队合作、组织文化和权力关系分析职场行为。用案例评估冲突管理和组织变革中的选择。')
add('MUSI20149','Music Psychology','音乐心理学',1,'研究音乐感知、认知与大脑活动之间的联系。阅读实验研究，讨论音乐能力如何随年龄和经验发展。')
add('MUSI20150','Music and Health','音乐与健康',2,'从案例和研究中考察音乐与身心健康之间的关系。比较学校、医院和社区中的实践及其证据局限。')
add('MUSI20206','The Business of Music','音乐产业',12,'研究音乐产业中的版权、合约与发行机制。用案例分析现场演出、流媒体和影视授权的商业模式。')

for (const [a,b] of [
  calc, linear, vector, real, probability, algorithm,
  ['COMP10002','COMP20005'],
  ['ELEN30009','ELEN30014'], ['ELEN30012','MCEN30020'],
  ...algorithm.map(code => [code,'ENGR30004'])
]) {
  ;(courses[a].exclude ??= []).push(b)
  ;(courses[b].exclude ??= []).push(a)
}

const core = (code,type = '专业必修') => ({code,type})
const select = (code,options,type = '专业选修') => ({code,type,options:[...new Set([code,...options])]})
const first = ['PSYC10003','PSYC10004','ENGR10004','ENGR10006','EVSC10001','ERTH10002','ATOC10001']
const second = [...algorithm,'INFO20003','SWEN20003','COMP20008',...probability,'MAST20005',...real,...vector,
                'MAST20022','MAST20030','MAST20035','MAST20036']
const third = ['COMP30019','COMP30023','COMP30024','COMP30026','COMP30027','INFO30006','SWEN30006',
               'MAST30001','MAST30005','MAST30011','MAST30013','MAST30020','MAST30021','MAST30022','MAST30024',
               'MAST30025','MAST30026','MAST30027','MAST30028','MAST30030','MAST30031','MAST30032','MAST30036']
const breadth1 = ['ECON10004','ECON10003','FNCE10002','BLAW10001']
const breadth2 = ['ECON20001','ECON20002','MGMT20001','MUSI20149','MUSI20150','MUSI20206']
const broad = code => select(code,[...breadth1,...breadth2],'广度')
const science = (code, options) => select(code,options,'理科选修')
const y2 = code => science(code,second)
const y3 = code => science(code,third)
const spare = code => select(code,[...second,...third,...breadth2],'自由选修')
const foundation = code => core(code,'基础')
const cap = code => core(code,'毕业项目')
const baseMath = () => select('MAST10005',first,'数学起点')
const calc2 = () => select(calc[0],calc,'数学')
const algebra = () => select(linear[0],linear,'数学')
const analytics = () => select(real[0],real)
const vectorCalc = () => select(vector[0],vector)
const prob = () => select(probability[0],probability)
const csYear = () => [
  [core('SCIE10005','必修'),foundation('COMP10001'),baseMath(),science('PSYC10003',first)],
  [foundation('COMP10002'),calc2(),algebra(),broad('ECON10004')]
]
const engYear = () => [
  [core('SCIE10005','必修'),foundation('COMP10001'),baseMath(),select('PHYC10003',['PHYC10009'],'物理')],
  [foundation('PHYC10004'),calc2(),algebra(),broad('ECON10004')]
]
// Grouping degree and specialisation requirements in the same slots avoids duplicate credit.
const csYear2 = () => [
  [select('COMP20007',algorithm),core('SWEN20003'),y2('MAST20036'),broad('FNCE10002')],
  [core('INFO20003'),core('COMP20008'),y2('MAST20006'),broad('MGMT20001')]
]
const software = () => [core('COMP30023'),core('SWEN30006')]
const project = () => [core('COMP30026'),cap('COMP30022')]
const csName = 'Computing and Software Systems'
const csPage = 'computing-and-software-systems'
const make = (id, name, zh, page, note, plan) => {
  // Do not offer the same subject in an elective and a compulsory slot.
  const required = new Set(plan.flat(2).filter(slot=>!slot.options).map(slot=>slot.code))
  for (const slot of plan.flat(2)) {
    if (slot.options) slot.options = slot.options.filter(code=>!required.has(code))
  }
  return {id,name,zh,url:catalogue+'major/'+page+'/structure/',note,plan}
}
const tracks = [
  make('cs-ai',csName+' · Artificial Intelligence','计算与软件系统 · AI',csPage,
    '100 分主修搭配人工智能专项。算法课和 COMP20008 支持两者，第三年再选人工智能与机器学习。课程只计一次学分。',[
      csYear(),csYear2(),[
        [...software(),core('COMP30024','专项'),core('COMP30027','专项')],
        [...project(),spare('COMP30019'),broad('MUSI20150')]
      ]
    ]),
  make('cs-advanced',csName+' · Advanced Computing','计算与软件系统 · 高级计算',csPage,
    '100 分主修搭配高级计算专项。示例使用算法课、数据库、图形学与信息安全。未纳入需导师许可或 2027 暂未开设的专项课。',[
      csYear(),csYear2(),[
        [...software(),spare('COMP30024'),broad('MUSI20149')],
        [...project(),core('COMP30019','专项'),core('INFO30006','专项')]
      ]
    ]),
  make('cs',csName,'计算与软件系统',csPage,
    '仅选 100 分主修，不预设专项。可自由搭配三年级理科课。如需 ACS 认证，请核查专项组合和届别要求。',[
      csYear(),csYear2(),[
        [...software(),y3('COMP30024'),broad('MUSI20149')],
        [...project(),y3('INFO30006'),spare('MAST20035')]
      ]
    ]),
  make('data','Data Science','数据科学','data-science',
    '100 分主修。概率课二选一后修读统计学，再将机器学习与线性统计模型用于 MAST30034 团队项目。',[
      csYear(),[
        [prob(),core('COMP20008'),y2('COMP20007'),broad('FNCE10002')],
        [core('MAST20005'),core('INFO20003'),y2('MAST20026'),broad('MGMT20001')]
      ],[
        [core('COMP30027'),core('MAST30025'),y3('COMP30024'),broad('MUSI20149')],
        [core('MAST30027'),cap('MAST30034'),y3('MAST30001'),spare('MAST30028')]
      ]
    ]),
  make('stats','Statistics and Stochastic Processes','统计与随机过程','statistics-and-stochastic-processes',
    '87.5 分主修。建议尽早修完实分析和概率论，保留随机建模、统计推断与应用统计的选择。',[
      csYear(),[
        [prob(),analytics(),y2('COMP20007'),broad('FNCE10002')],
        [core('MAST20005'),y2('COMP20008'),y2('INFO20003'),broad('MGMT20001')]
      ],[
        [core('MAST30025'),y3('COMP30027'),y3('COMP30024'),broad('MUSI20149')],
        [core('MAST30001'),select('MAST30027',['MAST30020','MAST30028']),select('MAST30028',['MAST30020','MAST30027']),spare('INFO30006')]
      ]
    ]),
  make('or','Mathematical Operations Research','数理运筹学','mathematical-operations-research',
    '87.5 分主修。第二年通过概率、分析与运筹学打底，第三年用优化与决策方法研究资源配置问题。',[
      csYear(),[
        [prob(),analytics(),y2('COMP20007'),broad('FNCE10002')],
        [core('MAST20035'),y2('MAST20005'),y2('COMP20008'),broad('MGMT20001')]
      ],[
        [core('MAST30013'),select('MAST30011',['MAST30001','MAST30021','MAST30028']),y3('COMP30027'),broad('MUSI20149')],
        [core('MAST30022'),select('MAST30001',['MAST30011','MAST30021','MAST30028']),y3('MAST30028'),spare('COMP30019')]
      ]
    ]),
  make('applied','Applied Mathematics','应用数学','applied-mathematics',
    '87.5 分主修。向量微积分和微分方程须按顺序完成，再学习科学计算、数学建模及应用专题。',[
      csYear(),[
        [analytics(),vectorCalc(),y2('MAST20036'),broad('FNCE10002')],
        [core('MAST20030'),y2('COMP20008'),y2('COMP20003'),broad('MGMT20001')]
      ],[
        [core('MAST30030'),select('MAST30021',['MAST30031','MAST30032']),y3('COMP30027'),broad('MUSI20149')],
        [core('MAST30028'),select('MAST30031',['MAST30021','MAST30032']),y3('COMP30019'),spare('COMP30026')]
      ]
    ]),
  make('pure','Pure Mathematics','纯数学','pure-mathematics',
    '87.5 分主修。先完成实分析和向量微积分，再进入群论、代数与抽象空间。示例保留编程和算法作为理科选修。',[
      csYear(),[
        [analytics(),vectorCalc(),y2('MAST20036'),broad('FNCE10002')],
        [core('MAST20022'),y2('COMP20008'),y2('COMP20003'),broad('MGMT20001')]
      ],[
        [core('MAST30005'),select('MAST30024',['MAST30021','MAST30028']),y3('COMP30027'),broad('MUSI20149')],
        [core('MAST30026'),select('MAST30021',['MAST30024','MAST30028']),y3('COMP30026'),spare('COMP30019')]
      ]
    ]),
]

for (const electrical of [true,false]) {
  const major = electrical ? 'Electrical' : 'Mechatronics'
  const extra = ['MAST20006','MAST20004','MAST20005','MAST20026','MAST20035','MAST20036','SWEN20003','INFO20003','COMP20008']
  const senior = ['ENGR30004','INFO30006','SWEN30006','MAST30025','MAST30028','MAST30001','MAST30013','MAST30027','MAST30022',
                  ...(electrical ? [] : ['ELEN30011','ELEN30013'])]
  tracks.push(make(electrical ? 'electrical':'mechatronics',major+' Engineering Systems',
    electrical ? '电气工程系统':'机电工程系统',major.toLowerCase()+'-engineering-systems',
    '100 分主修。示例假定有高中物理背景，未学过物理可核查 PHYC10009 路径。工程计算采用 COMP20005，与 COMP10002 互斥。',[
      engYear(),[
        [core('MAST20029'),core('COMP20005'),core('ELEN20005'),broad('FNCE10002')],
        [core(electrical?'ELEN20006':'ENGR20004'),science('SWEN20003',extra),science('INFO20003',extra),broad('MGMT20001')]
      ],[
        [core(electrical?'ELEN30009':'ELEN30014'),core(electrical?'ELEN30011':'MCEN30020'),
         electrical?science('ENGR30004',senior):core('ENGR30004'),broad('MUSI20149')],
        [electrical?core('ELEN30012'):science('ELEN30011',senior),cap(electrical?'ELEN30013':'MCEN30021'),
         science('SWEN30006',senior),select('INFO30006',[...extra,...senior,...breadth2],'自由选修')]
      ]
    ]))
}

const breadth = new Set([...breadth1,...breadth2])
const area = code => code.startsWith('ATOC') ? 'ERTH' : code.slice(0,4)
const points = (arr, filter) => arr.filter(filter).reduce((n,e)=>n+e.course.credit,0)
const level = n => entry => entry.course.level === n
const isBreadth = entry => breadth.has(entry.code)
function validate({entries}) {
  const issues = new Set()
  if (!entries.some(e=>e.course.pools)) {
  const b = entries.filter(isBreadth)
  const firstScience = entries.filter(e => level(1)(e) && !isBreadth(e) && e.code !== 'SCIE10005')
  const areas = new Set(firstScience.map(e => area(e.code)))
  if (b.length>5) issues.add('广度课最多 62.5 分。')
  if (points(b,level(1))>37.5) issues.add('Level 1 广度课最多 37.5 分，请改选较高等级的广度课。')
  for (const key of areas) {
    if (points(firstScience,e=>area(e.code)===key)>37.5) issues.add('同一理科领域的 Level 1 课程最多 37.5 分。')
  }
  if (entries.length===24) {
    if (areas.size<2 || firstScience.length<5) issues.add('首年理科课程须覆盖至少两个领域，方案保留至少 62.5 分 Level 1 理科课。')
    if (b.length<4) issues.add('广度课至少 50 分。')
    if (points(entries,e=>level(3)(e)&&!isBreadth(e))<75) issues.add('该模板保留至少 75 分 Level 3 理科课。')
  }
  }
  const bridge = entries.find(e=>e.code==='MAST10005')
  for (const e of entries) {
    const prev = entries.filter(other=>completedBefore(other,e.index))
    if (e.code==='SCIE10005' && e.index!==0) issues.add('SCIE10005 须放在入学首学期。')
    if (bridge && [...calc,...linear].includes(e.code) && bridge.index>=e.index) {
      issues.add('如选择微积分一衔接路径，请先通过 MAST10005 再修微积分二与线性代数。')
    }
    if (level(2)(e) && points(prev,level(1))<50) issues.add(e.code+' 前须完成至少 50 分 Level 1 课程。')
    if (level(3)(e) && points(prev,level(2))<50) issues.add(e.code+' 前请先完成 50 分 Level 2 课程。')
    if (algorithm.includes(e.code) && !e.course.pathway && points(prev,x=>x.code.startsWith('MAST'))<25) {
      issues.add(e.code+' 前须取得 25 分数学学分。')
    }
    if (!e.course.pathway && (e.code==='MAST30021' || (e.code==='MAST30011' && !prev.some(x=>algorithm.includes(x.code))))) {
      if (points(prev,x=>x.code.startsWith('MAST2'))<25) issues.add(e.code+' 的先修路径需要 25 分 Level 2 数学课。')
    }
  }
  return [...issues]
}
export default {
  id:'melb', name:'Bachelor of Science', code:'B-SCI', unit:'pts', total:300, url:hb+'courses/b-sci',
  sources:[
    {label:'全部主修与专项',url:catalogue+'undergraduate/bachelor-of-science/structure/'},
    {label:'2027 学位结构',url:hb+'courses/b-sci/course-structure'},
    {label:'一年级选课规则',url:guide+'first-year-subject-sets'},
    {label:'广度课要求',url:guide+'breadth'},
    {label:'数学起点与等效资格',url:guide+'first-year-subject-sets/mathematics-and-statistics'},
    {label:'2027 数学先修与成绩要求（PDF）',url:'https://ms.unimelb.edu.au/__data/assets/pdf_file/0004/5408212/course-advice-booklet-2027-final.pdf#page=18'},
    {label:'人工智能专项',url:hb+'components/b-sci-spec-1/print'},
    {label:'高级计算专项',url:hb+'components/b-sci-spec-2/print'},
    {label:'学校 My Course Planner',url:'https://course-planner.unimelb.edu.au/'},

  ],
  rules:[
    'Parkville 三年制 300 分，首学期须修 SCIE10005 并完成 Joining Melbourne Modules。本科不含荣誉年。',
    '按 2027 手册，须完成一个主修，至多一个本科专项。理科至少 225 分，其中一级和二级各至少 62.5 分，三级至少 75 分。主修包括二级至少 25 分、三级至少 50 分。',
    '一级课程总计至多 125 分。一级理科课覆盖至少两个领域，每个领域至多 37.5 分。广度课 50–62.5 分，其中一级上限按 2027 入学手册为 37.5 分。',
    '2028 年起 COMP30026 除算法课外，还须先修 MAST20036。2027 S1 的 ECON10004 不向 BSc 开放。',
    'AI 科研推荐按具备直修 MAST10006 和 MAST10007 的资格排课，通常要求 Specialist Mathematics 29 分或同等资格。若需从 MAST10005 起步，可选择「计算与软件系统 · AI」衔接方案。进阶数学、物理背景和成绩门槛须自行核对。',
    '进阶前按上一等级已修 50 分检查。若将算法课从 COMP20007 换到 COMP20003，可先暂时移除前者，把空位与第二学期的双学期开课科目互换，再选择后者。',
    '2028 年起沿用 2027 年学期预排。选课前请核实年级进阶、审批、名额和当年开课情况。未能逐科核实的条件只用于草稿。',
  ],
  courses, tracks, validate,
}
