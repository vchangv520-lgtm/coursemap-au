import {researchPlan,upgradeMelbourne,describeMelbourne} from './melb-research.js'
import {ratingBar,ratingDetail,openRatingSummary} from './rating-ui.js'
import {ratingColumns,dim} from './ratings.js'
import {aiPlans} from './ai-plans.js'
import {routePage} from './ai-page.js?v=2027-anu'
import schools from './catalogues.js'
import {areaFit} from './degree.js'
import {shifted,specialPeriods,timeCode,completedBefore} from './schedule.js'
import {kindNames,poolNames} from './catalogue.js'
import {areaButton} from './ui.js?v=2027-anu'
import {actualPeriods,sourceLabel,degreeStats,matches,select,optionalPeriods,chooseCourse,coverage,areaDetails,pendingText,placeCourse,searchable,libraryFilters,renderResults} from './directory-ui.js?v=2027-anu'
import {entryYear,formatTerm,credits,group,choices,level,isChoice,preset,resolve,replace,swap,blockReason,newIssues,proposeChoice} from './engine.js'
import {fields} from './eligibility.js'
import {topics} from './topics.js'
import {comparison,meta,esc,icon,ib,action,field,link,banner,badge,stamp,header,titleBar,years,projectTop,yearPanel,requirements,overview,printable} from './ui.js?v=2027-anu'


const catalog = Object.values(schools)
const params=new URLSearchParams(location.search)
const routeMode=params.get('compare')==='ai'
const applyMelbourne=!routeMode&&params.get('apply')==='research'&&!location.hash.startsWith('#plan=')
const matched=routeMode && params.get('mode')==='matched'
const reading=routeMode && params.get('edit')!=='1'
const storageKey = 'coursemap:au:2027:v1'+(routeMode?':ai:'+(matched?'matched':'engineering'):'')
const maxPanels = 5
const $ = q => document.querySelector(q)
const dialog = $('#dialog')
const main = $('#main')
const undo = [], redo = []
const create = () => routeMode?aiPlans(schools,matched):catalog.map(s=>s.id==='melb'?researchPlan(s):preset(s))
function lookup(plan){
  const model=resolve(schools[plan.id],plan)
  return plan.id==='melb'?describeMelbourne(model):model
}
let plans = create(), year=0, lang='zh', view=0, models=[], saved=true
let activeColumn=0, showGeneral=false
let layers=[], timer

function validatePlans(input,local=false) {
  if(!Array.isArray(input) || !input.length || input.length>maxPanels) throw Error()
  return input.map(({id,track,order,picks,marks,areas,times,modules}) => {
    if(!Object.hasOwn(schools,id) || typeof id!=='string') throw Error()
    const plan={id,track,order,picks}
    if(areas)plan.areas=areas
    if(modules)plan.modules=modules
    if(times) {
      if(typeof times!=='object'||Array.isArray(times)||Object.keys(times).some(k=>!/^\d{1,2}$/.test(k)||typeof times[k]!=='string'))throw Error()
      plan.times=times
    }
    if (local && marks) {
      plan.marks={}
      for (const [key,,,max=100] of gradeFields(schools[id],plan)) {
        if(Number.isFinite(marks[key])&&marks[key]>=0&&marks[key]<=max)plan.marks[key]=marks[key]
      }
    }
    lookup(plan)
    return plan
  })
}
function toast(text) {
  const el = $('#toast')
  el.textContent = text
  el.classList.add('show')
  clearTimeout(timer)
  timer=setTimeout(()=>el.classList.remove('show'),3000)
}
function load() {
  try {
    const raw=localStorage.getItem(storageKey)
    if(!raw)return
    const item=JSON.parse(raw)
    plans=validatePlans(item.plans,true)
    // Upgrade the previous three-column workspace once, without resetting any
    // edits, reinstating removed columns, or modifying imported share links.
    if (!item.anuVersion && plans.length===3 && !plans.some(p=>p.id==='anu') &&
        (routeMode || new Set(plans.map(p=>p.id)).size===3)) plans.push(preset(schools.anu))
    if(!item.melbResearchVersion&&!routeMode&&!location.hash.startsWith('#plan=')){
      const previous=plans
      plans=upgradeMelbourne(schools.melb,previous)
      if(plans.some((p,i)=>p!==previous[i]))undo.push(previous)
    }
    year=[0,1,2,3].includes(item.year)?item.year:0
    lang=item.lang==='en'?'en':'zh'
    showGeneral=item.showGeneral===true
  } catch { toast('本地方案不可用，已打开示例方案') }
}
function save() {
  try {
    localStorage.setItem(storageKey,JSON.stringify({plans,year,lang,showGeneral,anuVersion:1,melbResearchVersion:1}))
    saved=true
  } catch { saved=false }
}
function push(next, msg) {
  undo.push(plans)
  if (undo.length>60) undo.shift()
  redo.length=0
  plans=next
  close()
  render()
  if(msg) toast(msg)
}
function update(p,plan,msg) {
  const next = plans.slice()
  next[p]=plan
  activeColumn=p
  push(next,msg)
}
function resetView() { window.scrollTo({top:0,behavior:'instant'}) }
function render() {
  models=plans.map(lookup)
  if(reading) {
    const page=routePage(models,matched)
    document.title='AI 与计算机科学 · 四年选课对比 | CourseMap'
    document.body.classList.add('route-reading')
    $('#header').innerHTML=page.header
    main.innerHTML=page.content
    return
  }
  save()
  $('#header').innerHTML=header(view,saved)
  if(matched && $('.route-entry'))$('.route-entry').href='?compare=ai&mode=matched'
  if(view===1) return renderLibrary()
  const adding=action('add',icon('plus',18)+'添加对比','btn primary','添加对比',plans.length>=maxPanels)
  const editing=`<div class="tools"><div class="history">${ib('undo','undo-2','撤销','','17',!undo.length)}${ib('redo','redo-2','重做','','17',!redo.length)}</div>${adding}</div>`
  activeColumn=Math.min(models.length-1,Math.max(0,activeColumn))
  const issues=models.reduce((n,m)=>n+m.issues.length,0)
  const original=models.findIndex(m=>m.researchVersion==='original')
  const flags=original!==-1?`<div class="notice warning flags research-warning">
    ${icon('triangle-alert',16)}<div><b>墨大推荐原版缺少一门先修课</b>　COMP30026 从 2028 年起要求先修 MAST20036。
    <small>补齐后，大二上修 MAST20036，大二下修 MAST20004，移出 MAST20005。两门科研课不变。</small></div>
    ${action('melbFix:'+original,'补齐先修','btn white')}${action('issues',issues+' 项冲突','inspect warn-text')}</div>`
    :issues?action('issues',icon('triangle-alert',16)+issues+' 项选课冲突 · 点击排查','notice warning flags'):''
  const shortName=m=>{
    const repeated=models.filter(v=>v.school.id===m.school.id).length>1
    if(m.school.id!=='unsw'||!repeated)return meta[m.school.id].name
    return 'UNSW '+({ai:'AI',cs:'CS',theory:'理论',security:'安全'}[m.plan.track]||m.track.zh)
  }
  const panelNav=models.length>1?`<div class="panels-nav">${models.map(({school:s},p)=>action('column:'+p,shortName(models[p]),'pill '+s.id+(p===activeColumn?' current':''),meta[s.id].name+' · '+models[p].track.zh)).join('')}</div>`:''
  const panels = models.map((m,p)=>`<article class="panel ${m.school.id}">
    ${projectTop(m,p)}
    ${view===0 ? yearPanel(m,p,year,lang,showGeneral) : requirements(m,p)}
    </article>`).join('')
  const focus = view===2 ? '学位要求' : routeMode?'AI 路线副本':'我的选课方案'
  const routeBar=routeMode?`<div class="route-copy"><a href="?compare=ai${matched?'&amp;mode=matched':''}">${icon('arrow-left',15)}返回路线对比</a><span>副本单独保存 · ${matched?'同样选满 AI':'AI 搭配工程课'}</span>${action('resetRoutes','重置副本','inspect')}</div>`:''
  main.innerHTML = routeBar+titleBar(focus,editing)+
    (view===0 ? years(year,lang)+ratingBar(showGeneral) : '<p class="guide">按当前方案对照学位结构、学分分布及进阶条件。不同学校使用各自的学分单位。</p>')+
    flags+panelNav+`<div class="rail count-${models.length} ${view===2?'rules-mode':''}" style="--n:${models.length}">${panels}</div>`+
    `<footer>${icon('info',16)}<div>2027 入学模拟草稿 · 预填示例课表，可点击课程调整。${models.some(m=>m.school.id==='unsw')?' UNSW 自 2028 年起采用双学期。':''} 成绩、审批及未来开课以校方为准。</div>${action('help','使用说明','inspect')}</footer>`
  if(view===0)$('#rateGeneral').onchange=e=>{
    showGeneral=e.target.checked
    render()
    $('#rateGeneral').focus({preventScroll:true})
  }
  const rail=$('.rail')
  const first=rail.firstElementChild
  {
    rail.scrollLeft=rail.children[activeColumn].offsetLeft-first.offsetLeft
    rail.addEventListener('scroll',()=>{
      const end=rail.scrollWidth-rail.clientWidth
      const i=end>0&&rail.scrollLeft>=end-1 ? models.length-1 :
        Math.round(rail.scrollLeft/(first.offsetWidth+parseFloat(getComputedStyle(rail).columnGap)))
      if(i!==activeColumn && i<models.length) {
        activeColumn=i
        document.querySelectorAll('.panels-nav .pill').forEach((btn,j)=>btn.classList.toggle('current',j===i))
      }
    },{passive:true})
  }
}

