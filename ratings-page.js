import {referencePlans as db} from './data/ratings.js'
import {score,tier,dim,gradeNames,min,weights,general} from './ratings.js'
const $=x=>document.querySelector(x)
const esc=t=>String(t??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))
const web=(url,title)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(title)} ↗</a>`
const paths={list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',scale:'M3 6h10m4 0h4M3 12h3m4 0h11M3 18h10m4 0h4M13 4h4v4h-4zM6 10h4v4H6zM13 16h4v4h-4z',chart:'M4 4v16h17M8 15v-4m5 4V5m5 10V8',sort:'M5 3v17m-3-3 3 3 3-3M11 5h10m-10 6h7m-7 6h4',down:'m6 9 6 6 6-6',right:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',star:'M12 1c0 7 4 11 11 11-7 0-11 4-11 11 0-7-4-11-11-11 7 0 11-4 11-11Z',tick:'m4 12 5 5L20 6',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',book:'M12 6c-2-2-6-2-10-2v15c4 0 8 0 10 2 2-2 6-2 10-2V4c-4 0-8 0-10 2Zm0 0v15'}
const icon=k=>`<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const schools={anu:['ANU','澳大利亚国立大学','BSc Advanced · CS','ASCAD · CS','#d9f3ed','#106452','M3 22h24M4 20q1-11 11-11t11 11zM8 20q1-9 7-11 6 2 7 11M15 9v11M12 6h6'],unsw:['UNSW','新南威尔士大学','Advanced CS · AI','3779 · AI','#ffdf76','#503608','M5 24 14 7l9 17M8 19h12M4 27h21M21 7v6m-3-3h6'],monash:['Monash','莫纳什大学','AI Advanced','C3002 · AI','#dcecff','#0952a8','M4 24V6l11 13L26 6v18M9 24V17l6 7 6-7v7'],melb:['墨大','墨尔本大学','Computing & Software Systems','BSc · CSS','#e2e4fa','#273891','M4 7c5-2 8 0 11 3 3-3 6-5 11-3v16c-4-2-8-2-11 1-3-3-7-3-11-1zM15 10v14M8 11l3 1m-3 3 3 1M22 11l-3 1m3 3-3 1']}
const names=s=>schools[s.id],short=s=>names(s)[0]
const seal=s=>`<span aria-hidden="true" class="seal" style="--u:${names(s)[4]};--v:${names(s)[5]}"><svg viewBox="0 0 30 30"><path d="${names(s)[6]}" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`
const colors=[['#006250','#c9f4e8'],['#006653','#d7f5ed'],['#006356','#e5f7f1'],['#1e50aa','#dfebff'],['#305496','#e9f0fe'],['#3d5691','#eef3fb'],['#595888','#ebe9fc'],['#626487','#eeeff8'],['#5f647f','#f1f2f7'],['#6a5c4f','#f4eee6']]
const tiny=['适配','耐用','深度','科研','实践']
const mark=i=>`<span class="grade" style="--gc:${colors[i][0]};--gb:${colors[i][1]}">${gradeNames[i]}</span>`
const sum=(a,f)=>a.reduce((p,c)=>p+f(c),0), credits=a=>sum(a,c=>c.credit)
const mean=(a,f=score)=>Math.round(sum(a,c=>f(c)*c.credit)*100/credits(a))/100
const pc=(v,t)=>t?(Math.round(v*1000/t)/10).toFixed(1)+'%':'—'
const perc=(a,fn)=>pc(credits(a.filter(fn)),credits(a))
const currentView=()=>['#method','#result'].includes(location.hash)?location.hash.slice(1):'courses'
const initial=new URLSearchParams(location.search)
const state={view:currentView(),id:db.find(s=>s.id===initial.get('school'))?.id||'unsw',sort:'all',breadth:false,open:new Set(),years:initial.get('years')==='4'?4:3,omit:false,drill:'',prior:'courses'}
const selected=()=>db.find(x=>x.id===state.id)
const data=()=>db.filter(s=>s.years>=state.years).map(s=>({...s,rows:s.courses.filter(c=>c.year<=state.years&&(!state.omit||!general(c)))}))
const check=(id,label,on)=>`<label class="check"><input type="checkbox" id="${id}" ${on?'checked':''}><span class="rail"></span>${label}</label>`
const goldLabel=(s='AI 科研 · 需落实选题')=>`<span class="goldtag">${icon('star')}${s}</span>`
const jumpTop=()=>window.scrollTo({top:0,behavior:'instant'})
const emptyNote='学分按本校口径统计'
const range=i=>i===0?'≥ 90':i===9?'＜ 50':`${min[i]} 至 ＜${min[i-1]}`
const nav=()=>[['courses','list','课程评分'],['method','scale','评分标准'],['result','chart','结算']].map(([id,key,text])=>`<button data-view="${id}" aria-pressed="${state.view===id}" class="${id==='result'?'primary':''}">${icon(key)}${text}</button>`).join('')
const exportBtn=()=>`<button class="action outline" data-do="export">${icon('download')}导出 CSV</button>`
const header=(k,title,sub,actions='')=>`<div class="hero headline"><div><div class="eye">${k}</div><h1>${title}</h1><p class="sub">${sub}</p></div><div class="actions wrap">${actions}</div></div>`
const footer=(label='结算学分',go='result')=>`<div class="foot headline"><p class="sub">分数衡量课程与 AI 研究目标的匹配程度，不代表在校成绩、录取概率或学校排名。</p><button class="action primary" data-view="${go}">${label} ${icon('right')}</button></div>`
const courseKey=(s,c)=>s.id+'-'+c.code
const refs=s=>s.links.map(([a,b])=>web(b,a)).join('')
function plan(s){
 return `<details class="note"><summary>${esc(s.name)} · ${s.years} 年 ${s.total} ${s.unit} <span class="hideSm">　查看选课假设与限制</span></summary><p>${esc(s.plan)}</p><p><b>需要确认　</b>${esc(s.risk)}</p><div class="refs">${refs(s)}</div></details>`
}
function breakdown(c){
 return `<div class="detail">
 <div class="headline"><h3>${esc(c.en)}</h3><span class="source">${esc(c.source)} · 证据${esc(c.confidence)} ${web(c.url,'课程原页')}${c.extra?web(c.extra,c.term?'完整手册':'补充依据'):''}${c.backup?web(c.backup,'往年摘要'):''}</span></div>
 <div class="dcols"><div><h4>课程内容</h4><p>${esc(c.content)}</p></div><div><h4>科研用途与局限　·　过时风险${c.scores[1]>=9?"低":c.scores[1]>=8?"较低":c.scores[1]>=6?"中等":"较高"}</h4><p>${esc(c.value)}</p></div></div>
 ${c.assessment?`<p class="sub" style="margin-bottom:6px"><b>考核　</b>${esc(c.assessment)}</p>`:''}<p class="sub"><b>选课前　</b>${esc(c.pre)}</p>
 <div class="sumline">${c.scores.map((n,i)=>`<span>${tiny[i]} ${n} × ${weights[i]/10} = <b>${+(n*weights[i]/10).toFixed(2)}</b></span>`).join('＋')}<b>合计 ${score(c).toFixed(2)} 分</b>${mark(tier(c))}</div></div>`
}
function row(c,s){
 const key=courseKey(s,c),opened=state.open.has(key),tags=`${c.research?goldLabel(c.research===2?'AI 科研':'AI 选题需批准'):''}${c.confidence==='低'?'<span class="confidence">证据有限</span>':''}`
 const meters=c.scores.map((v,i)=>`<span class="val ${v>=8.5?'strong':v<5?'faint':''}" aria-label="${dim[i]} ${v} 分">${v}<span class="meter"><i style="width:${v*10}%"></i></span></span>`).join('')
 return `<div class="item ${c.research?'gold':''} ${opened?'open':''}" id="${key}"><button class="grid row" data-course="${key}" aria-expanded="${opened}"><span class="coltitle"><span class="cname">${esc(c.cn)}${tags}</span><span class="meta"><span class="code">${c.code}</span>· ${esc(c.type)} · ${esc(c.field)}${c.term?" · S"+[c.term].flat().join(" + S"):""} <span class="onlymobile creditmini">· ${c.credit} ${s.unit}</span></span></span>
 <span class="credit">${c.credit}</span>${meters}<span class="tscore">${score(c).toFixed(2)}</span><span>${mark(tier(c))}</span><span class="arrow">${icon('down')}</span>
 <span class="onlymobile mobileVals" aria-hidden="true">${c.scores.map((n,i)=>`<span class="mobileVal">${tiny[i]} <b>${n}</b></span>`).join('')}</span></button>${opened?breakdown(c):''}</div>`
}
function masked(a,s){
 return `<div class="item masked"><button class="grid row" data-do="reveal"><b>${s.id==='melb'?'广度':'通识'} · ${a.length} 门 <span class="onlymobile"> · ${credits(a)} ${s.unit}</span></b><span class="credit">${credits(a)}</span><span class="masktxt"><span class="hideSm">评分已隐藏 · 仍计入完整学分</span><span class="show">显示评分</span></span><span class="arrow">${icon('down')}</span></button></div>`
}
function coursePage(){
 const s=selected(),rows=s.courses
 const tabs=db.map(x=>`<button class="school" data-school="${x.id}" aria-pressed="${s===x}">${seal(x)}<span><b>${x.id==='melb'?'墨大':short(x)}</b><span class="tick">${icon('tick')}</span><span class="sub">${names(x)[2]}</span><span class="abbr">${names(x)[3]}</span></span><span class="num">${x.years} 年 · ${x.courses.length} 门</span></button>`).join('')
 let blocks=Array.from({length:s.years},(_,i)=>[`${['一','二','三','四'][i]}年级`,rows.filter(c=>c.year===i+1)])
 if(state.sort==='score')blocks=[['按总分排序',[...rows].sort((a,b)=>score(b)-score(a))]]
 if(state.sort==='research')blocks=[['AI 科研选题',rows.filter(c=>c.research)]]
 if(state.sort==='area')blocks=[...new Set(rows.map(c=>c.field))].map(f=>[f,rows.filter(c=>c.field===f)])
 const groups=blocks.map(([label,list])=>{
   const broad=list.filter(general),sel=state.breadth?list:list.filter(c=>!general(c)),num=list.filter(c=>c.research).length
   return `<div class="year">${label}<small>${list.length} 门 · ${credits(list)} ${s.unit}</small><span class="rhs">${num?goldLabel('科研 '+credits(list.filter(c=>c.research))+' '+s.unit):''}</span></div>${sel.map(c=>row(c,s)).join('')}${!state.breadth&&broad.length?masked(broad,s):''}`
 }).join('')
 return `${header('2027　/　科研推荐课表 · 独立于自选方案','AI 科研课程评分','面向美国科技公司 AI 研究岗与顶尖 AI 博士项目 · 点击课程查看依据、先修条件和分数构成',exportBtn())}
 <div class="schools" style="--n:${db.length}">${tabs}</div>
 ${s.id==='melb'?`<div class="melb-apply">
   <div><b>把这 24 门课填入墨大选课页</b><p>保留六个学期和四门广度课。原版缺少 ${web('https://handbook.unimelb.edu.au/2027/subjects/comp30026/print','COMP30026')} 从 2028 年起要求的 MAST20036，填入后可一键补齐。</p></div>
   <a class="action primary" href="${location.protocol==='file:'?'https://vchangv520-lgtm.github.io/coursemap-au/':'./'}?school=melb&amp;apply=research">套用到选课页 ${icon('right')}</a>
 </div>`:''}
 ${plan(s)}
 <div class="toolbar headline"><div class="wrap"><h2>课程明细</h2>${goldLabel('金边为 AI 科研选题，需确认导师与题目')}</div>
 <div class="wrap">${state.sort!=='research'&&rows.some(general)?check('breadth',s.id==='melb'?'显示广度':'显示通识',state.breadth):''}<label class="sort">${icon('sort')}<select aria-label="课程排列方式" id="order">${[['all','按年级'],['score','总分从高到低'],['area','按学科'],['research','只看 AI 科研']].map(([id,t])=>`<option value="${id}" ${state.sort===id?'selected':''}>${t}</option>`).join('')}</select></label></div></div>
 <div class="sheet"><div class="grid thead"><span>课程名称 <small>代码 · 类别 · 学科</small></span><span>学分<small>${s.unit}</small></span>${dim.map((x,i)=>`<span>${x}<small>${weights[i]}%</small></span>`).join('')}<span>总分<small>满分 100</small></span><span>评级</span><span></span></div>${groups}</div>
 <div class="foot headline"><span class="sub">每项满分 10 分。${state.sort==='research'?'只列可独立开展 AI 选题的研究课。':'低分课仍可能是必修或后续课程的先修。'}${s.id==='monash'?'C3002 的研究安排以手册为准，学分结构与早期进度图有差异。':''}${s.id==='melb'?'已核对 2027 官方全文。建议学期按 2027 开课信息推演。':''}${s.id==='anu'?'COMP4550 两学期合并为一项 24 units 的研究。合班课按本科代码计分。':''}</span><div class="wrap">${exportBtn()}<button class="action primary" data-view="result">结算学分 ${icon('right')}</button></div></div>`
}


