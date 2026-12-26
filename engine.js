import {selectedAreas,titled,courseStatus} from './catalogue.js'
import {schedule,pickValue,completedBefore,possible} from './schedule.js'
import {degreeCheck,groupShortage} from './degree.js'
import {checkMarks} from './eligibility.js'

// Entry year never follows the device clock. A term index is local to one degree.
export const entryYear = 2027
export const credits = entries => entries.reduce((sum, s) => sum + (s.course?.credit || 0), 0)
export const choices = slot => slot.allowed ? slot.options : [...new Set([slot.code, ...(slot.options || [])].filter(Boolean))]
export const level = code => Number(code.match(/\d/)?.[0])
export const group = rule => Array.isArray(rule) ? rule : [rule]
export const isChoice = slot => slot.allowed ? slot.options.length>1 : choices(slot).length > 1
export const formatTerm = term => ({SU:'Summer · 年初',WI:'Winter · 年中',SSA:'Summer · 年末',N1:'北半球第一学期',FY:'全年课',FY2:'跨年课',EX1:'S1 延长',EX2:'S2 延长',A1:'S1 其他班期',A2:'S2 其他班期',OCT:'10 月',FEB:'2 月',MAR:'3 月',APR:'4 月',JUN:'6 月',JUL:'7 月',SEP:'9 月',NOV:'11 月'})[term] || (term[0] === 'T' ? 'Term ' : 'Semester ') + term.slice(1)

export function template(school, track) {
  const slots = []
  let index = 0
  track.plan.forEach((terms, y) => terms.forEach((items, t) => {
    const year = entryYear + y
    const term = (school.id === 'unsw' && y === 0 ? 'T' : 'S') + (t + 1)
    for (const slot of items) {
      const target = slot.target??school.courses[slot.code].credit
      slots.push({pos:slots.length, index, year, term, target, slot})
    }
    index++
  }))
  return slots
}

export function preset(school, track = school.tracks[0], mode = 'sample') {
  const base = template(school, track)
  return {
    id: school.id, track:track.id,
    order:base.map(s => s.pos),
    picks:base.map(({slot}) => mode === 'empty' || (mode === 'core' && isChoice(slot)) ? null : slot.code)
  }
}

export function resolve(school, plan) {
  const track = school.tracks.find(t => t.id === plan.track)
  if (school.id !== plan.id || !track) throw Error('没有匹配的方向')
  const base = template(school, track)
  const {picks, order} = plan
  if (!Array.isArray(order) || !Array.isArray(picks) || order.length !== base.length ||
      new Set(order).size !== base.length || picks.length !== order.length) throw Error('方案长度不符')
  const slots=schedule(school,track,plan,base)
  const areas=selectedAreas(school,plan)
  const entries = slots.filter(s => s.code)
  const issues = []
  for (const e of entries) {
    const {id, code, course:c, term, index} = e
    const add = (key, reason) => issues.push({id, key:id + '/' + code + '/' + key, reason, code})
    const before = entries.filter(other => completedBefore(other,index))
    if (c.excludedOfferings?.includes(e.year+'-'+term))add('excludedOffering',e.year+' '+term+' 不向本学位开放')
    if (c.no2027&&e.year===2027)add('no2027','2027 年不开设')
    if (c.blocked)add('blocked', c.blocked)
    if (entries.filter(o=>o.code===code).length>(c.repeatLimit||1)||entries.some(o=>o.code===code&&o.id!==id&&o.index===index)) add('dup', '同一门课不能重复计分')
    if (c.terms?.length && !c.terms.includes(term) && !(school.id==='unsw' && e.year>2027 && ['S1','S2','WI','SU'].includes(term))) add('term',term + ' 不在已收录的开课学期内')
    if (c.min && credits(before) < c.min) add('min','开课前需修满 ' + c.min + ' ' + school.unit + '，当前 ' + credits(before))
    for (const k of ['pre','co']) {
      for (const rule of c[k] || []) {
        const codes = group(rule)
        const ok = entries.some(o => o.id!==id && codes.includes(o.code) && (k === 'pre' ? completedBefore(o,index) : o.index <= index))
        if (!ok) add(k + codes.join(),(k === 'pre' ? '需提前修完 ' : '需先修或同修 ') + codes.join(' 或 '))
      }
    }
    for (const other of entries) {
      if (other.id !== id && c.exclude?.includes(other.code)) add('ex'+other.code,'与 ' + other.code + ' 互斥')
    }
  }
  issues.push(...checkMarks(plan,entries))
  const missing=slots.length-entries.length, total=credits(entries)
  const full=!missing&&total===school.total
  const extra=school.source ? degreeCheck(school,track,plan,areas,entries,full) : {errors:[],warnings:[],stats:[],progress:[]}
  const global=[...(school.validate?.({track,entries,areas,plan,full})||[]),...extra.errors]
  if(!missing&&!full)global.push('未达到规定的学位总学分')
  ;[...new Set(global)].forEach(reason=>issues.push({id:-1,key:'global/'+reason,reason}))
  const reviews=entries.map(e=>{
    const c=e.course
    const reason=(e.type==='方向选修'&&c.approval)||courseStatus(c,school,e.year)||(!/^[ST][123]$/.test(e.term)&&'独立教学期须确认日期和负荷。')
    return {e,reason}
  }).filter(x=>x.reason)
  return {school,plan,track:titled(track,areas),slots,entries,issues,missing,total,areas,reviews,
    warnings:extra.warnings,stats:extra.stats,progress:extra.progress}
}

