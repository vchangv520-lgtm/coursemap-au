import test from 'node:test'
import assert from 'node:assert/strict'
import monash from '../data/monash-catalog.js'

const {courses,validate}=monash
function check(target,prior='',marks={},same=''){
  const term=(row,index)=>row.split(' ').filter(Boolean).map(code=>({code,year:2028,index,course:courses[code]}))
  const entries=[...term(prior,1),...term(same+' '+target,2)]
  return validate({entries,plan:{marks}}).filter(issue=>issue.startsWith(target+' '))
}

test('C3002 recognises both level-one routes and does not count the current teaching period',()=>{
  assert.ok(check('ATS2170','ATS1059 FIT1045').length)
  assert.deepEqual(check('ATS2170','ATS1059 ATS1076'),[])
  assert.ok(check('ATS2170','ATS1059',{},'ATS1076').length)
  assert.deepEqual(check('ATS2170','FIT1033 FIT1045 FIT1047 FIT1049 FIT1050 FIT1056 FIT1057 FIT1059'),[])
  assert.ok(check('ATS2170','FIT1033 FIT1045 FIT1047 FIT1049 FIT1050 FIT1056 FIT1057 FIT2111').length)
  assert.ok(check('ATS2200','ATS1059 ATS1056').length)
  assert.deepEqual(check('ATS2200','ATS1059 ATS1076'),[])
})

test('Department, concurrent credit, exclusion of the target and alternate unit bundles',()=>{
  assert.ok(check('MKB3804','MKB2703 MKB2704 FIT2111').length)
  assert.deepEqual(check('MKB3804','MKB2703 MKB2704 MKB2705'),[])
  assert.ok(check('CHM3980','CHM3180 CHM3911').length)
  assert.deepEqual(check('CHM3980','CHM3180 CHM3911',{},'CHM3922'),[])
  assert.ok(check('BCH2011','BIO1011').length)
  assert.deepEqual(check('BCH2011','BIO1011 BIO1022'),[])
  assert.deepEqual(check('BCH2011','CHM1011 CHM1022'),[])
})

test('Science research distinguishes a 70 average and the right 24 cp',()=>{
  const row='BIO2010 BIO2011 BIO2040 BIO2181'
  const marks={BIO2010:65,BIO2011:75,BIO2040:70,BIO2181:70}
  assert.ok(check('BIO3990','BIO2010 BIO2011 BIO2040 FIT2111',marks).length)
  assert.deepEqual(check('BIO3990',row,marks),[])
  assert.ok(check('BIO3990',row,{...marks,BIO2010:64}).length)
  assert.deepEqual(check('BIO3990',row+' BIO2231',{...marks,BIO2010:64,BIO2231:80}),[])
})

test('C3002 checks high school alternatives, prior units and typed programme exclusions',()=>{
  assert.ok(check('CHM1051','',{chemistry:36,atar:89.95}).length)
  assert.deepEqual(check('CHM1051','',{chemistry:32,atar:90}),[])
  assert.deepEqual(check('CHM1052','CHM1011',{chemistry:0,atar:0,CHM1011:80}),[])
  assert.ok(check('CHM1052','CHM1011',{chemistry:0,atar:0,CHM1011:79}).length)
  assert.ok(check('MTH1010','',{methods:25}).length)
  assert.deepEqual(check('MTH1010','',{methods:24}),[])
  assert.deepEqual(check('MTH1020','MTH1010',{methods:0}),[])
  assert.ok(check('MTH1020','',{methods:24}).length)
  assert.ok(check('MAT1841','',{methods:20,specialist:24}).length)
  assert.deepEqual(check('MAT1841','',{methods:20,specialist:25}),[])
  assert.ok(check('PHS1002','PHS1001',{physics:0,methods:0}).length)
  assert.deepEqual(check('PHS1002','PHS1001',{physics:0,methods:25}),[])
  assert.ok(check('MTH2051','MAT1830 MAT1841').length)
  assert.deepEqual(check('MTH2051','MAT1830 MAT1841',{},'SCI1022'),[])
  assert.deepEqual(check('MTH2051','ETC2440'),[])
  for(const code of ['MTH4110','ENG4701','PSY4210'])assert.ok(courses[code].blocked)
})

