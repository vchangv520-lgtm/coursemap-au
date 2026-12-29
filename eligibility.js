// Optional scenario inputs. Unspecified marks model a successful pathway.
// Only explicit grade-sensitive enrolment checks are represented here.
export const fields = {
  anu:[
    ['periodWam','最低半学年 WAM','每半学年须在学位指定课程中保持至少 70%。填写各期中最低的 WAM。'],
    ['cognateWam','相关课程最高 36 units 的 WAM','荣誉年要求非一级的相关课程最高 36 units 加权平均分至少 70%。'],
    ['MATH1115','MATH1115','修 MATH1116 需至少 60 分。'],
    ['MATH1116','MATH1116','修 MATH2320 或 MATH2322 需至少 60 分。'],
    ...['MATH2320','MATH3511','MATH2305'].map(code=>[code,code,'用于 MATH3512 的先修路径时需至少 60 分。']),
    ...['MATH1013','MATH1014'].map(code=>[code,code,'用于数学证明课或特殊同修条件。'])
  ],
  monash:[
    ['wam','平均成绩','荣誉路径须保持至少 70%'],
    ['methods','VCE Mathematical Methods 3/4','未修填 0。MAT1830 等科目采用 25 分门槛，须结合 Specialist 路径。',50],
    ['specialist','VCE Specialist Mathematics 3/4','未修填 0。ENG1005 和 MTH1030 允许部分大学课程替代。',50],
    ['chemistry','VCE Chemistry 3/4','未修填 0。CHM1051、CHM1052 的高中化学路径须达 37 分。',50],
    ['physics','VCE Physics 3/4','未修填 0。首年物理可按科目要求模拟数学等替代路径。',50],
    ['atar','ATAR','对 CHM1051、CHM1052 采用 ATAR 路径时须达 90。等效资格留空。']
  ],
  unsw:[
    ['wam','WAM','学位与论文至少 65，部分方向选修至少 70'],
    ['cseWam','计算机学科 WAM','COMP3901 和 COMP3902 要求相关学科平均分至少 80'],
    ['math2Average','二级数学平均分','MATH3611、3701、3711 要求至少 70。留空时可按完整的先修分数估算。'],
    ['MATH1141','MATH1141','MATH1241 要求至少 65 分'],
    ['MATH1081','MATH1081','COMP3821 要求至少 70 分'],
    ['COMP2521','COMP2521','COMP3821 和 COMP6131 要求至少 70 分'],
    ['COMP3231','COMP3231','COMP9242 要求至少 75 分'],
    ['COMP3891','COMP3891','COMP9242 的另一条先修路径要求至少 75 分'],
    ['COMP6441','COMP6441','COMP6447 普通路径至少 75 分'],
    ['COMP6841','COMP6841','COMP6447 进阶路径至少 65 分']
  ],
  melb:[
    ['wam','WAM','研究项目等课程可能要求最低加权平均分'],
    ['programming','编程能力测试','COMP10002 未先修 COMP10001 或 COMP10003 时，须申报至少 75 分的替代测试成绩'],
    ['MAST20006','MAST20006','用于 MAST30020 时须达 70 分'],
    ['methods','VCE Mathematical Methods 3/4','0–50 原始分，微积分一通常要求 25 分。其他等效资格留空。',50],
    ['chemistry','VCE Chemistry 3/4','0–50 原始分。未修读填 0，29 分或以上不能修 CHEM10007。',50],
    ['physics','VCE Physics 3/4','0–50 原始分。未修读填 0，25 分或以上不能修 PHYC10009。',50],
    ['specialist','VCE Specialist Mathematics 3/4','0–50 原始分。未修读可填 0，其他等效资格请留空。',50],
    ['latin','VCE Latin','未修填 0。已修须核对入门课限制，进阶路径通常需 25 分。',50],
    ['ancientGreek','VCE Ancient Greek','未修填 0。具有其他等效资格请留空。',50],
    ['MAST10005','MAST10005','进阶微积分二的衔接路径参考 80 分'],
    ['MAST10006','MAST10006','MAST20004 至少 60 分，部分进阶数学至少 75 分'],
    ['MAST10021','MAST10021','用于 MAST20004 须达 60 分'],
    ['PHYC10009','PHYC10009','用于 PHYC10004 须达 H2A（75 分）'],
    ['MAST10007','MAST10007','部分二级进阶数学要求标准课至少 75 分']
  ]
}

