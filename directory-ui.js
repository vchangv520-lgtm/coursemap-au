import {gradeBadge,ratingClass,ratingFor} from './ratings.js'
import {icon,meta,action,ib,esc,banner,link,field,stamp} from './ui.js?v=2027-anu'
import {kindNames,poolNames,courseStatus} from './catalogue.js'
import {allocate,areaFit} from './degree.js'
import {proposeChoice,choiceConflict,blockReason,choices,formatTerm,resolve} from './engine.js'
import {possible,shifted,specialPeriods,timeCode} from './schedule.js'

const $=q=>document.querySelector(q)
const norm=t=>String(t||'').toLowerCase().replace(/[\s-]/g,'')
export const matches=(code,c,q)=>!q||norm([code,c.name,c.zh,c.faculty,c.campus,c.area,c.discipline].join(' ')).includes(norm(q))
export const itemName=(c)=>c.zh&&c.zh!==c.name?c.zh:c.name
export const select=(id,title,options)=>`<select id="${id}" aria-label="${esc(title)}"><option value="">${esc(title)}</option>${options.map(([val,text])=>`<option value="${esc(val)}">${esc(text)}</option>`).join('')}</select>`
const only=(list,include)=>list.filter(([id])=>include.has(id))
const poolsFor=entries=>only(Object.entries(poolNames),new Set(entries.flatMap(([,c])=>c.pools)))
const facultyFor=entries=>[...new Set(entries.map(([,c])=>c.faculty).filter(Boolean))].sort().map(v=>[v,v])
export const sourceLabel=(s,c)=>s.id!=='melb'||c.source==='handbook'?'已读取单科页':c.source==='listing'?'仅目录记录':'单科条件待原校核对'
export const actualPeriods=(s,c)=>(c.terms||[]).filter(t=>s.id!=='unsw'||!['S1','S2'].includes(t))
const keyLevel=c=>c.level===0?'other':Math.min(4,c.level)+''
const levels=[['1','Level 1'],['2','Level 2'],['3','Level 3'],['4','Level 4+'],['other','其他级别']]
export const searchable=schools=>schools.flatMap(s=>Object.entries(s.courses).map(([code,c])=>[code,c,s]))
const ratingFilters=[['rated','已评 AI 适配度'],['research','金边科研课']]
export const libraryFilters=list=>`<div class="filters library-filters">${field('search','课程代码、课程名、院系或校区')}
  ${select('schoolFilter','全部大学',Object.entries(meta).map(([id,m])=>[id,m.name]))}
  ${select('poolFilter','全部类别',poolsFor(list))}
  ${select('levelFilter','全部级别',levels)}
  ${select('stateFilter','全部记录',[...ratingFilters,['open','有候选位置'],['official','已读取单科页'],['unverified','未核对单科页'],['review','需人工核实'],['notOffered','2027 未开课'],['blocked','仅供查阅']])}
  </div>`
export function recordState(s,c,state,code) {
  switch (state) {
    case 'rated': return !!ratingFor(s.id,code)
    case 'research': return !!ratingFor(s.id,code)?.research
    case 'official': return s.id!=='melb'||c.source==='handbook'
    case 'unverified': return s.id==='melb'&&c.source!=='handbook'&&!c.blocked
    case 'notOffered': return c.no2027||c.notOffered2027
    case 'review': return !c.blocked&&!!c.review
    case 'blocked': return !!c.blocked
    case 'open': return !c.blocked&&c.pools.length>0
    default: return true
  }
}
export function renderResults(list,criteria,reset=true) {
  const {query,school,pool,level,state}=criteria
  const filtered=list.filter(([code,c,s])=>
    (!school||s.id===school)&&(!pool||c.pools.includes(pool))&&(!level||level===keyLevel(c))&&
    recordState(s,c,state,code)&&matches(code,c,query))
  criteria.rows=filtered
  if(reset)criteria.limit=48
  $('#count').textContent=filtered.length.toLocaleString()+' 条记录'
  const scope=$('#recordScope')
  if(scope){
    if(school==='melb'){
      const checked=filtered.filter(([,c])=>c.source==='handbook').length
      const pending=filtered.filter(([,c])=>c.source!=='handbook'&&c.source!=='listing').length
      const listing=filtered.length-checked-pending
      scope.textContent='已核单科页 '+checked+' 门 · 待核 '+pending+' 门'+(listing?' · 仅目录 '+listing+' 门':'')+'。待核科目仅作草稿。'
    }else if(school==='anu')scope.textContent='收录进阶理学荣誉学士计算机主修的 AI 科研路线与相关替换课。科研项目以获批为前提。'
    else scope.textContent='含其他校区、学位和停开科目。点开课程可检查能否选入课表。'
  }
  const rows=filtered.slice(0,criteria.limit).map(([code,c,s])=>{
    const info=meta[s.id]
    const status=c.blocked?'仅供查阅':c.no2027||c.notOffered2027?'2027 未开课':c.review?'需核实':''
    const labels=c.pools.map(key=>poolNames[key]).filter(Boolean)
    return action('course:'+s.id+':'+code,`<div class="between"><span class="uni-label">${info.name}</span><span>${status?esc(status)+' · ':''}${c.credit??'–'} ${s.unit}</span></div>
        <div class="between"><b>${gradeBadge(s.id,code)}${esc(code)} &nbsp; ${esc(itemName(c))}</b>${icon('info',17)}</div>
        <small>${esc(c.name!==itemName(c)?c.name:[c.faculty||c.area,labels.join(' / ')].filter(Boolean).join(' · ')||c.campus||'课程详情')}</small>
        <span class="lib-meta">${s.id==='melb'?sourceLabel(s,c)+' · ':''}${esc(actualPeriods(s,c).join(' · '))||'2027 未列开课期'}</span>`,'lib-card '+s.id+' '+ratingClass(s.id,code))
  })
  $('#results').innerHTML=rows.join('')||'<p class="nores">没有匹配结果，试试更短的关键词或取消筛选。</p>'
  $('#more').innerHTML=filtered.length>criteria.limit?action('libmore','继续显示 · 剩余 '+(filtered.length-criteria.limit)+' 门','btn white'):''
}