function show(title,html,options={}) {
  const {wide=false,buttons='',onMount,back=true}=options
  if (!dialog.open) layers=[]
  if(layers.length) layers.at(-1).scroll=$('.dialog-body')?.scrollTop
  const draw=()=>{
    dialog.className=wide?'big':''
    dialog.innerHTML=`<div class="dialog-top">${layers.length>1 && back ? ib('back','arrow-left','返回'):''}<h2 id="dialogTitle">${esc(title)}</h2>${ib('close','x','关闭')}</div>
      <div class="dialog-body">${html}</div>${buttons?`<div class="dialog-actions">${buttons}</div>`:''}`
    if(!dialog.open)dialog.showModal()
    onMount?.()
    $('.dialog-body').scrollTop=layers.at(-1).scroll || 0
  }
  layers.push({draw,scroll:0})
  draw()
}
function close() {
  dialog.close()
  layers=[]
}
function goBack() {
  layers.pop()
  if(layers.length)layers.at(-1).draw()
  else close()
}
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const {left,right,top,bottom}=dialog.getBoundingClientRect()
  if(e.clientX<left || e.clientX>right || e.clientY<top || e.clientY>bottom) close()
})
dialog.addEventListener('cancel',e=>{ e.preventDefault();goBack() })
function confirmAction(title,body,cta,callback) {
  show(title,body,{buttons:action('back','取消','btn white')+action('confirm',cta,'btn primary'),onMount(){ $('[data-act="confirm"]').onclick=callback }})
}
const outline = (m,e) => `<div class="context">${meta[m.school.id].name} &nbsp; / &nbsp; ${esc(m.track.zh)}${e?' &nbsp; / &nbsp; '+stamp(e):''}</div>`
function courseHeading(code,c) {
  return `<div class="course-heading"><span class="caps">${code}</span><h2>${esc(c.zh)}</h2>${c.zh!==c.name?'<p>'+esc(c.name)+'</p>':''}</div>`
}
const findEntry = (m,id)=>m.slots.find(e=>e.id===id)
function subjectLists(s,c,m,e) {
  if(s.id!=='unsw'||!c.creditTitles?.length)return ''
  const prior=new Map((m?.entries||[]).filter(o=>e&&completedBefore(o,e.index)).map(o=>[o.code,o.course.credit]))
  const rows=c.creditPaths.map((criteria,i)=>{
    const groups=criteria.map(({level,uoc,units})=>{
      const count=units.reduce((n,id)=>n+(prior.get(id)||0),0)
      const label=(level?'Level '+level+' · ':'')+(e?count+' / ':'')+uoc+' UOC'
      const choices=units.map(id=>s.courses[id]?action('course:'+s.id+':'+id,id,'inline'):esc(id))
      return '<div><p class="'+(e&&count>=uoc?'ok':'subtle')+'">'+label+'</p><div class="next">'+choices.join(' ')+'</div></div>'
    })
    return '<section><h4>'+esc(c.creditTitles[i])+'</h4>'+groups.join('')+'</section>'
  })
  const links=c.disciplines.map(id=>link('https://www.handbook.unsw.edu.au/undergraduate/specialisations/2027/'+id,id))
  return '<details class="group subject-lists"><summary>查看可计入的先修课与官方清单</summary>'+
    (rows.length>1?'<p class="subtle">任选一条路径，满足其中每项学分要求。</p>':'')+rows.join('')+
    '<h4>2027 官方清单</h4><div class="next">'+links.join(' ')+'</div></details>'
}
function detail(s,code,p=-1,id=-1) {
  const m=models[p], e=m && findEntry(m,id)
  const c=s.courses[code], name=meta[s.id].name
  const prereq = (k,label) => (c[k]||[]).map(rule=>{
    const codes=group(rule)
    const done = e && m.entries.some(o=>codes.includes(o.code) && (k==='pre'?completedBefore(o,e.index):o.index<=e.index))
    const targets = codes.map(cid=>s.courses[cid]?action('course:'+s.id+':'+cid,cid,'inline'):esc(cid))
    return `<li class="${e?(done?'ok':'warn-text'):''}">${icon(e?(done?'circle-check':'circle-alert'):'git-branch',16)}<div>${label} ${targets.join(' 或 ')}</div></li>`
  }).join('')
  const meets=e && credits(m.entries.filter(x=>completedBefore(x,e.index)))>=c.min
  const min=c.min?`<li class="${e?(meets?'ok':'warn-text'):''}">${icon('layers-3',16)}开课前至少取得 ${c.min} ${s.unit}</li>`:''
  const exclude=c.exclude?.length ? `<li>${icon('circle-minus',16)}不可重复计分或互斥 · ${esc(c.exclude.join('、'))}</li>`:''
  const directional=(c.notBefore?.length?'<li>不可先于 '+esc(c.notBefore.join('、'))+' 修读</li>':'')+(c.notAfter?.length?'<li>不可在 '+esc(c.notAfter.join('、'))+' 之后修读</li>':'')+(c.notWith?.length?'<li>不可与 '+esc(c.notWith.join('、'))+' 同期修读</li>':'')
  const conditions=prereq('pre','先修')+prereq('co','先修或同修')+min+exclude+directional
  const next=m?.entries.filter(o=>[...o.course.pre||[],...o.course.co||[]].some(r=>group(r).includes(code)))||[]
  const future=s.id==='unsw'?'2028 年起双学期开课时间待确认。':'之后年份按 2027 资料推演。'
  const times=c.periods||c.terms?.filter(t=>s.id!=='unsw'||!t.match(/^S[12]$/)).join('、')
  const retired=s.id==='melb'&&c.blocked&&c.source==='listing'
  const original=retired?s.sources.find(src=>src.label==='2027 理科课程表')?.url||s.url:c.url
  const urls=link(original,retired?'查看校方停开记录':'打开官方 Handbook','btn primary')
  const buttons=reading?urls:(e&&e.code===code?action('edit:'+p+':'+id,icon('square-pen',16)+'调整课程','btn white'):
    action('place:'+s.id+':'+code,icon('plus',16)+'选入方案','btn white','',!!c.blocked))+urls
  show('课程详情',`
    ${m?outline(m,e):'<div class="context">'+name+' · 2027 Handbook</div>'}
    ${courseHeading(code,c)}
    <div class="facts">${e?badge(e.type):''}<span>${c.credit} ${s.unit}</span><span>Level ${c.level||level(code)}</span></div>
    ${ratingDetail(s.id,code)}
    ${s.id==='melb'?'<p class="subtle">'+esc(sourceLabel(s,c))+(c.quota?' · 名额受限':'')+(c.overseas?' · 境外授课':'')+'</p>':''}
    ${c.blocked?banner('lock-keyhole',esc(c.blocked),'warning'):c.review?banner('circle-alert',esc(c.review),'warning'):''}
    ${c.faculty||c.campus?'<p class="subtle">'+esc([c.faculty,c.campus].filter(Boolean).join(' · '))+'</p>':''}
    ${c.pools.length?'<div class="next">'+c.pools.map(k=>poolNames[k]?'<span class="tag">'+poolNames[k]+'</span>':'').join('')+'</div>':''}
    <h4>学习内容</h4><p>${esc(c.desc||'详见 2027 官方 Handbook 的课程概述、考核方式与学习目标。')}</p>
    <h4>先修与限制</h4>${c.requirement?'<p>'+esc(c.requirement)+'</p>':''}
    ${subjectLists(s,c,m,e)}
    ${conditions?'<ul class="checks">'+conditions+'</ul>':c.requirement?'':'<p>方案内未列出其他课程先修要求，入学背景及特殊限制请核对官方页面。</p>'}
    ${c.note?banner('circle-alert',esc(c.note),'warning'):''}
    ${c.approval?banner('circle-alert',esc(c.approval),'warning'):''}
    ${s.id==='melb'&&c.provenance?'<p class="subtle">'+esc(typeof c.provenance==='string'?c.provenance:Object.values(c.provenance).join(' · '))+'</p>':''}
    ${s.id==='melb'?'<p class="subtle">课程名单来自墨大手册。部分译名、摘要及标注待核实的条件采用 '+link('https://github.com/pickmysubjects/pickmysubjects.github.io','PickMySubjects')+' 2027 索引改编，'+link('https://creativecommons.org/licenses/by-nc-sa/4.0/','CC BY-NC-SA 4.0')+'。请点击原校链接确认。</p>':''}
    ${next.length?'<h4>本方案中的后续课程</h4><div class="next">'+next.map(o=>action('info:'+p+':'+o.id,o.code+' · '+stamp(o),'tag')).join('')+'</div>':''}
    ${!reading && models.length>1 && topics.some(t=>t.has(code))?'<div class="next">'+topics.map((t,k)=>t.has(code)?action('compare:'+k,icon('arrow-left-right',15)+'对标其他方案 · '+t.label,'inspect'):'').join('')+'</div>':''}
    <h4>开课参考</h4><p>${times?'2027 · '+esc(times)+'。':'实际开课学期以校方时间表为准。'} ${future}</p>
    <div class="official">${link(original,original)}</div>`,{buttons})
}
function editSlot(m,p,e) {
  const {id,code,course:c,slot,type}=e
  if(e.extra)return extraModule(m,p,code)
  if(!code)return pick(m,p,e)
  if(isChoice(slot)) return pick(m,p,e)
  show('调整课程',outline(m,e)+courseHeading(code,c)+banner('lock-keyhole',esc(type)+' · 这门课属于所选路径的固定课程。你可以调整学期，或暂时留空后再补回。')+
    menu('info:'+p+':'+id,'book-open','课程详情','查看 AI 科研适配度、课程内容、先修及官方链接')+
    menu('swap:'+p+':'+id,'arrow-left-right','调整学期','与其他学期的等学分课程交换位置')+
    menu('clear:'+p+':'+id,'trash-2','暂时移除','保留该课程的位置，标记为待选'))
}

