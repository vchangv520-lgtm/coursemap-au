"""Build compact factual tables from a monash-fetch.py private cache.
Usage: python3 scripts/monash-build.py /path/to/private-cache
Checks all search IDs, links, endpoints, branch totals and referenced subject codes.
Only derived rules, factual metadata and short generated factual summaries are exported.
"""
import argparse, collections, hashlib, itertools, json, re, runpy
from math import prod
from pathlib import Path

areas_module=runpy.run_path(str(Path(__file__).with_name('monash-areas.py')))
build_areas,clean=areas_module['build_areas'],areas_module['clean']
summaries=runpy.run_path(str(Path(__file__).with_name('monash-topics.py')))['TEXT']
BASE='https://handbook.monash.edu'
CLOSED_FACULTIES = {'Faculty of Law', 'Faculty of Pharmacy and Pharmaceutical Sciences','Faculty of Education'}
FOREIGN={'Malaysia','Indonesia','Suzhou (SEU)','Monash Suzhou Research Institute','China','India','Malaysia (Other)','Singapore'}
CORE = set('FIT1045 FIT1047 FIT1059 FIT1066 FIT1061 MAT1003 FIT2132 FIT2115 FIT2112 FIT2111 FIT3191 FIT3192 FIT3203 FIT3233 FIT3226 FIT4048 FIT4049 FIT2120 FIT3208 FIT3209 FIT3045 FIT2108 FIT3201 FIT3202 FIT5125 FIT4045 FIT4046'.split())
SPECIAL = set('FIT4008 FIT4047 FIT5240 FIT5216 FIT5239'.split())
FLAGSHIP = set('MON2000 MON2100 MON2500 MON2750 MON3500 MON3750 MON5750'.split())
REVIEW = {
    'FIT4048':'2027 单科页仅列 S2，学院换课资料预计未来有 S1，2030 年须复核。',
    'FIT2120':'单科及 C3002 手册列 FIT2120，旧路线图列 FIT2130。须与学院核实。',
    'FIT3191':'先修 FIT2004 已停开，须向 C3002 核实替换为 FIT3234 是否获认可。',
    'FIT3192':'先修 FIT2004 已停开，须向 C3002 核实替换为 FIT3234 是否获认可。',
    'FIT3031':'公告列出自 2028 年起新先修为 FIT1093 和 FIT2165。',
    'FIT2108':'须获 IBL 录取。','FIT3201':'须获 IBL 许可，T1/T3 专用教学期在模拟中列入实习前假期。',
    'FIT3202':'须获 IBL 许可，T1/T3 专用教学期在模拟中列入实习前假期。',
    'FIT3045':'须获 IBL 许可，T2/T4 实习期按学院安排。'
}
RESTRICTED = {
    'FIT4008':'另需指定荣誉学位身份与学院批准。', 'FIT5216':'当前本科方案未覆盖该课的硕士先修。',
    'FIT5239':'单科条款仅列指定硕士项目。'
}
SUBJECT=re.compile(r'\b[A-Z]{3}[0-9]{4}\b')
DEGREE=re.compile(r'\b[A-Z][0-9]{4,5}\b')
TERM_MAP={'First semester':'S1','Second semester':'S2','Summer semester A':'SSA',
          'Summer semester B':'SSB','Winter semester':'WS','Full year':'FY'}
ASSESS={'Portfolio':'学习档案','Written':'书面作业','Quiz / Test':'测验','Examination':'考试',
        'Project':'项目','Exercise':'练习','Presentation':'汇报','Artefact':'作品',
        'Demonstration':'演示','Work integrated':'实践','Performance':'表演',
        'Practical':'实操','Participation':'参与','Other':'其他考核'}
ACTIVITIES={'Tutorials':'辅导课','Workshops':'工作坊','Lectures':'讲授课','Seminars':'研讨课',
            'Laboratories':'实验课','Applied sessions':'应用课','Practical activities':'实践活动',
            'Studio activities':'工作室','Assessments':'考核'}
