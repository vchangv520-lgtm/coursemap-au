# CourseMap

[打开选课对比网站](https://vchangv520-lgtm.github.io/coursemap-au/)

以 2027 年初入学为起点，在同一时间轴上模拟澳洲本科选课。可使用预填方案，或点方向右侧的「···」从固定课或空课表开始。可添加同一所大学的其他方向。按课程领域对标仅表示内容相关，不代表课程等效或可申请学分互认。

| 学位 | 修读范围 | 学分 |
| --- | --- | --- |
| [Monash C3002](https://handbook.monash.edu/2027/courses/C3002) | AI 算法与模型，项目制或 IBL，可搭配 CS 或数据科学主修 | 192 cp，4 年 |
| [UNSW 3779](https://www.handbook.unsw.edu.au/undergraduate/programs/2027/3779) | AI、计算机科学、理论计算机科学、安全工程 | 192 UOC，4 年 |
| [UniMelb B-SCI](https://study.unimelb.edu.au/find/courses/undergraduate/bachelor-of-science/structure/) | 计算与软件系统、数据科学、统计与随机过程、数理运筹学、应用数学、纯数学、电气与机电工程系统 | 300 points，3 年 |

## 规则范围

- 默认课表为示例。课程库和路径经过筛选，覆盖 20 套模板的可选范围。点课名更换课程或调整学期，点 ⓘ 看课程内容、限制与原校 Handbook。
- 每栏按学期依次检查先修、同修、重复、互斥、学分累计和已录入的学位约束。只允许等学分位置交换。缺课时可暂存草稿，已有冲突和留空位置会显示在选课检查中。
- 模拟假定按时通过。成绩假设只检查列出的分数门槛。未建模个人学分减免、补考、课表时间冲突、名额及学校审批。未来开课按现有信息预排。
- Monash 项目管理课采用手册 FIT2120。FIT3191 与 FIT3192 的 FIT2004 替代暂以 FIT3234 模拟，须向学院确认。IBL 路径假定获录取并获批超修。[学院换课说明](https://www.monash.edu/it/current-students/courses/re-enrolment/undergraduate)
- UNSW 依照 [2027 T1 入学过渡表](https://www.unsw.edu.au/engineering/student-life/student-resources/progression-checksheets) 从 2028 年起使用两个主学期。论文按两段式预排。未来单科开课请复核 [myPlan](https://www.unsw.edu.au/student/managing-your-studies/resources/myplan)。
- 墨大只覆盖与计算、数学、工程相关的部分专业，计算与软件系统提供 AI、高级计算和不带专项三种选择。部分 Handbook 页面有人工验证，资料来自校方专业页、[理学院指南](https://science.unimelb.edu.au/students/course-guide-bachelor-of-science) 和 [非官方课程索引](https://pickmysubjects.github.io/majors/)。正式选课前请逐科核实。

## 本地运行

使用 Node.js 20+ 执行 `npm test`。使用 Python 3 和 `npm start` 在本机启动静态服务器，打开 <http://127.0.0.1:4057/>。无需安装项目依赖。

- `data/` 提供三校课程、方案、来源和学位级检查。
- `engine.js` 负责课位、时序及修改后的全程校验。`eligibility.js` 处理可选的分数假设。
- `topics.js` 为手动归纳的对比领域。`ui.js` 与 `app.js` 负责浏览器界面、方案和导出。
- 方案与成绩仅在当前浏览器本地保存。仅主动复制链接时把课表编码到网址片段，不包含输入的分数。CSV 和打印内容可包含条件检查结果。
- 字体与图标为本地 Inter 和 Lucide 子集，授权文件位于 `assets/`。

独立模拟工具。正式规则以各校公布的学位手册、当年课程时间表及学院答复为准。
