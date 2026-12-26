// Run with node --test scripts/melb.test.js after refreshing the 2027 snapshots.
import test from 'node:test'
import assert from 'node:assert/strict'
import source from '../data/melb-catalog.js'
import base from '../data/melb.js'
import {expand} from '../catalogue.js'
import {preset,resolve} from '../engine.js'
import {allocate} from '../degree.js'

const {courses,areas,validate}=source
const area=id=>areas.find(a=>a.id==='b-sci-'+id)
const entry=(code,index)=>({code,index,course:courses[code]})
const plan=(...terms)=>terms.flatMap((row,i)=>row.split(' ').map(c=>entry(c,i)))
const issues=(entries,marks={})=>validate({entries,plan:{marks}})

test('2027 B-SCI directory totals, official links, availability and flag counts',()=>{
  const all=Object.entries(courses)
  assert.equal(all.length,1336)
  const breadth=all.filter(([k,x])=>x.pools.includes('breadth'))
  assert.equal(breadth.length,971)
  assert.equal(breadth.filter(([k,x])=>x.requisites).length,447)
  assert.equal(breadth.filter(([k,x])=>x.overseas).length,19)
  assert.equal(breadth.filter(([k,x])=>x.quota).length,75)
  assert.equal(all.filter(([k,x])=>x.blocked&&x.credit===0).length,6)
  assert.equal(all.filter(([k,x])=>x.no2027).length,152)
  const first=all.filter(([k,x])=>x.pools.includes('science')&&k!=='SCIE10005'&&x.level===1)
  assert.equal(new Set(first.flatMap(([k,x])=>x.areaOptions||[x.area])).size,9)
  for(const [code,c] of all){
    assert.equal(c.url,'https://handbook.unimelb.edu.au/2027/subjects/'+code.toLowerCase())
    assert.ok(c.zh&&c.name&&c.desc,code)
    assert.ok(c.terms?.length||c.no2027||c.blocked,code)
    assert.ok(c.source==='handbook'||c.review||c.blocked,code)
    assert.ok(!c.unclassified,code)
    if(c.quota||c.overseas)assert.ok(c.review,code)
  }
})

test('All major and specialisation groups reconcile to handbook totals',()=>{
  assert.equal(areas.filter(a=>a.kind==='major').length,46)
  assert.equal(areas.filter(a=>a.kind==='specialisation').length,8)
  for(const a of areas){
    assert.ok(!a.secondary,a.name)
    assert.equal(a.groups.reduce((n,g)=>n+g.min,0),a.credit,a.name)
    const eligible=new Set(a.groups.flatMap(g=>g.codes))
    for(const c of eligible)assert.ok(courses[c]?.pools.includes('science'),a.name+' '+c)
    assert.equal(allocate(a,Array.from(eligible).map(entry)).short.length,0,a.name)
  }
  assert.equal(area('major-36').credit,100)
  assert.equal(area('spec-4').credit,62.5)
  assert.equal(area('major-24').groups.find(g=>g.label==='Level 3 毕业项目').codes.length,5)
  assert.ok(area('major-51').groups.some(g=>g.codes.includes('MAST30037')))
})

test('Only explicitly banned major/specialisation combinations are rejected',()=>{
  for(const [specialisation,major] of [[3,49],[5,48],[6,50],[7,50]]){
    const spec=area('spec-'+specialisation)
    assert.equal(validate({entries:[],areas:[spec,area('major-'+major)]}).length,1)
    assert.deepEqual(validate({entries:[],areas:[area('major-1'),spec]}),[])
  }
})

test('Mathematics pathway thresholds and order-sensitive exclusions',()=>{
  const prob=plan('MAST10006 MAST10007','MAST20004')
  assert.ok(issues(prob,{MAST10006:59}).length)
  assert.deepEqual(issues(prob,{MAST10006:60}),[])
  assert.ok(issues(plan('MAST20009','MAST20029')).length)
  assert.equal(issues(plan('MAST20029','MAST20009')).length,0)
  assert.ok(issues(plan('MAST20029 MAST20009')).length)
  assert.ok(issues(plan('COMP20005','COMP10001')).length)
  assert.deepEqual(issues(plan('COMP10001','COMP20005')),[])
  assert.ok(issues(plan('MAST10006','MAST10005')).length)
  assert.deepEqual(issues(plan('MAST10005','MAST10006')),[])
})

