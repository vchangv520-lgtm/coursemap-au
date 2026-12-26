import test from 'node:test'
import assert from 'node:assert/strict'
import schools from '../catalogues.js'
import {choices, swap, resolve, preset, blockReason, replace, periods} from '../engine.js'
import {allocateAreas,areaFit} from '../degree.js'
import {shifted} from '../schedule.js'
import {checkMarks} from '../eligibility.js'

const {monash,unsw,melb}=schools
const custom=(major='b-sci-major-1',...others)=>({
  ...preset(melb,melb.tracks.find(t=>t.id==='open')),areas:[major,...others]
})
const errors=(s,p)=>resolve(s,p).issues.map(i=>i.reason).join('\n')

for(const s of Object.values(schools)) {
  test(s.id+' merged catalog links, degree pools and references',()=>{
    const codes=Object.keys(s.courses)
    const host=new URL(s.url).hostname
    const reachable=new Set(s.tracks.flatMap(t=>t.plan.flat(2).flatMap(choices)))
    for(const code of codes){
      const c=s.courses[code]
      assert.equal(new URL(c.url).hostname,host,code)
      assert.ok(c.url.includes('/2027/')&&c.url.toUpperCase().includes(code),c.url)
      assert.ok(c.name&&c.desc&&Number.isFinite(c.credit),code)
      assert.ok(c.terms?.length||c.review||c.blocked,'unconfirmed offering '+code)
      if(c.blocked)assert.ok(!Object.values(s.lists).some(list=>list.includes(code)),code)
      if(!c.blocked&&c.pools.length&&c.credit>0)assert.ok(reachable.has(code),code)
    }
    assert.equal(s.areaMap.size,s.areas.length)
    for(const a of s.areas) {
      assert.equal(new URL(a.url).hostname,host)
      assert.ok(a.url.includes('2027'),a.id)
      assert.ok(a.groups.length||a.review||a.blocked,a.id)
      for(const group of a.groups){
        assert.ok(group.min>=0&&(group.codes.length||a.review||a.blocked),a.id)
        for(const code of group.codes)assert.ok(s.courses[code],a.id+' missing '+code)
      }
    }
  })

  test(s.id+' sample majors use the real credit rules',()=>{
    for(const t of s.tracks.filter(t=>t.id!=='open')){
      const m=resolve(s,preset(s,t))
      assert.deepEqual(m.issues,[],t.id+' '+JSON.stringify(m.issues))
      assert.equal(m.total,s.total)
      assert.equal(m.missing,0)
      if(s===melb)assert.equal(m.areas.filter(a=>a.kind==='major').length,1)
      for(const r of m.progress)assert.deepEqual(r.short,[])
      for(const e of m.entries)assert.ok(!e.course.blocked,e.code)
    }
  })
}

