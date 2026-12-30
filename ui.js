import {general,gradeBadge,ratingClass,ratingLabel} from './ratings.js'
import {entryYear, credits, formatTerm, periods, isChoice} from './engine.js'

export const meta = {
  anu: {name:'ANU', cn:'澳大利亚国立大学', degree:'进阶理学荣誉学士', tag:'BSc Advanced', label:'主修方向', guide:'计算机科学主修，按 AI 科研目标搭配数学、统计、独立课题和计算机科学荣誉年。可在课表中换选收录的相关课程。'},
  monash: {name:'Monash', cn:'蒙纳士大学', degree:'人工智能高级荣誉学士', tag:'BAI Advanced', label:'修读方案', guide:'人工智能算法与模型为固定方向。实践项目、获批的 IBL 实习和选修主修会改变课程安排。'},
  unsw: {name:'UNSW', cn:'新南威尔士大学', degree:'高级计算机科学荣誉学士', tag:'Advanced CS', label:'专业方向', guide:'从四个 Specialisation 中选择一个。2027 年按 T1、T2、T3 修读，2028 年起按 Flex-Semester 的两个常规学期规划。'},
  melb: {name:'UniMelb', cn:'墨尔本大学', degree:'理学学士', tag:'BSc', label:'主修方向', guide:'选一个 Major，另可添加一个本科专项。可以从目录自选，也可以加载预排示例后调整。'}
}
export const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
export const icon = (name, size=18) => `<svg class="ic" width="${size}" height="${size}" aria-hidden="true"><use href="./assets/icons.svg#${name}"></use></svg>`
export const action = (id, text, cls='', label='', disabled=false) => `<button type="button" class="${cls}" data-act="${esc(id)}" ${label ? 'aria-label="'+esc(label)+'" title="'+esc(label)+'"' : ''} ${disabled?'disabled':''}>${text}</button>`
export const ib = (id, name, label, cls='', size=18, disabled=false) => action(id,icon(name,size),'mini '+cls,label,disabled)
export const link = (url, label, cls='out') => `<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)}${icon('arrow-up-right',16)}</a>`
export const banner = (id, text, type='hint') => `<div class="notice ${type}">${icon(id,17)}<div>${text}</div></div>`
export const field = (id,placeholder) => `<label class="search">${icon('search')}<input type="search" id="${id}" autocomplete="off" placeholder="${placeholder}" aria-label="${placeholder}"></label>`
export const badge = type => {
  const kind = /广度|通识/.test(type)? 'broad' : /荣誉|研究|论文/.test(type)?'hon' : /选修|选课|选一|自由|任选/.test(type)?'elect' : 'req'
  return `<span class="badge ${kind}">${esc(type)}</span>`
}
export const nameOf = (c, lang) => esc(lang === 'en' ? c.name : c.zh)
export const stamp = e => e.year + ' ' + e.term
export const tabText = ['选课对比','课程库','学位要求']
export const tabIcon = ['columns-3','library','graduation-cap']
export const header = (view,saved) => `<div class="wrap bar">
  ${action('nav:0','<img src="./assets/mark.svg" alt="" width="35" height="35">CourseMap','brand')}
  <nav>${tabText.map((label,i)=>action('nav:'+i,icon(tabIcon[i],17)+label,view===i?'active':'')).join('')}<a class="route-entry" href="?compare=ai">${icon('git-branch',16)}AI 路线</a></nav>
  <div class="tools"><span class="save">${icon(saved?'cloud-check':'circle-alert',17)}${saved?'已保存到本地':'仅本次有效'}</span>
  ${ib('help','circle-help','如何使用')}
  ${action('export',icon('download',16)+'<span>导出方案</span>','btn white export','导出方案')}</div>
</div>`

export function titleBar(title, buttons='', label='2027 年入学') {
  return `<div class="heading"><div class="title"><h1>${title}</h1><span class="intake">${icon('calendar-days',15)}${label}</span></div>${buttons}</div>`
}

export function years(y, lang) {
  return `<div class="yearbar"><div class="years">${[0,1,2,3].map(k=>action('year:'+k,`<b>Year ${k+1}</b><span>${entryYear+k}</span>`,k===y?'chosen':'')).join('')}</div>
    <div class="extras">${action('compare:0',icon('arrow-left-right',16)+'课程对标','textbtn compare-btn')}${action('all',icon('layout-grid',16)+'四年总览','textbtn')}
    <span class="divider"></span><div class="toggle">${action('lang:zh','中文',lang==='zh'?'on':'')}${action('lang:en','EN',lang==='en'?'on':'')}</div></div></div>`
}