export function checkMarks({id,marks={}},entries) {
  const issues=[]
  const low=(field,threshold)=>Number.isFinite(marks[field]) && marks[field]<threshold
  const find=code=>entries.find(e=>e.code===code)
  const warn=(code,field,reason)=>{
    const item=find(code)
    if(!code || item)issues.push({id:item?.id??-1,key:'marks/'+field+'/'+code,reason,code,marks:true})
  }
  if(id==='anu'){
    if(low('periodWam',70))warn('','periodWam','ASCAD 各半学年指定课程的 WAM 须达到 70%。')
    if(low('cognateWam',70))warn('','cognateWam','进入 CS 荣誉年要求相关非一级课程最高 36 units 的 WAM 至少 70%。')
    if(find('MATH1115')&&low('MATH1115',60))warn('MATH1116','MATH1115','MATH1115 需至少 60 分。')
    if(find('MATH1116')&&low('MATH1116',60))for(const code of ['MATH2320','MATH2322'])warn(code,'MATH1116','MATH1116 需至少 60 分。其他路径请另行核实。')
  }
  if(id==='monash' && low('wam',70))warn('','wam','C3002 荣誉路径须维持至少 70% 的平均成绩。')
  if(id==='unsw') {
    if(low('wam',65))warn('','wam','3779 继续修读须维持 WAM 至少 65。')
    // Keep one actionable, course-specific warning when the handbook and
    // the built-in plan both carry the same minimum WAM.
    const baseWam={COMP4940:65,COMP3431:70,COMP9491:70}
    for(const {code,course} of entries){
      const min=course?.wam??baseWam[code]
      if(min && low('wam',min))warn(code,'wam','WAM 需至少 '+min+' 分')
    }
    for(const [code,key,min] of [
      ['MATH1241','MATH1141',65],['COMP3821','MATH1081',70],['COMP3821','COMP2521',70],
      ['COMP6131','COMP2521',70],['COMP9242','COMP3231',75],['COMP9242','COMP3891',75],
      ['COMP6447','COMP6441',75],['COMP6447','COMP6841',65]
    ]) {
      const prior=other=>find(other)?.index<find(code)?.index
      if(code==='COMP6131'&&prior('COMP6771'))continue
      if(code==='COMP9242'&&['COMP3231','COMP3891'].some(c=>prior(c)&&!low(c,75)))continue
      if(low(key,min) && (key==='wam'||find(key)))warn(code,key,key.toUpperCase()+' 需至少 '+min+' 分')
    }
  }
  if(id==='melb') {
    const algo=find('COMP10002')
    if(algo&& !['COMP10001','COMP10003'].some(c=>find(c)?.index<algo.index) && !(marks.programming>=75)){
      warn('COMP10002','programming','需提前完成 COMP10001 或 COMP10003，或在成绩假设中填入达到 75 分的编程能力测试成绩。')
    }
    if(marks.chemistry>=29)warn('CHEM10007','chemistry','已达到 VCE 化学 29 分，不能以 CHEM10007 计分。')
    if(marks.physics>=25)warn('PHYC10009','physics','已达到 VCE 物理 25 分，不能以 PHYC10009 计分。')
    const bridge=find('MAST10005')
    if(marks.specialist>29 && bridge)warn('MAST10005','specialist','Specialist 超过 29 分，可直接修标准数学，请更换微积分一或向学校核实资格。')
    if(low('specialist',29) && !bridge) {
      for(const code of ['MAST10006','MAST10007'])warn(code,'specialist','当前数学起点需先修 MAST10005。')
    }
    if(low('specialist',36)) {
      for(const code of ['MAST10021','MAST10022']) {
        const advanced=code==='MAST10021'?['MAST10007','MAST10022']:['MAST10006','MAST10021']
        const prior=c=>find(c)&&find(code)&&find(c).index<find(code).index
        const alternate=(prior(advanced[0])&&!low(advanced[0],75))||prior(advanced[1])||
          (prior('MAST10005')&&!low('MAST10005',80))
        if(!alternate)warn(code,'specialist','进阶数学需 Specialist 至少 36 分或符合大学数学替代路径。')
      }
    }
    for(const code of ['MAST20032','MAST20033']){
      for(const key of ['MAST10006','MAST10007']){
        if(find(key)&&low(key,75))warn(code,key,'按标准数学路径，'+key+' 需至少 75 分。')
      }
    }
  }
  return issues
}
