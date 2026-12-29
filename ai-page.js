import {credits,entryYear,periods,formatTerm} from './engine.js'
import {icon,action,esc,link} from './ui.js?v=2027-anu'
import {aiList,difference,subjectMix} from './ai-plans.js'
import {topics} from './topics.js'
import {gradeBadge,ratingClass,ratingLabel,ratingFor} from './ratings.js'

const annual=[
  {
    title:'第一门 AI 课，Monash 早一年',
    lead:'新南两栏同课同学期，第一年都先学编程、计算机系统、数据结构与数学。Monash 在 S1 就有 AI 概念课，S2 开始学 AI 算法。ANU 先修编程、数学、统计和物理。',
    note:'新南按 T1 / T2 / T3 修 18 / 18 / 12 UOC。MATH1141 至少 65 分才能按此路径进 MATH1241。Monash 按已满足 MAT1003、MAT1830 的中学数学或同等条件模拟。ANU 假设已满足 MATH1115 的高阶数学要求。'
  },
  {
    title:'谁先上机器学习，谁先上进阶算法',
    lead:'CS 把 COMP3411 放到上半年，下半年学机器学习。AI 方向上半年选数据库，下半年同时上进阶算法和人工智能。Monash 已经排到深度学习和操作系统。ANU 在 S1 学人工智能，S2 学机器学习导论，同时做第一个科学研究项目。',
    note:'新南从 2028 年起按两个主学期预排。COMP3821 要求 MATH1081、COMP2521 各至少 70 分。Monash 的 FIT2119 要先修满 36 cp 的 FIT 课程，本例在第一年末刚好达到。'
  },
  {
    title:'从模型走向项目',
    lead:'新南两栏都包含视觉、深度学习、机器学习工程和计算机项目。Monash 用两个学期做 AI 实践，专业课覆盖生成式 AI、具身智能、强化学习和多智能体系统。ANU 上学期做计算机个人项目，下学期做科学研究项目。',
    note:'Monash 的 FIT3191、FIT3192 仍列出已停开的 FIT2004。这里先修 FIT3234，学院换课表只明确列出 BCS 和 BSE，C3002 必须另行确认。'
  },
  {
    title:'荣誉论文之外，还有多少空间',
    lead:'新南用 18 UOC 做论文，另有五门课。Monash 同时推进研究项目和高级实践项目，再搭配研究方法、高级算法、计算建模与并行计算。ANU 用一半学分做研究项目，另一半修研究方法和三门 AI 课。',
    note:'新南按本届过渡表使用 COMP4940 和 COMP4941。方向手册仍列三段论文，须复核。Monash 的 FIT4048 按未来 S1 预排，须确认实际开课，后续 FIT4049 依赖它。'
  }
]
const routeNames=matched=>['UNSW · CS + AI 选修',matched?'UNSW · AI 全选':'UNSW · AI + 工程选修','Monash · BAI + CS 主修','ANU · CS 主修 + AI 科研']
const letters=['A','B','C','D']
const time=e=>e.year+' '+e.term
const routeURL=matched=>'?compare=ai'+(matched?'&mode=matched':'')
function unit(model,p,e,render,cls=''){
  const school=model.school.id
  const title=e.code+' '+e.course.zh+' 课程详情'+ratingLabel(school,e.code)
  return `<a href="${esc(e.course.url)}" target="_blank" rel="noopener" class="route-unit ${cls} ${ratingClass(school,e.code)}" data-act="info:${p}:${e.id}" aria-label="${esc(title)}">${render(gradeBadge(school,e.code))}</a>`
}
const label=(p,title)=>`<span class="route-label r${p}"><i>${letters[p]}</i>${title}</span>`
function top(matched){
  return `<div class="wrap route-header">
    <a class="brand" href="./"><img src="./assets/mark.svg" alt="" width="34" height="34">CourseMap</a>
    <a href="./" class="route-home">${icon('arrow-left',15)}四校选课</a>
    <div class="tools">${action('csv',icon('file-spreadsheet',16)+'CSV','textbtn','导出四条路线的 CSV')}
      ${action('print',icon('printer',16)+'打印 / PDF','btn white')}
      <a class="btn primary" href="${routeURL(matched)}&amp;edit=1">${icon('square-pen',15)}模拟换课</a></div>
  </div>`
}
const printHead=(index,matched)=>`<div class="route-print-head"><b>CourseMap &nbsp; / &nbsp; 2027</b><span>UNSW × Monash × ANU &nbsp; · &nbsp; ${matched?'新南两栏选满 AI':'新南 AI 搭配工程课'}</span><b>0${index} / 07</b></div>`
function heading(index,kicker,title,lead,matched) {
  return printHead(index,matched)+`<div class="route-intro"><div class="eyeline">${kicker}</div><h2>${title}</h2><p>${lead}</p></div>`
}
const switches=matched=>`<div class="route-switch">
  <span>新南 AI 方向的选修</span>
  <div class="toggle">${['搭配工程课','同样选满 AI'].map((t,i)=>`<a href="${routeURL(!!i)}" ${!!i===matched?'aria-current="page" class="on"':''}>${t}</a>`).join('')}</div>
</div>`
function intro(models,matched,delta){
  const nCommon=delta.filter(d=>d.other).length
  const names=routeNames(matched)
  const count=models.map(m=>m.entries.filter(e=>aiList.includes(e.code)).length)
  const cards=[
    '10 门计算与高阶选修全部选 AI，再用一个自由选修位学计算机视觉。保留数据库、操作系统和数学。',
    matched?'用 COMP3411 和三门指定选修满足方向要求，再把其余七门放进计算、高阶和自由选修。':'用网络、大数据和数据服务补工程能力。三门指定选修为机器学习、视觉和知识表示。',
    '大一开始学 AI。CS 主修共享两门课，另修六门。采用校内项目制，无需假设已获 IBL 录取。',
    '进阶理学荣誉学士，主修计算机科学。大二起尝试用 AI 解决科学问题，大四连续两个学期做同一项研究。'
  ]
  const details=matched?
    '两栏覆盖同一份 AI 清单。课表仍有 5 门时间不同，学分归类也会随方向变化。':
    '这三门差异全来自选修。AI 方向同样选满后，两栏 31 门课的代码可以完全一致。'
  return `<section class="route-sheet route-intro-sheet" id="summary">
    ${printHead(1,matched)}
    <div class="route-title"><div><div class="eyeline">2027 年初入学 &nbsp; / &nbsp; 四年制荣誉学士</div><h1>AI 与计算机科学 · 四条选课路线</h1></div>${switches(matched)}</div>
    <p class="route-caption screen-hint">字母表示课程对 AI 科研的适配度，金边标出需获批的 AI 研究选题。未标字母的课程尚未评分。<a href="./ratings.html">查看四校评分表与标准 →</a></p>
    <div class="route-grid route-profiles">${models.map((m,p)=>`<article class="r${p}">
      ${label(p,names[p])}<h3>${p===3?'24 units 荣誉研究项目':p===2?'BAI Adv + 48 cp 主修':count[p]+' 门 AI 课 · '+count[p]*6+' UOC'}</h3>
      <p>${cards[p]}</p><div class="route-foot">${m.school.code} &nbsp; / &nbsp; ${['COMPCH','COMPIH','CPSC-MAJ','CSCI-MAJ'][p]}<b>${m.total} ${m.school.unit}</b></div>
    </article>`).join('')}</div>
    <div class="route-compare">
      <div class="route-overlap"><div><h2>新南两栏有 ${nCommon} / ${delta.length} 门课相同</h2><p>${details}</p></div>
      <div class="route-blocks" aria-hidden="true">${delta.slice().sort((a,b)=>Number(!!b.other)-Number(!!a.other)).map(d=>`<i class="${d.other?'shared':''}"></i>`).join('')}</div></div>
      ${differenceTable(models,matched,delta)}
    </div>
    <p class="route-caption">按课程代码对照，论文 A、B 分计两门。新南的 AI 清单含 COMP3411 和 10 门指定选修，AI 方向要求 COMP3411 加 18 UOC 指定选修。三校学分不直接换算。</p>
    <p class="route-alert">满选方案中的机器人和应用 AI 要求 WAM ≥ 70。Monash 有两门必修的先修替代待确认。ANU 须分考核期维持成绩并取得导师书面同意。<a href="#rules">核对条件与备选课 →</a></p>
    <div class="route-print-only route-print-callout">每门默认 6 学分，例外单列。点击课程可打开 2027 Handbook。2028 年起的开课及先修替代须复核。<a href="https://vchangv520-lgtm.github.io/coursemap-au/?compare=ai${matched?'&amp;mode=matched':''}">打开交互版 →</a></div>
  </section>`
}

