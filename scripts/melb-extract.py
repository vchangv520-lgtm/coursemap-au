"""Convert local snapshots of UniMelb's 2027 Handbook into the B-SCI catalog.

Run with Python 3.10+ and beautifulsoup4 installed. All files are local. The
source pages are deliberately not distributed with the app. The output keeps
course facts and compact constraints, no staff information or Handbook prose.
"""
import argparse
import hashlib
import collections
import json
import re
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
# Manually interpreted qualifications are bound to their exact 2027 section.
# A changed requirement must be rechecked instead of applying an old decision.
CURATED = json.loads((ROOT/'scripts/melb-handbook-rules.json').read_text())
def override(code, field, seq, course):
    facts = CURATED.get(code, {})
    if field not in facts: return None
    section=facts[field]
    if hashlib.sha256(arr_json(seq).encode()).hexdigest()!=section['digest']:
        raise ValueError('Recheck changed 2027 condition '+code+' '+field)
    for k,v in facts.items():
        if k in ('pre','co','non'): continue
        if k=='note': course[k]=notes([course.get(k),v])
        else: course[k]=v
    return section['rule']

BASE = 'https://handbook.unimelb.edu.au/2027/'
SCIENCE = BASE + 'components/b-sci-stdopt-1/course-structure'
BREADTH = 'https://handbook.unimelb.edu.au/search?breadth_course_codes%5B%5D=B-SCI&types%5B%5D=subject&year=2027'
DIRECTORY = BASE + 'courses/b-sci/majors-minors-specialisations'
YEAR_ONE = 'https://science.unimelb.edu.au/students/course-guide-bachelor-of-science/first-year-subject-sets'
CODE = r'[A-Z]{4}\d{5}'
SUBJECT_POINTS = {}
SCIENCE_LEVEL_TWO = []
CHEMISTRY_LEVEL_THREE = []
# Faculty of Science subject sets. Two subjects are listed by two departments.
# BIOL10009 also appears under Biology in the 2027 discipline-subject table.
SETS = {
 '生物': 'BIOL10001 BIOL10008 BIOL10009 BIOL10010 GENE10001',
 '化学': 'CHEM10003 CHEM10004 CHEM10007',
 '地球科学': 'ATOC10001 EVSC10001 ERTH10002',
 '工程': 'ENGR10004 ENGR10006',
 '地理': 'GEOG10001 ENVS10001 EVSC10001 SCIE10004',
 '信息技术': 'COMP10001 COMP10002',
 '数学与统计': 'MAST10005 MAST10006 MAST10007 MAST10008 MAST10009 MAST10010 MAST10021 MAST10022',
 '物理': 'PHYC10001 PHYC10002 PHYC10003 PHYC10004 PHYC10006 PHYC10008 PHYC10009 MULT10011',
 '心理学': 'PSYC10003 PSYC10004 SCIE10004',
}
# Titles that differ from the reference index, translated from the Handbook.
TITLE_OVERRIDES = {
 'AGRI30047':'土壤肥力与养分管理','AHIS20016':'艺术与革命','ANTH30009':'超越人类的人类学',
 'ARTS20004':'佛教、健康与福祉','BIOL10009':'生命的运行机制','CHEN20011':'流程工业数字化',
 'CWRI20010':'当代戏剧剧本写作','CWRI30015':'游戏写作与叙事设计','DEVT20001':'发展实践创新',
 'ECOL30007':'海洋生物多样性','ECOL30008':'时空中的生物演化','ENGL20025':'小说的殿堂 · 从奥斯汀到伍尔夫',
 'ESLA10003':'学术英语与本科学习','FREN20016':'法语区文化与交流','GEND30005':'性别、多元与职场',
 'GENE20004':'遗传学及基因组学应用','GEOG30022':'河流景观 · 水文与生态','HPSC30023':'科学社会学',
 'INDG20005':'原住民文化遗产','LARC30002':'景观设计史','LAWS20014':'知识产权法',
 'MAST20004':'概率论一（进阶）','MAST20006':'概率论一','PHIL20041':'存在主义的过去与现在',
 'PLAN30001':'情景规划','PROP20002':'房地产原理','ZOOL20006':'比较动物生理学','ZOOL30007':'动物行为实验',
}
AREA_ZH = {
 'Advanced Computing':'高级计算', 'Agricultural Science':'农业科学', 'Animal Health and Disease':'动物健康与疾病',
 'Animal Science and Management':'动物科学与管理', 'Applied Mathematics':'应用数学',
 'Artificial Intelligence':'人工智能', 'Biochemistry and Molecular Biology':'生物化学与分子生物学',
 'Biomedical Engineering Systems':'生物医学工程系统', 'Biotechnology':'生物技术', 'Cell and Developmental Biology':'细胞与发育生物学',
 'Chemical Biology and Therapeutics':'化学生物学与治疗学', 'Chemical Engineering Systems':'化学工程系统',
 'Chemistry':'化学', 'Civil Engineering Systems':'土木工程系统', 'Climate and Weather':'气候与天气',
 'Computing and Software Systems':'计算与软件系统', 'Data Science':'数据科学',
 'Digital Infrastructure Engineering Systems':'数字基础设施工程系统', 'Discrete Mathematics':'离散数学',
 'Ecology':'生态学', 'Ecosystem Science':'生态系统科学', 'Electrical Engineering Systems':'电气工程系统',
 'Environmental Engineering Systems':'环境工程系统', 'Environmental Science':'环境科学', 'Food Science':'食品科学',
 'Genetics':'遗传学', 'Geography':'地理学', 'Geoscience':'地球科学', 'Human Nutrition':'人类营养学',
 'Human Structure and Function':'人体结构与功能', 'Immunology':'免疫学','Infection and Immunity':'感染与免疫',
 'Marine Biology':'海洋生物学', 'Mathematical Operations Research':'数理运筹学', 'Mathematical Physics':'数学物理',
 'Mechanical Engineering Systems':'机械工程系统', 'Mechatronics Engineering Systems':'机电工程系统',
 'Microbiology':'微生物学', 'Neuroscience':'神经科学','Pathology':'病理学', 'Pharmacology':'药理学',
 'Physical Mathematics':'物理数学', 'Physics':'物理学', 'Physiology':'生理学', 'Plant Science':'植物科学',
 'Psychology':'心理学', 'Pure Mathematics':'纯数学', 'Statistics':'统计学',
 'Statistics and Stochastic Processes':'统计与随机过程', 'Stochastic Processes':'随机过程',
 'Veterinary Bioscience':'兽医生物科学', 'Zoology':'动物学',
}
def text(el):
    return ' '.join((el.get_text(' ',strip=True) if hasattr(el,'get_text') else str(el or '')).split())

def read(file):
    data = file.read_text()
    if file.suffix == '.json':
        data = json.loads(data)['html']
    return BeautifulSoup(data, 'html.parser')

def clean(obj):
    return {k:v for k,v in obj.items() if v is not None and v != '' and v != []}

def unique(values):
    return list(dict.fromkeys(values))

def arr_json(items):
    return json.dumps(items,ensure_ascii=False,separators=(',',':'))

def fact_rows(table):
    for row in table.select('tbody tr'):
        cols = [text(c) for c in row.select('td')]
        if len(cols)>=4 and re.fullmatch(CODE,cols[0]):
            yield cols[0],cols[1],cols[2],float(cols[3] or 0)

def notes(rows):
    return '。'.join(unique(item.rstrip('。') for item in rows if item))

# Semester and code lists come from the actual public Handbook, including
# courses which the Handbook retains for reference but marks unavailable.
def direct_lists(src):
    result = {}
    for table in read(src/'science.html').select('table'):
        section = text(table.find_previous('h4'))
        for code,name,term,points in fact_rows(table):
            row = result.setdefault(code,dict(name=name,term=term,credit=points,pool='science',areas=[]))
            if section and section not in row['areas']: row['areas'].append(section)
    result['SCIE10005'] = dict(name="Today's Science, Tomorrow's World",credit=12.5,pool='science',term='Semester 1, Semester 2')
    breadth = set()
    files=list((src/'breadth').glob('ordered*.html'))
    if len(files)<49:files=list((src/'breadth').glob('*.html'))
    for f in sorted(files):
        if not f.stat().st_size: continue
        page = read(f)
        for r in page.select('.search-result-item--subject'):
            code = text(r.select_one('.search-result-item__code'))
            tag = r.select_one('a')
            if not tag or not tag.get('href','').startswith('/2027/subjects/'):continue
            term = text(r.select_one('.search-result-item__meta-primary'))
            points = re.search(r'(\d+(?:\.\d+)?)\s+credit points',text(r.select_one('.search-result-item__meta-secondary')),re.I)
            if not points or not re.fullmatch(CODE,code):continue
            if code in result and code not in breadth:
                result[code]['conflict']=True
                continue
            breadth.add(code)
            flags=[text(v) for v in r.select('.search-result-item__flag')]
            result[code]=dict(name=text(r.h3),term=term,credit=float(points[1]),pool='breadth',flags=flags)
    return result,breadth

def eftsl(file):
    """Read the University's 2027 credit table as pdftotext or CODE:[title,EFTSL*100] JSON."""
    if not file:return {}
    if file.suffix=='.json':
        values=json.loads(file.read_text())
    else:
        raw=file.read_text()
        values={m[1]:[m[2],round(100*float(m[3]),2)] for m in re.finditer(
            r'(?m)^\s*([A-Z]{4}[123]\d{4})[ \t]+(.+?)[ \t]+([01](?:\.\d+)?)[ \t]*$',raw)}
    return {k:[re.sub(r'\s+See Handbook$','',v[0]),v[1]] for k,v in values.items()}

def supplemental(path):
    if not path:return {},{},set()
    import yaml
    def load(file):
        return yaml.load(file.read_text(),Loader=getattr(yaml,'CSafeLoader',yaml.SafeLoader))
    root=path/'data/real'
    directory=load(root/'courses/B-SCI/2027.yaml')
    areas={}
    for f in (root/'components/B-SCI').glob('*/*.yaml'):
        x=load(f)
        # The public snapshot retains legacy folder names. Check each source URL.
        if x.get('handbook','').startswith(BASE+'components/b-sci-'):
            areas[x['handbook'].split('/')[-1]]=x
    data={}
    for f in (root/'subjects').glob('*.yaml'):
        if not re.fullmatch('[A-Z]{4}[123][0-9]{4}',f.stem):continue
        x=load(f)
        if x['source_year']==2027 and x['handbook']==BASE+'subjects/'+x['code'].lower():
            data[x['code']]=x
    return data,areas,set(directory['closed'])

def periods(term):
    calendar={'Summer Term':'SU','Semester 1':'S1','Winter Term':'WI','Semester 2':'S2'}
    for month in 'January February March April May June July August September October November December'.split():
        calendar[month]=month[:3].upper()
    return unique(calendar[x] for x in re.findall(r'\b(?:'+'|'.join(calendar)+r')\b',term))

def area_records(src, external):
    for row in read(src/'majors.html').select('tbody tr'):
        if not row.a:continue
        slug=row.a['href'].split('/')[-2]
        kind='major' if '-major-' in slug else 'specialisation'
        title=text(row.a).removesuffix(' specialisation')
        credit=float(text(row.select('td')[-1]))
        item=dict(id=slug,name=title,kind=kind,url=BASE+'components/'+slug+'/print',
                  zh=AREA_ZH.get(title),credit=credit)
        file=src/'areas'/(slug+'.html')
        groups = []
        if file.is_file() and file.stat().st_size:
            groups=parse_area(file,item)
        if not groups and slug in external:
            item['review']='校方已列明方向及学分。课程分组取自非官方索引，需复核具体科目和替代规则。'
            item['secondary']=True
            for g in external[slug]['requirements']:
                if 'all' in g:
                    codes=g['all']
                    groups.append(dict(label=group_name(codes,True),codes=codes,min=len(codes)*12.5))
                else:
                    codes=g['choose']['from']
                    groups.append(dict(label=group_name(codes,False),codes=codes,min=g['choose']['points']))
        if not groups:
            item['review']='仅确认校方方向和学分，具体课程分组请以该方向的 Handbook 为准。'
        elif sum(g['min'] for g in groups)!=credit:
            raise ValueError((slug,groups,credit))
        if kind=='specialisation':
            item['note']='专项中的 Level 3 课程不能重复用于主修。Level 2 课程符合两边要求时可共用，学分只计一次。'
            banned={'Pure Mathematics':(49,'纯数学'),'Mathematical Operations Research':(48,'数理运筹学'),
                    'Statistics':(50,'统计与随机过程'),'Stochastic Processes':(50,'统计与随机过程')}
            if title in banned:
                number,zh=banned[title]
                item['incompatibleMajors']=['b-sci-major-'+str(number)]
                item['note']+='不可搭配'+zh+'主修。'
            elif title=='Physical Mathematics':
                item['intendedMajors']=['b-sci-major-'+str(n) for n in (48,49,50,51)]
                item['note']+='学校将本专项定位于纯数学、应用数学、数理运筹学、统计与随机过程主修。其他组合需另向学院核实。'
        if title=='Psychology':
            item['note']='按 100 学分普通主修核算。APAC 认证序列共需 125 学分，另须在学习二年级心理学科目前完成 PSYC10003 和 PSYC10004。'
        if title=='Veterinary Bioscience':
            item['review']=notes([item.get('review'),'仅限已获 DVM 临时或有条件录取的学生，另须取得理学院批准'])
        if title=='Computing and Software Systems':
            item['note']='如需 ACS 认证，可搭配人工智能或高级计算专项并核查认证要求。不可同时就读计算机文凭 D-COMP。'
        if title=='Pathology':
            item['review']=notes([item.get('review'),'校方说明一门必修课和一门选修课设有名额限制'])
        if title=='Mathematical Physics':
            item['note']='不可同时就读数学科学文凭 D-MATHSC。'
        if title in ('Geography','Geoscience'):
            item['note']='有些课可在多个组中选择，同一门课在主修内只计入一个组。'
        counts=collections.Counter(g['label'] for g in groups)
        seen=collections.Counter()
        for g in groups:
            key=g['label']
            if counts[key]>1:
                g['label']+=' '+chr(65+seen[key])
                seen[key]+=1
        item['groups']=groups
        yield clean(item)