export function coverage(s) {
  const list=Object.values(s.courses)
  const categories=Object.entries(poolNames).map(([k,label])=>{
    const units=list.filter(c=>(s.id==='melb'||!c.blocked)&&!c.unclassified&&c.pools.includes(k))
    if(!units.length)return ''
    const note=s.id==='melb'?'单科页 '+units.filter(c=>c.source==='handbook').length+' 门 · 仅查阅 '+units.filter(c=>c.blocked).length+' 门':units.filter(c=>c.review).length+' 门待核实'
    const title=s.id==='melb'&&k==='science'?'理科含必修':label
    return `<div class="stat-line"><span>${title}</span><span>${units.length} 门 · ${note}</span></div>`
  }).join('')
  return `<section class="scope"><h3>${meta[s.id].name} · ${list.length.toLocaleString()} 条记录</h3>${categories}
    ${s.id==='melb'?'<p class="subtle">单科页条件已录入 '+s.source.stats.rules+' 门，另有 '+(s.source.stats.secondary||0)+' 门暂用外部索引，仅作草稿。已停开且无单科页的科目保留为查阅记录。</p>':''}
    <ul>${s.coverage.map(line=>'<li>'+esc(line)+'</li>').join('')}</ul>
    <div class="links">${link(s.url,'2027 Handbook')}${s.sources.map(src=>link(src.url,src.label)).join('')}</div></section>`
}

export function degreeStats(m) {
  return m.stats.map(({label,actual,min,max})=>{
    const text=min===max?min:max==null?'≥ '+min:min===0?'≤ '+max:min+' – '+max
    const cls=actual<min?'incomplete':max!=null&&actual>max?'warn-text':'ok'
    return `<div class="stat-line"><span>${esc(label)}</span><span class="${cls}">${actual} &nbsp; / &nbsp; ${text}</span></div>`
  }).join('')
}

export function pendingText(m,e,code) {
  const c=m.school.courses[code]
  if(c.co?.length){
    const {added}=proposeChoice(m,e,code)
    if(added.length)return ['将一起填入本学期空位的同修课为 '+added.join('、')+'。',...new Set([code,...added].map(k=>courseStatus(m.school.courses[k],m.school,e.year)).filter(Boolean))].join(' ')
  }
  if(e.type==='方向选修'&&c.approval)return c.approval
  if(!e.code&&m.missing===1&&m.progress.some(r=>r.short.length)){
    const result=resolve(m.school,proposeChoice(m,e,code).plan)
    if(result.progress.some(r=>r.short.length))return [c.review,'填入后仍有方向课组未满足，请到方向进度继续调整。'].filter(Boolean).join(' ')
  }
  if(!/^[ST][123]$/.test(e.term))return [c.review,'特殊教学期须另核实起止日期、先修完成时间与学期负荷。'].filter(Boolean).join(' ')
  return courseStatus(c,m.school,e.year)|| (c.note && /批准|门槛|均分|成绩|至少.*分|同等|核实|确认|获准|WAM|资格|审批|许可|分级|豁免/.test(c.note)?c.note:'')
}