function differenceTable(models,matched,delta) {
  const unique=delta.filter(d=>!d.other)
  const onlyRight=difference(models[1],models[0]).filter(d=>!d.other)
  const moved=delta.filter(d=>d.kind==='moved')
  const buckets=delta.filter(d=>d.kind==='credit')
  const diffs=matched?moved:unique
  const table=`<div class="route-pairs">
    <div class="pair pair-head"><span>${matched?'课程':'学期'}</span><span>A · CS 方向</span><span>B · AI 方向</span></div>
    ${diffs.map(({e,other},i)=>{
      const right=other||onlyRight[i].e
      return `<div class="pair"><b>${matched?e.code:time(e)}</b>${[e,right].map((item,p)=>unit(models[p],p,item,grade=>(matched?time(item)+' ·':'<strong>'+item.code+'</strong>')+' '+grade+' '+esc(item.course.zh))).join('')}</div>`
    }).join('')}
  </div>`
  const fullTable=`<details class="route-differences"><summary>查看全部时间与计分差异</summary>
    <div class="route-pairs"><div class="pair pair-head"><span>课程</span><span>A · CS 方向</span><span>B · AI 方向</span></div>
    ${[...moved,...buckets].map(({e,other})=>`<div class="pair"><b>${e.code}</b>${[e,other].map((item,p)=>unit(models[p],p,item,grade=>time(item)+' · '+esc(item.type)+' '+grade)).join('')}</div>`).join('')}</div>
    </details>`
  return table+fullTable
}