def group_name(codes,compulsory):
    level=','.join(sorted(set(c[4] for c in codes)))
    return 'Level '+level+(' 必修' if compulsory else ' 选修')

def parse_area(file,item):
    s=read(file)
    assert text(s.select_one('select#handbook-year [selected]'))=='2027', file
    h=next((h for h in s.select('h2') if text(h)=='Structure'),None)
    if not h:return []
    groups=[]
    last=[]
    for el in h.find_all_next(['h3','h4','h5','p','li','table']):
        if el.find_parent('table'):continue
        v=text(el)
        if not v:continue
        if el.name!='table':
            last.append(v)
            continue
        codes=unique(c for c,_,_,_ in fact_rows(el))
        if not codes:continue
        # The two first-year subjects are required only for the optional
        # 125-point APAC sequence, not for the 100-point Bachelor major.
        if item['name']=='Psychology' and sorted(codes)==['PSYC10003','PSYC10004']:
            last=[]
            continue
        line=' '.join(last[-2:])
        count=re.findall(r'(\d+(?:\.5)?)\s+(?:credit )?(?:points?|pts?)\b',line,re.I)
        total=12.5*len(codes)
        min_credit=float(count[-1]) if count and re.search(r'\bfrom\b',last[-1],re.I) else total
        if item['id']=='b-sci-spec-3' and codes[0][4]=='3':
            # The 25-point quota is in the opening list, not the table heading.
            assert '25 credit points of Level 3 Specialisation Elective subjects' in text(s)
            min_credit=25
        label=group_name(codes,total==min_credit)
        if re.search('capstone',line,re.I) and codes[0][4]=='3':label='Level 3 毕业项目'
        if re.search('Practical Electives',line,re.I):label='Level 2 实践选修'
        if re.search('General Electives',line,re.I):label='Level 2 普通选修'
        groups.append(dict(label=label,codes=codes,min=min_credit))
        last=[]
    # A min capstone plus a max elective allocation allows an additional
    # capstone to replace an elective. Keep the shared list and let the
    # degree checker assign each subject once, so the overall total is fixed.
    if item['name'] in ('Geography','Geoscience'):
        if item['name']=='Geoscience':
            group_a,group_b=groups[:2]
            assert group_a['min']==25 and group_b['min']==12.5
            group_a['label']='Level 2 选修 A 组'
            group_b['label']='Level 2 其余选修（A 或 B 组）'
            group_b['codes']=unique(group_a['codes']+group_b['codes'])
        electives,capstone=groups[-2:]
        assert electives['min']==37.5 and capstone['min']==12.5
        electives['label']='Level 3 其余选修（含额外毕业项目）'
        electives['codes']=unique(electives['codes']+capstone['codes'])
        groups[-2:]=[capstone,electives]
    if sum(g['min'] for g in groups)!=item['credit']:
        print('Review groups:',item['id'],[(g['min'],len(g['codes'])) for g in groups])
        return []
    return groups

# Rules use a tiny purpose-built expression tree. In particular, (A and B)
# or C is not flattened into one list of interchangeable prerequisite subjects.
def join(op,children):
    out=[]
    for item in children:
        if (op=='any' and item is True) or (op=='all' and item is False):return item
        if isinstance(item,bool):continue
        if isinstance(item,dict) and op in item:
            out.extend(item[op])
        elif item not in out:out.append(item)
    if not out:return op=='all'
    return out[0] if len(out)==1 else {op:out}

def contextual_rule(value):
    """Fact-only translations for textual area, credit and approval clauses.

    This is also used for unfinished entries in the reference index. A
    successful conversion does not change the provenance of those entries.
    """
    v=' '.join(value.lower().split()).rstrip('.')
    if re.fullmatch('(?:a )?minimum of 75 credit points of level 2 subjects,? at least 50 points of which are from subjects from a science degree',v) and SCIENCE_LEVEL_TWO:
        return {'all':[{'points':75,'levels':[2]},{'points':50,'from':SCIENCE_LEVEL_TWO,'scope':'Level 2 理科'}]}
    if v.startswith('a minimum of 12.5 credit points in level 1 biology') and 'approved by the subject coordinator' in v:
        return {'all':[{'points':12.5,'levels':[1]},{'check':'一年级相关理科课程须获课程负责人认可'}]}
    if 'level-1 quantitative science subject' in v or 'level 1 quantitative science subject' in v:
        return {'all':[{'points':12.5,'levels':[1]},{'check':'其中须有一门定量理科，如化学、物理、数学或心理学'}]}
    if re.fullmatch(r'chem10006 chemistry for biomedicine,? with the subject coordinator.s approval',v):
        return {'all':['CHEM10006',{'check':'须获课程负责人批准'}]}
    if re.fullmatch(r'(?:bachelor of science students: )?four of the level 3 chemistry subjects \(as defined in the chemistry major\)[.,;]? these can be taken at the same time',v) and CHEMISTRY_LEVEL_THREE:
        return {'points':50,'from':CHEMISTRY_LEVEL_THREE,'same':True}
    if re.fullmatch(r'completion of a minimum of 100 credit points of level 1 and/or level 2 subjects\.? including at least 50 points at 100-level from approved subjects in your home faculty',v):
        return {'all':[{'points':100,'levels':[1,2]},{'points':50,'levels':[1]},
                {'check':'一年级的 50 学分须经本学院认可'}]}
    if v.startswith('completion of 200 credit points of study, inclusive of 50 credit points of level 2/level 3 geography, urban planning'):
        return {'all':[{'points':200},{'points':50,'levels':[2,3]},
                {'check':'二、三级课中的 50 学分须为地理、城市规划、亚洲研究或环境相关科目'}]}
    if v.startswith('a minimum of 25 credit points of level 2 subjects with a social or natural science focus'):
        return {'all':[{'points':25,'levels':[2]},{'check':'指定学位中的社会科学或自然科学科目'}]}
    if v.startswith('a minimum of 50 credit points of level 1, 2 or 3 geography/anthropology/development studies/politics/planning/environments subjects'):
        return {'all':[{'points':50,'levels':[1,2,3]},{'check':'限地理、人类学、发展研究、政治、规划或环境领域'}]}
    if v.startswith('25 credit points of any other level 2 geography subjects, or equivalent at discretion of subject coordinator'):
        return {'any':[{'points':25,'areas':['GEOG'],'levels':[2],'exceptCourses':['GEOG20002']},
            {'check':'须经课程负责人认定替代资格'}]}
    if v.startswith('a level 1 subject taught in french, arabic, chinese, german, hebrew, indonesian, italian, japanese, korean, russian or spanish'):
        return {'all':[{'points':12.5,'levels':[1]},{'check':'须以法、阿、中、德、希伯来、印尼、意、日、韩、俄或西班牙语之一授课'}]}
    if 'not available to students in the minor or as breadth' in v:
        return {'check':'可能只对指定文科方向开放，不可作为广度课，须核对校方的限制'}
    if v.startswith('completion of any two first-year arts subjects or permission of the convenor'):
        return {'any':[{'all':[{'points':25,'levels':[1]},{'check':'须为两门一年级文科课'}]},{'check':'已获项目负责人批准'}]}
    if re.fullmatch(r'(?:approval|permission) (?:of|from) (?:the )?subject co-?ordinator',v):
        return {'check':'课程负责人许可'}

def external_rule(x):
    # Only values, codes and types are retained, never names or freeform notes.
    if isinstance(x,str):
        if x=='none':return True
        if re.fullmatch(CODE,x):return x
        return {'check':'其他资格'}
    if 'all' in x or 'any' in x:
        op='any' if 'any' in x else 'all'
        return join(op,[external_rule(y) for y in x[op]])
    if 'subject' in x:
        return clean(dict(course=x['subject'],same=x.get('concurrent'),mark=x.get('minScore')))
    if 'admission' in x:
        if x['admission']=='B-SCI':return True
        return False
    if 'points' in x or 'average' in x:
        key='points' if 'points'in x else 'average'
        v=x[key]
        return clean({key:v['min'],'levels':v.get('levels') or ([v['level']] if v.get('level') else []),
                      'areas':v.get('areas') or ([v['area']] if v.get('area') else []),
                      'from':v.get('from'),'same':v.get('concurrent')})
    if 'school'in x:return clean(dict(high=x['school']['subject'],mark=x['school'].get('minScore')))
    if 'wam'in x:return {'wam':x['wam']['min']}
    if 'placement'in x:return {'check':'分级测试（'+x['placement']+'）'}
    if 'permission'in x:return {'check':'申请或课程负责人许可'}
    if 'manual'in x:
        m=x['manual']
        parsed=contextual_rule(m)
        if parsed is not None:return parsed
        if re.search(r'^Admission.*(?:MC-|GC-|MC\d)',m,re.I) and 'B-SCI' not in m:return False
        if 'Veterinary Bioscience' in m:return {'check':'兽医生物科学方向录取资格'}
        if re.search('audition',m,re.I):return {'check':'试演资格'}
        if re.search('placement|questionnaire',m,re.I):return {'check':'分级测试'}
        if re.search('permission|approval|consent',m,re.I):return {'check':'学校许可'}
        if re.search('equivalent',m,re.I):return {'check':'等效学习经历'}
    return {'check':'其他资格或背景限制'}

def rule_text(r):
    if isinstance(r,str):return r
    if r is True:return '无其他方案内要求'
    if r is False:return '有其他学位录取限制'
    for op,word in [('all',' 且 '),('any',' 或 ')]:
        if op in r:
            return word.join(('('+rule_text(v)+')') if isinstance(v,dict) and ('all'in v or 'any'in v) else rule_text(v) for v in r[op])
    if 'check'in r:return r['check']
    if 'wam'in r:return 'WAM ≥ '+str(r['wam'])
    if 'points'in r or 'average'in r or 'subjects'in r:
        where=[]
        if 'pool'in r:where.append({'science':'理科','breadth':'广度'}[r['pool']])
        if 'levels'in r:where.append('Level '+ '/'.join(map(str,r['levels'])))
        if 'areas'in r:where.append('/'.join(r['areas']))
        if 'exceptCourses'in r:where.append('（不含'+'、'.join(r['exceptCourses'])+'）')
        if 'scope'in r:where.append(r['scope'])
        elif 'from'in r:where.append('、'.join(r['from'])+' 中')
        if 'subjects'in r:where.append('至少 '+str(r['subjects'])+' 门')
        elif 'points'in r:where.append('累计至少 '+format(r['points'],'g')+' 学分')
        else:where.append('平均分至少 '+str(r['average']))
        return ' '.join(where)+('（可同修）' if r.get('same') else '')
    return (r.get('course') or 'VCE '+r['high']+' 或同等资格')+(' ≥ '+str(r['mark']) if 'mark'in r else '')+('（可同修）' if r.get('same') else '')

def simple_clauses(rule,concurrent,pre,co,rest):
    if rule is True:return
    if rule is False:rest.append({'check':'其他学位录取限制'});return
    target=co if concurrent else pre
    if isinstance(rule,str):
        target.append(rule)
    elif 'all'in rule:
        for r in rule['all']:simple_clauses(r,concurrent,pre,co,rest)
    elif 'any'in rule and all(isinstance(v,str) for v in rule['any']):
        target.append(rule['any'])
    elif 'course'in rule and 'mark' not in rule:
        (co if concurrent or rule.get('same') else pre).append(rule['course'])
    else:rest.append(rule)

def apply_rules(course,pre,co,exclusions):
    prereq,coreq,p_other,c_other=[],[],[],[]
    simple_clauses(pre,False,prereq,coreq,p_other)
    simple_clauses(co,True,prereq,coreq,c_other)
    parts=[]
    if pre is not True:parts.append('先修或入选条件为 '+rule_text(pre))
    if co is not True:parts.append('须先修或同修 '+rule_text(co))
    for item in course.get('futurePre',[]):
        parts.append(str(item['year'])+' 年起另须满足 '+rule_text(item['rule']))
    course.update(clean(dict(pre=prereq,co=coreq,exclude=sorted(set(exclusions)),
        pathway=p_other,concurrentPathway=c_other,requirement=notes(parts))))
    if any(isinstance(v,dict) and 'points'in v and len(v)==1 for v in p_other):
        course['min']=max(v['points'] for v in p_other if isinstance(v,dict) and 'points'in v and len(v)==1)
        course['pathway']=[r for r in p_other if not ('points'in r and len(r)==1)]
        if not course['pathway']:del course['pathway']

