import {expand} from '../catalogue.js'
import {completedBefore} from '../schedule.js'
import {anuReference as degree,records,links,semesters} from './anu-plan.js'

const codes=Object.keys(records)
const matching=re=>codes.filter(code=>re.test(code))
const third=matching(/^COMP3/)
const computing=matching(/^COMP[23]/)
const core=['COMP2100','COMP2300']
const upper=matching(/^COMP4/).filter(c=>!['COMP4450','COMP4550'].includes(c))
const science=matching(/^(MATH|PHYS|SCNC)/)
const hpc=new Set(['MATH1115','MATH1116','MATH2320','MATH2322','MATH3029','MATH3512','SCNC2021','SCNC3021'])
const td=new Set(['COMP2100','COMP2120','STAT1008','STAT2008','COMP4550'])
const permissions={
  COMP3740:'须获计算学院导师同意，提交个人项目登记表并取得许可码。',
  COMP4450:'COMP-HSPC 学生须申请许可码。',
  COMP4550:'须有导师书面同意、获批课题、项目登记表及许可码。每学期 12 units，连续两个学期。',
  MATH1115:'需确认高中高阶数学资格或同等背景。',
  SCNC2021:'须获批独立的科学研究课题，确认导师、项目摘要及许可码。按 AI 用于科学研究估分。',
  SCNC3021:'须另获批新课题、导师和许可码。不能沿用其他项目的成果重复计分。'
}

const courses=Object.fromEntries(Object.values(records).map(c=>{
  const code=c.code, pools=[]
  if(!/^COMP4/.test(code))pools.push('free')
  if(science.includes(code))pools.push('science')
  if(computing.includes(code))pools.push('comp')
  if(upper.includes(code))pools.push('upper')
  const tags=[td.has(code)?'跨学科（Transdisciplinary）':'',hpc.has(code)?'荣誉路径（HPC）':''].filter(Boolean)
  return [code,{
    name:c.en,zh:c.cn,desc:c.content,credit:c.credit,url:c.url,source:'handbook',pools,
    terms:c.terms,pre:c.req,co:c.co,exclude:c.exclude,min:c.min??(code==='COMP3740'?72:undefined),
    requirement:c.pre,review:permissions[code],repeatLimit:code==='COMP4550'?2:1,
    note:c.note, faculty:[c.field,...tags].join(' · '),area:c.field
  }]
}))
const major={
  id:'CSCI-MAJ',kind:'major',name:'Computer Science',zh:'计算机科学',credit:48,url:links[1][1],
  note:'手册要求核心二选一，另计的 2000 级 COMP 最多 18 units，3000 级 COMP 至少 18 units。本方案用 24 units 高阶主修和 18 units 其余主修选修补足 48 units。下列各组只统计主修位。',
  groups:[
    {label:'主修核心 · 二选一',min:6,codes:core},
    {label:'主修高阶 · 3000 级',min:24,codes:third},
    {label:'主修选修 · 2000 或 3000 级',min:18,codes:computing}
  ]
}
const options={
  COMP1100:['COMP1100','COMP1130'],COMP1110:['COMP1110','COMP1140'],
  MATH1115:['MATH1115','MATH1013'],MATH1116:['MATH1116','MATH1014']
}
const slot=([code,type])=>({code,type,options:options[code]||({'主修核心':core,'主修高阶':third,'主修选修':computing})[type]})
const plan=Array.from({length:4},(_,i)=>semesters.slice(i*2,i*2+2).map(term=>term.map(slot)))
const rules=[
  '192 units，按每年 48 units 规划。前三年含一级指定理科或计算机课 12、计算机主修 48、其余指定理科课至少 24，另有校内选修。一级课程全程最多 60 units。',
  '三级课程至少 30 units，限主修和指定理科领域。另需 6 units 定量研究技能、12 units 跨学科和 24 units 荣誉路径课或扩展。标签可重叠，不增加总学分。',
  '每半学年规定课程的加权均分需达 70%。入读计算机荣誉年还要求修满 144 units、完成计算机主修、相关非一级课程最高 36 units 的 WAM 达 70%，且导师书面同意。',
  '荣誉年 48 units。COMP4450 计 6，COMP4550 连续两学期各 12，另选 18 units 非项目类 4000 级 COMP。合班课只按本科代码计入。'
]

