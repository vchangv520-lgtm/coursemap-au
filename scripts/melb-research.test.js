import test from 'node:test'
import assert from 'node:assert/strict'
import schools from '../catalogues.js'
import {referencePlans} from '../data/ratings.js'
import {preset,replace,resolve,entryYear,credits,choices} from '../engine.js'
import {researchPlan,describeMelbourne,upgradeMelbourne} from '../melb-research.js'
import {summarize} from '../ratings.js'

const {melb}=schools
const review=plan=>describeMelbourne(resolve(melb,plan))
const reference=referencePlans.find(s=>s.id==='melb')
const scenarios=[researchPlan(melb),researchPlan(melb,true)]

test('editable Melbourne recommendation matches all 24 rated courses by semester, including both research projects',()=>{
  const m=review(scenarios[0])
  assert.equal(m.researchVersion,'original')
  for(const [index,code] of ['LING10001','ECON10004','LING20005','COMP30013','SCIE30001','ECON20005'].entries()){
    assert.equal(m.entries[[6,7,11,15,22,23][index]].code,code)
  }
  for(const c of reference.courses){
    const e=m.entries.find(e=>e.code===c.code)
    assert.deepEqual([e.year,e.term,e.course.credit],[entryYear+c.year-1,'S'+c.term,c.credit])
  }
  assert.equal(summarize(m.entries,'melb').mean.toFixed(2),'73.14')
  assert.equal(m.issues.length,1)
  assert.match(m.issues[0].reason,/COMP30026.*2028.*MAST20036/)
  assert.ok(choices(m.entries[15].slot).includes('COMP30013'))
  assert.ok(choices(m.entries[15].slot).includes('MGMT20001'))
})

test('repair changes only two positions and maintains the major, AI specialisation, breadth and research',()=>{
  const [original,adjusted]=scenarios
  assert.deepEqual(adjusted.picks.filter((c,i)=>c!==original.picks[i]),['MAST20036','MAST20004'])
  for(const p of scenarios){
    const m=review(p)
    assert.equal(m.total,300)
    assert.equal(m.missing,0)
    assert.deepEqual(m.progress.map(r=>[r.area.id,r.points]),[['b-sci-major-1',100],['b-sci-spec-1',50]])
    for(let i=0;i<6;i++)assert.equal(credits(m.entries.filter(e=>e.index===i)),50)
    assert.deepEqual(m.entries.filter(e=>e.type==='广度').map(e=>e.code),['LING10001','ECON10004','LING20005','ECON20005'])
    const stats=summarize(m.entries,'melb',true)
    assert.deepEqual([stats.excluded,stats.research,stats.unrated],[50,25,0])
  }
  const m=review(adjusted)
  assert.equal(m.researchVersion,'adjusted')
  assert.deepEqual(m.issues,[])
  assert.equal(summarize(m.entries,'melb').mean.toFixed(2),'72.61')
  assert.equal(review(replace(original,15,null)).researchVersion,undefined)
})

test('the former sample upgrades without changing marks, manual plans or other schools',()=>{
  const old={...preset(melb,melb.tracks.find(t=>t.id==='cs-ai')),marks:{specialist:36,MAST10006:59}}
  const other=preset(schools.unsw)
  const updated=upgradeMelbourne(melb,[other,old])
  assert.equal(updated[0],other)
  assert.deepEqual(updated[1],{...scenarios[0],marks:old.marks})
  assert.ok(review(updated[1]).issues.some(e=>e.reason.includes('MAST20004')))
  const custom=replace(old,15,null)
  for(const plans of [[other,custom],[other,old,custom],updated,[other],scenarios]){
    assert.deepEqual(upgradeMelbourne(melb,plans),plans)
  }
})