const categories=['数学','算法','系统','工程','人工智能','研究','跨学科']
const bandColors=['#138777','#4c79cc','#9c9ec8','#cbbba9']
const bandIndex=c=>Math.floor(tier(c)/3)
const researchCount=a=>a.filter(c=>c.research>0)
function resultStat(s){
 const a=s.rows,t=credits(a),bar=[0,1,2,3].map((i)=>{const k=credits(a.filter(c=>bandIndex(c)===i));return k?`<span style="background:${bandColors[i]};flex:${k}" aria-label="${'ABCD'[i]} 档 ${pc(k,t)}"></span>`:''}).join('')
 return `<div class="stat"><div class="sc"><div class="flex">${seal(s)}<h3>${short(s)}</h3><span class="small muted cardunits">${t} ${s.unit}</span></div><div class="baseline"><span class="heroScore">${mean(a).toFixed(2)}</span><span class="small muted">加权均分</span></div></div>
 <div class="bigbar" role="img" aria-label="各档学分比例">${bar}</div><div class="statbottom"><div class="headline"><span class="sub">A− 及以上</span><b>${perc(a,c=>tier(c)<=2)}</b></div><div class="headline">${goldLabel('AI 研究选题')}<b class="sub">${credits(researchCount(a))} ${s.unit} · ${perc(a,c=>c.research)}</b></div></div></div>`
}
function tableResult(sch,byGrade){
 const titles=sch.map(s=>`<th scope="col">${short(s)} <span class="sub">${s.unit}</span></th>`).join('')
 const lines=byGrade?gradeNames:categories.filter(f=>sch.some(s=>s.rows.some(c=>c.field===f)))
 return `<table class="break"><thead><tr><th scope="col">${byGrade?'等级':'主学科'}</th>${titles}</tr></thead><tbody>${lines.map((str,i)=>{
  let detail=''
  const vals=sch.map(s=>{
   const a=s.rows.filter(c=>byGrade?tier(c)===i:c.field===str),key=s.id+(byGrade?'g':'f')+i,op=key===state.drill
   if(!a.length)return '<td class="dim">—</td>'
   if(op)detail=`<tr class="drill"><td colspan="${sch.length+1}"><b>${short(s)} · ${str} · ${credits(a)} ${s.unit}</b><div class="wrap">${a.map(c=>`<button data-jump="${courseKey(s,c)}">${mark(tier(c))}${esc(c.cn)} <span class="code">${c.code} · ${c.credit} ${s.unit}</span>${icon('right')}</button>`).join('')}</div></td></tr>`
   return `<td><button class="inspect" data-drill="${key}" aria-expanded="${op}" aria-label="${short(s)} ${str} ${credits(a)} 学分对应课程">${credits(a)}</button><small>${a.length} 门 · ${pc(credits(a),credits(s.rows))}</small></td>`
  }).join('')
  return `<tr><td>${byGrade?mark(i)+`<span class="sub range">${range(i)}</span>`:str}</td>${vals}</tr>${detail}`
 }).join('')}<tr class="total"><td>计入</td>${sch.map(s=>`<td>${credits(s.rows)}<small>${s.rows.length} 门 · 100%</small></td>`).join('')}</tr></tbody></table>`
}
function report(){
 const sch=data(),k=state.years
 const yr=k===3?'四校均取前 3 年。墨大覆盖完整 BSc，UNSW、Monash 和 ANU 只比较前三年的进度，毕业还需完成荣誉年。':'UNSW、Monash 和 ANU 统计完整 4 年，含荣誉研究。墨大 CSS 的三年制 BSc 不参与本轮。'
 const creditInfo='UNSW 48 UOC、Monash 48 cp、ANU 48 units、墨大 100 pt 各对应一年标准全日制学习量。跨校比较请看占比。'
 const researchNote=`${sch.map(s=>`${short(s)} ${researchCount(s.rows).map(c=>c.code).join('、')||'本阶段没有单列独立研究课'}`).join('　/　')}。`
 const note=k===3?'墨大和新南的研究选修，以及 ANU 的科学研究项目和计算机个人项目均需批准。Monash 的团队实践课有应用价值，未计入独立科研。':'新南 COMP4940 和 COMP4941 为同一论文的两段。Monash FIT4045 和 FIT4046 同样是连续研究。ANU 的 COMP4550 连续两学期各 12 units，合并为一项 24 units 的研究。各项目按学分加总。'
 return `${header('推荐课表结算　/　'+k+' 年','学分与等级分布',yr,exportBtn())}
 <div class="toolbar headline"><div class="switch">${[3,4].map(n=>`<button aria-pressed="${k===n}" data-years="${n}">${n===3?'三年版':'四年版'} · ${db.filter(s=>s.years>=n).length} 校</button>`).join('')}</div>${check('omit','剔除广度与通识',state.omit)}</div>
 <div class="multi n-${sch.length}" style="--n:${sch.length}">${sch.map(resultStat).join('')}</div>
 <div class="headline" style="margin-top:12px"><div class="legend">${['A 档 ≥ 80','B 档 65–＜80','C 档 50–＜65','D 档 ＜ 50'].map((t,i)=>`<span><i class="dot" style="background:${bandColors[i]}"></i>${t}</span>`).join('')}</div><span class="sub">${state.omit?'已剔除广度、通识，分母同步调整':'含广度、通识，课程页显示开关不改变结算'}</span></div>
 <section class="panel"><h3>每个等级有多少学分</h3><p class="sub">${creditInfo} 点击蓝色学分数查看对应课程。横线表示 0。</p>${tableResult(sch,true)}</section>
 <section class="panel"><h3>学分投入了哪些学科</h3><p class="sub">每课只归入一个主学科。“研究”含方法课，金边只标可实际开展 AI 课题的课程。</p>${tableResult(sch,false)}</section>
 <section class="panel"><h3>哪项能力拉开了差距</h3><p class="sub">五项为按学分加权的十分制均值。最后一行暂时移除所有金边课程，并按剩余学分重新计算，不假设替代课成绩。</p>
 <table class="break"><thead><tr><th>指标</th>${sch.map(s=>`<th>${short(s)}</th>`).join('')}</tr></thead><tbody>
 ${dim.map((d,i)=>`<tr><td>${d} <span class="sub">${weights[i]}%</span></td>${sch.map(s=>`<td>${mean(s.rows,c=>c.scores[i]).toFixed(2)}</td>`).join('')}</tr>`).join('')}
 <tr><td>加权均分 / 100</td>${sch.map(s=>`<td><b>${mean(s.rows).toFixed(2)}</b></td>`).join('')}</tr>
 <tr><td>不计金边 / 100</td>${sch.map(s=>`<td>${mean(s.rows.filter(c=>!c.research)).toFixed(2)}</td>`).join('')}</tr></tbody></table>
 <div class="lightnote">${goldLabel('按获批 AI 课题估算')}　${researchNote} ${note}</div><p class="sub">均分按每门课总分乘本校学分后求和，再除以计入学分。各档独立四舍五入。小幅分差可能随选修、题目与证据变化，不能据此推断就业或录取差距。</p></section>
 <section class="panel"><h3>如何用这份比较选方向</h3>
 ${k===3?`<p><b>偏数学与早期科研　</b>ANU 大二修人工智能和机器学习，尝试用 AI 研究科学问题。大三的 COMP3740 另申请计算机个人项目。两门科学研究项目和个人项目都需要单独落实导师与题目。</p>
 <p><b>偏模型训练与实现　</b>Monash 第二年就安排 FIT2112 深度学习，接着是生成式 AI 与强化学习。适合尽早做模型实验，申请博士还要争取有导师评价的独立研究。</p>
 <p><b>偏算法、统计与系统　</b>新南的路线把算法设计、统计和优化接到机器学习与操作系统。若想大三做 COMP3901，要提前准备相关课程成绩并联系导师。</p>
 <p><b>偏早期独立课题　</b>墨大两门金边合计 25 pt，均需批准。两门都能做 AI 时，建议让第一门验证方法，第二门针对不同问题设计独立实验。若拿不到选题，需另找科研机会。</p>`:`<p><b>看独立研究的时间　</b>ANU 的 COMP4550 占荣誉年 24/48 units，另有 6 units 研究方法和 18 units 高阶计算机选修。新南大四论文占 18/48 UOC，外加前三年的条件性选修。Monash 大四独立项目占 12/48 cp，同时还有 6 cp 研究方法和两个专业实践项目，后者独立列为工程。</p>
 <p><b>看准备做什么研究　</b>ANU 用统计机器学习、自然语言处理和 AI 高级专题配合论文。新南用概率模型、计算机视觉和推荐系统支持论文。Monash 用并行计算、仿真和数理统计配合研究。申请前应再比较导师正在做的题目、可用算力及参与实验的周期。</p>`}
 <p class="sub">对两个目标都实用的成果包括可复现代码、清楚的基线、失败分析和能说明个人贡献的研究报告。课程表无法衡量导师的实际投入。</p></section>
 <section class="panel"><h3>培养方案与待核对项</h3>${sch.map(s=>`<p class="sub"><b>${short(s)}　</b>${esc(s.risk)}</p>`).join('')}</section>
 <div class="foot headline"><button class="action outline" data-view="courses">${icon('back')}回到课程评分</button>${exportBtn()}</div>`
}
const rubric=[
 ['能否直接支撑美国 AI 研究岗和 AI 博士训练，兼顾建模、研究问题、数学基础与系统能力。','9–10 直接解决核心问题，6–8 经常用作支撑，3–5 间接帮助。','同等重视两个目标。课程是否带 AI 字样不加分。'],
 ['替换框架、模型或工具后，知识能否继续迁移。与过时风险反向计分。','9–10 数学原理或通用方法，6–8 有耐用内核但工具会换代，3–5 偏具体流程。','过时风险以长期价值分档。9 分起为低，8 到不足 9 为较低，6 到不足 8 为中等，低于 6 为较高。'],
 ['是否需要推导、证明、分析算法边界、解释实验结果或做复杂系统设计。','9–10 要求综合推导或独立分析，6–8 系统掌握一类方法，3–5 入门或概览。','难通过、作业多与知识深度分开判断。'],
 ['能否训练文献检索、研究问题、对照实验、误差分析、写作与答辩。','9–10 在指导下独立研究，6–8 有系统实验或研究写作，3–5 以规定练习为主。','团队交付、阅读前沿内容与独立研究分开计分。'],
 ['能否把方法实现出来，复现实验、处理数据、调试系统、评测性能和可靠性。','9–10 端到端实现并评测，6–8 有实质性编程或实验，3–5 实现要求有限。','这项单独计算，防止编程课时取代理论与研究价值。']
]
function method(){
 return `${header('方法　/　2027 入学','评分标准与证据','五项均为 0–10 分，最小步长 0.5。适配度和长期价值合占 55%。')}
 <section class="panel" style="margin-top:0"><h3>如何评价一门课</h3><p class="sub">依据各校公开的课程内容和考核方式判断。四校采用相同权重，不将学校声望、学费、给分难度或学生满意度纳入。</p>
 <table class="rubric"><thead><tr><th>权重</th><th>衡量内容</th><th>校准依据</th><th>判断要点</th></tr></thead><tbody>${rubric.map((r,i)=>`<tr><td><b>${weights[i]}%</b></td><td><b>${dim[i]}</b><p>${r[0]}</p></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>
 <p class="sub" style="margin-top:12px">各维度低于 3 分表示几乎没有对应训练。总分为各项原分乘权重百分数之和的 10 倍。按未取整的总分评级，不对名额或各校成绩分布做强制调整。</p>
 <div class="ruler">${min.map((m,i)=>`<div>${mark(i)}<span class="sub">${i===9?'＜50':'≥'+m}</span></div>`).join('')}</div>
 <p class="sub">例如五项均为 8 分时，总分为 80，评级 A−。A 档优先投入，B 档重视基础迁移，C 档有针对性地学，D 档与本目标的直接联系较少。必修与先修要求始终优先。</p></section>
 <section class="panel"><h3>如何理解金边与证据强度</h3>
 <p>${goldLabel()}　能以 AI 为题开展独立研究或撰写论文时，按选题获批的情景评级。研究方法、普通 AI 讲授和常规团队开发不自动计入。科研学分不等于论文数、发表或推荐信。</p>
 <p>证据强度反映公开信息的完整度，不计入总分。高表示有具体课程目标与考核依据，中表示只有部分细节或用多份公开资料交叉核对，低表示仅有概括或旧版参考。新课实际授课和作业可能调整。</p>
 <p>每个选修位只放一门面向 AI 研究的推荐课。先修栏是关键条件摘要，不覆盖所有等价课、互斥或排课冲突。年份表示建议学习阶段，开课与选题需以当期批准为准。</p></section>
 <section class="panel"><h3>目标参照</h3><p class="sub">用研究岗位描述、博士申请材料要求以及机器学习课程的先修与实验要求来校准能力维度。以下机构没有发布或认可本表的具体分值和权重。</p><div class="refs">${[
 ['https://deepmind.google/careers/','Google DeepMind 研究岗'],
 ['https://www.cs.stanford.edu/admissions/graduate-application-checklists','Stanford CS 博士申请'],
 ['https://cs229.stanford.edu/','CS229 数学与编程基础'],
 ['https://cs336.stanford.edu/','CS336 训练与系统实验']
 ].map(r=>web(...r)).join('')}</div></section>
 <section class="panel"><h3>各校方案依据</h3>${db.map(s=>`<div style="margin-top:16px"><h4>${short(s)} · ${esc(s.name)}</h4><p class="sub">${esc(s.plan)}</p><p class="sub">${esc(s.risk)}</p><div class="refs">${refs(s)}</div></div>`).join('')}</section>
 ${footer()}`
}
function csv(){
 const result=state.view==='result'
 const entries=result?data():[{...selected(),rows:selected().courses}]
 const out=[['学校','项目','年级','课程代码','中文课程名','英文课程名','学分','本校单位','属性','主学科','AI科研选题',...dim.map((d,i)=>d+' '+weights[i]+'%'),...tiny.map(x=>x+'贡献'),'总分','评级','课程依据','考核','科研用途与局限','先修条件','证据强度','来源','课程链接','补充链接']]
 entries.forEach(s=>s.rows.forEach(c=>out.push([short(s),s.name,c.year,c.code,c.cn,c.en,c.credit,s.unit,c.type,c.field,c.research?'按获批计入':'否',...c.scores,...c.scores.map((n,i)=>n*weights[i]/10),score(c),gradeNames[tier(c)],c.content,c.assessment||'',c.value,c.pre,c.confidence,c.source,c.url,c.extra||''])))
 if(result){
  out.push([],['学校','学制截点','范围','单位','计入学分','加权均分','AI研究学分',...gradeNames,...categories])
  entries.forEach(s=>out.push([short(s),state.years,state.omit?'已剔除广度与通识':'全口径',s.unit,credits(s.rows),mean(s.rows).toFixed(2),credits(researchCount(s.rows)),...gradeNames.map((_,i)=>credits(s.rows.filter(c=>tier(c)===i))),...categories.map(x=>credits(s.rows.filter(c=>c.field===x)))]))
 }
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(['\uFEFF'+out.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 link.download=`AI选课-${result?state.years+'年结算'+(state.omit?'不含广度通识':''):short(entries[0])+'全部课程'}.csv`
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
window.addEventListener('hashchange',()=>{state.view=currentView();draw();jumpTop()})
function draw(){
 const target=new URL(location.href)
 target.hash=state.view==='courses'?'':state.view
 if(state.id!=='unsw')target.searchParams.set('school',state.id)
 else target.searchParams.delete('school')
 if(state.years===4)target.searchParams.set('years','4')
 else target.searchParams.delete('years')
 if(target.href!==location.href&&location.protocol!=='file:')history.replaceState(null,'',target)
 $('#nav').innerHTML=nav();$('#page').innerHTML=state.view==='courses'?coursePage():state.view==='method'?method():report()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.view){state.view=d.view;draw();jumpTop();return}
 if(d.do==='export'){csv();return}
 if(d.school){state.id=d.school;draw();return}
 if(d.course){
   const key=d.course,el=b.parentElement,isOpen=state.open.has(key)
   if(isOpen){state.open.delete(key);el.querySelector('.detail').remove()}
   else{state.open.add(key);el.insertAdjacentHTML('beforeend',breakdown(selected().courses.find(c=>courseKey(selected(),c)===key)))}
   el.classList.toggle('open',!isOpen);b.setAttribute('aria-expanded',String(!isOpen));return
 }
 if(d.do==='reveal'){state.breadth=true;draw();return}
 if(d.years){state.years=Number(d.years);state.drill='';draw();return}
 if(d.drill){state.drill=state.drill===d.drill?'':d.drill;draw();return}
 if(d.jump){
   state.id=d.jump.split('-')[0];state.view='courses';state.open.add(d.jump);state.sort='all'
   if(general(selected().courses.find(c=>courseKey(selected(),c)===d.jump)))state.breadth=true
   draw();const el=document.getElementById(d.jump);el.scrollIntoView({block:'center'});el.querySelector('button').focus({preventScroll:true});return
 }
})
document.addEventListener('change',e=>{
 const el=e.target
 if(el.id==='order')state.sort=el.value
 else if(el.id==='breadth')state.breadth=el.checked
 else if(el.id==='omit'){state.omit=el.checked;state.drill=''}
 else return
 draw();document.getElementById(el.id)?.focus({preventScroll:true})
})
draw()