function pick(m,p,e) {return chooseCourse(show,m,p,e)}
function extraModule(m,p,code){
  const c=m.school.courses[code]
  const current=m.plan.modules?.[code]
  const periods=new Map([...m.slots.map(e=>e.basePeriod||e),...specialPeriods(m.school,m.track)].map(t=>[timeCode(t.year,t.term),t]))
  const sorted=[...periods].filter(([,t])=>c.terms.includes(t.term)).sort((a,b)=>a[1].index-b[1].index)
  const next=time=>{
    const modules={...m.plan.modules}
    if(time)modules[code]=time
    else delete modules[code]
    return {...m.plan,modules}
  }
  const actions=sorted.map(([time,t])=>{
    const error=blockReason(m,next(time))
    return action('moduleTime:'+time,'<span class="text"><b>'+stamp(t)+'</b><small>'+esc(error||formatTerm(t.term))+'</small></span>'+icon(time===current?'check':'plus',16),'menu-line','',time===current||!!error)
  })
  show('零学分模块',outline(m)+courseHeading(code,c)+banner('info',esc([c.note,c.review].filter(Boolean).join(' ')))+actions.join(''),{
    buttons:(current?action('moduleTime:','移出草稿','btn white danger'):'')+link(c.url,'官方 Handbook'),
    onMount(){
      for(const b of dialog.querySelectorAll('[data-act^="moduleTime:"]'))b.onclick=()=>{
        const time=b.dataset.act.split(':')[1]
        confirmAction('调整零学分模块',outline(m)+'<p>'+esc(code+' · '+(time||'将移出课表并重新核查其他课程'))+'</p>',time?'仅加入草稿':'移除',()=>update(p,next(time),'已调整附加模块'))
      }
    }})
}
function swapDialog(m,p,e) {
  const targets=m.slots.filter(o=>!o.extra && o.index!==e.index && e.baseTarget===o.baseTarget && o.id<100 && !m.plan.times?.[e.root] && !m.plan.times?.[o.root])
  const body=targets.map(o=>{
    const error=blockReason(m,swap(m.plan,e.pos,o.pos))
    return action('exchange:'+p+':'+e.id+':'+o.id,
      `<span class="text"><b>${stamp(o)}　${o.code||'待选'} · ${esc(o.course?.zh||o.type)}</b><small class="${error?'warn-text':'ok'}">${esc(error||'可交换')}</small></span>`+
      icon(error?'lock-keyhole':'arrow-left-right',16),'menu-line','',!!error)
  }).join('')
  show('调整学期',outline(m,e)+`<h3>${e.code||'待选'} · ${esc(e.course?.zh||e.type)}</h3><p>交换等额课位，已拆分的课程随整组移动。会检查两个学期和后续课程。</p>`+(body||banner('info','没有相同学分的其他位置。'))+optionalPeriods(m,p,e))
}
function clearSlot(m,p,e) {
  const next=replace(m.plan,e.id,null)
  const list=newIssues(m,next)
  const body=`<p>${e.code} 将从 ${stamp(e)} 暂时移除，保留待选位置。</p>`+
    (list.length?banner('triangle-alert','以下条件将不再满足，补选前会标记为冲突。','warning')+problemList(list,p):'')
  confirmAction('暂时移除课程',body,'移除并留空',()=>update(p,next,'已保留待选位置，可随时撤销'))
}

