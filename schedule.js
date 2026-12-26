// A template slot is a credit budget. Units can be split across subslots or
// combined with vacant slots of the same kind in the same teaching period.
const BASE=100
export const rootId=id=>id%BASE
export function pickValue(plan,id,code){
  const picks=plan.picks.slice(), root=rootId(id)
  const group=[picks[root]].flat().filter(Boolean)
  const n=Math.floor(id/BASE)
  if(n>group.length)throw Error('不存在的课位')
  if(code)group[n]=code
  else group.splice(n,1)
  picks[root]=group.length>1?group:group[0]??null
  return {...plan,picks}
}
export function possible(slot,code){
  if(typeof code!=='string')return false
  return slot.allowed?.has(code) ?? (slot.code===code||slot.options?.includes(code))
}
export function timeCode(year,term){return year+'-'+term}
export function specialPeriods(school,track) {
  const periods=[]
  let i=0
  track.plan.forEach((terms,k)=>{
    const year=2027+k
    if(k>0)periods.push({year,term:'SU',index:i-.25})
    if(school.id!=='unsw'||k>0)periods.push({year,term:'WI',index:i+.5})
    if(school.id==='monash'){
      periods.push({year,term:'SSA',index:i+terms.length-.5})
      const other={FY:.01,EX1:.02,A1:.03,FY2:1.01,EX2:1.02,A2:1.03,N1:1.1,OCT:1.3,T1:.05,T2:.62,T3:1.14,T4:1.48}
      for(const [term,offset] of Object.entries(other)){
        if(term==='FY2'&&k===track.plan.length-1)continue
        if(school.calendarTerms?.has(term))periods.push({year,term,index:i+offset})
      }
    }
    if(school.id==='melb') {
      const months={FEB:-.1,MAR:.04,APR:.2,JUN:.41,JUL:.65,SEP:1.2,NOV:1.47}
      for(const [term,offset] of Object.entries(months)){
        if((k||offset>=0)&&school.calendarTerms?.has(term))periods.push({year,term,index:i+offset})
      }
    }
    i+=terms.length
  })
  return periods.sort((a,b)=>a.index-b.index)
}
// The start of a full-year course does not release its credits. S1/S2
// also cannot supply prerequisites to short blocks inside that semester.
export function completedBefore(previous,index){
  return (previous.finish??previous.index)<index
}
function completionIndex({index,term},school){
  if(term==='FY'||term==='FY2')return Math.floor(index)+1.42
  if((school.id!=='unsw'&&['S1','S2','A1','A2','EX1','EX2'].includes(term)))return Math.floor(index)+.38
  return index
}
export function shifted(plan,root,code) {
  const times={...plan.times}
  if(!code)delete times[root]
  else times[root]=code
  return {...plan,times}
}
export function schedule(school,track,plan,base){
  const {picks,order}=plan
  const available=specialPeriods(school,track)
  const groups=new Map()
  const result=[]
  for (const [pos,position] of base.entries()) {
    const id=order[pos]
    if(!Number.isInteger(id)||!base[id])throw Error('课位编号无效')
    const {slot,target}=base[id]
    if(target!==position.target)throw Error('学分不匹配')
    const time=plan.times?.[id]
    const other=time && available.find(e=>time===timeCode(e.year,e.term))
    if(time&&(!other||!slot.poolKey))throw Error('特殊教学期无效')
    const entry={...position,...other,slot,id,root:id,baseTarget:target,basePeriod:position,type:slot.type}
    const value=picks[id]
    const codes=Array.isArray(value)?value:(value===null?[]:[value])
    const flexible=!!slot.poolKey
    if(codes.length>12||(!flexible&&codes.length>1))throw Error('课位数量超限')
    const key=flexible?entry.index+'|'+slot.poolKey:'fixed'+id
    const set=groups.get(key)||{capacity:0,used:0,rest:[]}
    groups.set(key,set)
    set.capacity+=target
    let load=0
    for(const [j,code] of codes.entries()) {
      const course=school.courses[code]
      // A handbook refresh can retire an elective in a saved plan. Keep the
      // plan readable so resolve() can flag it. Pickers still omit that unit.
      const retired=flexible&&typeof code==='string'&&course?.blocked&&course.credit>0
      if((!possible(slot,code)&&!retired)||!course||(!flexible&&course.credit!==target)||
        (flexible&&(!Number.isFinite(course.credit)||course.credit<=0)))throw Error('课程不适用于此类学分')
      load+=course.credit
      set.used+=course.credit
      const row={...entry,code,course,id:id+j*BASE,target:course.credit}
      if(school.id==='melb'&&flexible) {
        if(course.pools?.includes('breadth')&&!course.pools?.includes('science'))row.type='广度'
        else if(slot.type==='理科 / 广度'||slot.type==='广度')row.type='理科选修'
      }
      result.push(row)
    }
    if(!codes.length||load<target) {
      set.rest.push({...entry,id:id+codes.length*BASE,code:null,course:null,target:target-load,sub:!!codes.length})
    }
  }
  for(const {capacity,used,rest} of groups.values()){
    let left=capacity-used
    if(left<0)throw Error('本学期同类位置剩余学分不足，请先腾出 '+(-left)+' '+school.unit)
    // Absorb large units from the end and retain the other planned gaps.
    for(const gap of rest){
      if(gap.target>0&&left<=0)continue
      gap.target=Math.min(gap.target,left)
      left-=gap.target
      result.push(gap)
    }
  }
  if(plan.modules){
    if(typeof plan.modules!=='object'||Array.isArray(plan.modules))throw Error('附加模块无效')
    for (const [code,time] of Object.entries(plan.modules)){
      const n=school.lists?.zero?.indexOf(code)??-1
      const course=school.courses[code]
      const period=[...base,...available].find(p=>timeCode(p.year,p.term)===time)
      if(n<0||course.credit!==0||!period)throw Error('附加模块或教学期无效')
      const {year,term,index}=period
      const slot={code,type:'附加模块'}
      result.push({year,term,index,slot,id:10000+n,pos:10000+n,type:slot.type,course,code,target:0,extra:true})
    }
  }
  for(const row of result)row.finish=completionIndex(row,school)
  return result.sort((a,b)=>a.index-b.index||a.pos-b.pos||a.id-b.id)
}