test('Monash separates ordered sequences, mutually exclusive groups and same-year chemistry',()=>{
  assert.ok(check('ASP1010','ASP2011').length)
  assert.ok(check('MTH1010','MTH1020').length)
  assert.ok(check('MTH1020','MTH1030').length)
  assert.ok(check('SCI1020','MTH1030').length)
  assert.deepEqual(check('MTH1020','MTH1010',{methods:5}),[])
  assert.deepEqual(check('MTH1030','MTH1010 MTH1020',{specialist:5}),[])
  // The joint prohibition refers to legacy units outside the current index.
  assert.deepEqual(courses.PHS3102.exGroups,[['AND',['PHS3031','PHS3042']]])
  assert.ok(!courses.PHS3102.exclude?.includes('PHS3031'))
  assert.ok(courses.ATS2001.exclude.includes('ATS1001'))
  assert.ok(check('MTH3130','MTH2025').length)
  assert.deepEqual(check('MTH3130','MTH2025 MTH2140'),[])
  assert.ok(courses.CHM2990.co.includes('CHM2911'))
  const entries=[{code:'CHM2990',index:1,year:2029,term:'S1'},{code:'CHM2922',index:2,year:2029,term:'S2'}]
  for(const item of entries)item.course=courses[item.code]
  const issue=()=>validate({entries,plan:{}}).some(i=>i.startsWith('CHM2990')&&i.includes('同一学年'))
  assert.equal(issue(),false)
  entries[1].year=2030
  assert.equal(issue(),true)
})

test('Mathematics distinctions use individual results and complete alternative pathways',()=>{
  assert.ok(check('MTH3000','MTH3130 MTH3140',{MTH3130:80,MTH3140:97}).length)
  assert.deepEqual(check('MTH3000','MTH3130 MTH3140',{MTH3130:81,MTH3140:81}),[])
  assert.ok(check('PHS2350','PHS1022',{PHS1022:79}).length)
  assert.deepEqual(check('PHS2350','PHS1022',{PHS1022:80}),[])
  assert.deepEqual(check('BIO3052','BIO2231 BIO2242'),[])
  assert.ok(check('BIO3052','BIO2231 BIO1011').length)
  assert.ok(check('NUT3004','NUT2001 NUT2002 NUT2104').length)
  assert.deepEqual(check('NUT3004','NUT1011 BCH2022 PHY2042'),[])
})

test('Monash same-term-only rules, earlier maths marks and full-calendar-year credit',()=>{
  assert.ok(check('ATS1347','',{},'ATS2800').some(x=>x.includes('同一学期')))
  assert.ok(!check('ATS1347','ATS2800').some(x=>x.includes('同一学期')))
  assert.ok(check('MTH3115','MTH2010 MTH2021 MTH2140',{MTH2010:69,MTH2021:65,MTH2140:83}).length)
  assert.deepEqual(check('MTH3115','MTH2010 MTH2021 MTH2140',{MTH2010:70,MTH2021:65,MTH2140:70}),[])
  assert.deepEqual(check('ENG1014','ENG1090',{specialist:0}),[])
  assert.ok(check('ENG1014','',{specialist:29}).length)
  assert.ok(courses.ATS2921.notOffered2027)
  const rows=['CHM3980','CHM3180','CHM3911','CHM3922'].map((code,i)=>({code,index:i,year:2029,course:courses[code]}))
  const bad=()=>validate({entries:rows,plan:{}}).some(s=>s.startsWith('CHM3980'))
  assert.equal(bad(),false)
  rows[3].year=2030
  assert.equal(bad(),true)
})