# Topic terms are included only where the unit's published synopsis names them.
TOPICS=[
 ('machine learning','机器学习'),('deep learning','深度学习'),('neural networks?','神经网络'),
 ('data science','数据科学'),('data visuali[sz]ation','数据可视化'),('linear algebra','线性代数'),
 ('artificial intelligence','人工智能'),('probability','概率'),('statistical','统计'),
 ('stochastic processes','随机过程'),('time series','时间序列'),('regression','回归'),
 ('optimi[zs]ation','优化'),('algorithms?','算法'),('calculus','微积分'),
 ('software development','软件开发'),('programming','编程'),('computer networks?','计算机网络'),
 ('supply chain','供应链'),('economic growth','经济增长'),('financial markets?','金融市场'),
 ('business strategy','商业战略'),('leadership','领导力'),('marketing','市场营销'),
 ('corporate governance','公司治理'),('corporate finance','公司金融'),('consumer behaviour','消费者行为'),
 ('financial accounting','财务会计'),('sustainability','可持续发展'),('climate change','气候变化'),
 ('public health','公共卫生'),('mental health','心理健康'),('human behaviour','人类行为'),
 ('cognition','认知'),('genetics','遗传学'),('cells?','细胞'),('molecular','分子'),
 ('ecology','生态学'),('evolution','演化'),('biodiversity','生物多样性'),('renewable energy','可再生能源'),
 ('differential equations?','微分方程'),('quantum mechanics','量子力学'),('thermodynamics','热力学'),
 ('materials science','材料科学'),('engineering design','工程设计'),('fluid mechanics','流体力学'),
 ('built environment','建成环境'),('visual communication','视觉传达'),('creative writing','创意写作'),
 ('language learning','语言学习'),('translation','翻译'),('linguistics','语言学'),('literary studies','文学研究'),
 ('cultural identity','文化身份'),('human rights','人权'),('media','媒体'),('gender','性别'),
 ('social justice','社会正义'),('public policy','公共政策'),('research methods?','研究方法'),
 ('qualitative research','定性研究'),('quantitative research','定量研究'),('data analysis','数据分析'),
 ('computer vision','计算机视觉'),('natural language processing','自然语言处理'),
 ('cyber ?security','网络安全'),('network security','网络安全'),('discrete mathematics','离散数学'),
 ('cloud computing','云计算'),('database[s]?','数据库'),('cybercrime','网络犯罪'),
 ('human.computer interaction','人机交互'),('game design','游戏设计'),('data structures?','数据结构'),
 ('software engineering','软件工程'),('programming languages?','程序设计语言'),
 ('distributed systems?','分布式系统'),('operating systems?','操作系统'),('information systems?','信息系统'),
 ('information technology','信息技术'),('big data','大数据'),('entrepreneurship','创业'),
 ('investment[s]?','投资'),('equity markets?','股票市场'),('assets?','资产'),('risk management','风险管理'),
 ('financial derivatives?','金融衍生品'),('monetary policy','货币政策'),('taxation','税务'),('accounting','会计'),
 ('management accounting','管理会计'),('audit(ing)?','审计'),('financial reporting','财务报告'),
 ('international trade','国际贸易'),('international business','国际商务'),('business law','商法'),
 ('econometrics?','计量经济学'),('microeconomics?','微观经济学'),('macroeconomics?','宏观经济学'),
 ('economic policy','经济政策'),('labour market[s]?','劳动力市场'),('behavioural economics','行为经济学'),
 ('consumer[s]?','消费者'),('digital marketing','数字营销'),('brand[s]?','品牌'),
 ('sustainable development','可持续发展'),('financial management','财务管理'),
 ('organisational behaviour','组织行为'),('human resource management','人力资源管理'),
 ('social media','社交媒体'),('mass media','大众传媒'),('journalism','新闻学'),('advertising','广告'),
 ('news','新闻'),('politics','政治'),('international relations','国际关系'),('democracy','民主制度'),
 ('globalisation','全球化'),('migration','移民'),('religion','宗教'),('colonialism','殖民主义'),
 ('criminal justice','刑事司法'),('policing','警务'),('conflict','冲突'),('terrorism','恐怖主义'),
 ('indigenous','原住民'),('race','族群'),('poverty','贫困'),('social change','社会变迁'),
 ('sociolog(?:y|ical)','社会学'),('anthropolog(?:y|ical)','人类学'),('philosoph(?:y|ical)','哲学'),
 ('archaeolog(?:y|ical)','考古学'),('political theory','政治理论'),('social policy','社会政策'),
 ('dance','舞蹈'),('drama','戏剧'),('theatre','剧场'),('cinema','电影'),('film[s]?','电影'),
 ('art history','艺术史'),('literature review','文献综述'),('poetry','诗歌'),('fiction','小说'),
 ('photography','摄影'),('animation','动画'),('music','音乐'),('improvisation','即兴创作'),
 ('music(?:al)? composition','音乐创作'),('music theory','乐理'),('visual arts?','视觉艺术'),('graphic design','平面设计'),
 ('typography','字体设计'),('design thinking','设计思维'),('urban design','城市设计'),
 ('architecture','建筑'),('urban planning','城市规划'),('landscape architecture','景观建筑'),
 ('spatial design','空间设计'),('interior design','室内设计'),('user experience','用户体验'),
 ('grammar','语法'),('vocabulary','词汇'),('pronunciation','发音'),('listening','听力'),('speaking','口语'),
 ('cross-cultural communication','跨文化沟通'),('phonetics','语音学'),('syntax','句法'),
 ('Japanese language','日语'),('French language','法语'),('Spanish language','西班牙语'),
 ('German language','德语'),('Indonesian language','印尼语'),('Italian language','意大利语'),
 ('Korean language','韩语'),('Chinese language','中文'),('English language','英语'),
 ('complex analysis','复分析'),('real analysis','实分析'),('combinatorics','组合数学'),
 ('graph theory','图论'),('mathematical modelling','数学建模'),('numerical methods?','数值方法'),
 ('dynamics','动力学'),('electromagnetism','电磁学'),('electromagnetic waves?','电磁波'),
 ('astrophysics','天体物理'),('astronomy','天文学'),('optics','光学'),('laser[s]?','激光'),
 ('mechanics','力学'),('particle physics','粒子物理'),('cosmology','宇宙学'),
 ('organic chemistry','有机化学'),('inorganic chemistry','无机化学'),('analytical chemistry','分析化学'),
 ('chemical reactions?','化学反应'),('electrochemistry','电化学'),('polymers?','聚合物'),
 ('kinetics','动力学'),('spectroscopy','光谱学'),('chemical engineering','化学工程'),
 ('geolog(?:y|ical)','地质学'),('earth science','地球科学'),('atmospher(?:e|ic)','大气'),
 ('hydrology','水文学'),('water resources?','水资源'),('ecosystems?','生态系统'),('conservation','保护'),
 ('environmental management','环境管理'),('environmental science','环境科学'),
 ('energy systems?','能源系统'),('electrical circuits?','电路'),('signal processing','信号处理'),
 ('robotics','机器人'),('control systems?','控制系统'),('manufacturing','制造技术'),
 ('transportation','交通运输'),('structural analysis','结构分析'),('civil engineering','土木工程'),
 ('construction','建造'),('finite element[s]?','有限元'),('heat transfer','传热'),
 ('anatomy','解剖学'),('physiolog(?:y|ical)','生理学'),('biochemistry','生物化学'),
 ('biomedical science','生物医学'),('microbiology','微生物学'),('immunology','免疫学'),
 ('neuroscience','神经科学'),('molecular biology','分子生物学'),('organisms?','生物体'),
 ('psycholog(?:y|ical)','心理学'),('developmental psychology','发展心理学'),('personality','人格'),
 ('clinical practice','临床实践'),('health promotion','健康促进'),('health care|healthcare','医疗保健'),
 ('epidemiology','流行病学'),('disease[s]?','疾病'),('cancer','癌症'),('nutrition','营养'),
 ('nursing','护理'),('midwifery','助产'),('pharmaco(?:logy|logical)','药理学'),
 ('occupational therapy','职业治疗'),('physiotherapy','物理治疗'),('social work','社会工作'),
 ('early childhood','儿童早期发展'),('literacy','读写能力'),('pedagogy','教学法'),
 ('curriculum','课程设计'),('educational leadership','教育领导力'),('teacher education','教师教育'),
 ('contract law','合同法'),('constitutional law','宪法'),('criminal law','刑法'),('international law','国际法'),
 ('intellectual property','知识产权'),('litigation','诉讼'),('legal research','法律研究'),
 ('ethics','伦理'),('project management','项目管理'),('case stud(?:y|ies)','案例研究')
]
TOPICS = [(re.compile(r'\b(?:'+p+r')\b',re.I),label) for p,label in TOPICS]