test('Algorithm alternatives and capstone co-enrolment',()=>{
  assert.ok(issues(plan('MAST10005 COMP10002','COMP20007')).length)
  assert.deepEqual(issues([...plan('MAST10005 COMP10002','COMP20007'),{code:'ECON10005',course:{credit:12.5},index:0}]),[])
  assert.deepEqual(issues(plan('MAST10005','MAST10006 COMP10002','COMP20007')),[])
  assert.deepEqual(courses.COMP30022.pre,['INFO20003'])
  assert.ok(courses.COMP30022.co.includes('COMP20008'))
  assert.ok(courses.COMP30022.co.some(v=>Array.isArray(v)&&v.includes('SWEN30006')))
})

test('All preset scenarios still resolve with the refreshed course information',()=>{
  const school=expand(base,source)
  const ids={'cs-ai':[1,1],'cs-advanced':[1,2],cs:[1],data:[8],stats:[50],or:[48],
    applied:[51],pure:[49],electrical:[20],mechatronics:[6]}
  for(const code of Object.keys(base.courses))assert.equal(courses[code].source,'handbook',code)
  for(const track of school.tracks.filter(t=>t.id!=='open')){
    const model=resolve(school,preset(school,track))
    const [major,specialisation]=ids[track.id]
    const selected=[area('major-'+major),area('spec-'+specialisation)].filter(Boolean)
    assert.equal(model.total,300,track.id)
    assert.equal(model.missing,0,track.id)
    assert.deepEqual(model.issues,[],track.id)
    for(const a of selected)assert.deepEqual(allocate(a,model.entries).short,[],track.id)
    assert.deepEqual(validate({areas:selected,entries:model.entries}),[],track.id)
  }
})

test('B-SCI enforces the dated 2028 prerequisite, directional and conditional admissions',()=>{
  const target=year=>({...entry('GENE30001',1),year})
  const prior=entry('GENE20001',0)
  assert.deepEqual(issues([prior,target(2027)]),[])
  assert.ok(issues([prior,target(2028)]).some(t=>t.includes('BIOL20001')))
  assert.deepEqual(issues([prior,entry('BIOL20001',0),target(2029)]),[])
  assert.ok(issues([prior,entry('BIOL20001',1),target(2029)]).length)
  assert.match(courses.HPSC30035.blocked,/Breadth/)
  assert.ok(issues(plan('CHEM10003','CHEM10007')).length)
  assert.deepEqual(issues(plan('CHEM10007','CHEM10003'),{chemistry:0}),[])
  assert.ok(issues(plan('CHEM10003'),{chemistry:0}).length)
  assert.deepEqual(issues(plan('EVSC20007'),{specialist:29}),[])
  assert.ok(issues(plan('EVSC20007'),{specialist:28}).length)
})

test('Counts of distinct courses, discipline filters and permitted co-enrolment apply separately',()=>{
  assert.ok(issues(plan('PHYC10003 PHYC10003','CVEN30012')).some(x=>x.includes('CVEN30012')))
  assert.ok(issues(plan('COMP10001 COMP10002','CVEN30012')).some(x=>x.includes('CVEN30012')))
  assert.deepEqual(issues(plan('PHYC10003 COMP10001','CVEN30012')),[])
  assert.ok(issues(plan('GEOL30002 ERTH30002')).some(x=>x.includes('ERTH30002')))
  assert.deepEqual(issues(plan('GEOL30002 GEOL30003 ERTH30002')),[])
  assert.ok(issues(plan('CHEM30012 CHEM30016 CHEM30014 CHEM30013')).some(x=>x.includes('CHEM30013')))
  assert.ok(!issues(plan('CHEM30012 CHEM30016 CHEM30014 CHEM30015 CHEM30013')).some(x=>x.includes('CHEM30013')))
})

test('Language entry scores, directional exclusions and concurrent commerce alternatives',()=>{
  assert.deepEqual(issues(plan('CLAS10006'),{latin:0}),[])
  assert.ok(issues(plan('CLAS10006'),{latin:33}).length)
  assert.ok(issues(plan('CLAS10014'),{latin:24}).length)
  assert.deepEqual(issues(plan('CLAS10014'),{latin:25}),[])
  assert.deepEqual(issues(plan('CLAS10007','CLAS10014'),{latin:0}),[])
  assert.ok(issues(plan('CHIN10004','CHIN10009')).length)
  assert.ok(issues(plan('CHIN10004 CHIN10009')).length)
  assert.deepEqual(issues(plan('CHIN10009','CHIN10004')),[])
  assert.ok(issues(plan('MAST10006 BUSA20001')).length)
  assert.deepEqual(issues(plan('MAST20006 BUSA20001')),[])
  assert.ok(courses.BUSA20001.pre.includes('CMCE10002'))
})
