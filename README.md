# CourseMap

[打开 2027 入学选课对比](https://vchangv520-lgtm.github.io/coursemap-au/)

点每栏下方的目录自选方向，或在一所学校添加多个不同方案。使用 Year 1 至 Year 4 切换年份。点击课程名换课，点击 ⓘ 查看条件、内容与原校手册。点「方向进度」查看尚缺的课组，点各栏底部的检查按钮查看冲突与待核实事项。

## AI 科研适配度

[查看 171 门已评课程](https://vchangv520-lgtm.github.io/coursemap-au/?library=all&state=rated) · [查看 11 门金边科研课](https://vchangv520-lgtm.github.io/coursemap-au/?library=all&state=research) · [推荐课表与评分依据](https://vchangv520-lgtm.github.io/coursemap-au/ratings.html)

普通课表上点字母可看五项分数与考核依据，点课名仍可编辑。默认隐藏广度和通识的评分。金边表示有机会申请 AI 研究选题，分数按获批情景估算，需另核对导师、名额与资格。评级衡量课程与 AI 研究岗和博士申请的契合程度，不代表校方成绩。

- 「评分结算」按当前各栏实际选课和本校学分加权。三年版取前三年，四年版统计新南、Monash 和 ANU。未评分课程单列，可另选剔除广度和通识。
- 「推荐课表」单独展示 116 门课的规划示例。数据在 `data/ratings.js`，另收录默认方案、AI 路线和替换选项的 55 门课。两页共用 `ratings.js` 的权重、分档和学校与课号对应关系。

### ANU 计算机科学主修

[打开 ANU 方案](https://vchangv520-lgtm.github.io/coursemap-au/?school=anu) · [逐门评分](https://vchangv520-lgtm.github.io/coursemap-au/ratings.html?school=anu) · [前三年结算](https://vchangv520-lgtm.github.io/coursemap-au/ratings.html#result) · [四年结算](https://vchangv520-lgtm.github.io/coursemap-au/ratings.html?years=4#result)

AI 科研是为计算机科学主修设计的选课组合。前三年 144 units，包含独立申请的两个科学项目 SCNC2021、SCNC3021 和计算机个人项目 COMP3740。科学项目按运用 AI 处理科学问题估分。第四年 48 units，COMP4550 在相邻两个学期各计 12 units，评分表汇总为一个 24 units 的项目。

普通页和评分页共用 `data/anu-plan.js` 的排课及 `data/anu-courses.js` 的评分。选课检查默认满足高中数学背景、成绩要求和学院审批。可填成绩模拟每半学年 70% 及相关非一级课程最高 36 units 加权均分 70% 的要求。2028 年以后的学期依据 2027 年开课情况推演。

## AI 与计算机科学的四年对比

[并排看四条路线](https://vchangv520-lgtm.github.io/coursemap-au/?compare=ai) · [新南两栏都选满 AI](https://vchangv520-lgtm.github.io/coursemap-au/?compare=ai&mode=matched) · [按内容查看学分](https://vchangv520-lgtm.github.io/coursemap-au/?compare=ai#mix)

- 新南 3779 计算机科学方向用 60 UOC 计算与高阶选修，加 6 UOC 自由选修，覆盖 COMP3411 和 10 门 AI 指定选修。人工智能方向默认保留网络、大数据、数据服务三门工程课，可切换到同一份 11 门清单。这些是自拟选修组合，按两份 2027 T1 过渡表规划共同核心及论文。两栏分别对照课程代码、教学期和学分归类。
- Monash C3002 按 Clayton 校内项目路线搭配 CPSC-MAJ。MAT1003 和 FIT2115 同时满足主修要求，另修六门主修课。剩余 12 cp 安排 FIT2119 和 FIT3155。选课前须确认学院承认的先修替代和后续开课。
- ANU ASCAD 按 48 units 计算机主修和 48 units 计算机荣誉年编排，项目和论文的 AI 选题需落实导师与审批。
- “分布”按主要内容单独分类，点击可核对每门课。打印为七页，包含四年课表、对照说明、规则和手册链接。点“模拟换课”进入独立副本。主页和两种搭配的修改各自保存。
- 方案和对照逻辑在 `ai-plans.js`，演示页在 `ai-page.js` 和 `ai-page.css`。运行 `node --test scripts/ai-plans.test.js` 检查先修、成绩、学分归类、选修替换与四栏一致性。

## 课程目录

以下为 2027 Handbook 的记录范围。停开、外校区、外学位条目可供查阅。候选包含需确认资格的课程，分类之间可重叠。各类数量、规则来源和更新进度在「课程库 → 收录范围与来源」可查。选择「未核对单科页」可单独检查尚缺完整官方条件的科目。「导出筛选结果」可将当前匹配的所有科目连同条件、待核实事项及官方链接下载为 CSV。

| 学位 | 目录与方向 | 模拟结构 |
| --- | --- | --- |
| [Monash C3002](https://handbook.monash.edu/2027/courses/C3002) | 5,384 条单科记录。103 个主修、128 个辅修、27 个扩展主修，含分支和受限方向 | 192 cp，人工智能算法与模型，项目或 IBL。48 cp 自由选修 |
| [UNSW 3779](https://www.handbook.unsw.edu.au/undergraduate/programs/2027/3779) | 3,340 条本科记录及 5 门理论方向获批替代课。人工智能、计算机科学、理论计算机科学、安全工程四个方向及 MATHC2 数学辅修 | 192 UOC，2027 年 T1 至 T3，[2028 年起两个主学期](https://www.unsw.edu.au/academic-calendar-transition/faqs) |
| [墨大 B-SCI](https://handbook.unimelb.edu.au/2027/courses/b-sci/course-structure) | [46 个主修、8 个专项](https://handbook.unimelb.edu.au/2027/courses/b-sci/majors-minors-specialisations)，[364 条理科科目](https://handbook.unimelb.edu.au/2027/components/b-sci-stdopt-1/course-structure)、[971 条广度课](https://handbook.unimelb.edu.au/search?breadth_course_codes%5B%5D=B-SCI&types%5B%5D=subject&year=2027)，另有 SCIE10005 | 300 分，1 个主修，最多 1 个本科专项。可只保留必修，从自选课表开始 |
| [ANU ASCAD](https://programsandcourses.anu.edu.au/2027/program/ASCAD) | [计算机科学主修](https://programsandcourses.anu.edu.au/2027/major/CSCI-MAJ) 与 [计算机科学荣誉年](https://programsandcourses.anu.edu.au/2027/specialisation/COMP-HSPC) 相关的 58 门课程 | 192 units，29 门推荐课与 29 门替换选项 |

### 墨大 AI 科研推荐

[套用 24 门推荐课](https://vchangv520-lgtm.github.io/coursemap-au/?school=melb&apply=research) · [查看每门评分](https://vchangv520-lgtm.github.io/coursemap-au/ratings.html?school=melb)

墨大默认从评分页读取六个学期的课号，采用可编辑的 BSc 自选课表，预选计算与软件系统主修和人工智能专项。未调整的旧 AI 示例会自动更新一次。已编辑的课表可从墨大栏选择「套用推荐」，其他学校的安排和成绩假设保持不变。

[COMP30026 手册](https://handbook.unimelb.edu.au/2027/subjects/comp30026/print) 说明从 2028 年起要求先修 MAST20036。原版保留 MAST20005，并标出这一冲突。点「补齐先修」后，大二上修 MAST20036，大二下修 MAST20004，移出 MAST20005。两版各 300 分，保留 COMP30013 和 SCIE30001，需分别申请。选课页结算跟随当前课程，评分页仍展示推荐原版。

### 墨大单科核对进度

2027 年 B-SCI 的 1,336 条记录中，有 6 条永久停开记录仅供查阅。其余 1,330 门的代码与学分已与校方 EFTSL 表核对。单科页核对数量包含有资格限制的科目。能否排入还取决于开课学期、个人成绩、先修、同修、互斥及学院批准。

| 范围 | 可核单科页 | 已读校方单科页 | 待核 |
| --- | ---: | ---: | ---: |
| 理科及首学期必修 | 359 | 345 | 14 |
| Breadth | 971 | 333 | 638 |
| 合计 | 1,330 | 678 | 652 |

待核科目保留校方目录链接，选课条件暂用外部索引，只能用于草稿。[仅看已读取单科页](https://vchangv520-lgtm.github.io/coursemap-au/?library=melb&state=official) 或 [查看待核 Breadth](https://vchangv520-lgtm.github.io/coursemap-au/?library=melb&pool=breadth&state=unverified)。

可直接查看 [墨大广度课](https://vchangv520-lgtm.github.io/coursemap-au/?library=melb&pool=breadth)、[墨大待核对单科页](https://vchangv520-lgtm.github.io/coursemap-au/?library=melb&state=unverified)、[新南通识课](https://vchangv520-lgtm.github.io/coursemap-au/?library=unsw&pool=gen) 和 [Monash 自由选修](https://vchangv520-lgtm.github.io/coursemap-au/?library=monash&pool=free)。

## 如何看待选课检查

- 按学期检查已录入的先修、同修、顺序、互斥、重复、累计学分、课程组、等级和成绩门槛。换课时同时检查后续学年。允许留空，学位最低额度在排满后检查。支持同类课位拆分与合并。课程领域对标不表示可转学分。
- 录入成绩可模拟相应门槛。留空时通常假设按时达标。部分条件只能以草稿保存。须另核实校区、跨学院认定、名额、背景、分级、审批、外部等效和特殊学期。2028 年及之后的开课、时间冲突与毕业资格须向学校确认。
- Monash 以手册 FIT2120 为准。FIT3191、FIT3192 的 FIT2004 替代暂用 FIT3234 模拟，须向学院核实。IBL 假定已获录取及超修许可。部分方向含尚未发布单科代码的课组，网站显示缺口。[学院说明](https://www.monash.edu/it/current-students/courses/re-enrolment/undergraduate)
- 新南后续年份依照 [2027 T1 入学过渡表](https://www.unsw.edu.au/engineering/student-life/student-resources/progression-checksheets) 预排。通识另检查学院和科目限制。89 门跨学科科目按手册指定领域计算先修学分，可在详情中展开对应课程与官方清单。具体内容重叠、论文与实际开课请复核 [myPlan](https://www.unsw.edu.au/student/managing-your-studies/resources/myplan)。
- 墨大的名单和方向课程组直接来自 2027 Handbook。单科条件逐条标明核实状态。部分中文名、授课考核摘要及未核实条件由 [© PickMySubjects contributors 的 2027 数据](https://github.com/pickmysubjects/pickmysubjects.github.io/tree/b5e531ee6e9bfdf2815d77867d94e02434e37fb4/data) 经筛选、翻译、转化及对照校方记录后改编。相关改编数据依 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 共享，仅限非商业使用。

## 本地运行与核对

使用 Node.js 20+ 执行 `npm test` 与 `node scripts/monash-check.mjs`。使用 Python 3 和 `npm start` 启动静态服务器，打开 <http://127.0.0.1:4057/>。运行网站无需安装依赖。

- `data/` 为静态目录、学位要求与 20 套可编辑的示例。各校提取脚本在 `scripts/`，输入为公开目录或本地保存的手册记录，原始页面不随站点发布。
- `engine.js`、`schedule.js`、`degree.js` 和 `eligibility.js` 负责学期、学分、课程组与成绩检查。`catalogue.js` 负责整合数据。
- 方案和成绩保存在当前浏览器。分享链接将方案编码在网址片段中，不包含输入的成绩。CSV 和打印内容可包含条件检查结果。
- 字体与图标为本地 Inter 和 Lucide 子集，授权文件见 `assets/`。

本项目是独立模拟工具。正式选课请以各校手册、当年课表及学院答复为准。