def summary(doc):
    summary=[]
    department=clean(doc['academic_org'].get('value'))
    if department and department!=doc['school']['value']:
        summary.append('开课单位为 '+department+'。')
    synopsis=' '.join([clean(doc.get('title')),clean(doc.get('handbook_synopsis')),
                       *[clean(a.get('description')) for a in doc.get('unit_learning_outcomes') or []]])
    terms=list(dict.fromkeys(label for pattern,label in TOPICS if pattern.search(synopsis)))
    if doc['school']['value']!='Faculty of Arts':
        terms=[x for x in terms if x not in ('文学','电影','媒体','剧场','建筑') or
               (x=='建筑' and doc['school']['value']=='Faculty of Art, Design and Architecture')]
    if doc['code'] in summaries:summary.append(summaries[doc['code']][1])
    elif terms: summary.append('大纲与学习目标涉及'+'、'.join(terms[:5])+'。')
    delivery=[]
    for group in doc.get('learning_activities_grouped') or []:
        label=ACTIVITIES.get(group['activity_type'])
        rows=group['activities']
        if not label or not rows:continue
        if len(rows)==1 and 'Applies to all offerings' in (rows[0].get('offerings_formatted_teaching_activities') or ''):
            hours=re.fullmatch(r'(\d+(?:\.\d+)?) hours?',rows[0].get('duration_display') or '')
            if hours and float(hours[1]):label+=' '+hours[1]+' 小时'
        delivery.append(label)
    if delivery:summary.append('学习安排包括'+'、'.join(delivery)+'。')
    assignments=collections.Counter()
    for row in doc.get('assessments',[]):
        name=row['assessment_type']['label']
        if name and re.fullmatch(r'[\d.]+',row.get('weight') or ''):
            assignments[ASSESS.get(name,name)] += float(row['weight'])
    if assignments and sum(assignments.values())==100:
        summary.append('2027 年考核包括'+'、'.join(f'{k} {v:g}%' for k,v in assignments.items() if v)+'。')
    elif assignments:
        summary.append('手册列出的考核形式包括'+'、'.join(assignments)+'。')
    load=clean(doc.get('workload_requirements'))
    found=re.search(r'minimum total expected workload.{0,80}?\b([0-9]+) hours per semester',load,re.I)
    if found: summary.append(f'每学期最低预计学习时间为 {found[1]} 小时，含自主学习。')
    if len(''.join(summary))<32:
        summary.append('请在单科手册中查看学习目标和各教学期的考核安排。')
    return ''.join(summary)


def cnf(tree):
    """Nested AND/OR nodes -> list of independent OR clauses, preserving order."""
    if isinstance(tree,str): return [(tree,)]
    op,nodes=tree
    options=[cnf(n) for n in nodes]
    if op=='AND': return list(itertools.chain.from_iterable(options))
    if prod(map(len,options))>256: raise OverflowError
    return [tuple(dict.fromkeys(itertools.chain.from_iterable(terms))) for terms in itertools.product(*options)]


def simplify(values):
    """A AND (A OR B) is A. Keep the relative order of unabsorbed clauses."""
    groups=[]
    for value in values:
        clause=list(dict.fromkeys(value if isinstance(value,list) else [value]))
        if clause and all(set(g)!=set(clause) for g in groups):groups.append(clause)
    return [g[0] if len(g)==1 else g for g in groups if not any(set(t)<set(g) for t in groups)]


def expression(tree):
    if isinstance(tree,str):return tree
    op,ands=tree
    text=(' 或 ' if op=='OR' else ' + ').join(expression(t) for t in ands)
    return '('+text+')' if len(ands)>1 else text


def parse_node(c,risk):
    nodes=[]
    for member in c.get('relationships',[]):
        key=member.get('academic_item_code')
        if key and member['item_type']['value']=='subject':
            nodes.append(key)
        else:
            risk.add('含非单科先修或文字条件。')
    for child in c.get('containers',[]):
        node=parse_node(child,risk)
        if node: nodes.append(node)
    op = c.get('parent_connector',{}).get('value')
    if len(nodes)>1 and op not in ('AND','OR'):
        risk.add('组合条件待核实。')
        return None
    return (op or 'AND',nodes) if nodes else None


