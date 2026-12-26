import assert from 'node:assert/strict'
import test from 'node:test'
import monash from '../data/monash.js'
import melb from '../data/melb.js'
import unsw from '../data/unsw.js'
import {entryYear,credits,periods,choices,preset,resolve,replace,swap,blockReason,newIssues} from '../engine.js'

for (const school of [monash,unsw,melb]) {
  test(school.id+' details link to 2027 Handbook pages',()=>{
    const domain=new URL(school.url).hostname
    const reachable=new Set(school.tracks.flatMap(t=>t.plan.flat(2).flatMap(choices)))
    for (const [code,c] of Object.entries(school.courses)) {
      assert.equal(new URL(c.url).hostname,domain)
      assert.ok(c.url.includes('2027') && c.url.toUpperCase().includes(code),code)
      assert.ok(c.name && c.zh && c.desc.length>20,code+' description')
      assert.ok(reachable.has(code),code+' unreachable')
    }
  })
  for (const track of school.tracks) {
    test(school.id+' / '+track.id+' complete, editable, and reconstructible',()=>{
      const plan=preset(school,track)
      const m=resolve(school,plan)
      assert.deepEqual(m.issues,[])
      assert.equal(m.total,school.total)
      assert.equal(m.missing,0)
      assert.equal(track.plan.length,school===melb?3:4)
      for(let i=0;i<track.plan.length;i++) {
        const entries=m.entries.filter(e=>e.year===entryYear+i)
        assert.equal(credits(entries),school===melb?100:48)
        assert.deepEqual(periods(entries).map(g=>g[0].term),
          school===unsw && i===0?['T1','T2','T3']:['S1','S2'])
      }
      for(const mode of ['empty','core']){
        let draft=preset(school,track,mode)
        for(const e of m.slots){
          const next=replace(draft,e.id,e.code)
          assert.equal(blockReason(resolve(school,draft),next),'',mode+' adding '+e.code)
          draft=next
        }
        assert.deepEqual(draft,plan)
      }
      let available=0
      for(const e of m.slots) {
        for(const code of choices(e.slot)) {
          assert.equal(school.courses[code].credit,e.target,code)
          if(code!==e.code&&!blockReason(m,replace(plan,e.id,code)))available++
        }
      }
      assert.ok(available>0)
    })
  }
}
test('Changing databases breaks the downstream prerequisite chain',()=>{
  const m=resolve(unsw,preset(unsw))
  const e=m.entries.find(e=>e.code==='COMP3311')
  assert.match(blockReason(m,replace(m.plan,e.id,'COMP3161')),/COMP9313.*COMP3311/)
  assert.match(blockReason(m,replace(m.plan,e.id,'COMP3331')),/重复/)
})
test('Same-term prerequisites are rejected and empty slots remain visible',()=>{
  const m=resolve(unsw,preset(unsw))
  const next=swap(m.plan,0,3)
  assert.match(blockReason(m,next),/COMP1511/)
  const draft=replace(m.plan,0,null)
  assert.equal(resolve(unsw,draft).missing,1)
  assert.ok(newIssues(m,draft).some(i=>i.code==='COMP2521'))
})
test('Choosing a different school or swapping unequal credits is rejected on import',()=>{
  const p=preset(unsw)
  assert.throws(()=>resolve(monash,p))
  assert.throws(()=>resolve(unsw,swap(p,0,p.picks.indexOf('COMP4941'))))
  assert.throws(()=>resolve(unsw,replace(p,0,'unavailable')))
})
test('Melbourne core must be in the entry semester',()=>{
  const m=resolve(melb,preset(melb))
  assert.ok(newIssues(m,swap(m.plan,0,7)).some(i=>i.reason.includes('SCIE10005')))
})
test('Term availability checked before committing a substitute',()=>{
  const m=resolve(melb,preset(melb))
  const e=m.slots.find(s=>s.code==='COMP20007')
  assert.match(blockReason(m,replace(m.plan,e.id,'COMP20003')),/开课学期/)
})
test('Optional marks trigger only the applicable thresholds',()=>{
  const check=(s,marks)=>resolve(s,{...preset(s),marks}).issues.map(i=>i.code)
  assert.deepEqual(check(unsw,{COMP2521:69,MATH1081:70}),['COMP3821'])
  assert.deepEqual(check(unsw,{COMP2521:70,MATH1081:70,MATH1141:65,wam:65}),[])
  assert.deepEqual(check(unsw,{MATH1141:64}),['MATH1241'])
  assert.equal(check(monash,{wam:69}).length,1)
  assert.deepEqual(check(monash,{wam:70}),[])
  assert.deepEqual(check(melb,{specialist:29}),['MAST10005'])
  assert.deepEqual(check(melb,{specialist:28}),[])
})
