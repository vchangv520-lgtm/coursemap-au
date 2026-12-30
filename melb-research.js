import {referencePlans} from './data/ratings.js'
import {preset,entryYear} from './engine.js'

// Use the editable BSc template. The standard CS example reserves a breadth
// slot in Y2 S2 and therefore cannot hold the recommended COMP30013.
const reference=referencePlans.find(s=>s.id==='melb')
const courses=reference.courses.slice().sort((a,b)=>a.year-b.year||a.term-b.term)
const original=courses.map(c=>c.code)
// Only two positions change. Retain the two independent project applications.
const adjusted=original.map(code=>({MAST20004:'MAST20036',MAST20005:'MAST20004'})[code]||code)
const programmes=s=>s.tracks.find(t=>t.id==='cs-ai').linkedAreas
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])

export function researchPlan(s,adjust=false,marks){
  const plan=preset(s,s.tracks.find(t=>t.id==='open'))
  plan.areas=[...programmes(s)]
  plan.picks=(adjust?adjusted:original).slice()
  if(marks)plan.marks=marks
  return plan
}

// Migrate only the unedited former example. Custom choices, swapped semesters,
// additional Melbourne columns and shared plans must remain intact.
export function upgradeMelbourne(s,plans){
  if(plans.filter(p=>p.id==='melb').length!==1)return plans
  return plans.map(p=>{
    if(p.id!=='melb'||p.track!=='cs-ai'||p.areas||p.times||p.modules)return p
    const old=preset(s,s.tracks.find(t=>t.id===p.track))
    return equal(old.order,p.order)&&equal(old.picks,p.picks)?researchPlan(s,false,p.marks):p
  })
}

// Identify a recommendation from the actual schedule, including after reload,
// undo or a share link. Do not rely on a flag that survives arbitrary edits.
export function identifyResearchPlan(m){
  if(m.plan.track!=='open'||!equal(m.plan.areas||[],programmes(m.school)))return ''
  if(m.entries.length!==courses.length||m.entries.some((e,i)=>
    e.year!==entryYear+courses[i].year-1||e.term!=='S'+courses[i].term))return ''
  const codes=m.entries.map(e=>e.code)
  return equal(codes,original)?'original':equal(codes,adjusted)?'adjusted':''
}

export function describeMelbourne(m){
  const version=identifyResearchPlan(m)
  if(!version)return m
  const exact=version==='original'
  m.researchVersion=version
  m.track={...m.track,zh:'计算与软件系统 · AI 科研',note:exact?reference.risk:
    '已补齐 COMP30026 的离散数学先修。大二上修 MAST20036，大二下修 MAST20004，移出 MAST20005。两门科研项目仍需分别申请。'}
  // The slot remains flexible. Show the role of the selected course, not
  // a generic science elective label on every compulsory major subject.
  const roles=new Map(m.school.tracks.find(t=>t.id==='cs-ai').plan.flat(2).map(slot=>[slot.code,slot.type]))
  for(const e of m.entries){
    if(['COMP30013','SCIE30001'].includes(e.code))e.type='科研选修'
    else if(roles.has(e.code))e.type=roles.get(e.code)
  }
  return m
}