def rules(doc,out,known,risk,facts,notes):
    for row in doc.get('requisites',[]):
        kind=row['requisite_type']['value']
        key={'prerequisite':'pre','corequisite':'co','prohibitions':'exclude'}.get(kind)
        if row.get('description'): notes.append(clean(row['description']))
        if not key:
            risk.add('手册有额外注册限制。')
            continue
        for c in row.get('container',[]):
            root=parse_node(c,risk)
            if not root: continue
            expr=expression(root)
            facts.append({'pre':'先修','co':'先修或同修','exclude':'互斥'}[key]+' '+expr)
            if key=='exclude':
                # The Handbook lists routes using both OR and AND under Prohibition.
                # Do not infer pairwise exclusions for an ambiguous multi-unit AND.
                if ' + ' in expr:
                    risk.add('手册列出组合互斥，须核实是否逐科适用。')
                    out.setdefault('exGroups',[]).append(root)
                else:
                    out.setdefault('exclude',[]).extend(c for c in SUBJECT.findall(expr) if c in known)
                continue
            try:
                clauses=cnf(root)
            except OverflowError:
                risk.add('多分支先修须核实。')
                continue
            for clause in clauses:
                current=[c for c in clause if c in known]
                if not current:
                    risk.add('部分先修代码不在 2027 索引中，须核准替代课程。')
                    continue
                out.setdefault(key,[]).append(current[0] if len(current)==1 else current)


def conditions(notes):
    split=re.compile(r'(?<=\.)\s+(?!or\b)|(?<!\bor)\s+(?=(?:co-?requisite|pre-?requisite|prohibition)s?\s*:)',re.I)
    for row in dict.fromkeys(notes):
        if not row:continue
        # Do not detach explicit alternative paths or ask the applicant to
        # complete a course that the same statement permits them to waive.
        if re.search(r'\.\s+(?:alternatively|instead|unless|except|in lieu|students without)\b',row,re.I):
            yield row
        else:
            yield from split.split(row)


def restricted_to_degree(text):
    """Only flag unambiguous degree identity rules. Approval exceptions stay reviewable."""
    match=re.search(r'(?:must be enrol(?:led)? in|(?:only available|available only) to students (?:who are )?enrolled in|only students enrolled in|enrolment in an approved honours in the discipline of)\s+(.+)',text,re.I)
    if not match: return ''
    tail=match[1]
    if re.search(r'c3002|artificial intelligence|\bor (?:have|has|if|must|with|by|permission|approval|equivalent|other|[a-z]{3}\d{4})\b|waiver|exempt|special permission|except|any (?:monash|other|course|degree)',tail,re.I):
        return ''
    degrees=sorted(set(DEGREE.findall(tail)))
    if degrees:
        return '限指定学位，C3002 不在所列名单中（'+ '、'.join(degrees[:7])+(' 等' if len(degrees)>7 else '')+'）。'
    if re.search(r'\bbachelor of |a faculty of art, design and architecture undergraduate|a bachelor course owned by engineering|a graduate certificate or masters|enrolment in an approved honours in the discipline of',text,re.I):
        return '单科明确要求注册于其他指定学位或荣誉学科，C3002 不符。'
    return ''


def inline_units(text,out,known,risk,facts):
    """Parse unit-only expressions when the complete logic is explicit."""
    m=re.fullmatch(r'\s*(pre-?requisite|co-?requisite|prohibition)s?\s*:\s*(.*?)[.]?',text,re.I)
    if not m: return False
    key={'prerequisite':'pre','corequisite':'co','prohibition':'exclude'}[m[1].lower().replace('-','')]
    label={'pre':'先修','co':'先修或同修','exclude':'互斥'}[key]
    condition=re.sub(r'^(?:(?:you |students )?must have (?:passed|completed)|(?:successful )?completion of|must be enrolled in)\s+','',m[2],flags=re.I)
    if key=='pre' and 'must be enrolled in' in m[2].lower():return False
    one=bool(re.match(r'^(?:any )?one of\b',condition,re.I))
    condition=re.sub(r'^(?:any )?one of(?: the following(?: units?)?)?\s*:?\s*','',condition,flags=re.I)
    condition=re.sub(r',\s*,',',',condition)
    if not re.fullmatch(r'[a-z]{3}\d{4}(?:(?:\s*,\s*(?:(?:and|or)\s+)?|\s+and\s+|\s+or\s+|\s*/\s*)[a-z]{3}\d{4})*',condition,re.I):return False
    codes=SUBJECT.findall(condition.upper())
    if not codes:return False
    have_or=bool(re.search(r'\bor\b',condition,re.I) or '/' in condition or one)
    have_and=bool(re.search(r'\band\b',condition,re.I))
    if have_and and (have_or or key=='exclude'):return False
    if len(codes)>1 and not (have_or or have_and or key=='exclude'):return False
    if key=='exclude':have_or=True
    facts.append(label+' '+(' 或 'if have_or else ' + ').join(codes))
    current=[c for c in codes if c in known]
    if key!='exclude' and (not current or (not have_or and len(current)<len(codes))):
        risk.add('部分先修代码不在 2027 索引中，须核准替代课程。')
    if not current:return True
    if have_or and key!='exclude':out.setdefault(key,[]).append(current)
    else:out.setdefault(key,[]).extend(current)
    return True


# Curated enrolment clauses are keyed by course and by the exact wording of
# the 2027 condition. An edited or removed clause must be checked again.
CURATED_PATH=Path(__file__).with_name('monash-handbook-rules.json')
CURATED=json.loads(CURATED_PATH.read_text()) if CURATED_PATH.exists() else {}