def sections(page):
    root=page.select_one('#prerequisites')
    if root is None:return None
    result={'pre':[],'co':[],'non':[]}
    found=set(['pre'])
    def part(el):
        if not getattr(el,'name',None) or not text(el):return None
        if el.name=='table':
            codes=unique(re.findall(CODE,text(el)))
            if codes:return codes
        return text(el)
    result['pre']=[part(e) for e in root.children if text(e)!='Prerequisites' and part(e)]
    key=None
    for el in root.next_siblings:
        if getattr(el,'name',None) in ('h3','h2'):
            if not text(el):continue
            key={'Corequisites':'co','Non-allowed subjects':'non'}.get(text(el))
            if key is None:break
            found.add(key)
        elif key and part(el):result[key].append(part(el))
    for name in found:
        if not result[name]:result[name]=['Unspecified']
    return result

def none_text(seq):
    return len(seq)==1 and isinstance(seq[0],str) and re.fullmatch(r'none\.?|nil\.?|not applicable\.?|n/a|Unspecified',seq[0],re.I)

# Only use a field-specific interpretation when the displayed page still has
# the matching code groups and numeric thresholds. Never infer eligibility
# from an absent subject page or from a missing section.
def atomic_rule(seq):
    if not seq:return None
    if len(seq)==2 and isinstance(seq[1],str):
        mark=re.fullmatch(r'with a mark of at least (\d+)%\.?',seq[1],re.I)
        if mark:
            if seq[0]=='Code Name Teaching period Credit Points No longer available':
                return False
            course=seq[0] if isinstance(seq[0],list) else re.findall(CODE,seq[0])
            if len(course)==1:return dict(course=course[0],mark=int(mark[1]))
    if len(seq)!=1 or not isinstance(seq[0],str):return None
    val=seq[0].strip().rstrip('.')
    contextual=contextual_rule(val)
    if contextual is not None:return contextual
    if re.fullmatch(r'(?:A )?(?:study score|mark) of (?:at least )?\d+(?: or more)? in VCE [a-zA-Z ]+(?: 3/4)?,? or equivalent(?: approved by the Subject Coordinator)?',val,re.I):
        return dict(high=val.split('VCE ')[1].split(' 3/4')[0].split(' or equivalent')[0].strip(','),mark=int(re.search(r'\d+',val)[0]))
    if re.fullmatch('Achieving (?:at least )?75% in (?:a|the) programming competency test',val,re.I):
        return dict(check='编程能力测试至少 75%')
    school=re.fullmatch(r'VCE Units 3 and 4 ([A-Za-z ]+) or equivalent',val)
    if school:return dict(high=school[1].strip())
    credits=re.fullmatch(r'(?:completion of )?(?:a minimum of |at least )?(\d+(?:\.5)?) (?:credit )?points(?: of (?:study|subjects))?(?: of Level ([123])(?: (?:and/or|and|or) Level ([123]))? subjects)?',val,re.I)
    if credits:
        levels=[int(x) for x in credits.groups()[1:] if x]
        return clean(dict(points=float(credits[1]),levels=levels))
    if val.startswith('Admission into'):
        if re.search(r'\bB-SCI Bachelor of Science\b',val) and not re.search(r'\b(?:and|plus|major|specialisation)\b',val,re.I):
            return True
        if re.search(r'\b(?:MC-|GC-|GD-|Master of )',val) and 'B-SCI' not in val:return False
    return None

def official_rule(seq):
    if none_text(seq):return True
    if not seq:return None
    if len(seq)>=3 and seq[-2]=='OR' and str(seq[-1]).lower().rstrip('.')=='equivalent' and 'AND' not in seq:
        base=official_rule(seq[:-2])
        if base is not None and not isinstance(base,bool):
            return join('any',[base,{'check':'须由学校认可同等资历'}])
    if len(seq)==2 and isinstance(seq[0],str) and isinstance(seq[1],list):
        points=re.fullmatch(r'(?:at least |a minimum of )?(\d+(?:\.5)?) (?:credit )?points (?:of subjects )?from(?: the following)?(?: subjects)?:?',seq[0],re.I)
        if points:return {'points':float(points[1]),'from':seq[1]}
        quota=re.fullmatch(r'(?:at least |a minimum of )?(two|three|four|five|six|\d+) of(?: the following)?(?: subjects)?:?',seq[0],re.I)
        if quota:
            raw=quota[1].lower()
            number=int(raw) if raw.isnumeric() else ('zero','one','two','three','four','five','six').index(raw)
            if number<1 or number>len(seq[1]):return None
            # B-SCI science courses are standard 12.5 point units. Nonstandard
            # multi-unit or external credits cannot be assumed equivalent.
            if all(SUBJECT_POINTS.get(c)==12.5 for c in seq[1]):
                return dict(points=12.5*number,**{'from':seq[1]})
            return None
    if len(seq)>1 and all(isinstance(x,str) for x in seq) and seq[0].startswith(('Admission into','Selection of')):
        val=' '.join(seq)
        if re.search(r'\b(?:MC-|GC-|GD-|Master of )',val) and 'B-SCI' not in val and not re.search(r'Bachelor|undergraduate',val,re.I) and 'OR' not in seq and 'AND' not in seq:return False
    if seq[0] in ('Students must complete the following subject:','Required subjects','Prerequisites','Students must meet one of the following prerequisite options:'):
        return official_rule(seq[1:])
    if seq[0] in ('Option 1','Pathway 1'):
        idx=[i for i,v in enumerate(seq) if isinstance(v,str) and re.fullmatch('(?:Option|Pathway) [1-9]',v)]
        parts=[]
        for a,b in zip(idx,idx[1:]+[len(seq)]):
            branch=seq[a+1:b]
            if branch and branch[-1]=='OR':branch=branch[:-1]
            parts.append(official_rule(branch))
        if parts and None not in parts:return join('any',parts)
        return None
    for i,v in enumerate(seq):
        if i>0 and isinstance(v,str) and v.upper()=='OR' and len(seq)>i+1 and isinstance(seq[i+1],str) and seq[i+1].startswith(('Admission into','Selection of')):
            rest=seq[i+1:]
            if 'OR' not in rest and 'AND' not in rest and official_rule(rest) is False:return official_rule(seq[:i])
    if 'AND' in seq and not 'OR' in seq:
        idx=[-1]+[i for i,v in enumerate(seq) if v=='AND']+[len(seq)]
        parts=[official_rule(seq[a+1:b]) for a,b in zip(idx,idx[1:])]
        if any(v is False for v in parts):return False
        if None not in parts:return join('all',parts)
    if len(seq)>2 and seq[0]=='One of' and isinstance(seq[1],list) and all(isinstance(v,str) for v in seq[2:]):
        rest=' '.join(seq[2:])
        if re.fullmatch(r'(?:MAST100(?:13|18|19):? (?:Calculus Extension Studies|Linear Algebra Extension Studies|UMEP Maths for High Achieving Students)\s*)+',rest,re.I):
            return join('any',seq[1]+re.findall(CODE,rest))

    atom=atomic_rule(seq)
    if atom is not None:return atom
    # A standalone OR connects complete alternative pathways. AND/OR mixtures
    # may have an implicit grouping and need to be checked separately.
    connectors=[v.upper().rstrip(':') if isinstance(v,str) else '' for v in seq]
    if 'OR' in connectors and 'AND' not in connectors and 'PLUS' not in connectors:
        any_of=[]
        start=0
        for i,token in enumerate(connectors+['OR']):
            if token!='OR':continue
            any_of.append(official_rule(seq[start:i]))
            start=i+1
        if any(x is True for x in any_of) and not any(x is None for x in any_of):return True
        if not any(x is None for x in any_of):return join('any',any_of)
    # Older alternatives can appear as code + title in paragraphs immediately
    # after a table under "one of" (e.g. AGRI20036).
    if len(seq)>2 and isinstance(seq[0],str) and isinstance(seq[1],list) and re.fullmatch('one of:?',seq[0],re.I):
        if all(isinstance(v,str) and re.fullmatch(CODE+r'\s+[A-Za-z][^0-9]+',v)
               and not re.search(r'\b(if|unless|only|after|prior|AND|OR)\b',v) for v in seq[2:]):
            return join('any',seq[1]+[v[:9] for v in seq[2:]])
    if all(isinstance(v,str) for v in seq):
        whole=' '.join(seq)
        if re.fullmatch(r'Admission into the B-SCI Bachelor of Science OR Admission into the B-SCIEXTD Bachelor of Science \(Extended\)',whole):return True
        if re.fullmatch(r'(?:Completion of |A minimum of |At least )?\d+(?:\.5)? (?:credit )?points(?: of (?:study|subjects))?\.?',whole,re.I):
            return {'points':float(re.search(r'\d+(?:\.5)?',whole)[0])}
        if re.fullmatch(CODE,whole):return whole
    terms=[]
    op='all'
    connector='all'
    for value in seq:
        if isinstance(value,list):
            if len(value)>1 and not op:return None
            terms.append(join(op or 'all',value))
            op=None
            continue
        phrase=re.sub(r'[:.,\s]+$','',value.lower()).strip()
        if phrase in ['and','plus','and the following','plus the following','the following','all of','both','both of','all of the following','both of the following']:
            op='all'
        elif re.fullmatch(r'(?:(?:and|plus) )?(?:any |at least |a minimum of )?one of(?: the following)?(?: subjects)?',phrase):
            op='any'
        elif phrase=='or' and len(terms)<=1:
            connector='any'
            op=None
        else:return None
    if not terms or not isinstance(seq[-1],list) or (connector=='any' and len(terms)!=2):return None
    return join(connector,terms)

# Common Handbook text attached to first enrolment in a language.
# Only strip a known set of paragraphs; any additional condition remains
# visible to the importer and must parse independently.
LANGUAGE_NOTICE={'b78040d8641d3dcf90327d14986ab83c327e9bbf102490b9a4ee93832ceac348':5}

def language_rule(code,seq,course):
    for digest,n in LANGUAGE_NOTICE.items():
        if len(seq)<n or hashlib.sha256(arr_json(seq[-n:]).encode()).hexdigest()!=digest:continue
        entry={'check':'首次选修该语种须完成语言问卷和适用的分级测试，按获准级别入读'}
        course['placement']=True
        rest=seq[:-n]
        if not rest:return entry
        alternative=False
        while rest and isinstance(rest[-1],str) and rest[-1].lower().rstrip('.') in ('or','equivalent','or equivalent'):
            alternative=True
            rest=rest[:-1]
        if not rest:return entry
        base=official_rule(rest)
        if base is None or base is True or base is False:return None
        if isinstance(base,str):course['languagePath']=[base]
        elif isinstance(base,dict) and 'any' in base and all(isinstance(k,str) for k in base['any']):
            course['languagePath']=base['any']
        if not alternative:
            course['extraReview']=entry['check']
            return base
        return {'any':[base,entry]}
    return None

