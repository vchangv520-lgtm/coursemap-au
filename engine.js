import {checkMarks} from './eligibility.js'

// Entry year never follows the device clock. A term index is local to one degree.
export const entryYear = 2027
export const credits = entries => entries.reduce((sum, s) => sum + (s.course?.credit || 0), 0)
export const choices = slot => [...new Set([slot.code, ...(slot.options || [])])]
export const level = code => Number(code.match(/\d/)?.[0])
export const group = rule => Array.isArray(rule) ? rule : [rule]
export const isChoice = slot => choices(slot).length > 1
export const formatTerm = term => (term[0] === 'T' ? 'Term ' : 'Semester ') + term.slice(1)

export function template(school, track) {
  const slots = []
  let index = 0
  track.plan.forEach((terms, y) => terms.forEach((items, t) => {
    const year = entryYear + y
    const term = (school.id === 'unsw' && y === 0 ? 'T' : 'S') + (t + 1)
    for (const slot of items) {
      const target = school.courses[slot.code].credit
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
  const slots = base.map((position, pos) => {
    const id = order[pos]
    const {slot, target} = base[id]
    const code = picks[id]
    if (!Number.isInteger(id) || target !== position.target ||
        (code !== null && (!choices(slot).includes(code) || school.courses[code]?.credit !== target))) {
      throw Error('课程不适用于当前方案')
    }
    return {...position, slot, id, code, course:school.courses[code], type:slot.type}
  })
  const entries = slots.filter(s => s.code)
  const issues = []
  for (const e of entries) {
    const {id, code, course:c, term, index} = e
    const add = (key, reason) => issues.push({id, key:id + '/' + code + '/' + key, reason, code})
    const before = entries.filter(other => other.index < index)
    if (entries.some(o => o.code === code && o.id !== id)) add('dup', '同一门课不能重复计分')
    if (c.terms?.length && !c.terms.includes(term)) add('term',term + ' 不在已收录的开课学期内')
    if (c.min && credits(before) < c.min) add('min','开课前需修满 ' + c.min + ' ' + school.unit + '，当前 ' + credits(before))
    for (const k of ['pre','co']) {
      for (const rule of c[k] || []) {
        const codes = group(rule)
        const ok = entries.some(o => codes.includes(o.code) && (k === 'pre' ? o.index < index : o.index <= index))
        if (!ok) add(k + codes.join(),(k === 'pre' ? '需提前修完 ' : '需先修或同修 ') + codes.join(' 或 '))
      }
    }
    for (const other of entries) {
      if (other.id !== id && c.exclude?.includes(other.code)) add('ex'+other.code,'与 ' + other.code + ' 互斥')
    }
  }
  issues.push(...checkMarks(plan,entries))
  const global = school.validate?.({track, entries}) || []
  global.forEach(reason => issues.push({id:-1, key:'global/' + reason, reason}))
  return {school, plan, track, slots, entries, issues, missing:slots.length-entries.length, total:credits(entries)}
}

export function replace(plan, id, code) {
  const picks = plan.picks.slice()
  picks[id] = code
  return {...plan, picks}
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
  return resolve(model.school, next).issues.filter(i => !prev.has(i.key))
}

export function blockReason(model, next) {
  const issue = newIssues(model, next)[0]
  return issue ? [issue.code, issue.reason].filter(Boolean).join(' · ') : ''
}

export function periods(slots) {
  return Array.from(Map.groupBy ? Map.groupBy(slots, s => s.index).values() :
    slots.reduce((map, s) => map.set(s.index, [...(map.get(s.index) || []), s]), new Map()).values())
}