test('B-SCI contains all official directory entries and distinct subject codes',()=>{
  assert.equal(melb.areas.filter(a=>a.kind==='major').length,46)
  assert.equal(melb.areas.filter(a=>a.kind==='specialisation').length,8)
  assert.equal(melb.source.stats.officialGroups,54)
  assert.equal(Object.keys(melb.courses).length,1336)
  const listed=Object.entries(melb.courses).filter(([,c])=>c.pools.includes('breadth'))
  assert.equal(listed.length,971)
  assert.equal(melb.lists.breadth.length,listed.filter(([,c])=>!c.blocked).length)
  assert.ok(!melb.lists.breadth.includes('HPSC30035'))
  assert.match(melb.courses.HPSC30035.blocked,/Breadth/)
  assert.equal(listed.filter(([,c])=>c.quota).length,75)
  assert.equal(listed.filter(([,c])=>c.requisites).length,447)
  assert.equal(melb.lists.breadth.some(code=>melb.lists.science.includes(code)),false)
  const m=resolve(melb,custom())
  assert.equal(m.total,12.5)
  assert.equal(m.missing,23)
  assert.equal(choices(m.slots[1].slot).length,1330-melb.source.stats.restricted-1)
  assert.ok(!choices(m.slots[1].slot).includes('SCIE10005'))
})
test('B-SCI major and specialisation restrictions apply on partial plans',()=>{
  assert.match(errors(melb,custom('b-sci-major-49','b-sci-spec-3')),/不能搭配/)
  assert.throws(()=>resolve(melb,custom('b-sci-major-49','b-sci-major-50')))
  assert.throws(()=>resolve(melb,custom('b-sci-major-1','b-sci-spec-1','b-sci-spec-2')))
  assert.match(errors(melb,replace(custom(),2,'MAST20006')),/50 分 Level 1/)
  let p=custom()
  for(const [i,code] of ['ECON10004','ECON10003','BLAW10001','FNCE10002'].entries())p=replace(p,i+1,code)
  assert.match(errors(melb,p),/一级广度最多 37.5/)
})
test('B-SCI real rules handle marks, programming test and directional exclusions',()=>{
  let p=preset(melb)
  const algo=p.picks.indexOf('COMP10001')
  const next=replace(p,algo,null)
  assert.match(errors(melb,next),/编程能力测试/)
  assert.doesNotMatch(errors(melb,{...next,marks:{programming:75}}),/编程能力测试/)
  const advanced=replace(p,p.picks.indexOf('MAST20006'),'MAST20004')
  assert.match(errors(melb,{...advanced,marks:{MAST10006:59}}),/MAST20004/)
  assert.doesNotMatch(errors(melb,{...advanced,marks:{MAST10006:60}}),/MAST20004/)
  const first=replace(replace(custom(),8,'MAST20009'),12,'MAST20029')
  const reversed=replace(replace(custom(),8,'MAST20029'),12,'MAST20009')
  assert.match(errors(melb,first),/不可安排在 MAST20009 之后/)
  assert.doesNotMatch(errors(melb,reversed),/不可安排在 MAST20029 之后|与 MAST20029 互斥/)
})
test('Overlapping groups can reassign an elective globally without double counting',()=>{
  const a=(id,codes)=>({id,groups:[{codes,min:12.5}]})
  const rows=['A','B'].map(code=>({code,course:{credit:12.5,level:3}}))
  const groups=[a('major',['A','B']),a('spec',['A'])]
  const reports=allocateAreas(groups,rows,'melb')
  assert.deepEqual(reports.map(r=>r.points),[12.5,12.5])
  assert.equal(reports[0].used[0].code,'B')
  assert.equal(allocateAreas(groups,rows.slice(0,1),'melb').reduce((n,r)=>n+r.points,0),12.5)
  rows[0].course.level=2
  assert.deepEqual(allocateAreas(groups,rows.slice(0,1),'melb').map(r=>r.points),[12.5,12.5])
})
test('UNSW splits 6 UOC positions and Melbourne combines two 12.5 positions',()=>{
  const p=preset(unsw,unsw.tracks[0],'empty')
  const first=replace(p,18,'CEIC4951')
  const slot=resolve(unsw,first).slots.find(e=>e.id===118)
  assert.equal(slot.target,2)
  assert.equal(resolve(unsw,replace(first,118,'ENGG2600')).total,6)
  assert.throws(()=>resolve(unsw,replace(first,118,'ARCH1483')),/学分不足/)
  const m=resolve(melb,replace(custom(),16,'GEOG30007'))
  assert.equal(m.total,37.5)
  assert.equal(m.missing,21)
})
test('UNSW transition uses three terms then two semesters, with separate general education',()=>{
  const m=resolve(unsw,preset(unsw))
  assert.deepEqual(periods(m.slots).map(g=>g[0].term),['T1','T2','T3','S1','S2','S1','S2','S1','S2'])
  assert.equal(unsw.source.counts.genSelector,437)
  assert.ok(!unsw.lists.gen.some(code=>/^(MATH|DATA)/.test(code)))
  assert.ok(!choices(m.slots.find(e=>e.type==='通识').slot).includes('MATH2011'))
  const entries=['COMP2521','COMP6771','COMP6131'].map((code,index)=>({code,index}))
  assert.deepEqual(checkMarks({id:'unsw',marks:{COMP2521:55}},entries),[])
  assert.equal(checkMarks({id:'unsw',marks:{COMP2521:55}},entries.filter(e=>e.code!=='COMP6771')).length,1)
})
test('OHS1000 may be added concurrently and does not consume a C3002 elective',()=>{
  const p=preset(monash)
  const m=resolve(monash,{...p,modules:{OHS1000:'2027-S2'}})
  assert.equal(m.total,192)
  assert.deepEqual(m.issues,[])
  assert.throws(()=>resolve(monash,{...p,modules:{FIT1045:'2027-S1'}}))
  const e=m.slots.find(e=>e.type==='自由选修')
  const required=monash.lists.free.find(code=>monash.courses[code].co?.includes('OHS1000'))
  assert.ok(required)
  assert.match(errors(monash,replace(p,e.id,required)),/需先修或同修 OHS1000/)
  assert.doesNotMatch(errors(monash,replace(m.plan,e.id,required)),/需先修或同修 OHS1000/)
  assert.throws(()=>resolve(monash,{...p,areas:['AIAM-MAJ']}))
})
test('Independent periods preserve sequencing and refuse pre-entry summer',()=>{
  const p=custom()
  assert.throws(()=>resolve(melb,shifted(p,1,'2027-SU')))
  const next=shifted(p,1,'2028-SU')
  const m=resolve(melb,next)
  assert.ok(m.slots.find(e=>e.id===1).index>1)
  assert.ok(m.slots.find(e=>e.id===1).index<2)
  assert.match(blockReason(m,replace(next,1,'SCIE10005')),/不适用/)
})

