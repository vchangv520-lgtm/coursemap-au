import {entryYear} from './engine.js'
import {action,esc,icon,meta,link} from './ui.js?v=2027-anu'
import {dim,weights,gradeNames,gradeBadge,ratingClass,ratingFor,score,summarize} from './ratings.js'

export const ratingBar=showGeneral=>`<div class="rating-bar">
  <div class="rating-key"><b>AI 科研适配度</b><span>点字母看评分</span><button type="button" data-act="researchCourses"><i aria-hidden="true"></i>可申请 AI 选题 · 查看金边课 ${icon('chevron-right',13)}</button></div>
  <div class="rating-actions">
    <label><input type="checkbox" id="rateGeneral" ${showGeneral?'checked':''}>显示广度与通识评分</label>
    <a href="./ratings.html">推荐课表</a>
    ${action('ratingSummary',icon('calculator',15)+'评分结算','rating-open')}
  </div></div>`

export function ratingDetail(id,code) {
  const c=ratingFor(id,code)
  if(!c)return '<p class="subtle">这门课暂未评估 AI 科研适配度，结算时单列为未评分。</p>'
  return `<section class="rating-detail ${ratingClass(id,code)}">
    <div class="between"><b>AI 科研适配度</b><strong>${gradeBadge(id,code)} ${score(c).toFixed(2)} / 100</strong></div>
    ${c.research?'<p class="rating-caution">按 AI 研究选题获批估算，须确认导师、课题与资格。</p>':''}
    <div class="rating-dims">${dim.map((d,i)=>`<div><span>${d}</span><strong>${c.scores[i]}<small> / 10</small></strong><small>权重 ${weights[i]}%</small></div>`).join('')}</div>
    <p>${esc(c.value)}</p>
    <details><summary>课程内容与考核依据</summary>
    <p>${esc(c.content)}</p><p>${esc(c.assessment)}</p>
    <p>选课条件 · ${esc(c.pre)}</p>
    <p>${link(c.url,c.source)} ${c.extra?link(c.extra,'补充资料'):''} · 证据强度 ${esc(c.confidence)}</p></details>
    <div class="rating-foot">面向 AI 研究岗和博士申请的参考分，与校方成绩无关。<a href="./ratings.html#method" target="_blank" rel="noopener">评分标准 ↗</a></div>
  </section>`
}

function summaryContent(models,years,omit) {
  const columns=models.filter(m=>m.track.plan.length>=years).map(m=>{
    const entries=m.entries.filter(e=>e.year<entryYear+years)
    const stats=summarize(entries,m.school.id,omit)
    const empty=m.slots.filter(e=>!e.code&&e.year<entryYear+years).length
    return {...stats,empty,school:m.school,track:m.track}
  })
  if(!columns.length)return '<p>当前仅有墨大三年制方案。请切回三年版，或添加四年制方案。</p>'
  const row=(label,render,cls='')=>`<tr class="${cls}"><th scope="row">${label}</th>${columns.map(c=>`<td>${render(c)}</td>`).join('')}</tr>`
  const fields=[...new Set(columns.flatMap(c=>[...c.fields.keys()]))]
  return `<p class="subtle">${years===3?'只统计当前方案的前三年。四年制项目仍需完成第四年。':'统计当前四年制方案，含荣誉年。ANU 的 COMP4550 分两学期各计 12 units。'}学分使用各校单位，均分按已评分学分加权。待选、未评分均不拉低均分。</p>
    <div class="rating-scroll"><table class="rating-table">
    <thead><tr><th scope="col">当前方案</th>${columns.map(({school:s,track:t})=>`<th scope="col">${meta[s.id].name} · ${s.unit}<small>${esc(t.zh)}</small></th>`).join('')}</tr></thead>
    <tbody>${row('适配均分',c=>c.mean?.toFixed(2)??'—','rating-average')}
    ${row('已评分',c=>c.rated)}${row('未评分',c=>c.unrated)}
    ${columns.some(c=>c.empty)?row('待选',c=>c.empty+' 门'):''}
    ${omit?row('已剔除',c=>c.excluded):''}
    ${row('其中金边¹',c=>c.research,'rating-gold')}
    <tr><th colspan="${columns.length+1}">按等级统计学分</th></tr>
    ${gradeNames.map((name,i)=>row(`<span class="ai-grade grade-${name[0]}">${name}</span>`,c=>c.grades[i]||'—')).join('')}
    <tr><th colspan="${columns.length+1}">按主学科统计已评分学分</th></tr>
    ${fields.map(name=>row(esc(name),c=>c.fields.get(name)||'—')).join('')}
    </tbody></table></div>
    <p class="subtle">¹ 金边学分已包含在各档中，按 AI 选题获批估算。横线表示该档为零，均分栏横线表示还没有可计分的课。结算不判断毕业资格。</p>`
}

export function openRatingSummary(show,models,initialYears) {
  let years=initialYears,omit=false
  show('评分结算 · 我的选课方案',`<div class="rating-switch">
    <div class="toggle">${[3,4].map(n=>`<button type="button" data-duration="${n}">${n===3?'三年版':'四年版'}</button>`).join('')}</div>
    <label><input id="omitGeneral" type="checkbox">剔除广度与通识</label></div>
    <div id="ratingResults"></div>`,{
    wide:true,buttons:'<a class="btn white" href="./ratings.html#method">评分标准</a><a class="btn primary" href="./ratings.html">查看科研推荐课表</a>',
    onMount(){
      const buttons=document.querySelectorAll('.rating-switch [data-duration]')
      const cb=document.getElementById('omitGeneral')
      function draw(){
        for(const b of buttons){
          b.classList.toggle('on',+b.dataset.duration===years)
          b.setAttribute('aria-pressed',String(+b.dataset.duration===years))
        }
        document.getElementById('ratingResults').innerHTML=summaryContent(models,years,omit)
      }
      for(const b of buttons)b.onclick=()=>{years=+b.dataset.duration;draw()}
      cb.checked=omit
      cb.onchange=()=>{omit=cb.checked;draw()}
      draw()
    }
  })
}
