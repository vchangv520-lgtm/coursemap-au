import test from 'node:test'
import assert from 'node:assert/strict'
import schools from '../catalogues.js'
import {credits,periods,resolve,replace,blockReason,swap} from '../engine.js'
import {aiPlans,aiList,difference,subjectMix} from '../ai-plans.js'
import {ratingFor} from '../ratings.js'
import {routePage} from '../ai-page.js'

const routes=matched=>aiPlans(schools,matched).map(p=>resolve(schools[p.id],p))
const codes=entries=>entries.map(e=>e.code).sort()
const find=(m,code)=>m.entries.find(e=>e.code===code)
const byType=(m,t)=>m.entries.filter(e=>e.type===t)
const marked=(m,marks)=>resolve(m.school,{...m.plan,marks}).issues
const replacement=(m,code,next)=>replace(m.plan,find(m,code).id,next)
for(const matched of [false,true]){
  test('AI comparison '+(matched?'matched':'engineering')+' meets calendar, credit, pre-thesis and category rules',()=>{
    const models=routes(matched)
    assert.deepEqual(models.map(m=>m.school.code+'.'+m.plan.track),['3779.cs','3779.ai','C3002.cs','ASCAD.ai'])
    for(const [i,m] of models.entries()){
      assert.deepEqual(m.issues,[])
      assert.equal(m.missing,0)
      assert.equal(m.total,192)
      for(const s of m.stats){
        assert.ok(s.actual>=s.min,s.label)
        if(s.max)assert.ok(s.actual<=s.max,s.label)
      }
      for(let year=2027;year<=2030;year++){
        const rows=m.entries.filter(e=>e.year===year)
        const terms=periods(rows)
        assert.deepEqual(terms.map(t=>[t[0].term,credits(t)]),i<2&&year===2027?
          [['T1',18],['T2',18],['T3',12]]:[['S1',24],['S2',24]])
      }
      assert.equal(new Set(codes(m.entries)).size,m.entries.length-(i===3?1:0))
      for(const e of m.entries){
        assert.ok(e.course.url.includes('2027')&&e.course.url.endsWith(e.code))
        assert.ok(e.course.desc.length>20)
      }
      if(i>=2)continue
      const prior=m.entries.filter(e=>e.year<2030)
      assert.equal(credits(prior),144)
      assert.equal(credits(prior.filter(e=>e.type==='必修')),66)
      assert.equal(credits(prior.filter(e=>['计算选修','高阶选修'].includes(e.type)&&/^COMP[3469]/.test(e.code))),30)
      assert.equal(find(m,'COMP3900').term,'S2')
      assert.equal(find(m,'COMP4941').course.credit,12)
      assert.ok(m.entries.filter(e=>e.type==='通识').every(e=>e.course.pools.includes('gen')))
    }
    const {content}=routePage(models,matched)
    assert.equal(content.match(/class="route-unit route-subject/g).length,124)
    assert.equal(content.match(/class="route-sheet year-sheet/g).length,4)
    assert.ok(content.includes((matched?'31':'28')+' / 31'))
    assert.ok(!content.includes('undefined'))
  })
}
test('Computing and advanced electives are all AI list members and the matched course sets coincide',()=>{
  const [cs,ai]=routes(true)
  assert.equal(aiList.length,11)
  for(const m of [cs,ai])assert.deepEqual(codes(m.entries.filter(e=>aiList.includes(e.code))),[...aiList].sort())
  assert.equal(credits(cs.entries.filter(e=>['计算选修','高阶选修'].includes(e.type)&&aiList.includes(e.code))),60)
  assert.deepEqual(codes(cs.entries),codes(ai.entries))
  assert.equal(find(cs,'COMP3411').type,'计算选修')
  assert.equal(find(ai,'COMP3411').type,'方向必修')
  assert.deepEqual(codes(byType(ai,'方向选修')),['COMP4418','COMP9417','COMP9517'])
  assert.equal(difference(cs,ai).filter(d=>d.kind==='moved').length,5)
  assert.equal(difference(cs,ai).filter(d=>d.kind==='only').length,0)
})
test('Three elective substitutions, distinct from timetable and accounting changes',()=>{
  const [cs,ai]=routes(false)
  const dif=difference(cs,ai)
  assert.deepEqual(dif.filter(d=>d.kind==='only').map(d=>d.e.code),['COMP3431','COMP9727','COMP9491'])
  assert.deepEqual(difference(ai,cs).filter(d=>d.kind==='only').map(d=>d.e.code),['COMP3331','COMP9313','COMP9321'])
  assert.equal(ai.entries.filter(e=>aiList.includes(e.code)).length,8)
  assert.equal(dif.filter(d=>d.kind==='moved').length,5)
  assert.equal(dif.filter(d=>d.kind==='credit').length,5)
  assert.ok(dif.slice(0,8).every(d=>d.kind==='same'))
  assert.equal(find(cs,'COMP3821').year,2029)
  assert.equal(find(ai,'COMP3821').year,2028)
})
test('Grade gates apply and the three alternatives keep the CS degree complete',()=>{
  const [cs,ai]=routes(false)
  assert.deepEqual(marked(cs,{wam:69}).map(i=>i.code).sort(),['COMP3431','COMP9491'])
  assert.deepEqual(marked(ai,{wam:69}),[])
  assert.ok(marked(ai,{wam:64}).some(i=>i.code==='COMP4940'))
  assert.ok(marked(ai,{MATH1081:69}).some(i=>i.code==='COMP3821'))
  assert.ok(marked(cs,{COMP2521:69}).some(i=>i.code==='COMP3821'))
  assert.ok(marked(cs,{MATH1141:64}).some(i=>i.code==='MATH1241'))
  let m=cs
  for(const [old,next] of [['COMP3431','COMP3331'],['COMP9727','COMP9313'],['COMP9491','COMP9321']]){
    const p=replacement(m,old,next)
    assert.equal(blockReason(m,p),'')
    m=resolve(m.school,p)
  }
  assert.deepEqual(marked(m,{wam:65}),[])
  assert.deepEqual(codes(m.entries),codes(ai.entries))
})
test('Removing AI, ML and database prerequisites or starting the thesis early is blocked',()=>{
  const [cs,ai]=routes(false)
  assert.match(blockReason(cs,replacement(cs,'COMP3411','COMP3331')),/COMP3411/)
  assert.match(blockReason(cs,replacement(cs,'COMP9417','COMP3331')),/COMP9417/)
  assert.match(blockReason(ai,replacement(ai,'COMP3311','COMP6714')),/COMP3311/)
  assert.ok(blockReason(cs,swap(cs.plan,find(cs,'COMP4940').pos,find(cs,'COMP3900').pos)))
  assert.ok(blockReason(cs,swap(cs.plan,find(cs,'COMP9491').pos,find(cs,'COMP9417').pos)))
})
test('C3002 allocates two shared units only, completes six extra CS units and reserves practice prerequisites',()=>{
  const m=routes(false)[2]
  const [r]=m.progress
  assert.equal(r.area.id,'CPSC-MAJ')
  assert.deepEqual(r.short,[])
  assert.equal(r.points,48)
  assert.equal(credits(r.used.filter(e=>e.course.level===1)),12)
  assert.equal(credits(r.used.filter(e=>e.course.level===3)),18)
  assert.deepEqual(codes(r.used.filter(e=>!e.type.startsWith('主修'))),['FIT2115','MAT1003'])
  assert.deepEqual(codes(r.used.filter(e=>e.type.startsWith('主修'))),['FIT2102','FIT2134','FIT3143','FIT3234','FIT3235','MAT1830'])
  assert.deepEqual(codes(byType(m,'自由选修')),['FIT2119','FIT3155'])
  assert.equal(credits(m.entries.filter(e=>e.year===2027&&e.code.startsWith('FIT'))),36)
  assert.ok(blockReason(m,replacement(m,'FIT2119','FIT1062')).includes('FIT2119'))
  assert.ok(blockReason(m,swap(m.plan,find(m,'FIT3234').pos,find(m,'FIT3191').pos)))
  assert.ok(m.warnings.some(x=>x.includes('FIT2004')))
  assert.ok(marked(m,{wam:69}).length)
})
test('ANU uses a single project over consecutive terms with conditional AI research highlights',()=>{
  for(const matched of [false,true]){
    const models=routes(matched)
    const anu=models[3]
    assert.equal(anu.entries.length,30)
    const project=anu.entries.filter(e=>e.code==='COMP4550')
    assert.deepEqual(project.map(e=>[e.year,e.term,e.course.credit]),[[2030,'S1',12],[2030,'S2',12]])
    assert.deepEqual(codes(anu.entries.filter(e=>ratingFor('anu',e.code).research)),['COMP3740','COMP4550','COMP4550','SCNC2021','SCNC3021'])
    const {content}=routePage(models,matched)
    assert.ok(content.includes('ANU · CS 主修 + AI 科研'))
    assert.ok(content.includes('/2027/specialisation/COMP-HSPC'))
    assert.equal(content.match(/class="route-unit route-subject +ai-research" data-act="info:3:/g).length,5)
  }
})
test('The thematic comparison covers every unit once without counting cross-credited courses twice',()=>{
  for(const matched of [false,true]){
    const models=routes(matched)
    const mix=subjectMix(models)
    for(const [p,m] of models.entries()){
      const list=mix.flatMap(topic=>topic.columns[p])
      assert.deepEqual(codes(list),codes(m.entries))
      assert.equal(credits(list),192)
    }
    assert.deepEqual(mix[0].columns.map(credits),[66,matched?66:48,54,30])
    const page=routePage(models,matched)
    assert.equal(page.content.match(/class="route-sheet /g).length,7)
  }
})