def interpret(code,seq,course):
    """Structured clauses with explicit conditions that depend on the programme."""
    tables=[v for v in seq if isinstance(v,list)]
    raw=' '.join(' '.join(v) if isinstance(v,list) else v for v in seq)
    recorded=override(code,'pre',seq,course)
    if recorded is not None:return recorded
    if 'placement test' in raw.lower():
        result=language_rule(code,seq,course)
        if result is not None:return result
    if not tables:
        phrase=contextual_rule(raw)
        if phrase is not None:return phrase
    # The four combinations in this anatomy entry permit the old or new
    # version of each biology subject. The Biomedicine route is degree-specific.
    if code=='ANAT20006' and all('SET '+letter+':' in seq for letter in 'ABCD'):
        pairs=[['BIOL10004','BIOL10008','BIOL10009'],['BIOL10005','BIOL10010','BIOL10011']]
        if set(re.findall(CODE,raw))==set(sum(pairs,[])):return {'all':[{'any':x} for x in pairs]}
    if code=='ATOC20001' and '25 (or higher) in VCE' in raw and '12.5 credit points of Level 1 Mathematics' in raw:
        return {'any':[{'high':'Mathematical Methods / Specialist Mathematics','mark':25},
                       {'points':12.5,'levels':[1],'areas':['MAST']}]}
    if code=='ATOC30006' and tables==[['ATOC20003'],['MAST10005']] and '12.5 credit points of Level 2 Physics or Mathematics' in raw and '30 or more' in raw:
        return {'any':['ATOC20003',{'all':[dict(points=12.5,levels=[2],areas=['MAST','PHYC']),
            {'any':['MAST10005',{'high':'Specialist Mathematics','mark':30}]}]}]}
    if code=='ATOC30008' and tables==[['ATOC20003','EVSC20007'],['MAST10005']] and '12.5 credit points of Level 2 Physics, Mathematics or Chemistry' in raw:
        return {'any':tables[0]+[{'all':['MAST10005',dict(points=12.5,levels=[2],areas=['PHYC','MAST','CHEM'])]}]}
    if code=='BCMB20002' and len(tables)==2 and 'BIOL10004' in raw and 'BIOL10005' in raw and 'waiver' in raw:
        course['note']='外校一年级化学课程如涵盖有机化学，可向课程负责人申请等效资格。'
        return {'all':[{'any':tables[0]+['BIOL10004','BIOL10005']},{'any':tables[1]+[{'check':'外校化学等效资格已获批'}]}]}
    if code=='BCMB30010' and tables==[['BCMB20005'],['BCMB20002','BIOM20001'],['BIOM20004','BIOM20005']]:
        return {'any':[{'all':['BCMB20005',{'any':tables[1]}]},{'all':tables[2]}]}
    if code=='BCMB30012' and tables==[['BCMB20002','BIOM20001'],['BCMB20005'],['BIOM20004','BIOM20005']] and 'GENE20004' in raw and 'concurrently' in raw:
        return {'any':[{'all':[{'any':tables[0]},{'any':[{'course':'BCMB20005','same':True},'GENE20004']}]},{'all':tables[2]}]}
    if code=='BIOL20001' and 'Pre 2021' in raw and len(tables)==1 and seq[0]=='One of':
        return {'any':unique(re.findall(CODE,raw))}
    if code in ('BIOL30001','BIOL30002') and len(tables)==1 and '25 credit points from' in raw and 'ZOOL20006' in raw:
        course['note']='如有其他同等背景，应先向课程负责人核实替代资格。'
        return {'points':25,'from':unique(tables[0]+['ZOOL20006'])}
    if code=='BIOM30003' and '175 points' in raw and '50points at Level 2' in raw and 'WAM of at least 75%' in raw:
        return {'all':[{'points':175},{'points':50,'levels':[2]},{'wam':75},
            {'check':'二级课中的 50 学分须为与项目相关的健康、科学或技术课程，须获院系负责人批准'}]}
    if code=='BMEN30008' and tables==[['BMEN30006'],['ELEN30012'],['BMEN20003','COMP20005']] and 'Biomedical Engineering Systems major in the B-SCI' in raw and 'concurrently' in raw:
        course['note']='原文未标明主修限制与替代路线的作用范围，非本主修学生须另向学院核实。'
        return {'all':[{'check':'生物医学工程系统主修资格或获批的替代路径'},
            {'any':['BMEN30006',{'all':[{'course':'ELEN30012','same':True},
                      {'any':tables[2]+['BMEN20001']}]}]}]}
    for pos,v in enumerate(seq):
        if not isinstance(v,str):continue
        if re.fullmatch(r'(?:For )?(?:B-SCI|Bachelor of Science) students?:',v,re.I):
            tail=seq[pos+1:]
            for i,statement in enumerate(tail):
                if isinstance(statement,str) and re.fullmatch(r'(?:For )?(?:B-[A-Z]+|Bachelor of [A-Za-z ]+) students?:',statement,re.I):
                    tail=tail[:i]
                    break
            if tail and tail[-1]=='OR':tail=tail[:-1]
            return official_rule(tail)
    if code=='ESLA10003' and 'only available to students for whom English is an additional language' in raw:
        return {'check':'英语须为非母语'}
    if code=='FOOD10001' and '18 years or over' in raw:
        return {'check':'含必参加的啤酒品鉴，开课第一天须年满 18 岁'}
    if code=='AGRI10039' and 'over 18' in raw and 'taste and evaluate wine' in raw:
        return {'check':'含葡萄酒品评，开课第一天须符合校方超过 18 岁的年龄要求，无豁免'}
    if code in ('ABPL20055','ARCH20003') and 'Non B-DES Students Completion of 100 points' in raw:
        return {'points':100}
    if code=='PROP20002' and 'Bachelor of Design students' in raw and 'Bachelor of Commerce students' in raw and 'Bachelor of Science' not in raw:
        return {'check':'手册只说明设计和商科学生的先修路径，B-SCI 资格须向学院确认'}
    if code=='MUSI20249' and tables==[['MUSI10221'],['MUSI10248'],['MUSI10047','MUSI10023']]:
        return {'all':[{'any':tables[0]+tables[1]}]+tables[2]}
    if code=='INFO30005' and 'Option 1 - Must have completed subjects' in raw and 'MC-IT' in raw:
        return {'all':tables[0]}
    if code in ('MAST10021','MAST10022'):
        return official_rule([v for v in seq if not isinstance(v,str) or not re.fullmatch(r'Option [1-9]',v)])
    if 'Students are required to meet both Physics and Mathematics' in raw:
        if 'Admission into the B-SCI Bachelor of Science' not in raw:return None
        course['note']='该科要求物理和数学两项背景。B-SCI 录取资格已满足数学条件，另须满足物理条件。'
        if code=='PHYC10003' and 'PHYC10009' in raw and 'VCE Units 3 and 4 Physics' in raw:
            return {'any':['PHYC10009',{'high':'Physics'}]}
        if code=='PHYC10004' and 'PHYC10009 With a result of at least H2A' in raw and 'PHYC10005' in raw:
            return {'any':tables[0]+['PHYC10005',{'course':'PHYC10009','mark':75}]}
        return None
    if code in ('COMP20003','COMP20007') and 'exclusive of MAST10012' in raw and '25 credit points' in raw:
        maths=dict(points=25,areas=['MAST'],exceptCourses=['MAST10012'])
        if code=='COMP20007' and 'ECON10005' in raw and '12.5 credit points' in raw:
            return {'all':['COMP10002',{'any':[maths,{'all':['ECON10005',{**maths,'points':12.5}]}]}]}
        if code=='COMP20003' and tables==[['COMP10002','COMP20005']] and 'VCE Algorithmics' in raw:
            return {'all':[{'any':tables[0]},{'any':[maths,{'all':[{'check':'已修 VCE Algorithmics 且申请获批'},{**maths,'same':True}]}]}]}
        return None
    if code=='COMP20005' and len(tables)==2 and 'taken concurrently' in raw:
        return {'all':[{'any':[dict(course=c,same=True) for c in (t+([ext] if ext in raw else []))]}
                for t,ext in zip(tables,['MAST10019','MAST10018'])]}
    if code=='INFO20003' and len(tables)==1 and 'programming competency test' in raw and '75%' in raw:
        course['note']='VCE Algorithmics 背景须另向课程负责人确认资格。'
        return {'any':tables[0]+[{'check':'编程能力测试至少 75%'}]}
    if code in ('MAST20004','MAST20006','MAST20009','MAST20032','MAST20026','MAST20033') and len(tables)==2:
        groups=[]
        if 'MAST10006' not in tables[0] or 'MAST10007' not in tables[1]:return None
        for i,table in enumerate(tables):
            choices=list(table)
            for ext in (['MAST10019'] if i==0 else ['MAST10018','MAST10013']):
                if ext in raw:choices.append(ext)
            selected=[]
            for c in unique(choices):
                if code=='MAST20004' and c in ['MAST10006','MAST10021','MAST10019'] and 'at least 60' in raw:
                    selected.append(dict(course=c,mark=60))
                elif code in ('MAST20032','MAST20033') and c in ['MAST10006','MAST10007','MAST10018','MAST10019'] and 'at least 75' in raw:
                    selected.append(dict(course=c,mark=75))
                else:selected.append(c)
            groups.append({'any':selected})
        return {'all':groups}
    if code=='ELEN20005' and len(tables)==6 and raw.count('concurrently (at the same time) in Semester 2')==2:
        course['coSemester']='S2'
        course['note']='下列同修资格只适用于 Semester 2，其他学期须提前通过。'
        return {'all':[{'any':[dict(course=k,same=True) for k in allowed]} for allowed in
              [tables[0]+['MAST10019'],tables[1]+['MAST10018'],tables[2]+tables[5]]]}
    if code=='ELEN30012' and len(tables)==4 and 'taken concurrently' in raw and 'BMEN20001' in raw:
        return {'all':[tables[0][0],{'any':tables[1]},
            {'any':tables[2]+['BMEN20001']+[{'course':c,'same':True} for c in tables[3]]}]}
    if code=='MCEN30020' and len(tables)==3 and 'Option 2' in raw:
        return {'any':[{'all':tables[0]},{'all':[{'any':tables[1]}]+tables[2]}]}
    if code in ('ECON10004','ECON10003','FNCE10002') and 'B-SCI Bachelor of Science' in raw and 'Option 1' in raw:
        course['note']='B-SCI 录取资格已满足该课的数学背景条件。'
        if code=='ECON10003' and tables and tables[0]==['ECON10004']:return 'ECON10004'
        if code!='ECON10003':return True
    if code=='ENGR20004' and 'For Bachelor of Science' in raw and 'For Bachelor of Design' in raw:
        science=raw.split('For Bachelor of Science')[1].split('For Bachelor of Design')[0]
        groups=[re.findall(CODE,v) for v in science.split(' AND ')]
        if len(groups)==3 and all(groups):return {'all':[{'any':g} for g in groups]}
    for i,v in enumerate(seq):
        if isinstance(v,str) and v.lower()=='undergraduate students:':
            return official_rule(seq[i+1:])
    if code=='COMP30022' and tables==[['INFO20003'],['COMP20008'],['INFO30005','SWEN30006']] and raw.count('concurrently')==2:
        return {'all':['INFO20003',{'course':'COMP20008','same':True},
                       {'any':[dict(course=c,same=True) for c in tables[2]]}]}
    if code in ('MAST30011','MAST30021') and len(tables)==1 and 'other Level 2 subject' in raw:
        options=[dict(points=12.5,levels=[2],areas=['MAST'],exceptCourses=tables[0])]
        if code=='MAST30011' and 'COMP20003 or COMP20007' in raw:options.extend(['COMP20003','COMP20007'])
        return join('all',[{'any':tables[0]},join('any',options)])
    if code=='MAST30020' and 'MAST20006 must have a result grade of H2B' in raw and len(tables)==2:
        return {'all':[{'any':tables[0]},{'any':['MAST20004',{'course':'MAST20006','mark':70}]}]}
    return official_rule(seq)

def official_co(code,seq,course):
    recorded=override(code,'co',seq,course)
    if recorded is not None:return recorded
    return official_rule(seq)

def official_exclude(code,items,course):
    recorded=override(code,'non',items,course)
    if recorded is not None:return recorded
    if none_text(items):return []
    # Six-digit legacy subjects cannot be picked in 2027. Preserve the old
    # exclusions for students with credit, without inferring modern equivalents.
    if items and all(isinstance(s,str) and re.fullmatch(r'\d{3}[- ]?\d{3}\s+[^.]+',s)
                     and not re.search(CODE+r'|\b(if|after|unless|may|before|concurrent)\b',s,re.I) for s in items):
        old=[re.match(r'\d{3}[- ]?\d{3}',v)[0] for v in items]
        course['note']=notes([course.get('note'),'与旧课程 '+ '、'.join(old)+' 互斥，已有旧学分请另核实'])
        return []
    if items and items[0]=='Non-allowed subjects':return official_exclude(code,items[1:],course)
    if code=='PHYC10009' and '25 or more in VCE Physics' in str(items):
        course['note']='VCE Physics 3/4 达到 25 分或同等水平的学生须改选 PHYC10003。'
        course['verifyPhysics']=True
        return []
    if code=='ESLA10003' and 'not recommended' in str(items):
        course['note']='不建议已完成 ESLA10004 的学生再选本课。'
        return []
    if code=='INDG20005' and re.findall(CODE,str(items))==['AIND30010','INDG30002']:
        return ['AIND30010','INDG30002']
    if code=='BCMB20002' and 'precludes subsequent credit for AGRI20043' in str(items):
        course['notBefore']=['AGRI20043']
        course['note']=notes([course.get('note'),'通过本课后不可再修 AGRI20043 计分'])
        return []
    if code=='BCMB30011' and 'pre-2010' in str(items) and '521-305' in str(items):
        course['note']='已获得旧课程 521-305 学分者不能再修本课计分。'
        return []
    if code=='BIOL30002' and 'cannot normally also gain credit for: BIOL30008' in str(items):
        return ['BIOL30008']
    if code=='MAST20029' and items==[['MAST20009','MAST20030']]:
        course['notAfter']=items[0]
        course['notWith']=items[0]
        course['note']='不可在 MAST20009 或 MAST20030 后修读，也不能与之同修。'
        return []
    if code=='MAST20030' and 'subsequent credit for MAST20029' in str(items):
        course['notBefore']=['MAST20029']
        course['notWith']=['MAST20009','MAST20029']
        course['note']='不可与 MAST20009 或 MAST20029 同修。通过本课后不能再修 MAST20029。'
        return []
    if code=='MAST20005' and 'after having successfully completed' in str(items):
        course['notBefore']=['MAST10010','MAST10011']
        course['notWith']=['MAST90058']
        course['note']='通过本课后不能再修 MAST10010 或 MAST10011。'
        return []
    if code=='MAST20009' and 'subsequent credit for MAST20029' in str(items):
        course['notBefore']=['MAST20029']
        course['notWith']=['MAST20029']
        course['note']='若已修 MAST20029，本课须提交申请。二者不能同时修读。'
        return items[0] if isinstance(items[0],list) else None
    if code=='MAST20006' and 'prior to 2011' in str(items):
        return items[0] if isinstance(items[0],list) else None
    if code in {'MAST10005','MAST10006','MAST10007'} and 'maximum of three level-1' in str(items):
        exclude=[]
        for item in items:
            if isinstance(item,list):exclude.extend(item)
            elif re.match(CODE,item):exclude.append(item[:9])
            elif item.startswith(('Bachelor of Science students are permitted','Calculus Extension Studies','Students may not enrol in MAST10005','Students with a study score of 30')):continue
            else:return None
        if code=='MAST10005' and 'MAST10006' in exclude:
            # Only the reverse order and concurrent enrolment are barred.
            exclude.remove('MAST10006')
            course['notAfter']=['MAST10006']
            course['notWith']=['MAST10006']
            course['note']='不可与微积分二同时修读。VCE Specialist Mathematics 3/4 达到 30 分或同等水平不能计入此课学分。'
        return exclude
    if code=='COMP10001' and 'COMP20005' in str(items):
        course['notAfter']=['COMP20005']
        course['note']='已经获得 COMP20005 学分后，不能再以 COMP10001 取得学分。'
        return []
    if not items:return None
    result=[]
    for v in items:
        if isinstance(v,list):result.extend(v)
        elif re.fullmatch(CODE+r'(?:[\s,;/]+'+CODE+r')+',v):result.extend(re.findall(CODE,v))
        elif re.match(r'^(?:Students who complete this subject cannot also gain credit for|Code Name Teaching period Credit Points No longer available|[0-9]{3}[ -][0-9]{3} .*)[.:]?$',v,re.I):continue
        elif re.match(r'(?:and|or|the following subjects|the following|one of|any of the following)\s*[:.]?$',v,re.I):continue
        elif re.fullmatch(CODE+r'\b.{0,95}',v) and len(re.findall(CODE,v))==1 and not re.search(r'\b(if|unless|only|after|prior)\b',v,re.I):
            result.append(v[:9])
        else:return None
    return [x for x in result if x!=code]

