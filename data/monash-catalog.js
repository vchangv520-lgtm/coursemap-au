import {completedBefore} from '../schedule.js'
// Public Handbook records are generated locally by scripts/monash-build.py.
import courses from './monash-units.js'
import areas from './monash-areas.js'
import stats from './monash-stats.js'

const points = rows => rows.reduce((sum, row) => sum + row.course.credit, 0)
const matches = (expr, present) => typeof expr === 'string' ? present.has(expr) :
  expr[0] === 'AND' ? expr[1].every(item => matches(item, present)) :
                       expr[1].some(item => matches(item, present))
const incompatible = [
  ['CPSC-MAJ','CPSC-MIN'],['CYSC-MAJ','CYSC-MIN'],['DASC-MAJ','DASC-MIN'],
  ['AGSE-MAJ','SWEG-MIN'],['BAIS-MAJ','BAIS-MIN'],['SWDV-MAJ','SWDV-MIN'],
  ['SWDV-MAJ','WDEV-MIN'],['SWDV-MAJ','SWEG-MIN'],['SWDV-MIN','WDEV-MIN'],
  ['SWDV-MIN','SWEG-MIN']
]

function countsTowards(course,rule) {
  const c=course.course
  if(rule.prefix && !course.code.startsWith(rule.prefix))return false
  if(rule.level && c.level!==rule.level)return false
  if(rule.faculty && c.faculty!==rule.faculty)return false
  if(rule.levels?.length && !rule.levels.includes(c.level))return false
  if(!rule.selector)return true
  if(rule.selector==='FIT/MAT')return /^(FIT|MAT)/.test(course.code)
  if(rule.selector==='FIT/BusEco')return course.code.startsWith('FIT')||c.faculty==='Faculty of Business and Economics'
  return course.code.startsWith(rule.selector)
}

// Reassign electives within their listed groups before failing a level cap.
// A third eligible core unit is harmless if two other electives can be used.
function supportsLimits(area, entries) {
  const {level1max=Infinity,level3min=0,sharedMax=Infinity}=area
  const rows = area.groups.map(g => ({
    ...g,
    candidates:entries.filter(e => g.codes.includes(e.code)).sort((a,b)=>Number(b.course.level===3)-Number(a.course.level===3))
  })).sort((a,b) => a.candidates.length - b.candidates.length)
  if (rows.some(row => points(row.candidates) < row.min)) return true // generic checker reports missing groups
  if (points(entries.filter(e=>e.course.level===3 && rows.some(g=>g.codes.includes(e.code))))<level3min) return false
  const taken = new Set()
  function fill(n, start, need, levelOne, levelThree, shared) {
    if (levelOne > level1max || shared > sharedMax) return false
    if (need === 0) {
      if (n === rows.length-1) return levelThree >= level3min
      return fill(n+1,0,rows[n+1].min,levelOne,levelThree,shared)
    }
    const {candidates}=rows[n]
    for (let i=start; i<candidates.length; i++) {
      const e=candidates[i], cp=e.course.credit
      if (taken.has(e.code) || cp > need || cp <= 0) continue
      if ((candidates.length - i) * 6 < need && candidates.every(c=>c.course.credit===6)) break
      taken.add(e.code)
      const reused=!['自由选修','主修必修','主修选修'].includes(e.type)
      const ok = fill(n,i+1,need-cp,levelOne+(e.course.level===1?cp:0),
        levelThree+(e.course.level===3?cp:0),shared+Number(reused))
      taken.delete(e.code)
      if (ok) return true
    }
    return false
  }
  return !rows.length || fill(0,0,rows[0].min,0,0,0)
}

