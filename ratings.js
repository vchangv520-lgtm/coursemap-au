import {referencePlans,additionalCourses} from './data/ratings.js'

export const gradeNames=['A+','A','A−','B+','B','B−','C+','C','C−','D']
export const min=[90,85,80,75,70,65,60,55,50,0]
export const weights=[30,25,20,15,10]
export const dim=['目标适配','长期价值','内容深度','科研训练','工程实验']
export const score=c=>c.scores.reduce((sum,v,i)=>sum+v*weights[i],0)/10
export const tier=c=>min.findIndex(x=>score(c)>=x)
export const general=c=>/广度|通识/.test(c.type)

// Use the exact institution and code. Subject names and levels aren't evidence of fit.
const ratings=new Map()
for(const school of referencePlans){
  const courses=[...school.courses,...additionalCourses[school.id]]
  ratings.set(school.id,new Map(courses.map(c=>[c.code,c])))
}
export const ratingFor=(id,code)=>ratings.get(id)?.get(code)
export const ratingClass=(id,code)=>ratingFor(id,code)?.research?'ai-research':''
export function ratingLabel(id,code) {
  const c=ratingFor(id,code)
  return c?' · AI 科研适配 '+gradeNames[tier(c)]+' · '+score(c)+' 分'+(c.research?' · AI 选题需批准':''):''
}
export function gradeBadge(id,code) {
  const c=ratingFor(id,code)
  if(!c)return ''
  const grade=gradeNames[tier(c)],label=ratingLabel(id,code).slice(3)
  return `<span class="ai-grade grade-${grade[0]}" title="${label}" aria-label="${label}">${grade}</span>`
}
export function ratingColumns(id,code){
  const c=ratingFor(id,code)
  return c?[gradeNames[tier(c)],score(c),c.research?'选题需批准':'',...c.scores]:Array(3+dim.length).fill('')
}

// The live planner counts actual allocated credits, separately for every plan.
export function summarize(entries,id,omit=false) {
  const grades=gradeNames.map(()=>0),fields=new Map()
  let rated=0,unrated=0,research=0,weighted=0,excluded=0
  for(const e of entries) {
    if(!e.course)continue
    const cr=e.course.credit
    if(omit&&general(e)){excluded+=cr;continue}
    const c=ratingFor(id,e.code)
    if(!c){unrated+=cr;continue}
    grades[tier(c)]+=cr
    fields.set(c.field,(fields.get(c.field)||0)+cr)
    if(c.research)research+=cr
    rated+=cr
    weighted+=score(c)*cr
  }
  return {grades,fields,rated,unrated,research,excluded,mean:rated?weighted/rated:null}
}