# Short, factual descriptions based on explicit technical terms in the 2027
# outline, followed by the school's hours and assessment data. No staff details.
SUBJECT_TERMS = {
 'programming':'编程','iteration':'迭代','program design':'程序设计','abstraction':'抽象化','recursion':'递归',
 'Python':'Python','Java':'Java','C programming':'C 编程','SQL':'SQL','data structure':'数据结构',
 'algorithm':'算法','data analysis':'数据分析','data visualisation':'数据可视化','regression':'回归分析',
 'statistics':'统计学','statistical inference':'统计推断','sampling':'抽样','prediction':'预测','database':'数据库',
 'object-oriented':'面向对象编程','design pattern':'设计模式','software engineering':'软件工程',
 'software development':'软件开发','software design':'软件设计','artificial intelligence':'人工智能',
 'machine learning':'机器学习','deep learning':'深度学习','neural network':'神经网络','natural language processing':'自然语言处理',
 'distributed system':'分布式系统','operating system':'操作系统','computer network':'计算机网络','protocol':'协议',
 'propositional logic':'命题逻辑','first-order logic':'一阶逻辑','complexity':'复杂性','finite automata':'有限自动机',
 'matrices':'矩阵','eigenvalue':'特征值','linear transformation':'线性变换','vector space':'向量空间','linear algebra':'线性代数',
 'scalar':'标量','vector':'向量','integral':'积分','integration by parts':'分部积分','derivative':'导数','differentiation':'微分',
 'differential equation':'微分方程','trigonometric function':'三角函数','complex number':'复数','probability':'概率',
 'random variable':'随机变量','Markov chain':'马尔可夫链','hypothesis testing':'假设检验','confidence interval':'置信区间',
 'optimisation':'优化','optimisation model':'优化模型','linear programming':'线性规划','numerical methods':'数值方法',
 'electric circuit':'电路','electronics':'电子学','mechatronic':'机电一体化','mechanics':'力学','dynamics':'动力学',
 'thermal':'热学','thermodynamics':'热力学','quantum mechanics':'量子力学','electromagnetism':'电磁学','wave':'波动',
 'optics':'光学','astronomy':'天文学','measurement':'测量','signal processing':'信号处理','modelling':'建模',
 'engineering design':'工程设计','prototyping':'原型设计','robotics':'机器人技术','sensor':'传感器','material property':'材料性质',
 'civil engineering':'土木工程','structural analysis':'结构分析','fluid mechanics':'流体力学','water resource':'水资源',
 'organic chemistry':'有机化学','chemical reaction':'化学反应','equilibrium':'平衡','molecular structure':'分子结构',
 'enzyme':'酶','protein':'蛋白质','gene expression':'基因表达','genetic variation':'遗传变异','cell biology':'细胞生物学',
 'human body':'人体结构','tissue':'组织','immune response':'免疫反应','immunity':'免疫','bacteria':'细菌','virus':'病毒',
 'metabolism':'代谢','nutrition':'营养','animal health':'动物健康','food security':'粮食安全','plant growth':'植物生长',
 'photosynthesis':'光合作用','biochemistry':'生物化学','physiology':'生理学','grazing':'放牧','soil':'土壤','crop':'作物',
 'population':'种群或人口','biodiversity':'生物多样性','conservation':'保护','evolution':'演化','ecosystem':'生态系统',
 'ecology':'生态学','natural selection':'自然选择','agricultural system':'农业系统','field work':'实地调查',
 'geological':'地质学','landscape':'景观','hydrology':'水文学','climate change':'气候变化','atmosphere':'大气',
 'sustainability':'可持续发展','scientific method':'科学方法','scientific evidence':'科学证据','science communication':'科学传播',
 'research methods':'研究方法','experimental design':'实验设计','human behaviour':'人类行为','mental health':'心理健康',
 'cognition':'认知','memory':'记忆','perception':'知觉','personality':'人格','social psychology':'社会心理学',
 'microeconomics':'微观经济学','macroeconomics':'宏观经济学','demand':'需求','market structure':'市场结构','economic growth':'经济增长',
 'inflation':'通货膨胀','unemployment':'失业','capital market':'资本市场','financial statement':'财务报表','valuation':'估值',
 'risk management':'风险管理','portfolio':'投资组合或作品集','interest rate':'利率','financial market':'金融市场','taxation':'税收',
 'business law':'商法','commercial law':'商业法','copyright':'版权','property rights':'产权','consumer behaviour':'消费者行为',
 'marketing strategy':'营销策略','management accounting':'管理会计','leadership':'领导力','teamwork':'团队合作','ethics':'伦理学',
 'writing':'写作','grammar':'语法','vocabulary':'词汇','pronunciation':'发音','translation':'翻译','listening':'听力',
 'visual art':'视觉艺术','architecture':'建筑','photography':'摄影','film':'电影','popular culture':'流行文化',
 'identity':'身份认同','gender':'性别','inequality':'不平等','public policy':'公共政策','government':'政府治理',
 'colonialism':'殖民主义','democracy':'民主','philosophy':'哲学','religion':'宗教','literature':'文学','fiction':'小说',
 'poetry':'诗歌','creative writing':'创意写作','music theory':'乐理','harmony':'和声','improvisation':'即兴创作',
}
# Restrict ambiguous words to contexts where the translation is meaningful.
# For example, "integral" in psychology is normally not a calculus concept.
_REGIONS={
 'MAST PHYC ENGR ELEN CHEN CVEN MCEN BMEN ENEN ATOC': '标量 向量 积分 导数 微分 力学 动力学 热学 波动 矩阵',
 'COMP INFO SWEN ELEN': '协议 复杂性',
 'BIOL ANSC AGRI BOTA ECOL ENST ZOOL GEOG GENE FRST EVSC': '种群 作物 生态系统',
 'AGRI ANSC BIOL FOOD PHYS ZOOL NEUR BIOM NUTR': '营养',
 'MAST PSYC NEUR': '记忆 知觉 人格',
 'ECON FNCE ACTL MGMT MKTG': '需求 投资组合',
 'MUSI MUSE': '指挥 手势 即兴创作 和声',
 'LARC ARCH ABPL PLAN GEOG AGRI GEOL ERTH EVSC ENST': '景观 建筑',
 'CHIN ITAL FREN GERM INDO KORE JAPN RUSS HEBR ARBC ACUR ESLA LING EURO SPAN TRNS': '听力 词汇 翻译 语法 发音',
 'ENGL FREN LING CWRI CLAS AHIS ANCW CHIN HEBR ITAL JAPN RUSS KORE SPAN': '文学 小说',
 'ANAT PHYS ENGR BIOM BIOL ZOOL NEUR': '人体结构 组织',
 'ECOL CHEM PHYC ENGR ATOC MAST': '平衡',
}
_TOPIC_ALLOW={word:codes.split() for codes,words in _REGIONS.items() for word in words.split()}
SUBJECT_TERMS.update({
 'population':'种群','portfolio':'投资组合','software architecture':'软件架构','system architecture':'系统架构',
 'indexing':'索引','security':'安全','privacy':'隐私','access control':'访问控制','user interface':'用户界面',
 'memory management':'内存管理','digital technology':'数字技术','human-computer interaction':'人机交互',
 'anatomy':'解剖学','anatomical structure':'解剖结构','dissection':'解剖操作','locomotor system':'运动系统',
 'skeletal muscle':'骨骼肌','nervous system':'神经系统','musculoskeletal':'肌肉与骨骼','organ system':'器官系统',
 'digestion':'消化','digestive system':'消化系统','animal welfare':'动物福利','animal production':'动物生产',
 'livestock':'家畜','agronomy':'农学','plant disease':'植物病害','pathogen':'病原体','plant pathology':'植物病理学',
 'irrigation':'灌溉','agricultural production':'农业生产','fertiliser':'肥料','breeding':'育种','value chain':'价值链',
 'marketing':'市场营销','agriculture':'农业','supply chain':'供应链','soil management':'土壤管理',
 'epidemiology':'流行病学','genetics':'遗传学','genomics':'基因组学','DNA':'DNA','immunology':'免疫学',
 'molecular biology':'分子生物学','gene regulation':'基因调控','bioinformatics':'生物信息学','microbiology':'微生物学',
 'drug discovery':'药物发现','drug design':'药物设计','stem cell':'干细胞','cancer':'癌症','protein structure':'蛋白质结构',
 'biosensor':'生物传感器','transducer':'换能器','biomedical engineering':'生物医学工程','biomechanics':'生物力学',
 'wine':'葡萄酒','wine making':'葡萄酒酿造','beer':'啤酒','fermentation':'发酵','sensory analysis':'感官分析',
 'precision agriculture':'精准农业','agricultural technology':'农业技术',
 'scientific research':'科学研究','biomedical research':'生物医学研究','research project':'研究项目',
 'biomaterial':'生物材料','tissue engineering':'组织工程','tissue regeneration':'组织再生','biocompatibility':'生物相容性',
 'organisational behaviour':'组织行为','conflict resolution':'冲突解决','organisational culture':'组织文化',
 'decision making':'决策','leadership style':'领导风格','motivation':'动机','team dynamics':'团队互动',
 'sociolinguistics':'社会语言学','multilingualism':'多语现象','language policy':'语言政策',
 'viticulture':'葡萄种植','taste':'味觉','food processing':'食品加工','food safety':'食品安全',
 'paleontology':'古生物学','marine ecology':'海洋生态学','ocean':'海洋','marine ecosystem':'海洋生态系统',
 'atmospheric science':'大气科学','weather':'天气','forecasting':'预测','meteorology':'气象学','cloud':'云',
 'climate':'气候','radiation':'辐射','precipitation':'降水','climate system':'气候系统','greenhouse gas':'温室气体',
 'hydrological cycle':'水循环','earthquake':'地震','plate tectonics':'板块构造','remote sensing':'遥感',
 'evolutionary biology':'演化生物学','environmental impact':'环境影响','pollution':'污染','air quality':'空气质量',
 'urban planning':'城市规划','urban design':'城市设计','property market':'房地产市场','real estate':'房地产',
 'modernism':'现代主义','postmodernism':'后现代主义','scenario planning':'情景规划','land use':'土地利用',
 'Buddhism':'佛教','wellness':'健康与福祉','religious practice':'宗教实践','social movement':'社会运动',
 'social change':'社会变迁','social justice':'社会正义','social theory':'社会理论','imperialism':'帝国主义',
 'heritage':'文化遗产','cultural diversity':'文化多样性','diversity':'多元化','workplace':'工作场所',
 'dramatic writing':'戏剧写作','theatre':'剧场','playwriting':'剧本写作','narrative':'叙事','video game':'电子游戏',
 'intellectual property':'知识产权','trademark':'商标','patent':'专利','public sector':'公共部门',
 'capital structure':'资本结构','investment':'投资','financial management':'财务管理','financial decision':'金融决策',
 'music psychology':'音乐心理学','music therapy':'音乐治疗','wellbeing':'身心健康','music industry':'音乐产业',
 'conducting':'指挥','gesture':'手势','music performance':'音乐表演','musical practice':'音乐实践',
})
TERM_PATTERNS=[(re.compile(r'\b'+re.escape(k)+r's?\b',re.I),v) for k,v in SUBJECT_TERMS.items()]