def describe(c):
    if isinstance(c,str):return c
    if 'above' in c:
        return f"至少 {c['count']} 门 Level {c['level']} 的 {c['prefix']} 系列课程各自严格高于 {c['above']} 分"
    if 'minMarks' in c:
        return f"列明的先修课程中至少 {c['minMarks']} 门各自达到 {c['threshold']} 分"
    if 'school' in c:
        name = {'physics':'VCE Physics','chemistry':'VCE Chemistry','methods':'VCE Mathematical Methods',
                'specialist':'VCE Specialist Mathematics','atar':'ATAR'}[c['school']]
        if 'below' in c:return name+' 未修或低于 '+str(c['below'])
        return name+(' 已完成' if c['minScore']==1 else ' ≥ '+str(c['minScore']))
    if 'wamOver' in c:return 'WAM > '+str(c['wamOver'])
    if 'wam' in c:return 'WAM ≥ '+str(c['wam'])
    if 'permission' in c:return c['permission']
    if 'mark' in c:return c['unit']+' ≥ '+str(c['mark'])
    for group,sep in [('all',' 且 '),('any',' 或 ')]:
        if group in c:
            return sep.join(('（'+describe(v)+'）') if isinstance(v,dict) and ('all' in v or 'any' in v) else describe(v) for v in c[group])
    parts=[]
    if c.get('byYear'):parts.append('可在同一学年修完')
    elif c.get('same'):parts.append('可同修')
    if c.get('department'):parts.append(c['department'])
    if c.get('levels'):parts.append('Level '+' / '.join(map(str,c['levels'])))
    if c.get('prefixes'):parts.append('/'.join(c['prefixes'])+' 系列')
    if c.get('faculties'):parts.append(' / '.join(c['faculties'])+' 学院')
    if c.get('otherFaculty'):parts.append(c['otherFaculty']+' 以外的学院')
    if c.get('orPrefix'):parts.append('或 '+c['orPrefix']+' 系列')
    if c.get('area'):parts.append(c['area']+' 课程组')
    if c.get('units'):parts.append('、'.join(c['units'])+' 中')
    if c.get('include'):parts.append('也可计入 '+'、'.join(c['include']))
    if c.get('omit'):parts.append('不含 '+'、'.join(c['omit']))
    parts.append('至少 '+str(c['cp'])+' cp')
    if c.get('average'):parts.append('平均分 ≥ '+str(c['average']))
    return ' '.join(parts)

def clause_effect(item,out,risk,facts,known):
    if item.get('blocked'):out['blocked']=item['blocked']
    if item.get('notOffered2027'):out['notOffered2027']=True
    if item.get('note'):facts.append(item['note'])
    if item.get('review'):risk.add(item['review'])
    for field,label in [('exclude','互斥'),('pre','先修'),('co','先修或同修')]:
        for group in item.get(field,[]):
            codes=group if isinstance(group,list) else [group]
            facts.append(label+' '+' 或 '.join(codes))
            active=[k for k in codes if k in known]
            if not active:
                if field!='exclude':risk.add('所列课程未见于 2027 目录，须核实替代路径。')
                continue
            value=active[0] if len(active)==1 else active
            if value not in out.setdefault(field,[]):out[field].append(value)
    if item.get('academicYear'):
        out['academicYear']=item['academicYear']
        facts.append('另需修读 '+item['academicYear']['unit']+'。第一学期入读可在同一学年完成，其他学期须先修或同修')
    if item.get('combination'):
        out.setdefault('exGroups',[]).append(['AND',item['combination']])
        facts.append('不得与整组 '+' + '.join(item['combination'])+' 同时计分')
    if item.get('notWith'):
        out.setdefault('notWith',[]).extend(item['notWith'])
        facts.append('不可在同一学期修读 '+'、'.join(item['notWith']))
    for key in ('beforeOnly','notAfter'):
        if item.get(key):
            out.setdefault('notAfter',[]).extend(item[key])
            if key=='beforeOnly':out.setdefault('notWith',[]).extend(item[key])
            facts.append(('只能先于' if key=='beforeOnly' else '不可在其后修读')+' '+'、'.join(item[key]))
    if item.get('condition'):
        rule=item['condition']
        if 'permission' in str(rule):risk.add('所列特殊资格或豁免路径须获学院确认。')
        if "'school'" in str(rule):risk.add('须核实中学成绩或同等资格。')
        if any(k in str(rule) for k in ('average','mark','above','minMarks')):risk.add('须核实各科实际成绩及学校的平均分认定。')
        out.setdefault('pathways',[]).append(rule)
        facts.append('先修条件为 '+describe(rule))