function menu(id,symbol,title,desc='',selected=false) {
  return action(id,icon(symbol,20)+`<span class="text"><b>${esc(title)}</b>${desc?'<small>'+esc(desc)+'</small>':''}</span>`+icon(selected?'check':'chevron-right',16),'menu-line'+(selected?' checked':''))
}
function addProgram() {
  show('添加对比',`<p>可再次添加同一所大学，对比不同方向。最多并排规划 ${maxPanels} 个项目。</p>`+
    catalog.map(s=>action('addtrack:'+s.id,`<span class="art"></span><b>${meta[s.id].name} · ${meta[s.id].cn}</b><span>${meta[s.id].degree} · ${s.code}</span>`,'campus sample '+s.id)).join(''))
}
function applyResearch(p,adjust=false){
  if(p<0&&plans.length>=maxPanels)return toast('请先移除一个对比项目，再添加墨大方案')
  const m=models[p]
  if(m&&m.school.id!=='melb')return
  const next=researchPlan(schools.melb,adjust,m?.plan.marks)
  const apply=()=>{
    view=0
    if(adjust||year===3)year=1
    if(m)update(p,next,adjust?'已补齐先修，保留两门科研课':'已套用墨大推荐原版，共 24 门课')
    else{
      activeColumn=plans.length
      push([...plans,next],'已添加墨大推荐课表')
    }
    resetView()
  }
  if(m&&!m.researchVersion){
    return confirmAction('套用墨大 AI 科研推荐课表？',
      '<p>只替换这栏墨大三年的课程，保留成绩假设和其他学校的安排。可通过撤销恢复。</p>'+
      '<p>24 门课包含大二下 COMP30013 和大三下 SCIE30001。原版缺少 COMP30026 的先修 MAST20036，套用后可一键补齐。</p>',
      '套用推荐',apply)
  }
  apply()
}
function chooseTrack(s,p) {
  const info=meta[s.id],current=models[p]?.track
  const html=banner('git-branch',info.guide)+
    (s.areas.length?menu('areas:'+p+':'+s.id,'library',areaButton(s),'查看课程组、学分和手册，按目录自选'):'')+
    '<h4>'+(s.id==='unsw'?'学位专业方向':'预排示例')+'</h4>'+
    (s.id==='melb'?menu('melbResearch:'+p,'graduation-cap','计算与软件系统 · AI 科研推荐','按评分页的 24 门课排入六个学期，含两项科研申请',models[p]?.researchVersion==='original'):'')+
    s.tracks.map((t,i)=>t.id==='open'?'':menu('settrack:'+p+':'+s.id+':'+i,'graduation-cap',t.zh,t.name,current?.id===t.id)).join('')+
    `<div class="links">${link(s.url,'查看学位 Handbook')}${action('scope:'+s.id,'数据覆盖与规则来源','inspect')}</div>`
  show(info.name+' · '+info.label,html)
}
function pickAreas(s,p){
  if(s.id==='anu')return areaPage(s,p,0)
  const m=models[p]
  const rows=s.areas.map((a,i)=>({a,i,fit:areaFit(s,m?.track,a)}))
  let q='',kind=''
  function draw(){
    const filtered=rows.filter(({a})=>(!kind||kind===a.kind)&&matches(a.id,a,q))
    const priority=row=>row.a.blocked?3:row.fit?2:row.a.review?1:0
    filtered.sort((x,y)=>priority(x)-priority(y))
    filtered.sort((x,y)=>Number(m?.areas.includes(y.a)||0)-Number(m?.areas.includes(x.a)||0))
    $('#areaList').innerHTML='<p class="subtle">'+filtered.length+' 个方向或分支（含需核实及仅供查阅的条目）</p>'+
      filtered.map(({a,i,fit})=>menu('area:'+p+':'+s.id+':'+i,'graduation-cap',
        (a.zh||a.name)+' · '+kindNames[a.kind], [a.zh?a.name:'',a.id,a.credit+' '+s.unit,
        a.blocked?'仅供查阅':fit?'当前路径学分不足':a.review?'待核实':''].filter(Boolean).join(' · '),m?.areas.includes(a))).join('')
  }
  const kinds=[...new Set(s.areas.map(a=>a.kind))]
  show(meta[s.id].name+' · '+areaButton(s),
    `<div class="pick-tools area-tools">${field('findArea','搜索中文、英文或方向代码')}${select('areaKind','全部类型',kinds.map(k=>[k,kindNames[k]]))}</div><div id="areaList"></div>`,{
      onMount(){
        $('#findArea').value=q
        $('#areaKind').value=kind
        $('#findArea').oninput=e=>{q=e.target.value;draw()}
        $('#areaKind').onchange=e=>{kind=e.target.value;draw()}
        draw()
      },
      buttons:action('scope:'+s.id,icon('info',16)+'覆盖与来源','btn white')
    })
}
function areaPage(s,p,k) {
  const a=s.areas[k],m=models[p],chosen=m?.areas.includes(a)
  const flexible=s.id==='melb'&&a.kind==='major'&&chosen&&m.plan.track!=='open'
  const last=(s.id==='melb'||s.id==='anu')&&a.kind==='major'&&chosen&&!flexible
  const btn=flexible?'转为自选课表':last?'当前主修':chosen?'移除此方向':a.kind==='major'?'选作主修':a.kind==='minor'?'加入辅修':'选作专项'
  show(kindNames[a.kind]+'要求',areaDetails(m,s,a,m?.entries||[],m&&!chosen),
    {buttons:action('back','返回','btn white')+action('selectArea:'+p+':'+s.id+':'+k,btn,'btn primary','',!!a.blocked||!!last)})
}
function selectArea(s,p,k) {
  const area=s.areas[k],m=models[p]
  const old=m?.areas||[]
  const removing=old.includes(area)&&!(s.id==='melb'&&area.kind==='major')
  let areas=old.filter(a=>a!==area && (area.kind==='minor'||a.kind!==area.kind))
  if(s.id==='melb'&&area.kind==='major'&&!old.includes(area)&&m?.plan.track!=='open')areas=[]
  if(!removing)areas.push(area)
  const fail=msg=>show('无法应用',banner('circle-alert',esc(msg),'warning'),{buttons:action('back','返回选择','btn white')})
  if(areas.filter(a=>a.kind==='minor').length>2)return fail('此方案最多排两个辅修。请先移除一个。')
  areas.sort((a,b)=>Number(b.kind==='major')-Number(a.kind==='major'))
  let next=m?.plan||preset(s)
  let info=''
  if(s.id==='melb') {
    const major=areas.find(a=>a.kind==='major')
    if(!major) {
      const main=s.areas.find(a=>a.kind==='major' && a.name.toLowerCase().trim()===m?.track.name.split(' · ')[0].toLowerCase())
      if(!main)return fail('请先在主修目录中指定一个主修，再添加本科专项。')
      areas.unshift(main)
    }
    if(next.track!=='open') {
      const fresh=preset(s,s.tracks.find(t=>t.id==='open'))
      if(m){
        const occupied=m.slots.find(e=>e.code==='SCIE10005')
        const position=occupied?.pos??0
        const order=swap(fresh,0,position).order
        const picks=fresh.picks.slice()
        for(const e of m.slots){
          if(e.pos===position||!e.code||e.id>=100)continue
          const newId=order[e.pos]
          if(s.tracks.at(-1).plan[0][0][1].allowed.has(e.code))picks[newId]=e.code
        }
        next={...fresh,order,picks,marks:next.marks}
        info='将转入自选课表并尽量保留原课程，未匹配的学分位置会留空。可在方向进度中逐组补课。'
      }else next=fresh
    }
  }else if(s.id==='monash' && !['project','ibl'].includes(next.track)){
    const base=s.tracks.find(t=>t.id===(next.track.startsWith('ibl')?'ibl':'project'))
    next={...preset(s,base),marks:next.marks}
    info='当前示例已内置主修。自选时先恢复同一实践路径的基础课表，再应用你选择的方向。'
  }
  next={...next,areas:areas.map(a=>a.id)}
  let output
  try {output=lookup(next)}catch(err){return fail(err.message)}
  const collision=output.issues.find(i=>i.reason.includes('不能搭配')||i.reason.includes('不能同时选修')||i.reason.includes('只能选择一个分支'))
  if(collision)return fail(collision.reason)
  const add=(blank=false)=>{
    if(blank){
      next={...preset(s,s.tracks.find(t=>t.id==='open')),areas:next.areas,marks:next.marks}
      output=lookup(next)
    }
    if(!m){
      if(plans.length>=maxPanels)return
      activeColumn=plans.length
      push([...plans,next],'已添加 '+output.track.zh)
    }else update(p,next,removing?'已移除方向':'已更新方向')
    if(output.areas.length)showProgress(output,activeColumn)
  }
  const missing=output.progress.reduce((n,r)=>n+r.short.length,0)
  const sections='<p>'+esc(info||'保留当前课表，并按所选方向重新检查课程。')+'</p>'+
    (missing?banner('circle-alert','当前还差 '+missing+' 组方向学分，应用后需继续选课。','warning'):'')+
    (areaFit(s,output.track,area)&&!removing?banner('circle-alert',esc(areaFit(s,output.track,area)),'warning'):'')+
    (area.review&&!removing?banner('info',esc(area.review)):'')
  const title=removing?'移除方向？':'应用 '+(area.zh||area.name)+'？'
  if(s.id==='melb'&&m&&!removing&&area.kind==='major') {
    show(title,sections,{buttons:action('back','取消','btn white')+action('blankArea','仅保留必修','btn white')+action('keepArea','保留已选课程','btn primary'),
      onMount(){
        $('[data-act="blankArea"]').onclick=()=>add(true)
        $('[data-act="keepArea"]').onclick=()=>add()
      }})
  }else confirmAction(title,sections,!removing&&(area.review||areaFit(s,output.track,area))?'仅加入草稿':'应用到课表',()=>add())
}