test('Data Science electives can change, and credit is preferentially allocated to the named elective slots',()=>{
  const m=resolve(monash,preset(monash,monash.tracks.find(t=>t.id==='ds')))
  const option=m.entries.find(e=>e.code==='ETC3550')
  assert.ok(choices(option.slot).includes('ETF3231'))
  assert.ok(m.progress[0].used.some(e=>e.code==='ETC3550'))
  assert.ok(!m.warnings.some(w=>w.includes('重叠超过')))
})
test('UNSW mathematics credit uses free electives, and a partially filled minor can be repaired incrementally',()=>{
  const original={...preset(unsw),areas:['MATHC2']}
  const gap=original.picks.indexOf('MATH2801')
  const p=replace(original,gap,null)
  assert.equal(blockReason(resolve(unsw,p),replace(p,gap,'MATH3161')),'')
  const a=replace(original,original.picks.indexOf('COMP9517'),'MATH3161')
  const b=replace(a,a.picks.indexOf('COMP4141'),'MATH3041')
  const m=resolve(unsw,b)
  assert.equal(m.progress[0].points,30)
  assert.match(errors(unsw,b),/未满足的课程组/)
})

test('Monash full-year credits cannot satisfy a semester 2 prerequisite, and IBL needs its seminar',()=>{
  let p=preset(monash,monash.tracks[0],'empty')
  for(const [code,id] of [['FIT1045',0],['FIT1047',1],['FIT1059',2],['BEH3001',7],['PSY2320',10]])
    p=replace(p,id,code)
  const model=resolve(monash,swap(shifted(p,7,'2027-FY'),4,10))
  assert.ok(model.issues.some(i=>i.code==='PSY2320'&&i.reason.includes('24 cp')))
  const ibl=preset(monash,monash.tracks.find(t=>t.id==='ibl'))
  assert.match(errors(monash,replace(ibl,ibl.picks.indexOf('FIT2108'),null)),/FIT2108/)
  assert.equal(areaFit(monash,monash.tracks[0],monash.areaMap.get('DASC-MAJ')),'')
  assert.match(areaFit(monash,monash.tracks[0],monash.areaMap.get('AINT-MIN-3')),/无法凑足学分/)
})
test('2028 UNSW optional terms allow no more than two courses and 12 UOC',()=>{
  for(const term of ['2028-WI','2028-SU']){
    let p=preset(unsw)
    for(const [from,to] of [['MATH2011','ARTS2281'],['MATH2501','BABS1112'],['MATH2801','BENV0014']]){
      const id=p.picks.indexOf(from)
      p=shifted(replace(p,id,to),id,term)
    }
    assert.match(errors(unsw,p),/最多 2 门且不超过 12 UOC/)
  }
})
test('Public Melbourne verification filter excludes retired subject pages',async()=>{
  const {recordState}=await import('../directory-ui.js')
  const rows=Object.values(melb.courses)
  const count=state=>rows.filter(c=>recordState(melb,c,state)).length
  assert.equal(count('unverified'),melb.source.stats.secondary||0)
  assert.equal(count('official'),melb.source.stats.rules)
  assert.equal(count('official')+count('unverified')+melb.source.stats.retired,rows.length)
})

