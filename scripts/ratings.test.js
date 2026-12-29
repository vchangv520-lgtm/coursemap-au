import test from 'node:test'
import assert from 'node:assert/strict'
import {referencePlans,additionalCourses} from '../data/ratings.js'
import {gradeNames,weights,score,tier,ratingFor,ratingClass,gradeBadge,ratingColumns,summarize} from '../ratings.js'
import {row} from '../ui.js'
import {ratingDetail} from '../rating-ui.js'
import {recordState} from '../directory-ui.js'
import {aiPlans} from '../ai-plans.js'
import {entryYear,preset,resolve} from '../engine.js'
import schools from '../catalogues.js'

const sum=list=>list.reduce((a,b)=>a+b,0)
test('each rating matches one handbook course and extras stay outside reference totals',()=>{
  const gold=[]
  for(const {id,courses,total} of referencePlans){
    const rows=[...courses,...additionalCourses[id]]
    assert.equal(sum(courses.map(c=>c.credit)),total)
    assert.equal(new Set(rows.map(c=>c.code)).size,rows.length)
    for(const c of rows){
      const subject=schools[id].courses[c.code]
      const sittings=schools[id].tracks[0].plan.flat(2).filter(slot=>slot.code===c.code).length
      assert.equal(c.credit,subject.credit*(subject.repeatLimit>1?Math.max(1,sittings):1),c.code)
      assert.equal(c.scores.length,weights.length)
      assert.ok(c.scores.every(v=>v>=0&&v<=10&&Number.isInteger(v*2)))
      assert.ok(c.assessment&&c.content&&c.value&&c.pre&&c.source)
      assert.match(new URL(c.url).hostname,/\.edu(\.au)?$/)
      assert.equal(ratingFor(id,c.code),c)
      assert.ok(recordState(schools[id],subject,'rated',c.code))
      assert.deepEqual(ratingColumns(id,c.code).slice(0,2),[gradeNames[tier(c)],score(c)])
      if(ratingClass(id,c.code))gold.push(c.code)
    }
  }
  assert.deepEqual(gold.sort(),['COMP30013','COMP3740','COMP3901','COMP4550','COMP4940','COMP4941','FIT4045','FIT4046','SCIE30001','SCNC2021','SCNC3021'])
})
test('use exact scores at grade boundaries, never infer an unreviewed grade',()=>{
  assert.equal(sum(weights),100)
  const course=ratingFor('monash','FIT3155')
  assert.equal(score(course),84.5)
  assert.equal(gradeNames[tier(course)],'A−')
  assert.equal(gradeNames[tier({scores:[9,9,9,9,9]})],'A+')
  assert.equal(ratingClass('unsw','COMP9444'),'')
  assert.equal(ratingClass('unsw','COMP9491'),'')
  assert.equal(gradeBadge('monash','COMP4940'),'')
  assert.equal(gradeBadge('unsw',''), '')
  assert.equal(ratingClass('melb','COMP4941'),'')
})
test('default and both AI comparison plans have complete letter grading and credit totals',()=>{
  for(const plans of [Object.values(schools).map(s=>preset(s)),aiPlans(schools,false),aiPlans(schools,true)]){
    for(const plan of plans){
      const m=resolve(schools[plan.id],plan)
      for(const years of [3,4]){
        if(years>m.track.plan.length)continue
        const entries=m.entries.filter(e=>e.year<entryYear+years)
        const result=summarize(entries,plan.id)
        assert.equal(result.unrated,0)
        assert.equal(result.rated,plan.id==='melb'?300:48*years)
        assert.equal(sum(result.grades),result.rated)
        assert.equal(sum([...result.fields.values()]),result.rated)
      }
    }
  }
})
test('unrated, excluded and empty slots do not change the weighted mean',()=>{
  const rows=[
    {code:'COMP4940',type:'荣誉论文',course:{credit:6}},
    {code:'COMP4941',type:'荣誉论文',course:{credit:12}},
    {code:'unrated',type:'自由选修',course:{credit:6}},
    {code:'PSYC1001',type:'通识',course:{credit:6}},
    {code:''}
  ]
  const r=summarize(rows,'unsw',true)
  assert.equal(r.mean,(score(ratingFor('unsw','COMP4940'))+2*score(ratingFor('unsw','COMP4941')))/3)
  assert.deepEqual([r.rated,r.research,r.unrated,r.excluded],[18,18,6,6])
  assert.equal(summarize([],'unsw').mean,null)
})
test('planner rows mask general education grades and show approved-topic caveats',()=>{
  const s=schools.unsw,entries=resolve(s,preset(s)).entries
  const broad=entries.find(e=>e.type==='通识'),thesis=entries.find(e=>e.code==='COMP4941')
  assert.doesNotMatch(row(s,broad,0,'zh',[],false),/ai-grade/)
  assert.match(row(s,broad,0,'zh',[],true),/ai-grade/)
  assert.match(row(s,thesis,0,'en',[],false),/ai-research/)
  assert.match(ratingDetail('unsw',thesis.code),/AI 研究选题获批/)
})