const areaUnits = new Map(areas.map(area=>[area.id,new Set(area.groups.flatMap(g=>g.codes))]))
function clauseMet(rule,prior,marks,including=prior){
  if(typeof rule==='string')return prior.some(e=>e.code===rule)
  if(rule.all)return rule.all.every(r=>clauseMet(r,prior,marks,including))
  if(rule.any)return rule.any.some(r=>clauseMet(r,prior,marks,including))
  // A permission route keeps the enrolment a draft even when its in-plan
  // prerequisites are met. It must never grant confirmed permission.
  if(rule.permission)return true
  if(rule.above)return prior.filter(o=>o.code.startsWith(rule.prefix)&&o.course.level===rule.level&&
    (!Number.isFinite(marks[o.code])||marks[o.code]>rule.above)).length>=rule.count
  if(rule.minMarks)return prior.filter(o=>rule.units.includes(o.code)&&
    (!Number.isFinite(marks[o.code])||marks[o.code]>=rule.threshold)).length>=rule.minMarks
  if(rule.school){
    const value=marks[rule.school]
    return !Number.isFinite(value)||(rule.below?value<rule.below:value>=rule.minScore)
  }
  if(rule.wamOver)return !Number.isFinite(marks.wam)||marks.wam>rule.wamOver
  if(rule.wam)return !Number.isFinite(marks.wam)||marks.wam>=rule.wam
  if(rule.mark)return prior.some(e=>e.code===rule.unit)&&
    (!Number.isFinite(marks[rule.unit])||marks[rule.unit]>=rule.mark)
  const allowed=(rule.same?including:prior).filter(({code,course})=>{
    if(rule.department&&course.department!==rule.department)return false
    if(rule.omit?.includes(code))return false
    if(rule.levels&&!rule.levels.includes(course.level))return false
    if(rule.include?.includes(code)||rule.orPrefix&&code.startsWith(rule.orPrefix))return true
    if(rule.units&&!rule.units.includes(code))return false
    if(rule.area&&!areaUnits.get(rule.area)?.has(code))return false
    if(rule.prefixes&&!rule.prefixes.some(p=>code.startsWith(p)))return false
    const name=course.faculty?.replace(/^Faculty of /,'')
    if(rule.faculties&&!rule.faculties.includes(name))return false
    if(rule.otherFaculty&&name===rule.otherFaculty)return false
    return true
  })
  if(!rule.cp||points(allowed)<rule.cp)return false
  if(!rule.average||allowed.some(e=>!Number.isFinite(marks[e.code])))return true
  // A minimum over N credit points can use any qualifying subset. Choose the
  // best whole units totalling exactly N; do not fractionally split a unit.
  const best=new Map([[0,0]])
  for(const e of allowed){
    for(const [cp,score] of [...best]){
      const q=cp+e.course.credit
      if(q<=rule.cp)best.set(q,Math.max(best.get(q)??-1,score+e.course.credit*marks[e.code]))
    }
  }
  return (best.get(rule.cp)??-1)>=rule.average*rule.cp
}