def parse_text(doc,out,known,risk,facts,notes):
    code=doc['code']
    for x in doc.get('enrolment_rules',[]): notes.append(clean(x.get('description')))
    for k in ['quota_enrolment_requirements','special_requirements','exclusions']:
        if doc.get(k): notes.append(clean(doc.get(k)))
    for k in ['handbook_statement','special_note_to_students']:
        q=clean(doc.get(k))
        if re.search(r'requisit|prohibition|not permitted|elective|permission|approval|prior to|available (?:to|only)|must have|must be|enrolment|entry test|placement|restric|enrol in|eligible|quota|interview|application|students enrolled',q,re.I):
            notes.append(q)
    # Unit-level restrictions can coexist with structured unit prerequisites.
    pending=dict(CURATED.get(code,{}))
    for text in dict.fromkeys(conditions(notes)):
        rule=pending.pop(hashlib.sha256(text.encode()).hexdigest(),None)
        if rule is not None:
            clause_effect(rule,out,risk,facts,known)
            continue
        if not text:continue
        if text in ('For students who commenced in the BA prior to 2027, this unit contributes towards meeting Professional Future requirements.',
                    'This is a Bachelor of Arts - Career focused portfolio studies unit.',
                    'More information on this unit is available here .',
                    'Please contact Arts Student Services for advice.',
                    'Corequisite: Must be enrolled in an Undergraduate Degree',
                    '• refer to the non-standard dates website for the census date and information regarding financial penalties.'):continue
        if text=='Prerequisite: Or equivalent units':
            facts.append('或经认可的等效科目')
            continue
        if text=='This unit is not offered in 2027.':
            out['notOffered2027']=True
            risk.add('2027 年停开，后续学期须核实。')
            continue
        if text.startswith(('As this unit is taught in intensive mode, please note:', 'If undertaking this unit in intensive mode please note:',
                            'This unit is taught either in intensive mode or across standard teaching periods.')):
            risk.add('密集班请核实上课时间、负荷与退选截止日期。')
            continue
        if text.startswith('This unit is an international study program') and 'requires an application' in text:
            risk.add('海外学习项目须申请，可能另收费。')
            continue
        if text=='If this is your language entry point, this unit requires a language entry level test .':
            risk.add('若以本课作为语言学习起点，须参加分级测试。')
            continue
        if inline_units(text,out,known,risk,facts):continue
        restriction=restricted_to_degree(text)
        if restriction:out.setdefault('blocked',restriction)
        numbers = {'twenty-four':24,'thirty-six':36,'forty-eight':48,'six':6,'twelve':12,'eighteen':18}
        t=text.lower().strip().rstrip('.')
        t=re.sub(r'^(?:additional )?pre-?requisites?\s*[:\-]\s*', '', t)
        for word,n in numbers.items(): t=re.sub(r'\b'+word+r'\b',str(n),t)
        t=re.sub(r'^((?:(?:you |students )?must have (?:passed|completed)|(?:successful )?completion of|completed|a minimum of|a total of|at least|and|at a minimum|requires|plus|as well as)\s+)+', '',t)
        t=t.replace('credit points','cp').replace('credit point','cp').replace('credit-points','cp').replace('points','cp')
        t=re.sub(r' to undertake this unit$','',t).replace('monash cp','cp')
        t=re.sub(r'\b(?:first|1st)[ -]year\b','level 1',t)
        t=re.sub(r'\b(?:second|2nd)[ -]year\b','level 2',t)
        t=re.sub(r'\b(?:third|3rd)[ -]year\b','level 3',t)
        t=t.replace('level one','level 1').replace('level two','level 2').replace('level three','level 3')
        t=t.replace('of of level','of level')
        m=re.fullmatch(r'(\d+)\s*cp(?: of (?:study|any units)| towards (?:your|the) (?:degree|course)| in an undergraduate degree or double degree)?',t)
        if m:
            out['min']=max(int(m[1]),out.get('min',0))
            facts.append('先修满 '+m[1]+' cp')
            continue
        # Parse unqualified credit minima by discipline, faculty and year level.
        m=re.fullmatch(r'(\d+)\s*cp (?:of |at |in )?(?:at |in )?(?:level ([1234])\b\s*)?(?:of |in )?(arts|fit|science|mathematics|business and economics)?[ -]?(?:coded )?(?:units?|study)?(?: at level ([1234]))?',t)
        if m and (m[2] or m[3] or m[4]) and m[3]!='mathematics':
            n,lev,scope=int(m[1]),m[2] or m[4],m[3]
            faculty={'arts':'Faculty of Arts','science':'Faculty of Science','business and economics':'Faculty of Business and Economics'}.get(scope)
            rule={'cp':n}
            if faculty: rule['faculty']=faculty
            if scope=='fit': rule['prefix']='FIT'
            if lev: rule['level']=int(lev)
            out.setdefault('thresholds',[]).append(rule)
            facts.append('须先修满 '+(scope or '').upper()+(' Level '+lev if lev else '')+' '+str(n)+' cp')
            continue
        if re.fullmatch(r'if you are enrolled in course [a-z]\d{4}(?:(?:, | or )[a-z]\d{4})* you cannot undertake this unit',t) and 'c3002' not in t:continue
        if re.fullmatch(r'e6011 master of professional engineering - you are exempt from the prerequisite rule if you are enrolled in this course',t):continue
        if t.startswith('you may have satisfied this by completing relevant prerequisite unit') or t.startswith('you should self-assess your maths competency'):continue
        if re.fullmatch(r'to be successful in this unit, background knowledge and application of maths is required at the equivalent of vce year (?:11|12)(?: higher)? level',t):
            risk.add('请核对 VCE '+re.search(r'year .*?(?= level)',t)[0].title()+' 同等数学背景。')
            continue
        if t.startswith('it is highly recommended that') or t.startswith('as this is a third-year level unit, it is recommended'):continue
        fields=set()
        deg=sorted(set(DEGREE.findall(text)))
        subj=sorted(set(SUBJECT.findall(text)))
        if deg:fields.add('学位限制 '+'、'.join(deg))
        if subj:fields.add('相关课程 '+'、'.join(subj))
        if re.search('vce|mathematical methods|specialist math|year 1[12]',t):
            marks=re.findall(r'(?:score (?:of )?(?:at least )?|minimum )(\d+)',t)
            fields.add(('高中数学' if 'math' in t else '中学资格')+('分数 '+', '.join(marks) if marks else '背景'))
        if re.search('wam|average|distinction|grade',t):fields.add('成绩门槛')
        if re.search('language|entry test|placement test|proficien',t):fields.add('语言或分级')
        if re.search('quota|limited (?:availability|number|places)',t):fields.add('名额')
        if re.search('must be enrolled|only available|available only|restricted|students enrolled|course enrolment',t): fields.add('限修身份')
        if re.search('permission|consent|approval|application (?:form|to enrol|process)|authorisation|interview|expression of interest',t):fields.add('申请或批准')
        q=re.findall(r'(\d+)\s*cp\b',t)
        if q:fields.add('指定学分 '+' / '.join(dict.fromkeys(q))+' cp')
        if re.search('prohibit|not enrol|not permitted|not eligible',t):fields.add('互斥或禁选')
        if re.search('placement|police check|children check|vaccin',t):fields.add('实践资格')
        if fields:
            risk.add('须核实'+'、'.join(sorted(fields))+'。')
        else:
            risk.add('手册另有文字注册条件或特殊说明，须逐项核实。')
    if pending:raise ValueError('Recheck updated 2027 clauses for '+code)


