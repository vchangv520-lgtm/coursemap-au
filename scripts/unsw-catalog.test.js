import assert from 'node:assert/strict'
import test from 'node:test'
import base from '../data/unsw.js'
import data from '../data/unsw-catalog.js'
import {expand} from '../catalogue.js'
import {preset,resolve,replace} from '../engine.js'

const school = expand(base,data)
const {counts,courses} = data

test('3779 includes the 2027 undergraduate selector and only the named postgraduate exceptions', () => {
  assert.equal(counts.captured, counts.undergraduate + counts.postgraduate)
  assert.equal(Object.keys(courses).length, counts.captured)
  assert.equal(Object.keys(school.courses).length, counts.captured)
  assert.equal(counts.theoryAlt, 5)
  assert.equal(counts.aiAlt, 8)
  assert.ok(counts.gen <= counts.genSelector)
  for (const [code,c] of Object.entries(courses)) {
    const career = c.pools.includes('theoryAlt') ? 'postgraduate' : 'undergraduate'
    assert.equal(c.url, 'https://www.handbook.unsw.edu.au/' + career + '/courses/2027/' + code)
    assert.ok(c.name && c.desc && Number.isFinite(c.credit), code)
    if (career === 'postgraduate') assert.ok(c.approval && c.review && !c.pools.includes('free'), code)
    if (c.blocked) assert.deepEqual(c.pools, [], code)
    if (c.pools.includes('gen')) {
      assert.ok(!/^(MATH|DATA)/.test(code) && c.faculty !== 'Faculty of Engineering', code)
      assert.ok(c.pools.includes('free'), code)
    }
    if (c.pools.includes('upper')) assert.ok(/^COMP[469]/.test(code) && c.pools.includes('comp'),code)
    for(const dep of [...c.pre||[],...c.co||[]].flat()) assert.ok(dep in courses,code + ' requires ' + dep)
  }
})

test('3779 template plans respect new prerequisites, pools and campus restrictions', () => {
  for (const track of school.tracks) {
    const p = preset(school,track)
    const m = resolve(school,p)
    assert.deepEqual(m.issues,[])
    assert.equal(m.total,192)
    assert.equal(m.missing,0)
    assert.equal(m.entries.filter(o => o.year === 2027).length,8)
  }
  assert.ok(courses.COMP1337.blocked && courses.COMP3121.blocked)
  assert.ok(courses.COMP3891.exclude.includes('COMP3231'))
  assert.equal(courses.ENGG2600.credit,2)
  assert.equal(courses.ENGG2600.repeatLimit,3)
  assert.equal(courses.MATH3560.credit,3)
  assert.ok(!courses.COMM1100.terms.includes('T1'))
  assert.ok(courses.COMM1100.terms.includes('T2'))
})

test('MATHC2 counts the advanced subset once and checks earlier maths combinations', () => {
  const ai = school.tracks.find(o => o.id === 'ai')
  const p = preset(school,ai)
  p.areas = ['MATHC2']
  assert.ok(resolve(school,p).progress[0].short.length)
  p.picks[p.picks.indexOf('MATH2801')] = 'MATH3161'
  p.picks[p.picks.indexOf('COMP4141')] = 'MATH3041'
  const m = resolve(school,p)
  assert.deepEqual(m.issues,[])
  assert.equal(m.progress[0].points,36)
  assert.deepEqual(m.progress[0].short,[])
  const broken = resolve(school,replace(p,p.picks.indexOf('MATH2501'),'MATH2121'))
  assert.ok(broken.issues.some(x=>x.reason.includes('MATH3161')))
})

test('3779 approval and progress exceptions remain visible during edits', () => {
  const fake = (code,index=2) => ({code,index,course:courses[code],type:'方向选修',year:2028})
  const validate = entries => data.validate({entries,track:{id:'ai'},plan:{}})
  assert.ok(validate([fake('PSYC2071'),fake('ELEC3114')]).length)
  assert.deepEqual(validate([fake('PSYC2071')]),[])
  assert.ok(validate([fake('COMM3614')]).length)
  assert.deepEqual(validate([fake('INFS2822',1),fake('COMM3614')]),[])
  assert.ok(validate([fake('COMP9301')]).length)
})

