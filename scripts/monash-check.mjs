// Run after scripts/monash-build.py. Does not require the private Handbook cache.
import assert from 'node:assert/strict'
import source from '../data/monash-catalog.js'
import base from '../data/monash.js'
import stats from '../data/monash-stats.js'
import { expand } from '../catalogue.js'
import { preset, resolve, replace } from '../engine.js'

const { courses, areas } = source
const school=expand(base,source)
assert.equal(stats.loaded,stats.all)
assert.equal(Object.keys(courses).length,stats.all)
assert.equal(new Set(areas.map(a=>a.baseId)).size,stats.majors+stats.minors+stats.extended)
assert.equal(new Set(areas.map(a=>a.id)).size,areas.length)
assert.equal(school.lists.free.length,stats.candidates)
assert.equal(Object.keys(school.courses).length,stats.all)

for(const [code,r] of Object.entries(courses)){
  assert.equal(r.url,'https://handbook.monash.edu/2027/units/'+code)
  assert.ok(r.name && r.desc && Number.isFinite(r.credit) && r.credit>=0,code)
  assert.ok(r.terms?.length || r.review || r.blocked,code)
  if(r.blocked)assert.equal(r.pools.length,0,code)
  if(r.pools.includes('free')){
    assert.ok(r.credit>0 && (!r.study||r.study.includes('Undergraduate')),code)
    assert.ok(!r.faculty.match(/Faculty of (Law|Education|Pharmacy)/),code)
    assert.ok(r.review || r.terms.length>0,code)
  }
  for(const key of ['pre','co','exclude']){
    for(const target of (r[key]||[]).flat()){
      assert.ok(courses[target],code+' mentions '+target)
      assert.notEqual(code,target,code+' refers to itself')
    }
  }
}
for(const a of areas) {
  assert.equal(a.url,'https://handbook.monash.edu/2027/aos/'+a.baseId)
  assert.equal(a.groups.reduce((s,g)=>s+g.min,0),a.credit,a.id)
  for (const g of a.groups) {
    assert.equal(g.codes.length,new Set(g.codes).size,a.id)
    assert.ok(g.codes.length||a.blocked||a.review,a.id)
    for(const key of g.codes) assert.ok(courses[key],a.id+' mentions '+key)
  }
}
for(const t of school.tracks){
  const model=resolve(school,preset(school,t))
  assert.equal(model.total,192,t.id)
  assert.deepEqual(model.issues,[],t.id)
}
for(const id of ['AIAM-MAJ','APAI-MAJ']) assert.ok(school.areaMap.get(id).blocked)
for(const id of ['CPSC-MAJ','DASC-MAJ']) {
  const area=school.areaMap.get(id)
  assert.equal(area.level3min,18)
  assert.equal(area.level1max,12)
  assert.equal(area.sharedMax,2)
}

assert.deepEqual(courses.FIT2111.pre,['FIT1061',['MAT1003','FIT2115']])
assert.ok(courses.FIT3191.review.includes('FIT2004'))
assert.ok(courses.FIT4045.thresholds.some(t=>t.level===3&&t.prefix==='FIT'&&t.cp===24))
assert.ok(courses.MON2100.terms.includes('SSA') && courses.MON2100.terms.includes('SU'))
assert.ok(courses.MON2500.terms.includes('WI'))
assert.ok(school.lists.zero.includes('OHS1000'))
const empty=preset(school,school.tracks[0],'empty')
const slot=resolve(school,empty).slots.find(s=>s.slot.allowed?.has('DGN2500')&&s.term==='S2')
assert.ok(slot)
const alone=replace(empty,slot.id,'DGN2500')
const together={...alone,modules:{OHS1000:slot.year+'-S2'}}
assert.ok(resolve(school,alone).issues.some(i=>i.reason.includes('OHS1000')))
assert.deepEqual(resolve(school,together).issues,[])
const build=(code,index)=>({code,index,year:2027+Math.floor(index/2),course:courses[code],type:'自由选修'})
const validate=(...rows)=>source.validate({entries:rows,areas:[]})
assert.ok(validate(build('FIT3031',2),build('FIT1093',0)).some(s=>s.includes('FIT2165')))
assert.deepEqual(validate(build('FIT3031',2),build('FIT1093',0),build('FIT2165',1)),[])
assert.ok(validate(build('MON2000',2),build('MON2500',3)).some(s=>s.includes('FREE')))
console.log('Monash 2027 verified',stats,areas.length+' area branches',school.tracks.length+' presets')