def offering(doc,out,risk):
    periods={}
    extras=[]
    for rec in doc.get('unit_offering',[]):
        loc=clean(rec['location']['value']) or '未注明校区'
        name=clean(rec['teaching_period']['value'])
        if rec.get('course_restrictions'):extras.append(clean(rec['course_restrictions']))
        if rec.get('clarification_to_appear_in_handbook'):extras.append(clean(rec['clarification_to_appear_in_handbook']))
        term=TERM_MAP.get(name) or rec['name'].split('-')[1]
        if term not in ('S1','S2','SSA','SSB','WS','FY','T1','T2','T3','T4','OCT') or (term in ('S1','S2') and name not in TERM_MAP):
            term=name or term
        periods.setdefault(loc,set()).add(term)
    out['campus']=', '.join(sorted(periods))
    out['offered']={k:sorted(v) for k,v in sorted(periods.items())}
    aus={k:v for k,v in periods.items() if k not in FOREIGN}
    termset=set().union(*(aus or periods).values())
    # In Monash's calendar Summer A starts in November and Summer B in January.
    # 'offered' preserves official period codes, 'terms' uses planner keys.
    if termset:out['terms']=sorted({'SSB':'SU','WS':'WI'}.get(t,t) for t in termset)
    if not periods:
        out['notOffered2027']=True
        risk.add('2027 年未列开课安排，后续学期须核实。')
    elif not aus:
        out['blocked']='只列海外校区，不适用于常规 Clayton 选课。'
    elif 'Clayton' not in aus:
        risk.add('未列 Clayton 班次，须核实跨校区、在线或异地修读资格。')
    elif aus['Clayton']!=termset:
        risk.add('不同校区的开课学期不同，须核实授课地点。')
    if extras:
        risk.add('各班次另有开课条件，须核实。')
    if termset and not termset.intersection({'S1','S2','SSA','SSB','WS'}):
        risk.add('仅列专用教学期，须另行确认起止日期和课表安排。')
    if doc['code'] in ['FIT3201','FIT3202','FIT3045','FIT4048']:
        out.pop('terms',None)
    return extras


def degree_rules(code,out,known,risk,facts):
    """Additional unit rules applicable to the C3002 cohort, verified by hand."""
    if code in FLAGSHIP:
        out['flagship']=True
        risk.add('属 FREE 体验课。学位内限一门，学分认定需 IT 学院批准。')
    if code=='MON2100':
        risk.add('首个学位，首学期至少 12 cp、WAM 至少 50，出发时须满 18 岁。')
    if code=='OHS1000':
        out['zh']='艺术与设计安全入门'
        out['desc']='MADA 的在线安全模块，介绍艺术与设计教学环境中的职业安全、健康及环境保护。通过 Moodle 完成，预计约 15 分钟。'
        risk.clear()
        risk.add('跨院学生应在首次修读 MADA 课程时尽快完成在线安全模块，另核注册安排。')
        facts.append('不抵学位学分')
    if code=='ENG0001':
        out['blocked']='须注册于含工程学的学士学位。'
    if code=='ENG0002':
        out['blocked']='仅列马来西亚校区，并须先修满 108 cp 工程课程。'
    if code=='AHT4406':
        out['blocked']='须已在指定的艺术史与策展学位中完成 72 cp。'
    if code in ('FIT3222','FIT3230'):
        out['blocked']='本课须为学生学位的核心课，不能作为 C3002 自由选修。'
    elif code in ('FIT4042','FIT4190'):
        out['blocked']='课程限 Clayton 工程荣誉学位的软件工程方向。'
    elif code=='FIT3195':
        out['blocked']='单科准入条款仅列 BIT、BCS 及 BSE 学位。'
    if code=='FIT3031':
        facts.append('2028 年起先修 FIT1093 + FIT2165')
    if code in ('FIT3201','FIT3202') and not out.get('pre'):
        out['pre']=[[c for c in ('FIT1045','FIT1053','FIT1048','FIT1051','ENG1003') if c in known]]
        facts.append('先修 '+' 或 '.join(out['pre'][0]))
    minimum={
        'FIT3161':72, 'FIT3163':72, 'FIT3199':96, 'FIT3190':72, 'FIT3204':72,
        'FIT3045':72, 'FIT3201':72, 'FIT3202':72, 'FIT4048':138,
        'FIT3222':90,'FIT3230':90, 'MON2500':36,'MON3500':36
    }.get(code)
    if minimum:
        out['min']=max(minimum,out.get('min',0))
        facts.append(f'先修满 {minimum} cp')
    extra={
        'FIT3161':('FIT',60),'FIT3199':('FIT',66),'FIT3204':('FIT',60),
        'FIT3163':('FIT/MAT',60),'FIT3190':('FIT/MAT',60),'FIT3045':('FIT/MAT',60),
        'FIT3201':('FIT/MAT',60),'FIT3202':('FIT/MAT',60),
        'FIT3158':('FIT/BusEco',24),'FIT3178':('FIT',24),'FIT3179':('',24),
    }.get(code)
    if extra:
        selector,cp=extra
        levels=[2,3] if code in ('FIT3158','FIT3178','FIT3179') else []
        label=' '.join(p for p in (selector,'Level 2/3' if levels else '',str(cp)+' cp') if p)
        out.setdefault('thresholds',[]).append({'cp':cp,'levels':levels,'selector':selector,'label':label})
        facts.append('须先修满 '+label)
    for k in ('pre','co','exclude'):
        if k not in out:continue
        out[k]=simplify(out[k])
        if code in out[k]:
            risk.add('单科限制中出现自身代码，须向开课学院核准。')
            out[k]=[x for x in out[k] if x!=code]
        if not out[k]:out.pop(k)