export const areaButton=s=>s.id==='anu'?'计算机主修要求':s.id==='melb'?'主修与专项目录':s.id==='monash'?'主修与辅修目录':'数学辅修'
export function projectTop(m,p) {
  const {school:s,track:t} = m, info = meta[s.id]
  return `<div class="campus">
    <div class="art"></div>
    <div class="school-name"><h2>${info.name}</h2><span>${info.cn}</span></div>
    ${action('degree:'+p,info.degree+icon('arrow-up-right',15),'degree','查看 '+s.name+' 的学位要求')}
    <div class="identifier">${s.code}<i></i>${t.plan.length} 年制<i></i>${s.total} ${s.unit}</div>
    ${ib('remove:'+p,'x','移除 '+info.name+' 对比','remove',16)}
  </div>
  <div class="switcher">${action('track:'+p,icon('git-branch',16)+`<span>${info.label}</span><b>${esc(t.zh)}</b>`+icon('chevron-down',16),'track',info.label+' · '+t.zh+' · '+t.name)}
  ${ib('settings:'+p,'ellipsis','方案设置与重置','setting',20)}
  </div>
  <div class="path-links">
    ${action('areas:'+p+':'+s.id,icon('library',15)+areaButton(s),'inspect')}
    ${s.id==='melb'?(m.researchVersion==='original'?'<span class="research-active">推荐原版</span>':action('melbResearch:'+p,m.researchVersion==='adjusted'?'还原推荐':'套用推荐','inspect use-research')):''}
    ${m.areas.length?action('progress:'+p,'方向进度 '+icon('chevron-right',14),'inspect'):action('scope:'+s.id,'收录范围'+icon('chevron-right',14),'quiet-link')}
  </div>`
}

export function row(s,e,p,lang,issues,showGeneral) {
  const {id, code, course:c, type, slot} = e
  const bad = issues.find(i => i.id===id)
  const canChange = isChoice(slot)
  const label = canChange ? '更换课程 ' : '编辑安排 '
  if (!code) return `<div class="row gaprow">${action('pick:'+p+':'+id,icon('plus',17)+`<strong>选择${esc(type)}课程</strong><small>${e.target} ${s.unit}</small>`,'empty-slot')}${ib('swap:'+p+':'+id,'arrow-left-right','调整学期','detail',16)}</div>`
  const reveal=showGeneral||!general(e)
  return `<div class="row ${bad?'problem':''} ${ratingClass(s.id,code)}">
    ${action('edit:'+p+':'+id,`<div class="subject">
      <div class="row-code"><strong>${code}</strong>${reveal?gradeBadge(s.id,code):''}${badge(type)}${canChange?icon('chevron-down',14):''}${bad?icon('circle-alert',15):''}</div>
      <div class="subject-title">${nameOf(c,lang)}</div></div><small>${c.credit} ${s.unit}</small>`,'row-body',(bad?.reason || label+code+' · '+c.zh+' · '+c.name)+(reveal?ratingLabel(s.id,code):''))}
    ${ib('info:'+p+':'+id,'info',code+' 课程详情','detail',17)}
  </div>`
}
export function yearPanel(m,p,y,lang,showGeneral=false) {
  const {school:s,slots,issues,track} = m
  const year=entryYear+y
  const selected = slots.filter(e=>e.year===year)
  if(!selected.length) return `<div class="finished">${icon('graduation-cap',44)}<h3>三年制本科无第四年</h3><p>${track.plan.length} 年课程止于 ${entryYear+track.plan.length-1} 年。<br>如继续申请荣誉年，需单独规划。</p>${action('year:2','回到 Year 3','btn white')}</div>`
  const pending=m.reviews.filter(({e})=>e.year===year).length
  const remaining = selected.filter(e=>!e.code).length
  return `<div class="terms">${periods(selected).map(list=>`<section class="term">
    <div class="term-head"><h3>${formatTerm(list[0].term)}</h3>
    <span>${credits(list)} / ${list.reduce((n,e)=>n+e.target,0)} ${s.unit}</span></div>
    ${list.map(e=>row(s,e,p,lang,issues,showGeneral)).join('')}
  </section>`).join('')}</div>
  <div class="summary"><span>本学年 <b>${credits(selected)} ${s.unit}</b>${remaining?' · '+remaining+' 门待选':''}</span>
  ${action('audit:'+p,(issues.length?icon('triangle-alert',16):icon('list-checks',16))+(issues.length?issues.length+' 项冲突':pending?pending+' 门待核实':'选课检查')+icon('chevron-right',15),'inspect '+(issues.length?'warn-text':pending?'amber-text':''),'选课检查'+(pending?' · 本学年 '+pending+' 门待核实':''))}</div>`
}
export function requirements(m,p) {
  const {school:s, track:t, issues, missing, total} = m
  const parts = {}
  m.entries.forEach(e => parts[e.type]=(parts[e.type]||0)+e.course.credit)
  return `<div class="requirements">
    <h3>${esc(s.name)}</h3>
    <p>${esc(t.name)}</p>
    <div class="between"><b>已规划学分</b><b>${total} / ${s.total} ${s.unit}</b></div>
    <progress value="${total}" max="${s.total}"></progress>
    <div class="portions">${Object.entries(parts).map(([type,v])=>`<span>${badge(type)} ${v}</span>`).join('')}</div>
    ${action('audit:'+p,icon('list-checks')+'选课检查 · '+issues.length+' 项冲突，'+missing+' 门待选'+icon('chevron-right',15),'btn wide '+(issues.length?'amber':'white'))}
    ${action('marks:'+p,icon('calculator',16)+'成绩假设 · '+(Object.keys(m.plan.marks||{}).length?'已设置':'选填成绩门槛')+icon('chevron-right',15),'btn wide mark-launch')}
    ${t.note?banner('lightbulb',esc(t.note)):''}
    ${action('progress:'+p,icon('list-checks',16)+'方向与学分进度','btn wide white')}
    <h4>学位与进阶要求</h4><ul>${s.rules.map(rule => '<li>'+esc(rule)+'</li>').join('')}</ul>
    <h4>规则来源</h4><div class="links">${link(s.url,'2027 学位 Handbook')}${t.url?link(t.url,t.zh):''}${s.sources.map(src=>link(src.url,src.label)).join('')}</div>
    </div>`
}