# Short original Chinese synopses, written from the 2027 subject outlines.
# Applied only while the corresponding 2027 snapshot is present.
BRIEFS={
'ABPL20055':'从早期聚落到十九世纪中期，比较建筑、园林与城市如何回应不同的文化、技术与环境条件。',
'AHIS20016':'以十九世纪欧洲艺术为线索，分析政治动荡、工业化、城市化和帝国扩张如何改变艺术与社会。',
'ANTH30009':'通过不同地区的民族志案例，比较人类如何理解动物、生态系统、祖先与人工智能，并讨论这些观念与生态危机的关系。',
'ARCH20003':'考察十九、二十世纪建筑和城市发展的现代主义运动，比较后现代主义、解构主义和批判地域主义对它的回应。',
'ARTS20004':'从佛教、其他宗教传统、生物医学和哲学的不同观点，讨论谁定义健康、福祉与疾病。',
'CHEN20011':'把化工基础与物料、能量衡算用于单元操作和全厂流程，借助数字化方法分析工艺及设计问题。',
'CHIN20007':'研究政治权力与中国文化体系的关系，考察帝国制度如何长期影响社会结构与思想发展。',
'CHIN30030':'考察中国公民社会与非政府组织的兴起，讨论社会议题如何影响组织形式和公众参与。',
'CWRI20010':'比较不同风格的戏剧脚本和相关评论，学习当代剧本写作方法并创作原创剧本。',
'CWRI30015':'比较桌游、电子游戏与真人互动游戏的叙事方式，把游戏构想转化为可供玩家参与的故事和脚本。',
'DEVT20001':'考察可持续转型、福祉经济和共有资源管理等发展实践，比较推进社会公平的不同策略。',
'ECOL30007':'从生态和演化过程解释海洋物种的生活史、分布与数量，分析这些差异怎样影响生态系统。',
'ECOL30008':'从宏观演化和生物地理学角度，研究气候、地理隔离与极端环境如何长期塑造生物多样性。',
'ENGL20025':'细读从简·奥斯汀到弗吉尼亚·伍尔夫的小说，讨论家庭生活、现实主义写作和叙述视角之间的关系。',
'ESLA10003':'围绕澳大利亚多元文化社会展开学术英语训练，重点练习本科阶段的英语论证和写作。',
'EURO20001':'研究欧洲语言接触与社会变化，讨论移民、旅行、商业和大众传媒如何影响英语及其他语言的使用。',
'FOOD10001':'比较历史、技术、经济和社会因素如何塑造不同啤酒风格，并通过感官评估学习辨识其特征。',
'FREN20016':'通过文学、电影、纪录片、讨论和研究项目，考察不同地区法语社群的历史及跨国文化联系。',
'GEND30005':'分析性别、性取向和种族等差异如何影响组织中的平等与包容，比较衡量和改善不平等的办法。',
'HPSC20024':'旁听并分析当代科学与社会议题的学术辩论，比较不同立场使用证据和组织论证的方式。',
'HPSC30023':'研究科学知识如何走出实验室并进入日常生活，以公众参与环境研究等现象探讨科学与社会的关系。',
'INDG20005':'从历史与当代案例分析原住民文化遗产的含义，讨论现行法律和政策如何影响文化的认定与保护。',
'INFO30005':'围绕交互设备与智能环境制作界面原型，比较新型交互技术在快速变化场景中的体验与设计限制。',
'LARC10001':'结合自然科学和人文学科考察历史景观、自然环境与人类活动，为景观设计建立自然史基础。',
'LARC30002':'从设计史角度研究当代公共和私人景观是怎样形成的，分析历史观念对空间设计的持续影响。',
'LAWS20014':'从艺术作品、品牌标识等案例讨论知识产权保护，分析鼓励创新与社会共享之间的法律权衡。',
'MUSI20249':'结合总谱分析与实际指挥训练，练习姿势、指挥棒和手势，研究指挥者如何向演奏者传达音乐意图。',
'PHIL20041':'阅读十九至二十世纪欧洲存在主义的经典文本，比较不同哲学家处理存在主义核心问题的方法。',
'PLAN30001':'识别城市发展的关键驱动因素，构建并评估多种未来情景，为长期规划决策提供依据。',
'PROP20002':'考察商业房地产开发和投资的驱动因素，研究社会、市场、政策和环境如何共同影响房地产经营。',
'SCIE20003':'从跨学科角度理解国家战略，研究文化、外交、信息、经济和政治等因素如何共同影响长期目标。',
'AGRI10039':'从葡萄生长所需的气候与地形入手，比较不同葡萄酒的感官特征，讨论葡萄酒在饮食和社会交往中的角色。',
'AGRI20026':'分析作物和牧草如何获取并分配生长资源，比较种植管理对产量与品质的影响。',
'AGRI20036':'以澳大利亚草地和牧场为例，研究放牧策略如何同时影响水土资源与肉类、羊毛生产。',
'AGRI20037':'考察澳大利亚大田作物生产，比较土地与其他资源的管理方式，并权衡品质、成本与环境影响。',
'AGRI20038':'从土壤形态、理化性质及生物过程判断土地的农业用途，评估耕作方式对土壤的影响。',
'AGRI20043':'从植物、动物和微生物的化学过程解释生长与健康，连接分子层面的变化和农业生产管理。',
'AGRI20047':'整合土壤、气候、畜牧、市场和供应链数据，比较农业经营决策如何同时影响生产效率和可持续性。',
'AGRI30016':'以墨累达令河流域为案例，结合用水政策、成本和生态影响，分析灌溉排期及水资源管理。',
'AGRI30037':'根据土壤中发生的化学、物理与生物过程判断管理问题，提出兼顾粮食生产与环境健康的实践方案。',
'AGRI30038':'农业方向毕业项目。综合运用生产管理与科学分析方法，研究农业行业面临的跨企业、跨地区问题。',
'AGRI30040':'沿农产品价值链分析价值如何形成，比较单个企业与整条供应链在营销和经营决策上的不同考量。',
'AGRI30042':'研究植物病原识别与病害控制，比较传统植物病理学和分子技术在诊断与育种上的应用。',
'AGRI30045':'用监测数据识别田间不同地块或牲畜个体的需求差异，并据此设计有针对性的管理措施。',
'AGRI30046':'研究澳大利亚作物生产中水分、肥料和病虫害的相互作用，评估提高农田效率的管理策略。',
'AGRI30048':'从筛选目标性状到培育新品种，比较常规育种和基因技术，分析遗传知识如何指导作物改良。',
'ANAT20006':'学习人体局部解剖及发育解剖术语，辨识皮肤、筋膜、骨骼肌、关节和血管等结构及其关系。',
'ANAT30007':'从背部、颈部和四肢的解剖结构分析行走和运动，研究神经系统如何控制这些动作。',
'ANAT30008':'按头颈、胸腔、腹腔和盆腔分区研究器官位置，理解内脏系统与周围组织的空间关系。',
'ANSC20001':'从细胞和组织的相互作用分析器官调控，以体温调节和体液平衡为例理解动物的正常生理功能。',
'ANSC20002':'比较哺乳动物的消化和代谢需求，评价不同食物的营养质量，并设计平衡膳食。',
'ANSC20003':'从养殖者、动物管理者和野生动物保护等不同视角，讨论动物健康问题及其与福利和社会的关系。',
'ANSC20005':'以犬、猫、马等为例，研究动物从工作伙伴转变为伴侣动物后对人和动物双方造成的影响。',
'ANSC30001':'比较个体和群体层面的疾病识别，研究致病原因、传播过程和动物健康管理原则。',
'ANSC30002':'从流行病学角度分析动物健康监测和群体疾病管理，以及动物健康与人群健康的关系。',
'ANSC30003':'练习描述、记录和测量农场动物、伴侣动物及实验动物的行为，研究行为形成的条件与影响因素。',
'ANSC30004':'结合繁殖生物学和遗传学，评估家养动物的繁殖表现并研究遗传改良策略。',
'ANSC30005':'研究动物面对环境变化时的行为与生理反应，据此判断畜牧业中的动物福利和伦理问题。',
'ANSC30006':'分析养殖数据以识别生产动物的健康问题，比较传染性和非传染性疾病对生产系统的影响。',
'ANSC30008':'研究生产动物的生理状态如何影响食品及纤维产出，分析降低生产效率的实际行业情境。',
'ANSC30009':'综合社会、环境和商业条件分析动物管理方案，讨论科学证据如何支持不同情境下的决策。',
'ATOC20001':'分析大气环流和极端天气，研究气候变化如何改变澳大利亚极端事件的频率及强度。',
'ATOC20003':'用数值方法建立大气模型，研究风暴、环流和气候反馈，并以物理规律解释模拟结果。',
'ATOC30003':'研究热带海洋与大气的相互作用，分析热带气旋、厄尔尼诺、季风低压与强对流天气。',
'ATOC30004':'从流体运动方程研究大气和海洋的相互影响，分析浅水系统与涡度对天气及气候的作用。',
'ATOC30006':'追踪地球系统中的能量、水分和角动量，研究维持当前气候的机制及其未来变化。',
'ATOC30008':'研究局地和区域大气中的气溶胶与云，解释降水、闪电等现象怎样形成。',
'BCMB20002':'比较氨基酸、核酸、碳水化合物和脂质等生物分子的结构，解释化学性质如何影响生物功能。',
'BCMB20005':'通过实验学习生物化学和分子生物学中的常用技术，理解测量依据并练习解释实验结果。',
'BCMB30001':'从蛋白质三维结构和分子相互作用解释生物功能，讨论蛋白质研究在医学和生物技术中的应用。',
'BCMB30002':'研究高等生物的基因组结构和表达，分析相关技术在生物学、医学及生物技术中的应用。',
'BCMB30004':'从激素、生长因子、神经递质和受体的变化理解信号异常，探讨癌症及神经退行性疾病的分子基础。',
'BCMB30010':'结合分子生物学、蛋白质分析和细胞生物学方法，练习研究基因组以及蛋白质结构与功能。',
'BCMB30011':'研究营养物质的代谢，分析血糖调节、糖尿病、自由基和抗氧化物之间的关系。',
'BCMB30012':'围绕生物化学和分子生物学的近期研究，评议实验设计与数据能否支持作者提出的分子机制。',
'BIOL10001':'追溯澳大利亚从白垩纪到现代的气候与生物群落，比较原住民及欧洲移民对环境的影响。',
'BIOL10008':'从分子、细胞到多细胞生物，研究生命系统如何获得能量、储存遗传信息并维持功能。',
'BIOL10010':'用演化、结构与功能、调控、信息传递及相互联系五个概念分析复杂的生物系统。',
'BIOL20001':'用演化理论解释生物多样性，分析耐药性、抗药性及疾病毒力变化等实际问题。',
'BIOL30001':'比较人类与其他动物生殖生物学的基本过程，结合研究进展讨论相关原理和应用。',
'BIOL30002':'通过实验研究内分泌、神经内分泌和生殖系统，分析环境因素如何改变动物的生理状态。',
'BIOL30011':'从海岸开发、捕捞、入侵物种、污染及气候变化考察海洋生态压力，分析依赖海洋的社区受到的影响。',
'BIOM30003':'在导师指导下参与个人生物医学研究，协商研究设计，开展项目并报告研究结果。',
'BMEN20002':'围绕医疗器械和辅助技术学习人体解剖和生理，建立细胞、组织结构与工程设计之间的联系。',
'BMEN20003':'用编程和数值计算解决生物工程研究及行业中的问题，练习把工程模型转化为可运行的程序。',
'BMEN30006':'设计和分析简单电子电路，建立生物信号模型，练习在医学工程案例中使用信号处理方法。',
'BMEN30008':'以团队毕业项目完成生物系统从概念设计到原型制作的过程，应用传感器、换能器及信号处理知识。',
'BMEN30009':'比较聚合物、金属、陶瓷和复合材料与生物环境接触时的表现，研究如何为医学应用选择材料。',
'BMEN30010':'从行走和心脏搏动到组织工程，研究机械力如何影响人体功能和细胞迁移。',
}

BRIEFS.update(json.loads((ROOT/'scripts/melb-briefs.json').read_text()))

def official_topics(site,code):
    if code in BRIEFS:return BRIEFS[code]
    body=[]
    for hd in site.select('h2'):
        if text(hd) not in ('Overview','Intended learning outcomes'):continue
        for sib in hd.next_siblings:
            if getattr(sib,'name',None)=='h2':break
            if getattr(sib,'name',None):body.append(text(sib))
    raw=' '.join(body)
    topics=[]
    for pattern,zh in TERM_PATTERNS:
        if zh in _TOPIC_ALLOW and code[:4] not in _TOPIC_ALLOW[zh]:continue
        matches=list(pattern.finditer(raw))
        if matches:
            hit=matches[0]
            topics.append((-min(len(matches),4),hit.start(),zh))
    words=unique(v for count,pos,v in sorted(topics))[:5]
    return '课程主题包括'+'、'.join(words)+'。' if len(words)>=2 else ''

