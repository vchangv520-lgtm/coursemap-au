// Allocate a course only once across independent requirements in the same area.
// Use augmenting paths for overlapping lists. A flagged subset is a test on a
// parent group, not an additional allocation. Do not grant fractional subjects.
export function allocate(area,entries,excluded=new Set()) {
  return allocateAreas([area],entries.filter(e=>!excluded.has(e.code)))[0]
}

// Lower-level BSc credits can serve both a major and a specialisation.
// Shared candidates use the same object identity in the matching graph.
export function allocateAreas(areas,entries,id) {
  const usable=Array.from(new Map(entries.map(e=>[e.code,e])).values())
  const groups=areas.flatMap(area=>{
    let local=usable.map(e=>id==='melb'&&e.course.level<3 ? {...e} : e)
    if(area.id==='CSCI-MAJ'&&id==='anu')local=local.filter(e=>e.type.startsWith('主修'))
    if(area.id==='MATHC2')local=local.filter(e=>e.type==='自由选修'||['MATH1141','MATH1241'].includes(e.code))
    if(id==='monash'||area.baseId){
      const priority=e=>({'主修选修':0,'主修必修':0,'自由选修':1})[e.type]??2
      local.sort((a,b)=>priority(a)-priority(b))
    }
    return (area.groups||[]).map((g,i)=>({...g,i,area,points:0,
      min:g.min||0,eligible:local.filter(e=>g.codes.includes(e.code)),used:[]}))
  })
  const subset=new Set(groups.filter(g=>g.subset).flatMap(g=>g.codes))
  if(subset.size)for(const g of groups)g.eligible.sort((a,b)=>Number(subset.has(b.code))-Number(subset.has(a.code)))
  const owner=new Map()
  const sorted=groups.filter(g=>!g.subset).sort((a,b)=>a.codes.length-b.codes.length)
  const assign=(g,e)=>{
    const from=owner.get(e)
    if(from) {
      from.used.splice(from.used.indexOf(e),1)
      from.points-=e.course.credit
    }
    g.points+=e.course.credit
    g.used.push(e)
    owner.set(e,g)
  }
  const fill=(g,visited)=>{
    if(visited.has(g))return false
    visited.add(g)
    for(const e of g.eligible){
      if(!owner.has(e)) {assign(g,e);return true}
    }
    for(const e of g.eligible){
      const other=owner.get(e)
      if(other===g||visited.has(other))continue
      if(other.points-e.course.credit>=other.min ||
        (other.eligible.every(o=>o.course.credit===e.course.credit) && fill(other,visited))){
        assign(g,e)
        return true
      }
    }
    return false
  }
  for(const g of sorted){
    while(g.points<g.min && fill(g,new Set())){ /* one additional allocation */ }
  }
  for(const g of groups.filter(g=>g.subset)){
    g.used=g.eligible.filter(e=>owner.has(e))
    g.points=sum(g.used)
  }
  return areas.map(area=>{
    const own=groups.filter(g=>g.area===area)
    const used=own.filter(g=>!g.subset).flatMap(g=>g.used)
    return {area,groups:own,used,points:sum(used),short:own.filter(g=>g.points<g.min)}
  })
}

const sum=items=>items.reduce((n,e)=>n+e.course.credit,0)
const atLevel=n=>e=>e.course.level===n
const count=(rows,n)=>sum(rows.filter(atLevel(n)))
export const breadth=e=>(e.slot.type==='广度'||e.course?.pools.includes('breadth'))&&
  (!e.course.pools.includes('science')||e.slot.type==='广度')

function distribution(firstScience) {
  const totals=new Map()
  const subjects=firstScience.map(e=>({points:e.course.credit,options:e.course.areaOptions?.length?e.course.areaOptions:[e.course.area||e.code.slice(0,4)]}))
  subjects.sort((a,b)=>a.options.length-b.options.length)
  let max=-1
  function match(i){
    if(i===subjects.length){
      max=Math.max(max,[...totals.values()].filter(n=>n>0).length)
      return
    }
    for(const key of subjects[i].options){
      const n=totals.get(key)||0
      if(n+subjects[i].points>37.5)continue
      totals.set(key,n+subjects[i].points)
      match(i+1)
      totals.set(key,n)
      if(max>=2)return
    }
  }
  match(0)
  return max
}