test('Cross-faculty alternatives, level minima and programme restrictions are independent', () => {
  const make = (code,index=1) => ({code,index,course:courses[code],type:'自由选修',year:2029})
  const validate = entries => data.validate({entries,track:{id:'cs'},plan:{}})
  assert.ok(courses.COMM3500.blocked)
  assert.ok(courses.COMM3030.blocked)
  assert.ok(courses.ECON2206.pre.flat().includes('MATH1241'))
  assert.deepEqual(courses.PSYC2061.pre,['PSYC1001','PSYC1011','PSYC1111'])
  assert.deepEqual(courses.FINS2622.co,['FINS2618','FINS2624'])
  assert.equal(courses.ARTS3039.min,48)
  assert.ok(courses.ARTS3039.requirement.includes('English'))
  assert.ok(validate([make('ARTS3039')]).length)
  assert.ok(validate([make('ARTS3039'),make('COMP1511',0),make('COMP2521',0)]).length)
  assert.deepEqual(validate([make('ARTS3039'),make('ARTS1030',0),make('ARTS2031',0)]),[])
  assert.ok(courses.ARTS1451.languagePath.includes('ARTS1450'))
  assert.ok(courses.ARTS1451.review)
  assert.ok(validate([make('TABL2731'),make('COMM1100',0),make('ECON1101',1)]).length)
  assert.deepEqual(validate([make('TABL2731'),make('COMM1100',0),make('ECON1101',0)]),[])
  assert.deepEqual(validate([make('TABL2731'),make('TABL2710',0)]),[])
})

test('Named disciplines keep levels together and permit explicit language alternatives', () => {
  const issues = (code, prev, concurrent = '') => {
    const entries = [prev,code+' '+concurrent].flatMap((part,index)=>
      part.trim().split(/ +/).filter(Boolean).map(k=>({code:k,index,course:courses[k],type:'自由选修',year:2029})))
    return data.validate({entries,track:{id:'cs'},plan:{}}).filter(x=>x.startsWith(code+' '))
  }
  assert.equal(Object.values(courses).filter(c=>c.disciplines).length,89)
  assert.deepEqual(issues('ARTS3217','ARTS1210 ARTS2211'),[])
  assert.deepEqual(issues('ARTS3217','ARTS1450 ARTS1451'),[])
  assert.ok(issues('ARTS3217','ARTS1210 ARTS2101').length)
  assert.ok(issues('ARTS3217','ARTS1450','ARTS1451').length)
  assert.ok(issues('ARTS3217','ARTS1450 ARTS1030').length)
  assert.ok(issues('ARTS3218','ARTS1450 ARTS1451').length)
  assert.deepEqual(issues('ARTS3218','ARTS1630 ARTS1631'),[])
  assert.deepEqual(issues('ARTS3125','MDIA2004'),[])
  assert.ok(issues('ARTS3125','COMP2521').length)
  assert.ok(issues('PHAR2011','BIOS1101 CHEM1011 MATH1141').length)
  assert.deepEqual(issues('PHAR2011','BIOS1101 CHEM1011 CHEM1021 MATH1141'),[])
})

test('3779 honours complete alternatives, numeric CR and DN cutoffs and course averages',()=>{
  const check=(target,prior,marks)=>{
    const entries=[...prior.split(' '),target].map((code,i,all)=>({code,index:i===all.length-1?2:1,course:courses[code]}))
    return data.validate({entries,track:{id:'cs'},plan:{marks}}).filter(t=>t.startsWith(target))
  }
  assert.ok(check('MATH3101','MATH2019 MATH2089',{MATH2019:74}).length)
  assert.deepEqual(check('MATH3101','MATH2019 MATH2089',{MATH2019:75}),[])
  assert.deepEqual(check('MATH3101','MATH2019 MATH2089 MATH2011 MATH2121',{MATH2019:60}),[])
  assert.ok(check('MATH3121','MATH2069 MATH2099',{MATH2069:65}).length)
  assert.deepEqual(check('MATH3101','MATH2069 MATH2099',{MATH2069:65}),[])
  assert.ok(check('MATH2111','MATH1241',{MATH1241:69}).length)
  assert.deepEqual(check('MATH2111','MATH1241',{MATH1241:70}),[])
  assert.ok(check('MATH3611','MATH2011 MATH2501',{MATH2011:65,MATH2501:74}).length)
  assert.deepEqual(check('MATH3611','MATH2011 MATH2501',{MATH2011:65,MATH2501:75}),[])
  assert.ok(check('MATH3611','MATH2011 MATH2501',{MATH2011:64,MATH2501:85}).length)
  assert.ok(check('COMP4511','COMP3511 COMP2511',{COMP3511:70,COMP2511:64}).length)
  assert.ok(check('COMP3902','COMP2511',{cseWam:79}).length)
  assert.ok(check('ANAT3411','ANAT2111',{ANAT2111:54}).length)
  assert.deepEqual(check('ANAT3411','ANAT2111 ANAT2511',{ANAT2111:54,ANAT2511:60}),[])
  assert.ok(courses.ARTS3013.blocked)
})
