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