function yearCard(m,p,yy,delta,matched){
  const names=routeNames(matched)
  const list=m.entries.filter(e=>e.year===yy)
  const aiTopic=e=>p===3?ratingFor('anu',e.code)?.field==='人工智能':p===2?topics[0].has(e.code):aiList.includes(e.code)
  const summary=p===3?'研究与论文 <b>'+credits(list.filter(e=>ratingFor('anu',e.code)?.field==='研究'))+' '+m.school.unit+'</b>':
    p===2?'计入 CS 主修 <b>'+list.filter(e=>m.progress[0].used.includes(e)).length+' 门</b>':
      'AI 清单 <b>'+list.filter(aiTopic).length+' 门</b>'
  return `<article class="route-card r${p}"><div class="route-card-head">${label(p,names[p])}<small>${credits(list)} ${m.school.unit}</small></div>
    ${periods(list).map(term=>`<div class="route-term"><h4>${formatTerm(term[0].term)}<small>${credits(term)} ${m.school.unit}</small></h4>
      ${term.map(e=>{
        const d=delta?.find(v=>v.e===e)
        const major=p===2&&m.progress[0].used.includes(e)
        const shared=major&&!e.type.startsWith('主修')
        let flag=''
        if(d?.kind==='only')flag='本栏独有'
        if(d?.kind==='moved')flag='另栏 '+time(d.other)
        if(d?.kind==='credit')flag='计分不同'
        const badge=flag?`<em class="${d.kind}">${flag}</em>`:shared?'<em class="sharing">主修共享</em>':''
        const info=grade=>`<div class="route-code"><strong>${e.code}</strong>${grade}<small>${e.type}${e.course.credit!==6?' · '+e.course.credit+' '+m.school.unit:''}</small>${badge}</div>
          <div class="route-course-name">${aiTopic(e)?'<span class="ai-symbol">AI</span>':''}${esc(e.course.zh)}</div>${icon('info',16)}`
        return unit(m,p,e,info,'route-subject'+(d?.kind==='only'?' route-only':''))
      }).join('')}</div>`).join('')}
    <div class="route-card-end">${summary}<span>${list.length} ${p===3&&yy===entryYear+3?'条修读记录':'门课'}</span></div>
    </article>`
}

function yearSheet(models,matched,y,deltas){
  const yy=entryYear+y
  const {title,lead,note}=annual[y]
  return `<section class="route-sheet year-sheet" id="year-${y+1}">
    ${heading(y+2,'Year '+(y+1)+' &nbsp; / &nbsp; '+yy,title,lead,matched)}
    <div class="route-grid">${models.map((m,p)=>yearCard(m,p,yy,deltas[p],matched)).join('')}</div>
    <div class="route-limit">${icon('circle-alert',16)}<p>${note}</p></div>
    <p class="route-caption">每门默认为 6 学分，例外单列。新南前两栏互相对照，「本栏独有」仅指本次选课。AI 标记在新南按方向清单，在 Monash 和 ANU 按课程主题。<a href="./ratings.html">字母为 AI 科研适配评级</a>，金边课须确认研究选题。</p>
  </section>`
}