function melbourne(entries,full,stats,errors,warnings) {
  const b=entries.filter(breadth)
  const science=entries.filter(e=>e.code!=='SCIE10005'&&!breadth(e))
  const areas=distribution(science.filter(atLevel(1)))
  if(areas<0)errors.push('同一理科领域的 Level 1 课程最多 37.5 分。')
  if(areas<2&&full) errors.push('须在至少两个理科领域完成 Level 1 课程。')
  for(const [label,actual,min,max] of [
    ['理科合计（不含 SCIE10005）',sum(science),225,237.5],
    ['一级理科',count(science,1),62.5],['二级理科',count(science,2),62.5],['三级理科',count(science,3),75],
    ['广度合计',sum(b),50,62.5],['一级广度',count(b,1),0,37.5],['二、三级广度',count(b,2)+count(b,3),12.5],
    ['一级总学分',count(entries,1),0,125]
  ]) {
    stats.push({label,actual,min,max})
    if(max!=null && actual>max)errors.push(label+'最多 '+max+' 分')
    if(full && actual<min)errors.push(label+'至少 '+min+' 分')
  }
}

export const groupShortage=area=>(area.zh||area.name)+' 仍有未满足的课程组，请查看方向进度。'

export function degreeCheck(school,track,plan,areas,entries,full) {
  const errors=[],warnings=[],stats=[],progress=[]
  const context={entries,track,areas,plan}
  const quota=(label,amount,types=[label])=>stats.push({
    label,min:amount,max:amount,actual:sum(entries.filter(e=>types.includes(e.type)))
  })
  if(school.id==='melb'){
    melbourne(entries,full,stats,errors,warnings)
    if(track.id==='open'&&!areas.some(a=>a.kind==='major'))errors.push('BSc 必须指定一个主修。')
  }
  if(school.id==='monash'){
    for (const [name,cp] of [['必修',36],['专业必修',54],['专业选修',6],['实践',30],['荣誉',18]])quota(name,cp)
    quota('自由选修（含主辅修）',48,['自由选修','主修必修','主修选修'])
    stats.push({label:'一级课程',actual:count(entries,1),max:60,min:0},
      {label:'三级课程',actual:count(entries,3),min:36},
      {label:'四级及以上',actual:sum(entries.filter(e=>e.course.level>=4)),min:36})
    if(areas.some(a=>a.kind==='major') && areas.length>1)warnings.push('并修主修与辅修须另向学院核实可用学分。')
    if(track.id.includes('ibl'))warnings.push('IBL 必须已获录取，第三年的额外负荷须另行获批。')
    warnings.push('FIT3191、FIT3192 的 FIT2004 替代路径需向学院确认。')
  }
  if(school.id==='unsw') {
    for(const year of [2028,2029,2030])for(const term of ['SU','WI']){
      const rows=entries.filter(e=>e.year===year&&e.term===term)
      if(rows.length>2||sum(rows)>12)errors.push(year+' '+term+' 每个独立学期最多 2 门且不超过 12 UOC。')
    }
    quota('必修',66)
    quota('计算选修',track.id==='cs'?30:24)
    quota('高阶选修',track.id==='cs'?30:12)
    if(track.id!=='cs'){
      quota('方向必修',6)
      quota('方向选修',track.id==='security'?12:18)
      if(track.id==='security')quota('指定选修',6)
    }
    for(const [label,min] of [['自由选修',36],['通识',12],['荣誉论文',18]])quota(label,min)
    const electives=entries.filter(e=>['计算选修','高阶选修','方向选修','指定选修'].includes(e.type))
    stats.push({label:'以上选修中 COMP 4/6/9 级',actual:sum(electives.filter(e=>e.course.pools?.includes('upper')??/^COMP[469]/.test(e.code))),min:30})
    warnings.push('2028 年起按双学期模拟，实际开课和论文安排须复核。')
  }
  school.source.progressChecks?.({entries,stats,errors,warnings,full})
  const major=areas.find(a=>a.kind==='major')
  for(const {code,course} of entries){
    if(course.onlyMajors?.length&&!course.onlyMajors.includes(major?.id)){
      const names=course.onlyMajors.map(k=>school.areaMap.get(k)?.name||k)
      errors.push(code+' 仅向 '+names.join('、')+' 主修开放。')
    }
  }
  progress.push(...allocateAreas(areas,entries,school.id))
  for(const report of progress){
    const {area}=report
    const capacity=areaFit(school,track,area)
    if(capacity)warnings.push(capacity)
    if(area.review)warnings.push((area.zh||area.name)+' · '+area.review)
    if(area.intendedMajors&&major&&!area.intendedMajors.includes(major.id))
      warnings.push((area.zh||area.name)+' 的建议主修未包含当前方向，请向学院核实。')
    if(school.id==='melb'&&area.kind==='major'){
      for(const [n,min] of [[2,25],[3,50]]){
        const actual=count(report.used,n)
        stats.push({label:'主修 Level '+n,actual,min})
        if(full&&actual<min)errors.push('主修 Level '+n+' 至少 '+min+' 分。')
      }
    }
    if(school.id==='monash'&&sum(report.used.filter(e=>!['自由选修','主修必修','主修选修'].includes(e.type)))>12){
      warnings.push('主辅修与学位固定课程重叠超过 12 cp，请核对跨学院及共享学分政策。')
    }
    if(!report.groups.length || report.groups.filter(g=>!g.subset).reduce((n,g)=>n+g.min,0)<area.credit)
      warnings.push((area.zh||area.name)+' · 部分组合或额外额度要求须在专业手册确认。')
    if(full && report.short.length)errors.push(groupShortage(area))
    for(const g of report.groups)if(g.max!=null && sum(g.eligible)>g.max)
      errors.push((area.zh||area.name)+' · '+g.label+' 最多 '+g.max+' 学分')
  }
  if(entries.some(e=>!/^[ST][123]$/.test(e.term)))warnings.push('独立教学期按开课月份预排。跨学期课程的结课时间、学分负荷和重叠须另行确认。')
  errors.push(...(school.extraRules?.(context)||[]))
  return {progress,stats,warnings:[...new Set(warnings)],errors:[...new Set(errors)]}
}