function showProgress(m,p) {
  const progress=m.progress.map(r=>{
    const area=r.area
    return menu('area:'+p+':'+m.school.id+':'+m.school.areas.indexOf(area),'graduation-cap',
      (area.zh||area.name)+' · '+r.points+' / '+area.credit+' '+m.school.unit,
      r.short.length?'还有 '+r.short.length+' 个课程组未满，点击逐组查看':'已达到录入的课程组额度，仍须核实附加要求')
  }).join('')
  show('方向与学分进度',outline(m)+progress+
    (m.warnings.length?banner('info',m.warnings.map(esc).join('<br>')):'')+
    '<h4>学位额度</h4>'+degreeStats(m),
    {buttons:action('areas:'+p+':'+m.school.id,'方向目录','btn white')+action('audit:'+p,icon('list-checks')+'选课检查','btn primary')})
}
function setTrack(s,t,p) {
  if(models[p]?.track.id===t.id)return close()
  const next=preset(s,t)
  if(p===-1 && plans.length<maxPanels) {
    activeColumn=plans.length
    return push([...plans,next],'已添加 '+meta[s.id].name+' · '+t.zh)
  }
  if(!models[p])return
  const changed=JSON.stringify(plans[p])!==JSON.stringify(preset(s,models[p].track))
  const commit=()=>update(p,next,'已切换到 '+t.zh)
  if(changed) confirmAction('切换至'+t.zh+'？','<p>本栏将使用新方向的完整示例课表，替换之前的手动调整。可通过撤销恢复。</p>','切换方向',commit)
  else commit()
}
function settings(m,p) {
  const menuItem=(id,ic,title,desc)=>menu(id+':'+p,ic,title,desc)
  show('方案设置',outline(m)+
    menu('areas:'+p+':'+m.school.id,'library',areaButton(m.school),'从 2027 年目录中选配')+
    m.school.lists.zero.map(code=>menuItem('module:'+code,'plus',code+' · 零学分模块',m.school.courses[code].zh)).join('')+
    menuItem('audit','list-checks','选课检查','检查缺课、先修顺序和需人工复核的条件')+
    menuItem('marks','calculator','成绩假设','选填成绩，模拟均分、背景或单科门槛')+
    menuItem('degree','graduation-cap','学位要求','明确进阶、毕业要求及官方来源')+
    menuItem('core','list-restart','只预填固定课','还原建议学期，留空所有可换课的位置')+
    menuItem('empty','square-pen','从空白课表开始','保留课程结构，手动选入所有科目')+
    (m.school.id==='melb'&&m.track.id==='open'?menuItem('melbResearch','rotate-ccw','套用 AI 科研推荐课表','填入评分页三年共 24 门课'):menuItem('sample','rotate-ccw','恢复示例方案','重置这个项目的全部学年'))+
    (p>0?menuItem('left','arrow-left','向左移一栏',''):'')+
    (p<plans.length-1?menuItem('right','arrow-right','向右移一栏',''):'') )
}
function problemList(list,p) {
  return list.map(i=>i.marks?menu('marks:'+p,'calculator',i.code||'学位成绩门槛',i.reason):i.id<0?banner('circle-alert',esc(i.reason),'warning'):menu('edit:'+p+':'+i.id,'circle-alert',i.code+' · '+stamp(findEntry(models[p],i.id)),i.reason)).join('')
}
function audit(m,p) {
  const {school:s,entries,issues,slots,missing,total}=m
  const reasons=new Map(m.reviews.map(({e,reason})=>[e.id,reason]))
  const notes=entries.filter(e=>e.course.note||reasons.has(e.id))
  show('选课检查',outline(m)+
    `<h3>${total} / ${s.total} ${s.unit} · ${missing} 门待选</h3>`+
    (issues.length?problemList(issues,p):banner('info','已录入的规则未发现冲突。此为规划草稿，尚未核实的条件见下方。'))+
    (missing?'<h4>待选课程</h4>'+slots.filter(e=>!e.code).map(e=>menu('pick:'+p+':'+e.id,'plus',stamp(e)+' · '+e.type,e.slot.options?'从选修列表中选择':e.slot.code)).join(''):'')+
    menu('marks:'+p,'calculator','成绩假设','选填成绩，检查已收录的分数门槛')+
    '<h4>需自行确认</h4>'+banner('circle-alert','模拟假设已按时通过。成绩门槛、审批、个人背景、课表冲突和未来开课时间需向学校核实。','warning')+
    (m.warnings.length?banner('circle-alert',m.warnings.map(esc).join('<br>'),'warning'):'')+
    (m.progress.length?menu('progress:'+p,'graduation-cap','方向与学分进度','逐组查看必修、选修和剩余额度'):'')+
    (m.track.note?'<p>'+esc(m.track.note)+'</p>':'')+
    notes.map(e=>menu('info:'+p+':'+e.id,'info',e.code+' · '+e.course.zh,[...new Set([reasons.get(e.id),e.course.note].filter(Boolean))].join(' '))).join(''),
    {buttons:action('degree:'+p,icon('graduation-cap')+'学位规则与来源','btn white')+link(s.url,'Handbook','btn primary')})
}
function gradeFields(s,plan){
  const rows=fields[s.id].slice()
  const keys=new Set(rows.map(([key])=>key))
  function add(code,advice){
    if(!s.courses[code]||keys.has(code))return
    rows.push([code,code,advice])
    keys.add(code)
  }
  const codes=plan.picks.flat().filter(Boolean)
  if(s.id==='unsw'){
    for(const code of codes){
      if(/^MATH2/.test(code))add(code,'用于二级数学均分和后续数学先修门槛')
      for(const [prior,mark] of Object.entries(s.courses[code]?.passMarks||{})){
        if(codes.includes(prior))add(prior,'用于 '+code+' 的先修路径时至少 '+mark+' 分')
      }
    }
    return rows
  }
  const visit=(rule,target)=>{
    if(!rule||typeof rule!=='object')return
    if((rule.course||rule.unit)&&rule.mark)add(rule.course||rule.unit,'用于 '+target+' 的成绩路径，须达到 '+rule.mark+' 分')
    if(rule.above)for(const c of codes){
      if(c.startsWith(rule.prefix)&&s.courses[c]?.level===rule.level)add(c,'用于 '+target+' 时须高于 '+rule.above+' 分')
    }
    if(rule.minMarks)for(const c of codes){
      if(rule.units.includes(c))add(c,'用于 '+target+' 的先修成绩，至少 '+rule.minMarks+' 门达到 '+rule.threshold+' 分')
    }
    if(rule.average)for(const c of codes){
      if(rule.levels&&!rule.levels.includes(s.courses[c]?.level))continue
      if(rule.units&&!rule.units.includes(c))continue
      if(rule.prefixes&&!rule.prefixes.some(p=>c.startsWith(p)))continue
      add(c,'用于 '+target+' 的平均分检查')
    }
    for(const child of rule.all||rule.any||[])visit(child,target)
  }
  for(const code of codes){
    const c=s.courses[code]
    for(const rule of [...c?.pathways||[],...c?.pathway||[],...c?.concurrentPathway||[]])visit(rule,code)
  }
  return rows
}
function markDialog(m,p) {
  const rows=gradeFields(m.school,m.plan).map(([key,label,advice,max=100])=>
    `<label class="mark-field"><span class="text"><b>${label}</b><small>${advice}</small></span>
    <input type="number" min="0" max="${max}" step="any" name="${key}" aria-label="${label}" value="${m.plan.marks?.[key]??''}" placeholder="–" inputmode="decimal"></label>`).join('')
  show('成绩假设',outline(m)+banner('calculator','选填模拟分数，留空时假设满足相应成绩要求。仅检查以下门槛，仍假设所有已选科目按时通过。数值仅保存在本地，本栏重置或换方向时清除。')+
    '<form id="marks">'+rows+'</form>',{
    buttons:action('resetMarks','清空','btn white')+'<button class="btn primary" type="submit" form="marks">应用并检查</button>',
    onMount(){
      const form=$('#marks')
      $('[data-act="resetMarks"]').onclick=()=>form.querySelectorAll('input').forEach(el=>el.value='')
      form.onsubmit=e=>{
        e.preventDefault()
        const marks={}
        for(const [k,v] of new FormData(form))if(v!=='')marks[k]=Number(v)
        const next={...m.plan,marks}
        update(p,next)
        audit(models[p],p)
      }
    }
  })
}