def official_hours(site):
    values=[]
    for heading in site.select('th'):
        if text(heading)!='Total time commitment':continue
        raw=text(heading.find_next_sibling('td'))
        hours=re.fullmatch(r'(\d{2,3})\s*(?:hours?|hrs?)\.?',raw,re.I)
        if hours:values.append(hours[1])
    values=unique(values)
    return '预计总学习时间为 '+' 或 '.join(values)+' 小时。' if values else ''

def official_assessment(page):
    # Do not copy descriptive text. Capture the numerical split and assessment form.
    tables=page.select('table.assessment-details')
    if not tables:return ''
    first=tables[0]
    terms=[]
    total=0
    hurdle='部分考核设有单独通过要求。' if re.search('hurdle requirement',text(first),re.I) else ''
    for tr in first.select('tbody tr'):
        desc=text(tr.select_one('[data-label=Description]')).lower()
        weight=text(tr.select_one('[data-label=Percentage]'))
        if not re.fullmatch(r'\d+(?:\.\d+)?%',weight) or float(weight[:-1])==0:continue
        total+=float(weight[:-1])
        group=next((label for pattern,label in [
          ('workshop performance','工作坊表现'),('homework','作业'),('reflection','反思记录'),('exam','考试'),
          ('quiz','测验'),(r'\btests?\b','测试'),('presentation','展示'),('report','报告'),
          ('essay','论文'),('portfolio','作品集'),('performance','实践表现'),(r'\blab','实验'),('project','项目'),
          ('assignment','作业'),('participation','课堂参与'),('practical','实践')
        ] if re.search(pattern,desc[:160])), '考核')
        terms.append(group+' '+weight)
    if not terms:return hurdle
    if abs(total-100)>0.1:
        common=unique(t.split()[0] for t in terms if not t.startswith('考核'))
        return ('考核含'+'、'.join(common)+'，具体占比请核对单科手册。' if common else '')+hurdle
    return '考核占比'+('（按手册首个教学期）' if len(tables)>1 else '')+'为'+'、'.join(terms)+'。'+hurdle

ASSESS = {'assignment':'作业','report':'报告','exam':'考试','presentation':'展示','test':'测试',
          'project':'项目','participation':'课堂参与','quiz':'测验'}
TOPICS={
 'languages':'语言','society':'社会','performance':'表演','music':'音乐','history':'历史','art':'艺术',
 'biology':'生物','media':'媒体','environment':'环境','politics':'政治','health':'健康','literature':'文学',
 'design':'设计','agriculture':'农业','economics':'经济学','film-and-screen':'影视','physics':'物理',
 'philosophy':'哲学','psychology':'心理学','chemistry':'化学','engineering':'工程','geography':'地理',
 'indigenous-studies':'原住民研究','ethics':'伦理学','management':'管理','business':'商业','earth-science':'地球科学',
 'statistics':'统计学','finance':'金融','architecture':'建筑','ecology':'生态学','modelling':'建模',
 'science-communication':'科学传播','marketing':'市场营销','law':'法律','programming':'编程','calculus':'微积分',
 'visual-communication':'视觉传达','mathematics':'数学','accounting':'会计','construction':'建造','urban-planning':'城市规划',
 'data-science':'数据科学','probability':'概率论','systems':'系统','pure-maths':'纯数学','actuarial':'精算',
 'algorithms':'算法','property':'房地产','entrepreneurship':'创业','theory':'理论','human-resources':'人力资源',
 'software-engineering':'软件工程','linear-algebra':'线性代数','optimisation':'优化','machine-learning':'机器学习',
 'supply-chain':'供应链','graphics':'计算机图形学','security':'安全','databases':'数据库','ai':'人工智能',
}
SKILLS={
 'writing':'写作','presentation':'展示与表达','languages':'语言应用','music':'音乐实践','maths':'数学推导',
 'design':'设计','lab':'实验','business':'商业分析','data':'数据处理','fieldwork':'实地调查',
 'programming':'编程','statistics':'统计分析','teamwork':'小组协作','systems':'系统分析','algorithms':'算法设计',
}
def reference_topics(snap):
    topics=[TOPICS[v] for v in snap.get('topics',[]) if v in TOPICS]
    skills=[SKILLS[v] for v in snap.get('skills',[]) if v in SKILLS]
    parts=[]
    if topics:parts.append('课程主题涉及'+'、'.join(topics))
    if skills:parts.append('训练内容包括'+'、'.join(skills))
    return '，'.join(parts)+'。' if parts else ''

def secondary_description(x):
    facts=[]
    if x.get('weekly_contact_hours'):facts.append('每周约 '+str(x['weekly_contact_hours'])+' 小时授课或实践。')
    rows=x.get('assessment') or []
    if rows and sum(float(row.get('weight') or 0) for row in rows)==100:
        by_kind=collections.Counter()
        for row in rows:
            if row.get('weight'):by_kind[ASSESS.get(row['kind'],'其他')]+=row['weight']
        facts.append('考核包括'+'、'.join(f'{label} {weight:g}%' for label,weight in by_kind.items())+'。')
    if any(r.get('hurdle') for r in rows):facts.append('部分考核设有单独通过条件。')
    return ''.join(facts)

def background(path):
    if not path:return {},{}
    import yaml
    root=path/'data/real'
    read_yaml=lambda f:yaml.load(f.read_text(),Loader=getattr(yaml,'CSafeLoader',yaml.SafeLoader))
    titlefile=root/'subject-titles.yaml'
    titles=read_yaml(titlefile) if titlefile.exists() else {}
    about={f.stem:read_yaml(f) for f in (root/'about').glob('*.yaml') if re.fullmatch('[A-Z]{4}[123][0-9]{4}',f.stem)}
    return titles,about

def same_name(a,b):
    key=lambda n:re.sub('[^a-z0-9]','',n.lower().replace('&','and'))
    return key(a)==key(b)

def index_period(x):
    names={'semester-1':'Semester 1','semester-2':'Semester 2','summer':'Summer Term','winter':'Winter Term'}
    return ', '.join(names.get(s,s) for s in x.get('offerings',{}).get('2027',[]))

def other_requirements(code,course,site,review):
    # The printed 2027 pages contain binding conditions in the overview,
    # enrolment and subject notes, outside the three requisite fields.
    raw=text(site)
    def verify(phrase):
        if phrase not in raw:raise ValueError('Recheck additional eligibility note for '+code)
    if code=='COMP30026':
        verify('From 2028, MAST20036')
        course['futurePre']=[dict(year=2028,rule='MAST20036')]
    if code=='ECON10004':
        verify('Semester 1 2027')
        verify('restricted to students admitted into the B-COM and B-ARTS')
        course['excludedOfferings']=['2027-S1']
        review.append('2027 S1 只对指定的商科和文科学生开放。其他班次仍受名额限制')
    if code=='AGRI20045':
        verify('Participants must be 18 years or over')
        review.append('须年满 18 岁，参与酒类品评，并参加整周的集中教学')
    if code=='CHEM10004':
        verify('high level of achievement in CHEM10007')
        review.append('另有 S2 特批路径，须 CHEM10007 表现优异、冬假完成 CHEM10003 指定模块并获许可')
    if code=='GEOG30024':
        verify('121-494')
        course['note']=notes([course.get('note'),'已修旧课 121-494 不能再计分'])
    if code=='ANSC30009':
        verify('vaccinated against Q Fever')
        review.append('校方有 Q 热疫苗接种准入要求，请核实证明')
    if code.startswith('VETS3') and code!='VETS30033':
        verify('documented immunity to Q Fever')
        review.append('另有破伤风接种和 / 或 Q 热免疫证明要求，须按官方条款核实')
    if code=='PHRM20001' and 'exemption is not possible' in raw:review.append('含不可豁免的动物实验，须核实参与要求')
    if code=='BIOM30003' and 'availability of a supervisor' in raw:review.append('必须先落实研究导师')
    quota=re.search(r'(?:enrolment )?quota of (\d[\d,]*) students?( per semester)?',raw,re.I)
    if quota:review.append(('每学期' if quota[2] else '')+'限额 '+quota[1]+' 人，须核对当期遴选安排')
    if re.search('application is required|enrolment is by application|permission required|by permission only|by audition|must apply|may only be taken with permission|must have permission',raw,re.I):
        review.append('单科另有申请、试选或许可要求')

def table_row(code,course,site):
    if text(site.select_one('select#handbook-year [selected]'))!='2027':
        raise ValueError('Unexpected year for '+code)
    head=text(site.h1)
    if not head.endswith('('+code+')'):raise ValueError('Wrong Handbook page for '+code)
    course['name']=head.split(' ('+code+')')[0]
    spans=site.select('p.header--course-and-subject__details span')
    if len(spans)>2:course['campus']=text(spans[-1])
    credit=re.search(r'Points:\s*([\d.]+)',text(site.h1.parent))
    if credit:course['credit']=float(credit[1])
    table=next((x.parent for x in site.select('th') if text(x)=='Availability'),None)
    if table and table.td:
        page_terms=periods(text(table.td))
        if page_terms and not course.get('no2027'):
            if course.get('terms') and set(course['terms'])!=set(page_terms):
                course['termConflict']=True
            course['terms']=page_terms