// Additional combinations that cannot be represented by the standard
// AND-of-ORs prerequisite lists. Apply these to the whole edited schedule.
function validate({entries,areas,plan}){
  const errors=[]
  if(!areas.some(a=>a.id===major.id))errors.push('本路线须选择计算机科学主修。')
  const marks=plan.marks||{}
  for(const e of entries){
    const before=entries.filter(o=>completedBefore(o,e.index))
    const has=(...codes)=>before.some(o=>codes.includes(o.code))
    const units=re=>before.reduce((n,o)=>n+(re.test(o.code)?o.course.credit:0),0)
    const code=e.code
    const require=(ok,text)=>{if(!ok)errors.push(code+' · '+text)}
    const passed=(list,threshold)=>list.some(c=>has(c)&&(marks[c]??100)>=threshold)
    if(code==='MATH3512'){
      require(e.year%2===1,'仅奇数年第二学期开设。')
      require(passed(records[code].req[0],60),'至少一门合资格先修课须达到 60 分。')
    }
    if(code==='STAT2001')require(has('MATH1113','MATH1115')||entries.some(o=>o.code==='MATH1014'&&o.index<=e.index),'仅 MATH1014 可作为数学同修课。')
    if(code==='STAT2005')require(has('MATH1113','MATH1014')||entries.some(o=>o.code==='MATH1116'&&o.index<=e.index),'仅 MATH1116 可作为数学同修课。')
    if(code==='MATH2305')require(has('MATH1116','MATH1014')||(has('MATH1013')&&(marks.MATH1013??100)>80&&entries.some(o=>o.code==='MATH1014'&&o.index===e.index)),'请先完成 MATH1116 或 MATH1014。与 MATH1014 同修时，MATH1013 须高于 80。')
    if(code==='MATH2222')require(passed(['MATH1116'],50)||passed(['MATH1013','MATH1014'],80)||entries.some(o=>o.code==='MATH1115'&&o.index===e.index&&e.year===2027),'须符合数学先修分数或获批大一同修路径。')
    if(code==='COMP1600')require(units(/^MATH/)>=6,'须提前修完 6 units 数学课。')
    if(['COMP2100','COMP2300'].includes(code))require(units(/^MATH1/)>=6,'须先完成一级数学 6 units。')
    if(['COMP2620','COMP3600','COMP3630'].includes(code))require(has('COMP1600')||units(/^MATH/)>=6,'须先完成 COMP1600 或 6 units 数学课。')
    if(['COMP3600','COMP3630'].includes(code))require(units(/^COMP/)>=24,'须先完成 24 units COMP。')
    if(['COMP4620','COMP4650','COMP4680'].includes(code))require(units(/^(COMP|INFS)[34]/)>=12,'须先完成 12 units 三级或四级计算机课程。')
    if(code==='COMP4670')require(has('COMP3670')||(has('COMP1110','COMP1140')&&has('MATH1014','MATH1115','MATH1116')),'须先修 COMP3670 或满足编程和数学组合。')
    if((e.year===2030)!==/^COMP4/.test(code))errors.push('此方案将计算机荣誉课程集中在第四年，前移须由学院确认学分归属。')
  }
  return errors
}
export default expand({
  id:'anu',code:'ASCAD',name:'Bachelor of Science (Advanced) (Honours)',unit:degree.unit,total:degree.total,url:links[0][1],
  sources:links.slice(1).map(([label,url])=>({label,url})),rules,courses:{},
  tracks:[{id:'ai',zh:'计算机科学 · AI 科研',name:'Computer Science · AI Research',url:major.url,
    linkedAreas:[major.id],plan,note:'建议选课组合。科学项目以独立的 AI 应用课题获批为前提。计算机个人项目和荣誉论文须落实导师。2028 年起按 2027 的教学期推演。'}]
},{
  courses,areas:[major],validate,
  coverage:[
    '精选 2027 年 ASCAD 计算机主修、AI 科研与荣誉年相关课程及替换课，未收录全校目录。每门均有评分和 ANU 原页。',
    '按常规学期、标准先修和每门科学研究项目 6 units 规划。HPC 按整门计算，选做的 HPO 未预先计入。跨学院资格、特殊许可及未来教学期请另行核实。'
  ],
  progressChecks({entries,stats,errors,warnings,full}){
    const first=entries.filter(e=>e.year<2030)
    const points=(rows,predicate)=>rows.reduce((v,e)=>v+(predicate(e)?e.course.credit:0),0)
    const check=(label,actual,min,max)=>{
      stats.push({label,actual,min,max})
      if(max!=null&&actual>max)errors.push(label+'最多 '+max+' units。')
      if(full&&actual<min)errors.push(label+'至少 '+min+' units。')
    }
    check('前三年',points(first,()=>true),144,144)
    check('一级总学分',points(entries,e=>e.course.level===1),0,60)
    check('一级指定基础',points(first,e=>/^(MATH|PHYS|COMP)1/.test(e.code)),12)
    // Allocate COMP foundations first so that science courses remain available
    // for the separate 24-unit requirement without using a course twice.
    const scienceFoundation=Math.max(0,12-points(first,e=>/^COMP1/.test(e.code)))
    check('另修指定理科（不重复计一级基础）',points(first,e=>science.includes(e.code))-Math.min(scienceFoundation,points(first,e=>/^(MATH|PHYS)1/.test(e.code))),24)
    check('主修或指定理科三级',points(first,e=>e.course.level===3&&(e.type.startsWith('主修')||science.includes(e.code))),30)
    check('定量研究技能',points(first,e=>/^(MATH|STAT)[123]/.test(e.code)),6)
    check('跨学科标签',points(first,e=>td.has(e.code)),12)
    check('荣誉路径（仅统计 HPC）',points(first,e=>hpc.has(e.code)),24)
    check('荣誉研究方法',points(entries,e=>e.code==='COMP4450'),6,6)
    check('连续研究项目',points(entries,e=>e.code==='COMP4550'),24,24)
    check('四级计算机选修',points(entries,e=>upper.includes(e.code)),18,18)
    warnings.push('入读荣誉年须获导师书面同意。SCNC 和 COMP3740 须各自取得课题批准与许可码，HPO 另核。')
  }
})
