// Comparisons use the planner's existing slot types and validation. A row is
// ordered by teaching period. The second field identifies the credit bucket.
import {preset,template} from './engine.js'
import {ratingFor} from './ratings.js'
import {possible} from './schedule.js'
import unswDegree from './data/unsw.js'

// Read the published list before the catalogue adds approval-only alternatives.
const aiTrack=unswDegree.tracks.find(t=>t.id==='ai')
const aiPrescribed=aiTrack.plan.flat(2).find(slot=>slot.type==='方向选修').options

export const aiList = ['COMP3411', ...aiPrescribed]
const common = [
  ['COMP1511'], ['MATH1081'], ['MATH1141'],
  ['COMP1521'], ['COMP1531'], ['MATH1241'],
  ['COMP2521'], ['PSYC1011','自由选修']
]

function unswPlan(school, trackId, matched) {
  const cs = trackId === 'cs'
  const full = cs || matched
  const year2 = [
    ['COMP2511'], [cs?'COMP3411':'COMP3311','计算选修'], ['MATH2501','自由选修'], ['ARTS1690','通识'],
    ['COMP4920'], cs?['COMP9417','计算选修']:['COMP3411','方向必修'],
    cs?['MATH2801','自由选修']:['COMP3821'], ['ARTS1691','通识']
  ]
  const year3 = [
    cs?['COMP3821']:['MATH2801','自由选修'], cs?['COMP3311','自由选修']:['COMP9417','方向选修'],
    ['COMP3231',cs?'自由选修':'计算选修'], ['COMP9517',cs?'自由选修':'方向选修'],
    ['COMP3900'], ['COMP3110','计算选修'], ['COMP9444',cs?'计算选修':'高阶选修'],
    [full?'COMP3431':'COMP3331','计算选修']
  ]
  const year4 = [
    ['COMP4940','荣誉论文'], ['COMP6713','高阶选修'],
    ['COMP9418',cs?'高阶选修':'自由选修'], [full?'COMP9727':'COMP9313',cs?'高阶选修':'自由选修'],
    ['COMP4941','荣誉论文'], ['COMP4418',cs?'高阶选修':'方向选修'],
    [full?'COMP9491':'COMP9321',cs?'高阶选修':'自由选修']
  ]
  const track=school.tracks.find(t=>t.id===trackId)
  const plan=preset(school,track)
  const remaining=template(school,track)
  plan.order=[...common,...year2,...year3,...year4].map(([code,type='必修'])=>{
    const i=remaining.findIndex(({slot})=>slot.type===type && possible(slot,code))
    if(i<0)throw new Error('无法分配 '+code+' · '+type)
    const [{pos}]=remaining.splice(i,1)
    plan.picks[pos]=code
    return pos
  })
  return plan
}

export function aiPlans(schools,matched=false) {
  const {unsw,monash}=schools
  const mon=preset(monash,monash.tracks.find(t=>t.id==='cs'))
  // The remaining 6 cp after the six additional major units and FIT2119.
  const elective=mon.picks.indexOf('FIT2175')
  if(elective<0)throw new Error('请复核 Monash CS 主修的剩余自由选修位')
  mon.picks[elective]='FIT3155'
  return [unswPlan(unsw,'cs',matched),unswPlan(unsw,'ai',matched),mon,preset(schools.anu)]
}

// All comparisons use the entire degree before narrowing to a single year.
// A course that moves across a year boundary must never appear as missing.
export function difference(a,b) {
  const byCode=new Map(b.entries.map(e=>[e.code,e]))
  return a.entries.map(e=>{
    const other=byCode.get(e.code)
    const moved=other && (other.term!==e.term || other.year!==e.year)
    const kind=!other?'only':moved?'moved':other.type!==e.type?'credit':'same'
    return {e,other,kind}
  })
}

// Editorial view for the four locked examples only, one category per unit.
// Both AI practice projects stay in the project row. These are not official
// credit buckets or a judgement about the intensity of a course.
export function subjectMix(models){
  const topics=[
    ['AI 与机器学习',[...aiList,'FIT1059','FIT1061','FIT2111','FIT2112','FIT3191','FIT3192','FIT3203','FIT3233','FIT3226']],
    ['数学与建模','MATH1081 MATH1141 MATH1241 MATH2501 MATH2801 MAT1003 MAT1830 FIT2132 FIT4047'],
    ['算法与理论','COMP2521 COMP3821 FIT2115 FIT3234 FIT3235 FIT3155'],
    ['系统与数据','COMP1521 COMP3231 COMP3311 COMP3331 COMP9313 COMP9321 FIT1047 FIT2134 FIT3143'],
    ['编程与软件','COMP1511 COMP1531 COMP2511 FIT1045 FIT2102'],
    ['项目与实践','COMP3900 FIT2119 FIT2120 FIT3208 FIT3209 FIT4048 FIT4049'],
    ['研究与论文','COMP4940 COMP4941 FIT5125 FIT4045 FIT4046'],
    ['伦理与跨学科','COMP4920 PSYC1011 ARTS1690 ARTS1691 FIT1066']
  ]
  const anuFields=['人工智能','数学','算法','系统','工程','项目','研究','跨学科']
  return topics.map(([title,values],i)=>{
    const set=new Set(typeof values==='string'?values.split(' '):values)
    return {title,columns:models.map(m=>m.entries.filter(e=>m.school.id==='anu'
      ? ratingFor('anu',e.code)?.field===anuFields[i]
      : set.has(e.code)))}
  })
}
