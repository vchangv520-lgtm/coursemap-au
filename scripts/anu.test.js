import test from 'node:test'
import assert from 'node:assert/strict'
import schools from '../catalogues.js'
import {preset,resolve,entryYear,credits,choices,replace} from '../engine.js'
import {anuReference,anuAdditional} from '../data/anu-plan.js'
import {ratingFor,summarize} from '../ratings.js'

const s=schools.anu
const base=preset(s)
const route=resolve(s,base)
const summary=(rows,years)=>summarize(rows.filter(e=>e.year<entryYear+years),s.id)
const change=(code,next)=>resolve(s,replace(base,base.picks.indexOf(code),next))

test('ASCAD has eight 24-unit semesters, a distinct 48-unit CS major and a two-semester thesis',()=>{
  assert.equal(s.code,'ASCAD')
  assert.deepEqual(route.issues,[])
  assert.equal(route.missing,0)
  assert.equal(route.total,192)
  assert.deepEqual(route.areas.map(a=>a.id),['CSCI-MAJ'])
  assert.equal(credits(route.progress[0].used),48)
  for(const stat of route.stats)assert.ok(stat.actual>=stat.min&&stat.actual<=(stat.max??Infinity),stat.label)
  for(let i=0;i<8;i++)assert.equal(credits(route.entries.filter(e=>e.index===i)),24)
  const thesis=route.entries.filter(e=>e.code==='COMP4550')
  assert.deepEqual(thesis.map(e=>[e.index,e.course.credit]),[[6,12],[7,12]])
  assert.equal(ratingFor('anu','COMP4550').credit,24)
  assert.equal(anuReference.courses.length,29)
})

test('both ANU settlements agree on grades, disciplines, weighted scores and approved research credits',()=>{
  const rows=anuReference.courses.map(c=>({code:c.code,year:entryYear+c.year-1,course:c,type:c.type}))
  for(const [years,grades,research,mean] of [[3,[18,12,48,12,30,24],18,'78.74'],[4,[42,30,54,12,30,24],42,'82.00']]){
    const r=summary(route.entries,years)
    assert.deepEqual(r,summary(rows,years))
    assert.equal(r.rated,years*48)
    assert.equal(r.research,research)
    assert.deepEqual(r.grades,[...grades,0,0,0,0])
    assert.equal(r.mean.toFixed(2),mean)
  }
})

test('ANU alternative units can be selected with grades, sources and permission notes',()=>{
  const available=new Set(route.slots.flatMap(e=>choices(e.slot)))
  assert.equal(anuAdditional.length,29)
  for(const code of Object.keys(s.courses)){
    assert.ok(available.has(code),code)
    const c=ratingFor('anu',code)
    assert.equal(c.url,'https://programsandcourses.anu.edu.au/2027/course/'+code)
    if(c.research)assert.match(s.courses[code].review,/许可/)
  }
  for(const [code,next] of [['COMP4670','COMP4528'],['SCNC2021','MATH2322'],['COMP3740','COMP3630'],['STAT3016','STAT3017']]){
    const m=change(code,next)
    assert.deepEqual(m.issues,[])
    assert.equal(summary(m.entries,4).rated,192)
    assert.equal(summary(m.entries,4).research,ratingFor('anu',code).research?36:42)
    assert.deepEqual(summary(m.entries,3).research,ratingFor('anu',code).research?12:18)
  }
})

test('ANU checks minimum marks, same-term logic prerequisite and compulsory study',()=>{
  for(const [field,min] of Object.entries({periodWam:70,cognateWam:70,MATH1115:60,MATH1116:60,MATH2320:60})){
    assert.deepEqual(resolve(s,{...base,marks:{[field]:min}}).issues,[])
    assert.ok(resolve(s,{...base,marks:{[field]:min-1}}).issues.length>0,field)
  }
  assert.ok(change('COMP2620',null).issues.some(e=>e.code==='COMP3620'))
  assert.ok(change('COMP1110',null).issues.some(e=>e.code==='COMP2100'))
  assert.ok(change('COMP3740','COMP3600').issues.some(e=>e.key.endsWith('/dup')))
  assert.equal(resolve(s,preset(s,s.tracks[0],'empty')).total,0)
})