const listBox=(id)=>`<div id="${id}"></div>`
export function chooseCourse(show,m,p,e,seed='') {
  const s=m.school
  const fav=new Set(m.areas.flatMap(a=>a.groups.flatMap(g=>g.codes)))
  const list=choices(e.slot).map(code=>[code,s.courses[code]]).filter(([,c])=>c)
  const result=new Map()
  const filters=poolsFor(list).filter(([key])=>e.slot.pools?.includes(key))
  const departments=facultyFor(list)
  const canFilter=list.length>5
  const termFilter=[...new Set(list.flatMap(([,c])=>actualPeriods(s,c)))].sort().map(t=>[t,t])
  const count=30
  let q=seed,pool='',level='',state='',faculty='',offered='',cap=count
  function check(code) {
    if(!result.has(code)) {
      const c=s.courses[code]
      const reason=code===e.code?'':c.blocked||choiceConflict(m,e,code)
      const pending=reason?'':pendingText(m,e,code)
      result.set(code,{reason,pending})
    }
    return result.get(code)
  }
  function display(){
    const filtered=list.filter(([code,c])=>
      matches(code,c,q)&&(!pool||(pool==='area'?fav.has(code):c.pools.includes(pool)))&&
      (!level||keyLevel(c)===level)&&(!faculty||c.faculty===faculty)&&(!offered||c.terms?.includes(offered)))
    const grouped=[[],[],[],[]]
    for(const [code,c] of filtered) {
      const {reason,pending}=check(code)
      const status=code===e.code?0:reason?3:pending?2:1
      if(!state||Number(state)===status||((state==='rated'||state==='research')&&recordState(s,c,state,code)))grouped[status].push(code)
    }
    const ordered=grouped.flat()
    const content=ordered.slice(0,cap).map(code=>{
      const c=s.courses[code], selected=code===e.code, {reason,pending}=check(code)
      const status=selected?'当前课程':reason?reason:pending?'待核实 · 仅作草稿':'已录入规则未发现冲突'
      const label=selected?'ok':reason?'warn-text':pending?'amber-text':'ok'
      const name=esc(itemName(c))
      const sub=[c.name!==itemName(c)?c.name:'',c.credit+' '+s.unit,actualPeriods(s,c).join(' / ')].filter(Boolean).join(' · ')
      const grade=gradeBadge(s.id,code)
      const preview='preview:'+p+':'+e.id+':'+code
      return `<div class="option ${ratingClass(s.id,code)} ${selected?'selected':''}">
        ${grade?action(preview,grade,'preview-grade',code+' 查看 AI 科研适配度'):''}
        ${action('choose:'+p+':'+e.id+':'+code,`
        <span class="text"><b>${code} &nbsp; ${name}</b><small>${esc(sub)}</small><small class="${label}">${esc(status)}</small></span>
        ${icon(selected?'check':reason?'lock-keyhole':'plus',17)}`,'option-body','',selected||!!reason)}
        ${ib(preview,'info',code+' 课程详情','detail',17)}</div>`
    }).join('')
    $('#options').innerHTML=`<p class="subtle pick-meta">${ordered.length} 项 · ${grouped[1].length} 无已知冲突 · ${grouped[2].length} 待核实 · ${grouped[3].length} 受限</p>`+
      (content||'<div class="nores">没有匹配的课程，请尝试更改筛选。</div>')+
      (ordered.length>cap?action('moreChoices','继续显示 · 剩余 '+(ordered.length-cap)+' 门','btn white wide'):'')
    const next=$('[data-act="moreChoices"]')
    if(next)next.onclick=()=>{cap+=count;display()}
  }
  const subtitle=`<div class="context">${meta[s.id].name} · ${stamp(e)} · 此位置 ${e.target} ${s.unit} · ${list.length} 条记录</div>`
  show((e.code?'更换':'选择')+'课程 · '+e.type,subtitle+
    (canFilter?`<div class="pick-tools">${field('findOption','搜索代码、名称、院系')}
    <div class="compact-filters">
    ${filters.length>1 || fav.size?select('pickPool','全部类别',[...(fav.size?[['area','关联主辅修']]:[]),...filters]):''}
    ${select('pickState','全部状态',[...ratingFilters,['1','无已知冲突'],['2','待核实'],['3','受限']])}
    ${select('pickLevel','全部级别',levels)}
    ${departments.length>1?select('pickFaculty','全部院系',departments):''}
    ${termFilter.length>1?select('pickTerm','全部开课期',termFilter):''}
    </div></div>`:'')+listBox('options'),
    {buttons:(s.lists.zero||[]).map(code=>action('module:'+code+':'+p,code+' 模块','btn white')).join('')+action('swap:'+p+':'+e.id,icon('arrow-left-right',16)+'调整学期','btn white')+(e.code?action('clear:'+p+':'+e.id,icon('trash-2',16)+'暂时移除','btn white danger'):''),
      onMount(){
        for(const [id,initial,set] of [
          ['findOption',q,v=>q=v],['pickState',state,v=>state=v],['pickPool',pool,v=>pool=v],
          ['pickLevel',level,v=>level=v],['pickFaculty',faculty,v=>faculty=v],['pickTerm',offered,v=>offered=v]
        ]){
          const f=$('#'+id)
          if(f){f.value=initial;f.oninput=()=>{set(f.value);cap=count;display()}}
        }
        display()
      }})
}