function mixSheet(models,matched){
  const names=routeNames(matched)
  const table=subjectMix(models)
  const scale=Math.max(...table.flatMap(row=>row.columns.map(credits)))
  const lines=table.map(({title,columns})=>{
    const metrics=columns.map((items,p)=>{
      const amount=credits(items)
      return `<div class="mix-value r${p}"><i><span style="width:${100*amount/scale}%"></span></i><b>${amount}</b></div>`
    })
    return `<details class="mix-row">
      <summary class="mix-columns"><span>${icon('chevron-right',14)}${title}</span>${metrics.join('')}</summary>
      <div class="mix-list">${columns.map((items,p)=>`<div class="r${p}">${label(p,names[p])}${items.map(e=>unit(models[p],p,e,grade=>`<b>${e.code}</b>${grade} ${esc(e.course.zh)} <small>Y${e.year-entryYear+1} ${e.term}</small>`)).join('')}</div>`).join('')}</div>
    </details>`
  })
  return `<section class="route-sheet mix-sheet" id="mix">
    ${heading(6,'四年合计 &nbsp; / &nbsp; 课程分布','四条路线分别把学分用在了哪里','按主要内容归类，学分只计一次。A、B 栏为 UOC，C 栏为 cp，D 栏为 units。<span class="screen-hint">点开任意一行可逐门核对。</span>',matched)}
    <div class="mix-box">
      <div class="mix-columns mix-head"><b>学习内容</b>${names.map((name,p)=>label(p,name)).join('')}</div>
      ${lines.join('')}
      <div class="mix-columns mix-total"><b>合计</b>${models.map(m=>`<b>${m.total} ${m.school.unit}</b>`).join('')}</div>
    </div>
    <div class="route-guards">
      <h3>同样读四年，训练重点有什么不同</h3>
      <p><b>AI 专题</b> &nbsp; 新南两栏都有视觉、自然语言处理和高级机器学习。Monash 单列生成式 AI、具身 AI、优化与强化学习、多智能体与分布式 AI。ANU 大四选统计机器学习、自然语言处理和人工智能高级专题。</p>
      <p><b>计算机基础</b> &nbsp; 新南两栏都有软件工程、软件架构、数据库和操作系统。Monash 的 CS 主修补入编程范式、计算理论和并行计算，另用最后一个自由选修位学高级算法。</p>
      <p><b>项目和研究</b> &nbsp; Monash 从项目管理一路做到两组连续项目。新南在大三做计算机项目，大四论文占 18 UOC。Monash 的 18 cp 研究中，项目占 12 cp，研究方法占 6 cp。ANU 的 COMP4550 是一个连续项目，每学期 12 units，共 24 units。</p>
    </div>
    <p class="route-caption">这是课表内容的人工分类。Monash 两门 AI 实践计入项目，新南机器学习工程和应用 AI 计入 AI。ANU 沿用评分表的学科分类。许多课程也含实践，不能据此推算总实践时数、学习难度或转学分。</p>
  </section>`
}

