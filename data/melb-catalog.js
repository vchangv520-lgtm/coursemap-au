import {completedBefore} from '../schedule.js'
import catalogue from './melb-data.js'
const highSchoolFields={'Specialist Mathematics':'specialist','Mathematical Methods':'methods',
  Physics:'physics',Chemistry:'chemistry',Latin:'latin','Ancient Greek':'ancientGreek'}

// A missing externally assessed qualification stays in review. It never counts
// as a confirmed pass. We can still reject an impossible in-plan course sequence.
const meets = (rule, earlier, marks, current = earlier) => {
  if (typeof rule === 'string') return earlier.some(e => e.code === rule)
  if (rule.same) earlier = current
  if (rule.all) return rule.all.every(x => meets(x, earlier, marks, current))
  if (rule.any) return rule.any.some(x => meets(x, earlier, marks, current))
  if (rule.course) {
    return earlier.some(e => e.code === rule.course) &&
      (!Number.isFinite(marks[rule.course]) || marks[rule.course] >= (rule.mark || 0))
  }
  if (rule.high) {
    const scores=rule.high.split(' / ').map(name=>marks[highSchoolFields[name]])
    return scores.some(score=>!Number.isFinite(score)||score>=(rule.mark||1))
  }
  if (rule.wam && Number.isFinite(marks.wam)) return marks.wam >= rule.wam
  if (rule.points || rule.average || rule.subjects) {
    const eligible = earlier.filter(({code,course}) =>
      (!rule.pool || course.pools?.includes(rule.pool)) &&
      (!rule.levels || rule.levels.includes(Number(code[4]))) &&
      (!rule.areas || rule.areas.includes(code.slice(0,4))) &&
      !rule.exceptCourses?.includes(code) &&
      (!rule.from || rule.from.includes(code)))
    if(rule.subjects)return new Set(eligible.map(e=>e.code)).size>=rule.subjects
    const points = eligible.reduce((t,e) => t+e.course.credit,0)
    if (rule.points) return points >= rule.points
    if (!points)return false
    if (eligible.some(e => !Number.isFinite(marks[e.code]))) return true
    return eligible.reduce((t,e) => t+marks[e.code]*e.course.credit,0)/points >= rule.average
  }
  return true
}

// Allocate each enrolled subject once within each component. A specialisation
// can share its L2 courses with the major, but L3 courses must be distinct.
// A short augmenting-path search also handles overlapping elective lists.
function distinctGroups(entries, areas) {
  const present = new Set(entries.map(e=>e.code))
  const rows = []
  for (const area of areas) {
    for (const group of area.groups) {
      const candidates = group.codes.filter(c=>present.has(c)).flatMap(code=>{
        const shared = code[4] === '3' ? code : area.id + '/' + code
        const n = Math.round(catalogue.courses[code].credit/12.5)
        return Array.from({length:n},(_,i)=>shared+'/'+i)
      })
      if (candidates.length*12.5 < group.min) return true // degree audit shows this shortfall
      for (let i=0; i<group.min; i+=12.5) rows.push(candidates)
    }
  }
  const occupied = new Map()
  const assign = (slot, visited) => rows[slot].some(course=>{
    if (visited.has(course)) return false
    visited.add(course)
    if (occupied.has(course) && !assign(occupied.get(course),visited)) return false
    occupied.set(course,slot)
    return true
  })
  return rows.every((_,i)=>assign(i,new Set()))
}

function validate({entries,areas=[],plan={}}) {
  const issues = []
  const marks = plan.marks || {}
  const major = areas.find(a=>a.kind==='major')
  for(const spec of areas) {
    if (major && spec.incompatibleMajors?.includes(major.id)) {
      issues.push(major.zh+'主修不能搭配'+spec.zh+'专项。')
    }
  }
  for (const {course,code,index,term,year} of entries) {
    if(course.excludedHigh && marks[highSchoolFields[course.excludedHigh]]>0)
      issues.push(code+' 不能在已修 VCE '+course.excludedHigh+' 的情况下选择。')
    if(course.requiredYear&&year!==course.requiredYear)
      issues.push(code+' 限本届的 '+course.requiredYear+' 学年修读。')
    const rules = course.pathway || []
    const co = course.concurrentPathway || []
    const future = (course.futurePre || []).filter(condition=>year>=condition.year)
    if (!future.length && !rules.length && !co.length && !course.notAfter && !course.notBefore && !course.notWith && !course.coSemester) continue
    const before = entries.filter(e=>completedBefore(e,index))
    const including = entries.filter(e=>e.index<=index && e.code!==code)
    for (const restricted of course.notAfter || []) {
      if (before.some(e=>e.code===restricted)) issues.push(code+' 不可安排在 '+restricted+' 之后。')
    }
    for (const restricted of course.notBefore || []) {
      if (entries.some(e=>e.code===restricted && e.index>index)) issues.push(restricted+' 不可安排在 '+code+' 之后。')
    }
    for (const restricted of course.notWith || []) {
      if (entries.some(e=>e.code===restricted && e.index===index)) issues.push(restricted+' 不可与 '+code+' 同期修读。')
    }
    if (course.coSemester && term && course.coSemester!==term &&
        course.co?.some(group=>!before.some(e=>[group].flat().includes(e.code)))) {
      issues.push(code+' 只有 '+course.coSemester+' 才能与这些科目同修，其他学期需提前通过。')
    }
    if (!future.every(({rule})=>meets(rule,before,marks,including)) ||
        !rules.every(r=>meets(r,before,marks,including)) ||
        !co.every(r=>meets(r,including,marks))) {
      issues.push(code+' 尚未满足条件。'+course.requirement)
    }
  }
  if (areas.length && entries.reduce((t,e)=>t+e.course.credit,0)>=300 && !distinctGroups(entries,areas)) {
    issues.push('课程被重复计入多个组。主修内各组需分别满足，专项的 Level 3 科目不可与主修重复计分。')
  }
  return issues
}

export default {...catalogue,validate}