const records=searchable(catalog)
const criteria={query:'',school:'',pool:'',level:'',state:'',limit:48}
function renderLibrary() {
  main.innerHTML=titleBar('课程库',action('coverage',icon('database',16)+'收录范围与来源','btn white'),records.length.toLocaleString()+' 条记录')+
    libraryFilters(records)+
    `<div class="guide lib-guide"><span><b id="count"></b> · <span id="recordScope"></span></span>${action('exportCatalogue',icon('file-spreadsheet',16)+'导出筛选结果','inspect')}</div>
    <div class="lib-grid" id="results"></div><div id="more"></div>`
  for(const [id,key] of [['search','query'],['schoolFilter','school'],['poolFilter','pool'],['levelFilter','level'],['stateFilter','state']]){
    $('#'+id).value=criteria[key]
    $('#'+id).oninput=e=>{criteria[key]=e.target.value;renderResults(records,criteria)}
  }
  renderResults(records,criteria)
}
function compare(index) {
  let current=index
  show('课程对标',`<div class="topic-tabs">${topics.map((t,i)=>action('topic:'+i,t.label,'topic')).join('')}</div>
    <p class="subtle">按学习内容归类，统计当前方案中对应的课程。一门课可涉及多个领域。此处不代表学分互认。</p>
    <div id="comparison"></div>`,{wide:true,onMount(){
      const update=()=>{
        dialog.querySelectorAll('.topic').forEach((b,i)=>{
          b.classList.toggle('on',i===current)
          b.onclick=()=>{current=i;update()}
        })
        $('#comparison').innerHTML=comparison(models,topics[current])
      }
      update()
    }})
}
function help() {
  show('使用说明',`
    <h3>先看示例，再排自己的课</h3>
    <p>默认按 2027 年初入学排好全部学年。选择 Year 1 至 Year 4 逐年对比，点「四年总览」可查看完整路径。</p>
    <h4>添加、移除与切换</h4><p>点「添加对比」可再选一次同校的不同方向。点击每栏的方向名称切换方案，右上角 × 可移除该栏。在窄屏上可横滑切换。</p>
    <h4>按专业自选</h4><p>各栏下方可以查看已收录的方向与课程组。ANU 预设计算机科学主修，AI 科研是选课建议。选择后查看课程组，点击组内科目可以选入自己的课表。选修可以用不同学分的科目组合，同学期有足够同类空位时可合并额度。特殊教学期从「调整学期」进入。</p>
    <h4>换课与调整学期</h4><p>点课程右侧的 ⓘ 查看内容、条件与官方链接。有下拉箭头的课程可以换选。点击课程也能调整学期或留空。点方向旁的 ··· 可以只预填固定课，或从空白模板开始。</p>
    <h4>检查与保存</h4><p>系统按先后顺序检查已录入的先修、同修、互斥、开课学期和学分要求。留空可能造成后续冲突，点「选课检查」可逐项定位。撤销与重做只在本次页面有效。</p>
    ${banner('info','本工具用于模拟，手册目录包含不同校区和开放条件的记录。待核实项目只用于草稿。学生背景、成绩、实习和学院批准、未来的实际开课及时间冲突须自行核对。仅读写当前浏览器的本地存储，分享链接包含方案内容。')}
    ${banner('circle-alert','Monash 的 FIT3191、FIT3192 先修替代尚需确认。UNSW 2028 年起单科开课学期未最终确定。各校差异请查阅学位要求。','warning')}`)
}
function exportMenu() {
  show('导出方案',menu('share','link-2','复制分享链接','含方向、课表和学年。成绩假设仅保存在本地，不随链接分享')+
    menu('csv','file-spreadsheet','下载 CSV','包含全部学年、中英文课名、先修条件及官方 URL')+
    menu('print','printer','打印或保存为 PDF','按学年分页，横向展示各个对比项目'))
}
function share() {
  const encoded=btoa(unescape(encodeURIComponent(JSON.stringify({plans:plans.map(({marks,...rest})=>rest),year,lang}))))
  const url=location.href.split('#')[0]+'#plan='+encoded
  const fallback=()=>show('复制分享链接','<p>请复制以下完整网址。</p><textarea readonly>'+esc(url)+'</textarea>',{onMount:()=>$('textarea').select()})
  if(!navigator.clipboard)return fallback()
  navigator.clipboard.writeText(url).then(()=>{close();toast('分享链接已复制')},fallback)
}
function importPlan() {
  if(!location.hash.startsWith('#plan='))return
  try{
    const data=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(6)))))
    const next=validatePlans(data.plans)
    confirmAction('打开分享方案',`<p>已收到 ${next.length} 个对比项目。打开时会替换本地课表，本次可撤销。</p>`+
      next.map(plan=>'<p>'+meta[plan.id].name+' · '+esc(lookup(plan).track.zh)+'</p>').join(''),'打开方案',()=>{
      year=[0,1,2,3].includes(data.year)?data.year:0
      lang=data.lang==='en'?'en':'zh'
      view=0
      push(next,'已打开分享方案')
    })
  }catch{toast('分享链接无效或版本已更新，保留当前方案')}
  history.replaceState(null,'',location.pathname+location.search)
}

