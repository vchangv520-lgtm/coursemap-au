// Build indexes once. A course appearing in the catalogue is not an enrolment offer.
export const poolNames={
  zero:'零学分模块',science:'理科',breadth:'广度',free:'自由选修',gen:'通识',comp:'计算选修',upper:'高阶选修',aiAlt:'AI 方向替代',theoryAlt:'理论方向替代'
}
export const kindNames={major:'主修',minor:'辅修',specialisation:'专项'}
export const buckets={自由选修:'free',计算选修:'comp',高阶选修:'upper',通识:'gen',广度:'breadth',理科选修:'science'}
const openName='自选主修'
const importedKeys=['pre','co','min','terms','level']
function combine(code,old,record) {
  const merged={...old,...record}
  for(const key of importedKeys) {
    if(merged[key]==null) merged[key]=old?.[key]
  }
  if(old) {
    for (const key of ['zh','desc']) if(old[key])merged[key]=old[key]
    merged.note=[...new Set([old.note,record?.note].filter(Boolean))].join(' ')
    merged.exclude=[...new Set([...(old.exclude||[]),...(record?.exclude||[])])]
  }
  if(record?.terms?.length&&/^([A-Z]{3})[0-9]{4}$/.test(code)){
    const map={'First semester (Northern)':'N1','First semester (extended)':'EX1','Second semester (extended)':'EX2',
      'First semester - alternate':'A1','Second semester - alternate':'A2','Second semester to First semester':'FY2'}
    merged.terms=[...new Set(record.terms.map(t=>map[t]||t))]
  }
  if (code==='OHS1000'&&record) {
    merged.terms=merged.terms.map(t=>({A1:'S1',A2:'S2'})[t]||t)
    merged.note='零学分在线安全课。S1 和 S2 分别按 A1 和 A2 教学期模拟，同修前请核对实际日期。'
  }
  if(['FIT3045','FIT4048'].includes(code)&&old)merged.pre=old.pre
  if(record?.source==='handbook'&&old){
    for(const k of ['pre','co','min','exclude'])merged[k]=record[k]
  }
  if(record?.pathway)merged.pre=record.pre
  if(record?.concurrentPathway)merged.co=record.co
  if(old && ['FIT3201','FIT3202','FIT3045','FIT4048'].includes(code))merged.terms=old.terms
  if(['MATH3161','MATH3171'].includes(code)&&record)merged.pre=record.pre
  if(!record)merged.review='目录未返回本条完整记录，请打开原校手册复核。'
  merged.zh ||= merged.name
  merged.level ??= Number(code.match(/\d/)?.[0]) || 0
  merged.pools ||= []
  return merged
}

function adaptSlot(s,slot,track) {
  if(s.id==='monash'&&slot.type==='主修选修'){
    const major=track.id.endsWith('cs')?'CPSC-MAJ':'DASC-MAJ'
    const additional=s.areaMap.get(major)?.groups.find(g=>g.label==='Additional units')
    if(additional){
      const options=[...new Set([slot.code,...additional.codes])].filter(code=>s.courses[code]&&!s.courses[code].blocked)
      return {...slot,options,allowed:new Set(options)}
    }
  }
  let pools=[]
  if(s.id==='melb') {
    // Preset foundation and major choices remain as published in the template.
    // Every other course may be rebuilt using the free-form major planner.
    if(slot.type==='自由选修')pools=['science','breadth']
    if(slot.type==='理科选修')pools=['science']
    if(slot.type==='广度')pools=['breadth']
    if(slot.type==='数学起点')pools=['science']
  }else if(buckets[slot.type])pools=[buckets[slot.type]]
  else if(s.id==='unsw'&&slot.type==='方向选修'&&['ai','theory'].includes(track.id))pools=[track.id+'Alt']
  if(!pools.length)return slot
  const poolKey=pools.join('+')
  const list=s.lists[poolKey]??=pools.flatMap(key=>s.lists[key]||[])
  const kept=[slot.code,...(slot.options||[])].filter(c=>!!c)
  const options=Array.from(new Set([...kept,...list])).filter(code=>code===slot.code||code!=='SCIE10005')
  return {...slot,pools,poolKey,options,allowed:new Set(options)}
}