function rulesSheet(models,matched){
  const [cs,ai,mon,anu]=models
  const names=routeNames(matched)
  const structure=[
    ['共同核心 66','计算选修 30','高阶选修 30','自由选修 36 + 通识 12','荣誉论文 18'],
    ['共同核心 66','COMP3411 必修 6 + 指定选修 18','计算选修 24 + 高阶选修 12','自由选修 36 + 通识 12','荣誉论文 18'],
    ['基础 36','专业必修 54 + 专业选修 6','实践 30','自由选修 48（含主修）','研究 18'],
    ['前三年 144，含 CS 主修 48','荣誉年 48，分为以下三项','研究方法 6','连续研究项目 12 + 12','4000 级 COMP 非项目选修 18']
  ]
  const notes=[
    '60 UOC 选修中，至少 30 UOC 是对本科生开放的 COMP4、6、9 系列课程。本例 60 UOC 全部选 AI，另以自由选修补 COMP9517。想转向系统或软件，可逐门换回。',
    '必须修 COMP3411，另从指定清单选 18 UOC。本例选 COMP9417、COMP9517、COMP4418。方向、计算和高阶选修合计至少 30 UOC 须为允许本科生修的 COMP4、6、9 系列。',
    '主修 48 cp 中，MAT1003 和 FIT2115 共享 12 cp。自由选修的 48 cp 分给六门新增主修课 36、FIT2119 职业实践 6、FIT3155 高级算法 6。共享学分只计一次。',
    'SCNC2021 和 SCNC3021 分别拟用 AI 研究两个不同的科学问题。两门课、COMP3740 和 COMP4550 都要先确认选题和导师。COMP4550 连续注册两次，只做一个项目。'
  ]
  const sources=[
    [link(cs.school.url,'新南 3779'),link(cs.track.url,'CS 方向'),link(cs.school.sources.find(s=>s.url.includes('compch-2027')).url,'CS 过渡表')],
    [link(ai.track.url,'AI 方向'),link(ai.school.sources.find(s=>s.url.includes('compih-2027')).url,'AI 过渡表'),link(ai.school.courses.COMP4940.url,'论文门槛')],
    [link(mon.school.url,'C3002'),link(mon.track.url,'CS 主修'),link(mon.school.sources[0].url,'共享规则'),link(mon.school.sources.find(s=>s.url.includes('re-enrolment')).url,'换课表')],
    [link(anu.school.url,'ASCAD'),link(anu.track.url,'CS 主修'),link(anu.school.sources.find(s=>s.url.endsWith('/COMP-HSPC')).url,'CS 荣誉年')]
  ]
  return `<section class="route-sheet rules-sheet" id="rules">
    ${heading(7,'2027 Handbook &nbsp; / &nbsp; 学位要求','同一门课，可以满足不同要求','每栏每年均为 48 学分，四年合计 192。新南两栏共同核心、通识、自由选修和论文的额度相同，差别集中在其余 60 UOC。',matched)}
    <div class="route-grid route-rules">${models.map((m,p)=>`<article class="r${p}">${label(p,names[p])}<ul>${structure[p].map(t=>`<li>${t}</li>`).join('')}</ul>
      <p>${notes[p]}</p><div class="route-sources">${sources[p].join('')}</div></article>`).join('')}</div>
    <div class="route-guards">
      <h3>选课前还要确认什么</h3>
      <p><b>新南成绩</b> &nbsp; 3779 要求维持 WAM ≥ 65。COMP3431、COMP9491 另要求 WAM ≥ 70。COMP9491 还需先修 COMP3411 和指定四门中的两门，本例在大三结束前完成 COMP9417、COMP9517、COMP9444。</p>
      <p><b>新南论文</b> &nbsp; 启动前须修满 120 UOC、66 UOC 共同核心和至少 30 UOC 三级以上计算选修。两栏大三末均达 144 UOC。AI 栏按计算与高阶选修合并核对，具体归类以学院为准。</p>
      <p><b>新南开课</b> &nbsp; COMP9491 未列 2027 开课期，COMP9727 可能不定期开设。可分别考虑 COMP9321、COMP9313，前置数据库已排入。机器人课未达门槛可考虑 COMP3331。备选也须看届时课表。</p>
      <p><b>Monash 进阶</b> &nbsp; 平均成绩须保持至少 70%。需确认 FIT3191、FIT3192 的 FIT2004 替代、FIT4048 的 S1 开课及主修登记。项目管理按手册使用 FIT2120，先修 FIT2119。</p>
      <p><b>ANU 进阶</b> &nbsp; 每个考核期（夏季、S1、秋季为一期，冬季、S2、春季为另一期）规定课程的加权均分须达 70%。修满 144 units 后，相关学科最高分的 36 units（不含 1000 级）加权均分须达 70%，并获导师书面同意。</p>
    </div>
    <p class="route-caption">2027 入学模拟。2028 至 2030 的学期和课程顺序用于规划，实际开课、名额、等效先修与毕业资格须由学校确认。可点击各栏来源与课程链接核对。</p>
  </section>`
}

export function routePage(models,matched){
  const delta=[difference(models[0],models[1]),difference(models[1],models[0])]
  const anchors=['summary','year-1','year-2','year-3','year-4','mix','rules']
  const names=['差异','Year 1','Year 2','Year 3','Year 4','分布','规则']
  const jump=`<div class="route-jump">${anchors.map((id,i)=>`<a href="#${id}">${names[i]}</a>`).join('')}<small>2027 — 2030</small></div>`
  return {
    header:top(matched),
    content:jump+intro(models,matched,delta[0])+annual.map((_,i)=>yearSheet(models,matched,i,delta)).join('')+mixSheet(models,matched)+rulesSheet(models,matched)+
      `<footer><a href="./">返回四校选课</a><a href="#summary">回到差异总览 ↑</a><a href="${routeURL(matched)}&amp;edit=1">在独立副本中换课 →</a></footer>`
  }
}