function csv() {
  const lines=[['项目','大学','学位代码','学位名称','方向','Year','年份','学期','类别','课程代码','中文课名','Course','学分','单位','先修','先修或同修','最低累计学分','手册链接','需核实','课表冲突','额外条件','资料来源','AI 科研适配评级','适配总分','AI 科研选题',...dim]]
  const req=arr=>(arr||[]).map(r=>group(r).join(' / ')).join(' + ')
  models.forEach(({school:s,track:t,slots,issues},i)=>slots.forEach(e=>{
    const c=e.course
    lines.push([i+1,meta[s.id].name,s.code,s.name,t.zh,e.year-entryYear+1,e.year,e.term,e.type,e.code||'待选',c?.zh,c?.name,c?.credit??0,s.unit,req(c?.pre),req(c?.co),c?.min,c?.url,[c?.note,c?.review,c?.approval,e.year>2027?'未来学期开课待核实':''].filter(Boolean).join(' / '),issues.filter(p=>p.id===e.id || p.id===-1).map(p=>p.reason).join(' / '),c?.requirement,c?.source,...ratingColumns(s.id,e.code)])
  }))
  downloadTable(lines,routeMode?'CourseMap-AI-'+(matched?'matched':'engineering')+'-2027.csv':'CourseMap-2027.csv')
}
function exportCatalogue(){
  const lines=[['项目','代码','课程名称','中文参考名','学分','单位','候选类别','校区','2027 教学期','资料状态','限制与待核实事项','先修','同修','互斥','最低学分','附加要求','Handbook','改编数据许可','AI 科研适配评级','适配总分','AI 科研选题',...dim]]
  const req=arr=>(arr||[]).map(r=>group(r).join(' / ')).join(' + ')
  for(const [code,c,s] of criteria.rows){
    lines.push([s.code,code,c.name,c.zh===c.name?'':c.zh,c.credit,s.unit,c.pools.map(k=>poolNames[k]).join(' / '),c.campus,
      c.periods||actualPeriods(s,c).join(' / '),sourceLabel(s,c),[c.blocked,c.review,c.approval,c.note].filter(Boolean).join(' '),
      req(c.pre),req(c.co),c.exclude?.join(' / '),c.min,c.requirement,c.url,
      s.id==='melb'?'部分译名、摘要、待核实条件改编自 © PickMySubjects contributors · CC BY-NC-SA 4.0 · https://creativecommons.org/licenses/by-nc-sa/4.0/ · https://github.com/pickmysubjects/pickmysubjects.github.io':'',...ratingColumns(s.id,code)])
  }
  downloadTable(lines,'CourseMap-2027-catalogue.csv')
}
function downloadTable(lines,file){
  const escapeCell=x=>{
    const value=String(x??'')
    return '"'+(/^[=+@\-]/.test(value.trimStart())?"'":"")+value.replaceAll('"','""')+'"'
  }
  const data=lines.map(line=>line.map(escapeCell).join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+data],{type:'text/csv;charset=utf-8'}))
  a.download=file
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  close()
}