test('BSc veterinary corequisites can be placed as a group without overwriting any choice',async()=>{
  const {proposeChoice,choiceConflict}=await import('../engine.js')
  const p=custom('b-sci-major-45')
  for(const [i,k] of [[1,'BIOL10008'],[2,'CHEM10003'],[4,'BIOL10010'],[5,'CHEM10004'],[8,'VETS20019'],[9,'BCMB20002'],[12,'GENE20001'],[13,'SCIE20001']])p.picks[i]=k
  const m=resolve(melb,p)
  assert.deepEqual(m.issues,[])
  const first=proposeChoice(m,m.slots[16],'VETS30030')
  assert.equal(first.added.length,3)
  assert.deepEqual(p.picks.slice(16,20),Array(4).fill(null))
  const partial=resolve(melb,first.plan)
  assert.deepEqual(partial.issues,[])
  const second=proposeChoice(partial,partial.slots[20],'VETS30018')
  assert.equal(second.added.length,3)
  assert.deepEqual(resolve(melb,second.plan).issues,[])
  const filled=resolve(melb,replace(p,17,'MAST10005'))
  assert.match(choiceConflict(filled,filled.slots[16],'VETS30016'),/空位/)
  const wrong=resolve(melb,{...p,areas:['b-sci-major-1']})
  assert.match(choiceConflict(wrong,wrong.slots[16],'VETS30016'),/Veterinary Bioscience/)
  assert.ok(!melb.courses.VETS30030.co.includes('VETS30030'))
})

test('Dated restrictions in overview and enrolment notes apply to student plans',()=>{
  const p=preset(melb,melb.tracks.find(t=>t.id==='cs-ai'))
  const m=resolve(melb,p)
  const ent=c=>m.entries.find(e=>e.code===c)
  assert.ok(ent('MAST20036').index<ent('COMP30026').index)
  assert.match(errors(melb,replace(p,ent('MAST20036').id,null)),/2028 年起另须满足 MAST20036/)
  const early=replace(custom(),1,'ECON10004')
  assert.match(errors(melb,early),/2027 S1 不向本学位开放/)
  const later=replace(custom(),4,'ECON10004')
  assert.doesNotMatch(errors(melb,later),/不向本学位开放/)
  assert.ok(melb.courses.ACCT10002.blocked)
  assert.match(melb.courses.ACCT20007.blocked,/ACCT10002/)
  assert.match(melb.courses.AGRI20045.review,/18 岁/)
  assert.ok(melb.courses.ABPL10007.breadthConfirmed)
})

test('2027 BSc source counts reconcile with the breadth list and all provisional subjects require review',()=>{
  const list=Object.values(melb.courses)
  const official=list.filter(c=>c.source==='handbook')
  const temp=list.filter(c=>['index','handbook+index'].includes(c.source))
  assert.equal(official.length,melb.source.stats.pages)
  assert.ok(official.length>=678)
  assert.equal(official.length+temp.length,1330)
  assert.ok(temp.every(c=>c.review))
  const breadth=list.filter(c=>c.pools.includes('breadth'))
  assert.equal(breadth.length,971)
  assert.equal(breadth.filter(c=>c.source==='handbook').length,melb.source.stats.breadthConfirmed)
  assert.ok(melb.source.stats.breadthConfirmed>=333)
  assert.ok(melb.courses.ARBC30001.blocked)
  assert.match(melb.courses.EDUC20080.requirement,/WWCC/)
})

test('An older plan with a now restricted elective still opens and reports a conflict',()=>{
  const p=preset(unsw)
  const slot=resolve(unsw,p).slots.find(e=>e.type==='自由选修')
  for(const code of ['DESN1000','MATH2019','EXCH8033']){
    assert.ok(unsw.courses[code].blocked)
    assert.ok(!unsw.lists.free.includes(code))
    const m=resolve(unsw,replace(p,slot.id,code))
    assert.ok(m.issues.some(i=>i.code===code&&i.reason===unsw.courses[code].blocked))
  }
  assert.ok(unsw.courses.COMP3331.pools.includes('free'))
  assert.ok(unsw.courses.FINS2618.exclude.includes('FINS1612'))
  assert.match(unsw.courses.LAWS1021.review,/T2/)
})