function validate({entries, areas:selected=[], track,plan}) {
  const issues=[]
  const present = new Set(entries.map(e => e.code))
  const areaCodes = new Set(selected.map(a => a.baseId))
  if (track?.id === 'cs' || track?.id === 'ibl-cs') areaCodes.add('CPSC-MAJ')
  if (track?.id === 'ds' || track?.id === 'ibl-ds') areaCodes.add('DASC-MAJ')
  if (selected.length !== new Set(selected.map(a=>a.baseId)).size) {
    issues.push('同一个主修或辅修只能选择一个分支。')
  }
  if (Array.from(areaCodes).filter(c=>/-MAJ$|-EXTN$/.test(c)).length > 1) {
    issues.push('本方案已包含一个主修，请先切换到无附加主修的基础路线。')
  }
  for (const [a,b] of incompatible) {
    if (areaCodes.has(a) && areaCodes.has(b)) issues.push(a+' 与 '+b+' 不能同时选修。')
  }
  if (entries.filter(e=>courses[e.code]?.flagship).length>1) {
    issues.push('C3002 的自由选修最多可计入一门经批准的 FREE 体验课。')
  }
  for (const e of entries) {
    const c=courses[e.code]
    if (!c) continue
    if (e.year===2027 && c.notOffered2027) issues.push(e.code+' 在 2027 年未列出开课安排。')
    if (e.year>2027 && c.final2027) issues.push(e.code+' 已公布 2027 年为最后开课年。')
    if(c.academicYear){
      const {unit,term}=c.academicYear
      const met=entries.some(o=>o.code===unit&&(o.index<=e.index||e.term===term&&o.year===e.year))
      if(!met)issues.push(e.code+' 需先修或同修 '+unit+'，第一学期选课可在同一学年完成。')
    }
    for(const unit of c.notAfter||[]){
      const found=entries.find(o=>o.code===unit)
      if(found&&(completedBefore(found,e.index)||c.notWith?.includes(unit)&&found.index<=e.index))
        issues.push(e.code+' 不可在 '+unit+' 之后'+(c.notWith?.includes(unit)?'或同一学期':'')+'修读。')
    }
    for(const unit of c.notWith||[]){
      if(!c.notAfter?.includes(unit)&&entries.some(o=>o.code===unit&&o.index===e.index))
        issues.push(e.code+' 与 '+unit+' 不能同一学期修读。')
    }
    if (e.year>2027 && e.code==='FIT3031' && ['FIT1093','FIT2165'].some(code =>
      !entries.some(o=>o.code===code && completedBefore(o,e.index)))) {
      issues.push('FIT3031 自 2028 年起须先修 FIT1093 和 FIT2165。')
    }
    if (e.code==='MON2100' && points(entries.filter(o=>o.index===0 && completedBefore(o,e.index)))<12) {
      issues.push('MON2100 申请前须在入学首学期完成至少 12 cp。')
    }
    if(c.pathways?.length){
      const prior=entries.filter(o=>completedBefore(o,e.index))
      const including=entries.filter(o=>o.code!==e.code&&o.index<=e.index)
      if(!c.pathways.every(rule=>clauseMet(rule,prior,plan?.marks || {},rule.byYear?
          entries.filter(o=>o.code!==e.code&&o.year<=e.year):including)))
        issues.push(e.code+' 未满足修读条件。'+c.requirement)
    }
    for (const tree of c.exGroups || []) {
      if (matches(tree,present)) issues.push(e.code+' 与计划中的课程组合互斥，请查看单科手册。')
    }
    for (const rule of c.thresholds || []) {
      const done=entries.filter(o => completedBefore(o,e.index) && countsTowards(o,rule))
      const label=rule.label||[rule.faculty||rule.prefix,rule.level?'Level '+rule.level:'',rule.cp+' cp'].filter(Boolean).join(' ')
      if (points(done)<rule.cp) issues.push(e.code+' 须先修满 '+label+'。')
    }
  }
  if (points(entries)===192) {
    for (const area of selected) {
      if ((area.level1max || area.level3min || area.sharedMax) && !supportsLimits(area,entries)) {
        const caps=[
          area.level1max?'一级最多 '+area.level1max+' cp':'',
          area.level3min?'三级至少 '+area.level3min+' cp':'',
          area.sharedMax?'与学位核心最多共享 '+area.sharedMax+' 门':''
        ]
        issues.push(area.name+' 须按课组分配学分，并满足'+caps.filter(Boolean).join('、')+'。')
      }
    }
  }
  return issues
}

export default {
  courses, areas, validate,
  sources:[
    {label:'Monash 成绩等级',url:'https://www.monash.edu/students/admin/assessments/results/results-legend'},
    {label:'2027 Handbook 检索',url:'https://handbook.monash.edu/search'},
    {label:'跨学院选修条件',url:'https://www.monash.edu/students/admin/enrolments/change/electives-other-faculties'},
    {label:'教学期与学期起止日期',url:'https://www.monash.edu/students/admin/dates/principal-dates'},
    {label:'FREE 体验课',url:'https://www.monash.edu/flagship-rich-experiences'},
    {label:'IT 学院先修与同修说明',url:'https://www.monash.edu/it/current-students/courses/requisites'}
  ],
  coverage:[
    '官方 2027 检索返回 '+stats.all+' 门单科，已核对 '+stats.loaded+' 条详情，其中 '+stats.ug+' 条包含本科层级。收录的单科跨校区和学位层级，具体选课受准入限制。',
    '共 '+stats.candidates+' 门自由选修候选，含 '+stats.pending+' 门须复核的科目。教育、法律及药学院仅向其本院学生开放。非 Clayton 班次、实习、审批和非标准教学期须另核。',
    '收录 '+stats.majors+' 个主修、'+stats.minors+' 个辅修和 '+stats.extended+' 个扩展主修。部分分支单列。C3002 不能再选 AIAM-MAJ 或 APAI-MAJ。',
    '检验结构化先修、同修、互斥及可解析的学分条件。课程组的多路径选择、特殊替换、外部资格和跨院认定仍须查阅手册。',
    'Monash 年初暑期对应 SSB，年末暑期对应 SSA，年中冬季为 WS。全年课和其他专用教学期按开始时段预排，学分分摊与结课时间需另核实。'
  ]
}