document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-act]')
  if(!btn||btn.disabled)return
  if(btn.tagName==='A'){
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
    e.preventDefault()
  }
  const [cmd,x,y,z]=btn.dataset.act.split(':')
  const p=Number(x), id=Number(y)
  const m=models[p], slot=m&&findEntry(m,id)
  if(cmd==='edit'&&e.target.closest('.ai-grade'))return detail(m.school,slot.code,p,id)
  switch(cmd) {
    case 'close':return close()
    case 'back':return goBack()
    case 'nav':view=p;activeColumn=0;render();return resetView()
    case 'column':{
      const rail=$('.rail')
      activeColumn=p
      rail.scrollTo({left:rail.children[p].offsetLeft-rail.firstElementChild.offsetLeft,behavior:'smooth'})
      document.querySelectorAll('.panels-nav .pill').forEach((b,j)=>b.classList.toggle('current',j===p))
      return
    }
    case 'help':return help()
    case 'researchCourses':
      Object.assign(criteria,{query:'',school:'',pool:'',level:'',state:'research'})
      view=1
      render()
      return resetView()
    case 'ratingSummary':return openRatingSummary(show,models,year===3?4:3)
    case 'resetRoutes':return confirmAction('重置这一组 AI 路线副本？','<p>将恢复这四条路线的示例课表。四校主页与另一组 AI 选修副本不受影响。</p>','确认重置',()=>push(create(),'已恢复路线副本'))
    case 'jump':
    case 'year':close();view=0;year=p;render();return resetView()
    case 'lang':lang=x;return render()
    case 'undo':
    case 'redo':{
      const [from,to]=cmd==='undo'?[undo,redo]:[redo,undo]
      if(from.length){to.push(plans);plans=from.pop();render();toast(cmd==='undo'?'已撤销':'已重做')}
      return
    }
    case 'add':return addProgram()
    case 'remove':
      if(plans.length===1)return toast('请至少保留一个对比项目，可先添加其他项目')
      return push(plans.filter((_,i)=>i!==p),'已移除 '+meta[m.school.id].name+'，可点击撤销恢复')
    case 'left':
    case 'right':{
      const index=p+(cmd==='left'?-1:1), next=plans.slice()
      ;[next[p],next[index]]=[next[index],next[p]]
      activeColumn=index
      return push(next)
    }
    case 'melbResearch':return applyResearch(p)
    case 'melbFix':return applyResearch(p,true)
    case 'settings':return settings(m,p)
    case 'track':return chooseTrack(m.school,p)
    case 'addtrack':return chooseTrack(schools[x],-1)
    case 'settrack':return setTrack(schools[y],schools[y].tracks[+z],p)
    case 'empty':
    case 'sample':
    case 'core':return confirmAction('重置本项目的所有学年？',outline(m)+'<p>将替换这一栏的选课调整，其他方案保持不变。</p>','确认重置',()=>update(p,{...preset(m.school,m.track,cmd),areas:m.plan.areas},'已重置此方案'))
    case 'info':return detail(m.school,slot.code,p,id)
    case 'preview':return detail(m.school,z,p,id)
    case 'place':return placeCourse(show,models,schools[x],y)
    case 'scope':return show('目录与来源',coverage(schools[x]))
    case 'coverage':return show('收录范围与来源',catalog.map(coverage).join(''))
    case 'areas':return pickAreas(schools[y],p)
    case 'area':return areaPage(schools[y],p,+z)
    case 'selectArea':return selectArea(schools[y],p,+z)
    case 'progress':return showProgress(m,p)
    case 'libmore':criteria.limit+=48;return renderResults(records,criteria,false)
    case 'time':{
      const next=shifted(m.plan,slot.root,z)
      if(!blockReason(m,next))update(p,next,'已调整教学期，请核实实际开课日期')
      return
    }
    case 'course':return detail(schools[x],y)
    case 'degree':return show(meta[m.school.id].name+' · 学位要求',requirements(m,p))
    case 'all':return show('四年总览',overview(models,showGeneral),{wide:true,buttons:action('compare:0',icon('arrow-left-right',16)+'按课程领域对标','btn white')})
    case 'compare':return compare(p)
    case 'issues':return show('选课冲突',models.map((a,i)=>a.issues.length?outline(a)+problemList(a.issues,i):'').join(''))
    case 'marks':return markDialog(m,p)
    case 'audit':return audit(m,p)
    case 'module':return extraModule(models[+y],+y,x)
    case 'edit':return editSlot(m,p,slot)
    case 'pick':return pick(m,p,slot)
    case 'swap':return swapDialog(m,p,slot)
    case 'clear':return clearSlot(m,p,slot)
    case 'choose':
    case 'exchange':{
      const proposal=cmd==='choose'?proposeChoice(m,slot,z):null
      const next=proposal?.plan??swap(m.plan,slot.pos,findEntry(m,+z).pos)
      const why=proposal?.reason||blockReason(m,next)
      if(why)return toast(why)
      if(cmd==='choose'){
        const review=pendingText(m,slot,z)
        if(review||slot.code){
          const text='<p>'+esc(z+' · '+m.school.courses[z].zh)+' · '+stamp(slot)+'</p>'+
            (slot.code?'<p>替换 '+slot.code+' · '+esc(slot.course.zh)+'</p>':'')+
            (review?banner('circle-alert',esc(review),'warning'):'')
          return confirmAction(review?'尚需核实选课条件':'确认替换课程',text,review?'仅加入草稿':'确认替换',()=>update(p,next,'已更新 '+z))
        }
      }
      return update(p,next,cmd==='choose'?'已选入 '+z:'已交换两门课程的学期')
    }
    case 'export':return exportMenu()
    case 'share':return share()
    case 'csv':return csv()
    case 'exportCatalogue':return exportCatalogue()
    case 'print':close();window.print();return
  }
})
window.addEventListener('beforeprint',()=>{if(!reading)$('#printout').innerHTML=printable(models)})
window.addEventListener('afterprint',()=>$('#printout').replaceChildren())
if(!reading)window.addEventListener('hashchange',importPlan)
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&view!==1&&!dialog.open) {
    e.preventDefault()
    $(e.shiftKey?'[data-act="redo"]':'[data-act="undo"]').click()
  }
})
function openLinkedDirectory(){
  const query=new URLSearchParams(location.search)
  const school=query.get('library')
  if((school!=='all'&&!Object.hasOwn(schools,school))||location.hash.startsWith('#plan='))return
  criteria.school=school==='all'?'':school
  const state=query.get('state'),pool=query.get('pool')
  if(Object.hasOwn(poolNames,pool))criteria.pool=pool
  if(['open','review','notOffered','blocked','unverified','official','rated','research'].includes(state))criteria.state=state
  view=1
}
if(!reading){
  load()
  openLinkedDirectory()
  const target=plans.findIndex(plan=>plan.id===params.get('school'))
  if(target>=0)activeColumn=target
  if(applyMelbourne&&year===3)year=1
}
render()
if(!reading){
  if(applyMelbourne){
    if(!models.some(m=>m.researchVersion==='original'))applyResearch(models.findIndex(m=>m.school.id==='melb'))
    // Consume this entry action once so a refresh keeps later edits.
    const url=new URL(location.href)
    url.searchParams.delete('apply')
    history.replaceState(null,'',url)
  }
  importPlan()
}
else {
  const links=[...document.querySelectorAll('.route-jump a')]
  const markPosition=()=>{
    let current=0
    const atEnd=window.scrollY+innerHeight>=document.documentElement.scrollHeight-2
    links.forEach((a,i)=>{
      if(atEnd || $(a.hash).getBoundingClientRect().top<104)current=i
    })
    links.forEach((a,i)=>i===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
  }
  window.addEventListener('scroll',markPosition,{passive:true})
  window.addEventListener('resize',markPosition)
  markPosition()
}