// Estimate the most optimistic credit fit before selecting a C3002 area.
// The school may approve a different replacement for FIT2004. This estimate
// describes this planner's chosen pathway, never a blanket faculty decision.
const feasibilityCache=new WeakMap()
export function areaFit(school,track,area) {
  if(school.id!=='monash'||area.blocked)return ''
  const ibl=track?.id?.startsWith('ibl')
  const route=school.tracks.find(t=>t.id===(ibl?'ibl':'project'))
  if(!route)return ''
  const cache=feasibilityCache.get(route)??new Map()
  feasibilityCache.set(route,cache)
  if(cache.has(area.id))return cache.get(area.id)
  const rows=route.plan.flat(2)
  const units=rows.filter(e=>e.type!=='自由选修').flatMap(e=>[e.code,...(e.options||[])])
  const extra=ibl?['MAT1830','FIT3234']:['FIT2119','MAT1830','FIT3234']
  const remaining=48-extra.reduce((n,code)=>n+school.courses[code].credit,0)
  const inside=new Set([...units,...extra])
  const total=codes=>codes.reduce((n,c)=>n+(school.courses[c]?.credit||0),0)
  let need=0
  const gaps=[]
  for(const group of area.groups.filter(g=>!g.subset)){
    const eligible=group.codes.filter(c=>inside.has(c)||school.courses[c]?.pools.includes('free'))
    const included=eligible.filter(c=>inside.has(c))
    if(total(eligible)<group.min)gaps.push(group.label)
    need+=Math.max(0,group.min-total(included))
  }
  const note=gaps.length?'按当前可用课程，以下课组无法凑足学分。'+gaps.join('、')+'。需学院确认替换方案。':
    need>remaining?'按当前先修路径，48 cp 自由选修需先容纳 '+extra.join('、')+'，余下 '+remaining+' cp。此方向另需至少 '+need+' cp，须确认替代或额外学分。':''
  cache.set(area.id,note)
  return note
}