function melbourneOpen(s) {
  const options=Array.from(new Set([...s.lists.science,...s.lists.breadth])).filter(c=>c!=='SCIE10005')
  const slot={code:null,target:12.5,type:'理科 / 广度',options,allowed:new Set(options),poolKey:'science+breadth',pools:['science','breadth']}
  const plan=Array.from({length:3},()=>Array.from({length:2},()=>Array(4).fill(slot)))
  plan[0][0][0]={code:'SCIE10005',type:'必修'}
  return {id:'open',zh:openName,name:'Bachelor of Science',plan,note:'在 23 个位置中安排主修、专项、其余理科及广度课程。先选定目标方向，再按组别查找对应课程。'}
}

export function expand(base,source) {
  const {areas=[],coverage=[],courses:extra={}}=source
  const all=[...new Set([...Object.keys(base.courses),...Object.keys(extra)])]
  const courses=Object.fromEntries(all.map(code=>[code,combine(code,base.courses[code],extra[code])]))
  const lists=Object.fromEntries(Object.keys(poolNames).map(k=>[k,[]]))
  for(const code of all.sort()) {
    const c=courses[code]
    if(c.blocked || !Number.isFinite(c.credit) || (c.credit<=0&&!c.pools.includes('zero')))continue
    for(const pool of c.pools)(lists[pool]??=[]).push(code)
  }
  const school={...base,courses,lists,coverage,areas,extraRules:source.validate,source,
    calendarTerms:new Set(Object.values(courses).flatMap(c=>c.terms||[])),
    areaMap:new Map(areas.map(a=>[a.id,a])),
    sources:[...base.sources,...source.sources||[]]}
  school.tracks=base.tracks.map(track=>({...track,plan:track.plan.map(ts=>ts.map(slots=>slots.map(slot=>adaptSlot(school,slot,track))))}))
  if(school.id==='melb') {
    for (const track of school.tracks) {
      const names=track.name.toLowerCase().split(' · ')
      track.linkedAreas=areas.filter(a=>a.name.toLowerCase()===names[a.kind==='major'?0:1]).map(a=>a.id)
    }
    school.tracks.push(melbourneOpen(school))
  }
  if(school.id==='monash')for(const t of school.tracks){
    const major={cs:'CPSC-MAJ',ds:'DASC-MAJ'}[t.id.replace('ibl-','')]
    if(major&&school.areaMap.has(major))t.linkedAreas=[major]
  }
  return school
}

export function selectedAreas(s,plan){
  const keys=plan.areas??s.tracks.find(t=>t.id===plan.track)?.linkedAreas??[]
  if(!Array.isArray(keys)||keys.length>3||new Set(keys).size!==keys.length)throw Error('方向组合无效')
  const result=keys.map(id=>s.areaMap?.get(id))
  if(result.some(a=>!a||a.blocked))throw Error('方向数据不可用')
  for(const [kind,max] of [['major',1],['specialisation',1],['minor',2]]){
    if(result.filter(a=>a.kind===kind).length>max)throw Error('选择过多'+kindNames[kind])
  }
  return result
}

export function titled(track,areas) {
  areas=areas.filter(a=>!track.linkedAreas?.includes(a.id))
  if(!areas.length)return track
  const base=track.id==='open' ? [] : [track]
  return {...track,zh:[...base,...areas].map(a=>a.zh||a.name).join(' + '),
    name:[...base,...areas].map(a=>a.name).join(' + ')}
}

export function courseStatus(c,school,year) {
  if (c.blocked)return c.blocked
  if(year===2027&&(c.no2027||c.notOffered2027))return '2027 年未开课。'
  return c.review || (school.id==='melb'&&c.source!=='handbook'?'请向学校核实完整修读条件。':
    (!c.terms?.length && !c.future ? '未取得常规开课时间。' :
      c.future || year>2027 ? '后续年份开课时间有待校方确认。':''))
}
