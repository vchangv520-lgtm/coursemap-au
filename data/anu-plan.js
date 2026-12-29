// Keep the editable route, comparison and ratings on the same allocation.
// Each pair is an enrolment, with the credit bucket used in the planner.
import subjects from './anu-courses.js'

const root='https://programsandcourses.anu.edu.au/2027/'
export const links=[
  ['ASCAD 学位规则',root+'program/ASCAD'],
  ['计算机科学主修',root+'major/CSCI-MAJ'],
  ['计算机科学荣誉年',root+'specialisation/COMP-HSPC'],
  ['科学研究项目',root+'course/SCNC2021'],
  ['计算机个人项目',root+'course/COMP3740'],
  ['研究论文与许可',root+'course/COMP4550']
]
export const semesters=[
  [['COMP1100','编程基础'],['MATH1115','数学基础'],['STAT1008','自由选修'],['PHYS1101','理科选修']],
  [['COMP1110','编程基础'],['COMP1600','自由选修'],['MATH1116','数学基础'],['STAT2001','自由选修']],
  [['COMP2100','主修核心'],['COMP2620','主修选修'],['COMP3620','主修高阶'],['MATH2320','理科选修']],
  [['COMP2120','主修选修'],['COMP3670','主修高阶'],['COMP3600','主修高阶'],['SCNC2021','理科选修']],
  [['MATH3029','理科选修'],['COMP3740','主修高阶'],['COMP2300','主修选修'],['STAT2008','自由选修']],
  [['COMP2310','自由选修'],['SCNC3021','理科选修'],['MATH3512','理科选修'],['STAT3016','自由选修']],
  [['COMP4450','研究方法'],['COMP4550','荣誉论文'],['COMP4670','高阶选修']],
  [['COMP4550','荣誉论文'],['COMP4650','高阶选修'],['COMP4620','高阶选修']]
]
export const records=Object.fromEntries(subjects.map(c=>[c.code,{
  ...c,url:root+'course/'+c.code,source:'ANU 2027 · 学习成果与参考考核'
}]))
// COMP4550 is one research project, with two consecutive 12-unit enrolments.
// The transcript-style summary aggregates it once. Slot-level sums use 12 each.
const byCode=new Map()
semesters.forEach((term,i)=>term.forEach(([code,type])=>{
  const c=records[code]
  if(byCode.has(code)){
    const aggregate=byCode.get(code)
    aggregate.credit+=c.credit
    aggregate.term=[aggregate.term,1+i%2]
  }else byCode.set(code,{...c,year:1+Math.floor(i/2),term:1+i%2,type})
}))
export const anuReference={
  id:'anu',short:'ANU',unit:'units',total:192,years:4,
  name:'Bachelor of Science (Advanced) (Honours) · Computer Science',
  track:'进阶理学荣誉学士 · 计算机科学主修 · AI 科研',links,
  plan:'2027 年初入学，主修计算机科学，AI 科研为建议选课方向。前三年 144 units，含 48 units 主修。用高等数学、分析和概率论修满 24 units 荣誉路径课，跨学科标签可与其他要求重叠。第四年研究方法 6、研究论文 24、高阶计算机课 18 units。合班课按本科代码计分。',
  risk:'按满足 MATH1115 背景要求规划。每半学年指定课程 WAM 须达 70%。入读荣誉年还需完成 144 units，相关非一级课程最高 36 units 的 WAM 至少 70%，并获导师书面同意。SCNC 两门按各 6 units 的不同科学应用课题估分，COMP3740 按 AI 个人项目估分，均须获批。COMP4550 是连续两学期的同一篇论文。后续开课待复核。',
  courses:[...byCode.values()]
}
export const anuAdditional=Object.values(records).filter(c=>!byCode.has(c.code))