export function overview(models,showGeneral=false) {
  return `<div class="overview" style="--n:${models.length}">
    <div class="overview-head">${models.map(({school:s,track:t})=>`<div class="${s.id}"><b>${meta[s.id].name}</b><span>${esc(t.zh)}</span></div>`).join('')}</div>
    ${[0,1,2,3].map(y=>`<div class="between"><h3>Year ${y+1} · ${y+entryYear}</h3>${action('jump:'+y,'编辑本学年'+icon('chevron-right',14),'inspect')}</div>
    <div class="overview-body">${models.map(({slots,school:s},p)=>`<div>${periods(slots.filter(e=>e.year===entryYear+y)).map(term=>`
      <div class="overline">${term[0].term} · ${credits(term)} ${s.unit}</div>${term.map(e=>action((e.code?'info':'pick')+':'+p+':'+e.id,(showGeneral||!general(e)?gradeBadge(s.id,e.code):'')+esc(e.code?e.code+' '+e.course.zh:'＋ '+e.type+'待选'),e.code?'ov '+ratingClass(s.id,e.code):'ov unfilled')).join('')}`).join('')||'<div class="overline">三年制课程已结束</div>'}</div>`).join('')}</div>`).join('')}
    </div>`
}

export function printable(models) {
  return [0,1,2,3].map(y=>`<article><h1>CourseMap &nbsp; / &nbsp; Year ${y+1} · ${entryYear+y}</h1>
  <div class="paper" style="--n:${models.length}">${models.map(({track:t,school:s,slots,issues,missing,total})=>`<section><h2>${meta[s.id].name}</h2>
  <b>${s.code} · ${meta[s.id].degree}</b><p>${esc(t.zh)}</p>
  <p>全程规划 ${total} / ${s.total} ${s.unit} · ${issues.length} 项冲突 · ${missing} 门待选</p>
  ${periods(slots.filter(e=>e.year===entryYear+y)).map(term=>`
    <h3>${formatTerm(term[0].term)} · ${credits(term)} ${s.unit}</h3>
    ${term.map(e=>`<div class="printrow"><b>${e.code || '待选'} · ${esc(e.type)} · ${e.target} ${s.unit}</b><br>${esc(e.course?.zh)} ${esc(e.course?.name)}</div>`).join('')}`).join('')||'无第四年课程'}</section>`).join('')}</div>
    <p>2027 年入学模拟草稿 · 先修假设按时通过，成绩、审批及未来开课时间以校方为准。UNSW 自 2028 年转入双学期。</p></article>`).join('')
}

export function comparison(models, topic) {
  const groups = models.map(m=>m.entries.filter(e=>topic.has(e.code)))
  return `<div class="comparison" style="--n:${models.length}">
    <div class="overview-head">${models.map(({school:s,track:t},p)=>`<div class="${s.id}"><b>${meta[s.id].name} · ${groups[p].length} 门</b><span>${esc(t.zh)}</span></div>`).join('')}</div>
    ${[0,1,2,3].map(y=>`<div class="between"><h3>Year ${y+1} · ${entryYear+y}</h3>${action('jump:'+y,'编辑本学年'+icon('chevron-right',14),'inspect')}</div>
    <div class="overview-body">${groups.map((list,p)=>`<div class="topic-cell ${models[p].school.id}"><span>${meta[models[p].school.id].name} · ${esc(models[p].track.zh)}</span>${list.filter(e=>e.year===entryYear+y).map(e=>action('info:'+p+':'+e.id,`
      <span>${e.term}</span><div><b>${e.code}</b> ${gradeBadge(models[p].school.id,e.code)} ${esc(e.course.zh)}</div>${icon('info',15)}`,'match-row '+ratingClass(models[p].school.id,e.code))).join('')||'<small>'+(models[p].track.plan.length<=y?'本科已结束':'本学年未选此类课')+'</small>'}</div>`).join('')}</div>`).join('')}
    </div>`
}