const cIsModule=(s,code)=>s.lists.zero.includes(code)
export function placeCourse(show,models,s,code) {
  const panels=models.map((m,p)=>{
    if(m.school!==s)return ''
    if(cIsModule(s,code))return action('module:'+code+':'+p,esc(m.track.zh)+' · 选择教学期','menu-line')
    const slots=m.slots.filter(e=>!e.extra&&possible(e.slot,code))
    return `<h4>${p+1} · ${esc(m.track.zh)}</h4>`+
      (slots.map(e=>{
        const why=e.code===code?'已在此处':choiceConflict(m,e,code)
        return action('choose:'+p+':'+e.id+':'+code,
          `<span class="text"><b>${stamp(e)} · ${e.type} · ${e.code||'空位'}</b>
          <small class="${why?'warn-text':'ok'}">${esc(why||(pendingText(m,e,code)?'仅可保存为待核实草稿':'无已知冲突'))}</small></span>`+
          icon(why?'lock-keyhole':'plus',16),'menu-line','',!!why)
      }).join('')||'<p>当前方向没有可计入该科目的位置，请在方向设置中核实模板或改用自选课表。</p>')
  }).join('')
  show('选入 '+code,panels||'<p>请先在对比页中添加这所学校。</p>')
}

export function optionalPeriods(m,p,e){
  if(!e.slot.poolKey)return ''
  const {school,plan,track}=m
  const other=specialPeriods(school,track)
  const relevant=new Set(choices(e.slot).flatMap(code=>school.courses[code]?.terms||[]))
  if(school.id==='unsw'){relevant.add('SU');relevant.add('WI')}
  const times=[{...e.basePeriod,reset:true},...other.filter(t=>relevant.has(t.term))]
  return '<h4>特殊教学期</h4><p class="subtle">移动本位置的学分额度，连同已拆分的课程。特殊教学期按大致先后排序，须复核实际日期。'+(school.id==='unsw'?'2028 年起暑冬学期各限 2 门及 12 UOC，开课表待确认。':'')+'</p>'+
    times.filter(t=>t.index!==e.index).map(t=>{
      const key=t.reset?'':timeCode(t.year,t.term)
      const why=blockReason(m,shifted(plan,e.root,key))
      const label=t.reset?'回到原学期':({SU:'年初暑期',WI:'年中冬季',SSA:'年末暑期'})[t.term]||formatTerm(t.term)
      return action('time:'+p+':'+e.id+':'+key,`<span class="text"><b>${stamp(t)} · ${label}</b>${why?'<small>'+esc(why)+'</small>':''}</span>`+icon(why?'lock-keyhole':'chevron-right',16),'menu-line','',!!why)
    }).join('')
}

export function areaDetails(m,school,area,entries,other) {
  const report=m?.progress.find(r=>r.area.id===area.id)||allocate(area,entries)
  const capacity=areaFit(school,m?.track,area)
  const summary=`<div class="context">${meta[school.id].name} · ${kindNames[area.kind]||'方向'} · ${esc(area.id)} · ${area.credit} ${school.unit}</div>
     <h3>${esc(area.zh||area.name)}</h3><p>${esc(area.zh?area.name:'')}</p>
     ${capacity?banner('circle-alert',esc(capacity),'warning'):''}
     ${area.note?banner('info',esc(area.note)):''}
     ${area.review||area.blocked?banner('circle-alert',esc(area.blocked||area.review),'warning'):''}
     ${other?'<p>切换后会采用该方向的可编辑课表。以下按现有课程试算，正式计入情况需复核。</p>':''}
     <h4>方向进度 · ${report.points} / ${area.credit} ${school.unit}</h4>`
  const parts=report.groups.map(g=>{
    const rows=g.codes.map(code=>{
      const c=school.courses[code]
      const done=g.used.some(e=>e.code===code)
      if(!c)return '<div class="no-course">'+esc(code)+' · 需查阅手册</div>'
      return action('course:'+school.id+':'+code,`<span class="text"><b>${esc(code)} · ${esc(itemName(c))}</b><small>${c.credit} ${school.unit}${done?' · 已计入':c.blocked?' · 仅供查阅':''}</small></span>`+icon(done?'check':'info',16),'menu-line '+(done?'checked':''))
    }).join('')
    return `<details class="group"><summary>${esc(g.label)} · <span class="${g.points>=g.min?'ok':'incomplete'}">${g.points} / ${g.min} ${school.unit}</span></summary>${rows||'<p>此组需查阅官方手册。</p>'}</details>`
  }).join('')
  return summary+parts+'<div class="links">'+link(area.url,'打开官方方向页面')+'</div>'
}