export const replace=pickValue

// Mutual mandatory corequisites cannot be entered one at a time. Only add
// members of the same directed cycle. A choice of alternatives is left to the
// student. Do not treat an existing selection as an available slot.
const coCache = new WeakMap()
export function jointCourses(school,code){
  if(!school.courses[code]?.co?.length)return []
  let cache=coCache.get(school)
  if(!cache){cache=new Map();coCache.set(school,cache)}
  if(cache.has(code))return cache.get(code)
  function closure(start,seen=new Set()){
    for(const dep of school.courses[start]?.co||[]){
      const codes=group(dep)
      if(codes.length!==1||seen.has(codes[0]))continue
      seen.add(codes[0])
      closure(codes[0],seen)
    }
    return seen
  }
  const cycle=[...closure(code)].filter(k=>k!==code&&closure(k).has(code))
  cache.set(code,cycle)
  return cycle
}

export function proposeChoice(m,e,code){
  let plan=replace(m.plan,e.id,code)
  const result={plan,added:[],reason:''}
  const linked=jointCourses(m.school,code)
  if(!linked.length)return result
  const needed=linked.filter(k=>!m.entries.some(o=>o.id!==e.id&&o.code===k&&o.index===e.index))
  if(!needed.length)return result
  const space=m.slots.filter(o=>o.index===e.index&&o.id!==e.id&&!o.code&&!o.extra)
  const used=new Map()
  const place=(k,seen)=>{
    for(const slot of space){
      if(seen.has(slot.id)||slot.target!==m.school.courses[k]?.credit||!possible(slot.slot,k))continue
      seen.add(slot.id)
      if(!used.has(slot.id)||place(used.get(slot.id),seen)){
        used.set(slot.id,k)
        return true
      }
    }
    return false
  }
  if(!needed.every(k=>place(k,new Set()))){
    result.reason='须与 '+needed.join('、')+' 同期修读，请先腾出相应空位。'
    return result
  }
  for(const [id,k] of used)plan=replace(plan,id,k)
  return {plan,added:[...used.values()],reason:''}
}

export function choiceConflict(m,e,code){
  const proposal=proposeChoice(m,e,code)
  return proposal.reason||blockReason(m,proposal.plan)
}

export function swap(plan, a, b) {
  const order = plan.order.slice()
  ;[order[a],order[b]] = [order[b],order[a]]
  return {...plan, order}
}

// Preserve previously met requirements across the entire degree, including later years.
// Empty slots are allowed while drafting, with outstanding requirements kept visible.
export function newIssues(model, next) {
  const prev = new Set(model.issues.map(i => i.key))
  const updated=resolve(model.school,next)
  // A partly filled plan already owes these group credits. Allow an edit
  // which reduces that debt, but keep the unresolved graduation check visible.
  for(const old of model.progress){
    if(!old.short.length)continue
    const current=updated.progress.find(r=>r.area.id===old.area.id)
    if(current && current.short.every(g=>g.points>=old.groups[g.i].points))
      prev.add('global/'+groupShortage(old.area))
  }
  return updated.issues.filter(i => !prev.has(i.key))
}

export function blockReason(model, next) {
  try {
    const issue=newIssues(model,next)[0]
    return issue ? [issue.code, issue.reason].filter(Boolean).join(' · ') : ''
  } catch (error) {
    return error.message
  }
}

export function periods(slots) {
  return Array.from(Map.groupBy ? Map.groupBy(slots, s => s.index).values() :
    slots.reduce((map, s) => map.set(s.index, [...(map.get(s.index) || []), s]), new Map()).values())
}