def assemble(src,extra,areas,fees,closed,titles,about):
    listing,breadth=direct_lists(src)
    SUBJECT_POINTS.clear()
    SUBJECT_POINTS.update({k:v['credit'] for k,v in listing.items()})
    SCIENCE_LEVEL_TWO[:]=sorted(k for k,v in listing.items() if k[4]=='2' and v['pool']=='science' and v['credit'])
    CHEMISTRY_LEVEL_THREE[:]=unique(c for a in areas if a['id']=='b-sci-major-17' for g in a['groups'] for c in g['codes'] if c[4]=='3')
    assert len(breadth)<=971, 'Multiple years mixed into the breadth table'
    science={x for x,row in listing.items() if row['pool']=='science' and x!='SCIE10005'}
    assert len(science)==364, 'Incomplete discipline table'
    complete=len(breadth)==971
    by_major={code for area in areas for g in area['groups'] for code in g['codes']}
    keys=set(listing)|by_major
    # Only the official B-SCI lists and their area entries define eligibility.
    courses={}
    direct_facts=collections.Counter()
    for code in sorted(keys):
        checked=listing.get(code)
        snap=extra.get(code,{})
        fee=fees.get(code)
        file=src/'subjects'/(code+'.html')
        site=read(file) if file.is_file() and file.stat().st_size>1000 else None
        review=[]
        blocked=[]
        if not checked:
            if not (fee or snap):
                raise ValueError('Missing major subject '+code)
            if code in closed and code not in by_major:blocked.append('该课程受学位限制，未列为 2027 B-SCI 可计分科目。')
            science_family='MAST COMP BIOL SCIE CHEM PHYC PSYC ANSC AGRI OPTO ENGR ELEN BIOM INFO ECOL ENST'.split()
            pool='science' if code in by_major or snap.get('categories',{}).get('B-SCI')=='science' else 'breadth'
            known_index='Bachelor of Science' in snap.get('breadth_for',[]) or 'B-SCI'in snap.get('categories',{})
            if not known_index and code[:4] in science_family:pool='science'
            term=index_period(snap)
            name=fee[0] if fee else snap['title']
            points=fee[1] if fee else snap['points']
            review.append('尚未从 B-SCI 科目表核实该课能否计分及选修类别')
        else:
            name,points,term,pool=(checked[k] for k in ('name','credit','term','pool'))
            if checked.get('conflict'):review.append('课程同时见于理科和广度表，需要确认学分归属')
        course=dict(name=name,level=int(code[4]),credit=points,url=BASE+'subjects/'+code.lower(),
                    pools=[pool],terms=periods(term))
        if checked and 'flags' in checked:
            flags=checked['flags']
            course['requisites']='Requisites apply' in flags
            if course['requisites']:direct_facts['requisites']+=1
            if 'Quotas apply' in flags:
                course['quota']=True
                review.append('校方标注名额受限，须核对申请和遴选要求')
                direct_facts['quota']+=1
            if 'Overseas' in flags:
                course['overseas']=True
                review.append('校方标注为境外授课，须确认出行与报名安排')
                direct_facts['overseas']+=1
        if not checked:course['unclassified']=True
        if code in science and code[4]=='1':
            values=[k for k,v in SETS.items() if code in v.split()]
            if values:
                course['area']=values[0]
                if len(values)>1:course['areaOptions']=values
            else:review.append('一年级领域归类待确认')
        if checked and checked.get('areas'):course['discipline']=' / '.join(checked['areas'])
        if checked and term=='No longer available':blocked.append('手册标注为永久停开，未列现行学分。')
        elif checked and re.search('not (available|offered)',term,re.I):
            course['no2027']=True
            review.append('2027 未开课，修读年份是否复开需重新核实')
        elif checked and term and not periods(term):review.append('请确认该教学期的具体起止日期')
        elif checked and periods(term) and not set(periods(term)).intersection(('S1','S2')):
            review.append('仅限独立教学期，须另核对上课日期、考核期和学期重叠')
        elif not checked and not periods(term):review.append('未确认常规学期开课情况')
        if term:course['periods']=term
        direct=None
        if site and code in text(site.h1):
            table_row(code,course,site)
            if code in breadth:
                panels=[el for el in site.select('.accordion__hidden') if text(el.find_previous_sibling())=='Breadth options']
                if any(el.select_one('a[href$="/courses/b-sci"]') for el in panels):
                    direct_facts['breadthConfirmed']+=1
                    course['breadthConfirmed']=True
                else:
                    review.append('BSc 广度课目录已列入，单科页广度清单未能复核，请以学院确认为准')
                    direct_facts['breadthMismatch']+=1
            if course.get('termConflict'):review.append('单科页与目录开课时间不一致，暂按单科页列示，须复查')
            direct=sections(site)
            direct_facts['pages']+=1
            if direct and any(v==['Unspecified'] for v in direct.values()):
                course['note']='2027 课程页部分资格栏目留空，按未列明处理。'
                review.append('课程页有空白的资格栏目，请确认是否有限制')
        if 'campus' not in course:
            if checked:
                sites=unique(re.findall(r'(?:On Campus|Off Campus) - ([^()]+)\)',term))
                if sites:course['campus']=' / '.join(sites)
                elif '(Online)' in term:course['campus']='Online'
            elif snap.get('campus'):course['campus']=snap['campus']
        if course.get('campus') and 'Dookie' in course['campus'] and 'Parkville' not in course['campus']:
            review.append('需核实 Dookie 校区出勤及跨校区安排')
        if direct:
            pre=interpret(code,direct['pre'],course)
            co=official_co(code,direct['co'],course)
            if code=='COMP30022' and co is True and isinstance(pre,dict) and 'all' in pre and 'same' in str(pre):
                pre,co='INFO20003',{'all':['COMP20008',{'any':['SWEN30006','INFO30005']}]}
            if code in ('COMP20005','ELEN20005') and co is True and isinstance(pre,dict) and 'same' in str(pre):
                pre,co=True,{'all':[{'any':[v['course']for v in g['any']]} for g in pre['all']]}
            exclude=official_exclude(code,direct['non'],course)
            # Preserve official facts when a condition cannot be represented
            # faithfully. A cited subject is *not* necessarily compulsory.
            pending=[]
            for field,title,rule in [('pre','先修',pre),('co','同修',co),('non','互斥',exclude)]:
                if rule is not None:continue
                references=unique(re.findall(CODE,str(direct[field])))
                pending.append(title+('涉及 '+'、'.join(references) if references else '条件'))
            if pending:
                course['incompleteConditions']=True
                review.append('官网'+'，'.join(pending)+'，具体组合尚未解析，请核实')
                direct_facts['partlyParsed']+=1
        else:pre=co=exclude=None
        complete_rules=all(v is not None for v in (pre,co,exclude))
        if complete_rules:
            course['source']='handbook'
            direct_facts['rules']+=1
        elif snap:
            course['source']='handbook+index' if checked else 'index'
            pre=pre if pre is not None else external_rule(snap['prerequisites'])
            co=co if co is not None else external_rule(snap['corequisites'])
            exclude=exclude if exclude is not None else snap['non_allowed']
            review.append('先修、同修和互斥条件含非官方索引信息，须复核 Handbook')
            direct_facts['secondary']+=1
        else:
            course['source']='listing'
            review.append('尚未完整解析该课的先修、同修和互斥条件')
        if site:other_requirements(code,course,site,review)
        if course.get('extraReview'):review.append(course.pop('extraReview'))
        if course.get('restrictedReason'):
            blocked.append(course.pop('restrictedReason'))
            direct_facts['restricted']+=1
        elif pre is False or co is False:
            review.append('存在其他学位录取限制，须确认 B-SCI 学生能否选修')
        apply_rules(course,True if pre is None else pre,True if co is None else co,exclude or [])
        if 'requisites' in course:
            if course['requisites'] and direct and all(none_text(direct[k]) for k in ('pre','co')):
                review.append('广度课目录标有选课条件，但单科页未列出先修或同修要求，请核对其他资格限制')
            if course['requisites'] and not course.get('requirement') and not complete_rules:
                course['requirement']='2027 校方广度课表标有选课条件，须查阅课程页确认。'
                review.append('校方已标注选课条件，尚未取得完整规则')
                direct_facts['missingRequisites']+=1
            if not course['requisites'] and not complete_rules:
                course['note']=notes([course.get('note'),'2027 校方广度课表未标出先修或同修要求。互斥和其他限制需另核实'])
        if 'check' in str([pre,co]) or course.get('onlyMajors'):review.append('含需人工确认的录取或许可条件')
        for key in ('pre','co'):
            for clause in course.get(key,[]):
                options=clause if isinstance(clause,list) else [clause]
                if not any(choice in listing for choice in options):
                    review.append('所需课程 '+' 或 '.join(options)+' 未列入本学位 2027 科目表，需核实先前学分或替代资格')
        if course.get('verifyPhysics'):review.append('须核实高中物理成绩是否限制选修')
        if code=='CHEM10007':review.append('须核实高中化学成绩是否限制选修')
        if re.search(r"'(?:mark|wam|average)'",str([pre,co])):review.append('有成绩门槛，须核实实际成绩')
        if 'high' in str([pre,co]):review.append('须核实高中成绩或等效资格')
        if code.startswith('VETS3') and code!='VETS30033':review.append('须经兽医学方向选拔')
        if site and direct:
            if not course.get('quota') and re.search(r'quota|application required|permission of|special approval|limited to \d+',text(site),re.I):
                review.append('请核实名额、申请或许可限制')
        if checked and fee and abs(points-fee[1])<0.1:direct_facts['eftsl']+=1
        if snap and same_name(course['name'],snap['title']):
            course['zh']=titles.get(code,{}).get('zh','')
        if code in TITLE_OVERRIDES:course['zh']=TITLE_OVERRIDES[code]
        desc=[]
        if site:
            topics=official_topics(site,code)
            if topics and code!='SCIE10005':desc.append(topics)
        if code in about and course.get('zh') and about[code].get('year')==2027 and not site and same_name(name,snap.get('title','')):
            summary=about[code]
            learned=(summary.get('learn') or {}).get('zh')
            if learned and not re.search(r'@|https?://',learned):
                desc.append(str(summary['year'])+' 年参考释义 · '+learned.strip().rstrip('。')+'。')
        if not desc and snap and not site and same_name(name,snap['title']):
            topics=reference_topics(snap)
            if topics:desc.append(topics)
        if code=='SCIE10005':desc.append('围绕跨学科科学问题，讨论证据与科学沟通。首学期须完成书面报告、工作坊和小组项目等考核。')
        if site:
            hours=official_hours(site)
            if hours:desc.append(hours)
            assess=official_assessment(site)
            if assess:desc.append(assess)
        elif snap and same_name(name,snap['title']):
            assess=secondary_description(snap)
            if assess:desc.append('2027 年索引 · '+assess)
        if not desc:
            if blocked:desc.append(blocked[0])
            else:desc.append('请打开 2027 Handbook 查看课程目标、教学安排与考核组成。')
        course['desc']=' '.join(desc).replace('；','，').replace('：','，')
        course['review']=notes(review)
        course['blocked']=' '.join(blocked)
        courses[code]=clean(course)
    # Keep each listed course visible. Exclude routes which necessarily pass
    # through a retired or programme-restricted unit in this intake. Never
    # infer that an unlisted equivalence, approval or transfer has been granted.
    changed=True
    while changed:
        changed=False
        for code,course in courses.items():
            if course.get('blocked') or course.get('source')!='handbook':continue
            for row in course.get('pre',[])+course.get('co',[]):
                options=[row] if isinstance(row,str) else row
                if options and all(courses.get(k,{}).get('blocked') for k in options):
                    names='、'.join(options)
                    if re.search(r'替代|经认可|审批|许可|豁免|等效',course.get('note','')+course.get('requirement','')):
                        course['review']=notes([course.get('review'),'常规路径无法完成 '+names+'，须确认替代资格'])
                    else:
                        course['blocked']='必需的 '+names+' 不向本届 BSc 开放或已停开，常规路径无法满足。'
                        direct_facts['restricted']+=1
                        changed=True
                    break
    return courses,science,breadth,direct_facts

PMS='https://github.com/pickmysubjects/pickmysubjects.github.io/tree/b5e531ee6e9bfdf2815d77867d94e02434e37fb4/data'
EFTSL='https://students.unimelb.edu.au/__data/assets/pdf_file/0011/5665331/Course-based-fees_AF-and-OF_20261204.pdf'
LICENSE='https://creativecommons.org/licenses/by-nc-sa/4.0/'

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('snapshots',type=Path,help='Folder with science.html, majors.html, breadth/*.html, areas/*.html and subjects/CODE.html')
    parser.add_argument('--pms',type=Path,help='Optional local PickMySubjects dataset checkout at b5e531ee6e9bfdf2815d77867d94e02434e37fb4')
    parser.add_argument('--eftsl',type=Path,help='Optional local course-based EFTSL reference table')
    parser.add_argument('--output',type=Path,default=ROOT/'data/melb-data.js')
    args=parser.parse_args()
    src=args.snapshots
    extra,components,closed=supplemental(args.pms)
    titles,about=background(args.pms)
    areas=list(area_records(src,components))
    assert len(areas)==54 and len(set(a['id'] for a in areas))==54
    courses,sci,breadth,counts=assemble(src,extra,areas,eftsl(args.eftsl),closed,titles,about)
    sec=sum(bool(a.get('secondary')) or not a['groups'] for a in areas)
    gaps=sum(bool(c.get('unclassified')) for c in courses.values())
    flag=sum(bool(c.get('review')) for c in courses.values())
    unavailable=sum(bool(c.get('no2027')) for c in courses.values())
    retired=sum(c.get('credit')==0 and bool(c.get('blocked')) for c in courses.values())
    stats=dict(total=len(courses),science=len(sci),breadth=len(breadth),additional=gaps,
               officialGroups=len(areas)-sec,manual=flag,no2027=unavailable,retired=retired,**counts)
    print('B-SCI',stats)
    coverage=[
        f'2027 Handbook 列有 46 个主修、8 个专项，已核对 {len(areas)-sec} 个方向的课程分组。'+(f'其余 {sec} 个分组使用非官方索引，须复核。' if sec else ''),
        f'理科清单去重后 {len(sci)} 门，另有首学期必修 SCIE10005。广度清单已收录 {len(breadth)} / 971 门，其中 {counts["breadthConfirmed"]} 门已核对单科页。'+(f'另列 {gaps} 门归类未核定的参考科目。' if gaps else ''),
        f'共 {len(courses)} 条记录，其中 {unavailable} 门在 2027 年停开，后续学年待核实。另有 {retired} 门已永久停开，仅供查阅。',
        f'广度课目录中有 {counts["requisites"]} 门标有选课条件、{counts["quota"]} 门标有名额限制、{counts["overseas"]} 门标有境外授课。各类可重叠。',
        f'有 {counts["restricted"]} 门虽出现在目录，单科条件限制本学位修读或计分，保留为查阅记录。',
        f'逐课从官网解析了 {counts["rules"]} 门的先修、同修和互斥条件。其余按科目标注待核实，非官方条件只能用于预排。',
    ]
    if counts['eftsl']:coverage.append(f'另有 {counts["eftsl"]} 门的代码与学分已和校方 2027 EFTSL 表交叉比对。')
    links=[('2027 理科课程表',SCIENCE),('2027 广度课目录',BREADTH),('主修与专项',DIRECTORY),('一年级九大学科领域',YEAR_ONE)]
    if args.eftsl:links.append(('2027 科目与 EFTSL 对照表',EFTSL))
    if args.pms:
        links.extend([('© PickMySubjects contributors · 非官方索引及翻译',PMS),('改编数据许可 · CC BY-NC-SA 4.0',LICENSE)])
        coverage.append('中文参考释义、译名、考核参考和部分条件整理自 PickMySubjects contributors 的非官方数据，经筛选、转换并与官网对照。改编数据依 CC BY-NC-SA 4.0 共享，限非商业使用。')
    header='// Generated from 2027 UniMelb Handbook facts by scripts/melb-extract.py.\n'
    if args.pms:header+=f'// Adapted data © PickMySubjects contributors, CC BY-NC-SA 4.0.\n// {PMS}\n// {LICENSE}\n// Adaptations: selected fields, normalised conditions, classifications and summaries.\n'
    obj=dict(courses=courses,areas=areas,sources=[dict(label=a,url=b) for a,b in links],coverage=coverage,stats=stats)
    serialized=arr_json(obj)
    if re.search(r'\w+@\w+\.',serialized):raise ValueError('Email must not be included')
    args.output.write_text(header+'export default '+serialized+'\n')

if __name__=='__main__':main()