def unit(doc,index,known):
    code=doc['code']
    faculty=clean(doc['school']['value'])
    study=doc['undergrad_postgrad_both']['value'] or ''
    level=re.search(r'\d+',doc['level']['label'] or '')
    out={'name':clean(doc['title']),'credit':int(doc['credit_points'] or '0'),
         'url':BASE+index['uri'],'faculty':faculty,'level':int(level[0]) if level else int(code[3]),
         'study':study,'desc':summary(doc),'pools':[]}
    if code in summaries:out['zh']=summaries[code][0]
    risk=set()
    facts=[]
    notes=offering(doc,out,risk)
    if code in REVIEW: risk.add(REVIEW[code])
    if code in RESTRICTED:risk.add(RESTRICTED[code])
    elif code not in CORE|SPECIAL:
        if faculty in CLOSED_FACULTIES: out['blocked']='该学院只允许本学院学位学生选修。'
        elif study=='Postgraduate':out['blocked']='仅列研究生层级，不计入常规 C3002 自由选修。'
        elif code=='OHS1000':out['pools']=['zero']
        elif out['credit']==0:out.setdefault('blocked','零学分课程不抵自由选修。')
        elif out['credit']>48:out['blocked']='该课学分超过学位的全部自由选修额度。'
        elif not out.get('blocked'):
            out['pools']=['free']
            if not study:risk.add('未列本科修读层级。')
            if out['level']>=4:risk.add('高年级课程须核实准入资格。')
            if faculty=='Faculty of Art, Design and Architecture':risk.add('须核实 MADA 名额和先修条件，若未满足先修则需注册 OHS1000 并获书面许可。')
            if faculty=='Faculty of Engineering':risk.add('工程课程须核实高中数学、物理和化学基础。')
            if 'exchange' in out['name'].lower():risk.add('交换学分只适用于获批的交换安排。')
            if faculty not in ('Faculty of Arts','Faculty of Engineering','Faculty of Business and Economics',
                  'Faculty of Medicine, Nursing and Health Sciences','Faculty of Art, Design and Architecture',
                  'Faculty of Science','Faculty of Information Technology'):
                risk.add('须核实开课单位对跨院修读的规定。')
    if doc.get('academic_org',{}).get('value'):
        out['department']=clean(doc['academic_org']['value'])
    rules(doc,out,known,risk,facts,notes)
    parse_text(doc,out,known,risk,facts,notes)
    degree_rules(code,out,known,risk,facts)
    if code in ('FIT3191','FIT3192'):
        # Course-specific advisory only. Preserve the actual prerequisite in requirement.
        out.setdefault('pre',[]).append('FIT3234')
    if code in CORE|SPECIAL and out.get('blocked'): risk.add(out.pop('blocked'))
    if out.get('blocked'): out['pools']=[]
    if code in {'FIT1049','FIT2002','FIT2014','FIT2082','FIT2083','FIT2094','FIT2099','FIT2100','FIT2101','FIT2109','FIT3040','FIT3048','FIT3080','FIT3152','FIT3159','FIT3162','FIT3164','FIT3170','FIT3179','FIT3181','FIT3188','FIT4002','FIT4165'}:
        out['final2027']=True
        risk.add('IT 学院换课表列明 2027 年为最后开课年。')
    if facts:out['requirement']='。'.join(dict.fromkeys(fact.rstrip('。') for fact in facts if fact))+'。'
    if risk:out['review']=''.join(sorted(risk))
    return out


def write_table(path,rows,opening,closing):
    temp=path.with_suffix('.temp')
    with temp.open('w')as f:
        f.write('// Derived by scripts/monash-build.py from official public 2027 Handbook records.\n')
        f.write('export default '+opening+'\n')
        for key,val in rows:
            if key is not None:f.write(json.dumps(key)+':')
            f.write(json.dumps(val,ensure_ascii=False,separators=(',',':'))+',\n')
        f.write(closing+'\n')
    temp.replace(path)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('cache',type=Path)
    p.add_argument('--out',type=Path,default=Path('data'))
    p.add_argument('--preview',action='store_true',help='process only fetched records; never use for final publication')
    args=p.parse_args()
    index=json.loads((args.cache/'index.json').read_text())
    paths={r['code']:r for r in index if '/units/' in r['uri']}
    assert len(paths)==sum('/units/' in r['uri'] for r in index)
    units={}
    missing=[]
    aos=[]
    for r in sorted(index,key=lambda r:r['code']):
        code=r['code']
        path=args.cache/'docs'/(code+'.json')
        if not path.exists():
            missing.append(code)
            continue
        doc=json.loads(path.read_text())
        assert doc['code']==code and str(doc['implementation_year'])=='2027',code
        if code in paths:
            units[code]=unit(doc,r,paths)
        elif doc['contentTypeLabel'] in ('Minor','Major','Extended major'):
            aos.append(doc)
    print('missing',len(missing),missing[:10])
    assert args.preview or not missing, 're-run monash-fetch.py to refresh missing entries'
    areas=[result for doc in aos for result in build_areas(doc,units)]
    assert len({a['id']for a in areas})==len(areas)
    assert all(sum(g['min'] for g in a['groups'])==a['credit']for a in areas)
    assert all(set(g['codes']).issubset(units) for a in areas for g in a['groups'])
    print('subjects',len(units),'unique majors/minors',len(aos),'including branches',len(areas))
    print('status',collections.Counter('blocked' if c.get('blocked') else 'review' if c.get('review') else 'standard' for c in units.values()))
    print('courses with', {k:sum(bool(c.get(k))for c in units.values())for k in ['pre','co','exclude','requirement','review','thresholds','pools']})
    print('unavailable groups', [a['id'] for a in areas if any(not g['codes']for g in a['groups']) and not a.get('blocked')][:50])
    args.out.mkdir(parents=True,exist_ok=True)
    write_table(args.out/'monash-units.js',units.items(),'{','}')
    write_table(args.out/'monash-areas.js',[(None,a) for a in areas],'[',']')
    report={
        'all':len(paths),'loaded':len(units),
        'ug':sum('Undergraduate' in (v.get('study') or '') for v in units.values()),
        'majors':sum(v['contentTypeLabel']=='Major'for v in aos),
        'minors':sum(v['contentTypeLabel']=='Minor'for v in aos),
        'extended':sum(v['contentTypeLabel']=='Extended major'for v in aos),
        'candidates':sum('free' in c['pools'] for c in units.values()),
        'pending':sum(bool('free' in c['pools'] and c.get('review')) for c in units.values())
    }
    write_table(args.out/'monash-stats.js',report.items(),'{','}')


if __name__=='__main__':main()
