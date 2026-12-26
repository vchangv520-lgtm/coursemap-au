"""Turn public 2027 study-area containers into credit groups.
Imported by monash-build.py. Subject codes outside the published unit index are
reported, never silently aliased to another subject.
"""
import re
from html import unescape


def clean(text):
    return ' '.join(unescape(re.sub('<[^>]*>', ' ', text or '')).split())


def children(node):
    return sorted(node.get('container', []), key=lambda x:int(x.get('order') or 0))


def credit(node):
    return int(node.get('credit_points') or 0)


def title(node):
    return clean(node.get('title')) or '课程组'


def subjects(node):
    return [r['academic_item_code'] for r in node.get('relationship', []) if r.get('academic_item_code')]


def tree(node):
    yield node
    for child in children(node):
        yield from tree(child)


def listed(node):
    return list(dict.fromkeys(c for x in tree(node) for c in subjects(x)))


def group(label,codes,cp):
    return {'label':label, 'codes':list(dict.fromkeys(codes)), 'min':cp}


def shortlabel(label):
    return re.sub(r'^(Entry point \d+).*',r'\1',label)


def area_limits(doc):
    """Read explicit level limits from the individual study-area rules."""
    parts=children(doc['curriculumStructure'])
    rules=' '.join(clean(p.get('description')) for p in parts if title(p).lower().startswith('rules'))
    if doc['code']=='EURL-MIN':rules=clean(parts[0].get('description'))
    limits={}
    for key,pattern in [
        ('level1max',r'no more than (\d+) (?:credit )?points at (?:unit )?level 1'),
        ('level1max',r'maximum of \w+ units at level 1 \((\d+) credit points\)'),
        ('level3min',r'at least (\d+) (?:credit )?points (?:must be )?at (?:unit )?level 3'),
        ('level3min',r'minimum of \w+ units at level 3 \((\d+) credit points\)'),
    ]:
        value=re.search(pattern,rules,re.I)
        if value:limits[key]=int(value[1])
    if doc['school']['value']=='Faculty of Information Technology' and doc['contentTypeLabel']=='Major':
        limits['sharedMax']=2
    return limits


def european_languages(code,parts):
    """Separate the four languages within each published entry level."""
    minor=code=='EURL-MIN'
    extended=code=='EURL-EXTN'
    levels=[x for x in (children(parts[0]) if minor else parts) if title(x).startswith('Entry point')]
    for i,level in enumerate(levels):
        languages=children(level)[:4]
        for language in languages:
            name=shortlabel(title(level))+' · '+title(language)
            cp=18 if minor else (24 if i==2 else 36)
            selected=[dict(language,credit_points=cp)]
            if minor:
                selected.append(parts[1])
            else:
                selected.extend(children(level)[4:6])
                if i==2:
                    elective=parts[-2] if extended else children(level)[6]
                    selected.append(dict(elective,credit_points=12))
            if extended:
                additional=[]
                for earlier in levels[1:]:
                    for candidate in children(earlier)[:4]:
                        if title(candidate)!=title(language): additional.extend(listed(candidate))
                second=parts[-1]
                selected.append(dict(second,credit_points=24,relationship=[
                    {'academic_item_code':c} for c in dict.fromkeys(additional+listed(second))]))
            yield name,selected


def alternative_units(code, node, units):
    """Handle list-by-faculty and subject-prefix rules, not whole-faculty guesses."""
    prefix = None
    faculty = None
    campus = None
    levels = (1,2,3)
    if code in ('BADS-MAJ','BUCO-MAJ','BUST-MAJ','DIEC-MAJ'):
        faculty = 'Faculty of Business and Economics'
        campus = {'BADS-MAJ':'Peninsula','BUCO-MAJ':'Malaysia','BUST-MAJ':'Caulfield'}.get(code)
        if code=='DIEC-MAJ':
            levels=(2,3)
    elif code=='BULW-MIN':
        prefix = ('BTC','BTX') if 'Commerce' in title(node) else ('BTF','BTX')
    elif code in ('EBST-MIN','ECOS-MIN','MKSC-MIN','MKTG-MAJ','MKTG-MIN','TAXT-MIN'):
        prefix,campus={
            'EBST-MIN':(('ECF','ECX'),'Caulfield'), 'ECOS-MIN':(('ECC','ECX'),'Clayton'),
            'MKSC-MIN':(('MKC','MKX'),'Clayton'), 'MKTG-MAJ':(('MKF','MKX'),'Caulfield'),
            'MKTG-MIN':(('MKF','MKX'),'Caulfield'), 'TAXT-MIN':(('BTF','BTX'),'Caulfield')
        }[code]
        if code=='TAXT-MIN': levels=(2,3)
    else: return []
    return [c for c,u in units.items() if (not prefix or c.startswith(prefix))
            and (not faculty or u.get('faculty')==faculty) and (not campus or campus in u.get('campus',''))
            and u.get('level') in levels]


def top_choices(doc):
    code=doc['code']
    total=credit(doc)
    parts=[x for x in children(doc['curriculumStructure']) if not title(x).lower().startswith('rules')]
    if code.startswith('EURL-'):
        yield from european_languages(code,parts)
        return
    # Several business areas publish the same major under two degree-specific headings,
    # sometimes in empty structural containers followed by the actual unit lists.
    dual = {'ACCT','ACCY','BNFN','BUAN','BULW','MKTG','SPCM','SSRM'}
    if code[:4] in dual and any(x['parent_connector']['value']=='OR' for x in parts[1:]):
        split=next(i for i,x in enumerate(parts) if i and x['parent_connector']['value']=='OR')
        for partition in [parts[:split],parts[split:]]:
            tag=title(partition[0])
            if '(' in tag and tag.startswith('Core units'): tag=tag.split('(',1)[1].rstrip(')')
            yield tag,partition
        return
    # Placement tests determine which language entry point can be taken.
    entry=[x for x in parts if title(x).startswith('Entry point') and credit(x)==total]
    if entry:
        for x in entry:
            if code=='CHIS-MIN' and title(x).startswith('Entry point 5'):
                selected=children(x)
                for k in range(2):
                    yield shortlabel(title(x))+' · Advanced '+str(k+3),[selected[k],selected[2]]
            else: yield shortlabel(title(x)),children(x)
        return
    if any(x['title'].startswith('Language units') and any(title(k).startswith('Entry point') for k in children(x)) for x in parts):
        x=next(x for x in parts if any(title(k).startswith('Entry point') for k in children(x)))
        for option in children(x):
            yield shortlabel(title(option)),[option if p==x else p for p in parts]
        return
    if code=='AINT-MIN':
        for x in children(parts[1]): yield title(x),[parts[0],x]
        return
    yield '',parts


def area_groups(doc, parts, units, risks):
    code=doc['code']
    total=credit(doc)
    sections=[p for p in parts if credit(p)>0 and not ('in development' in str(p['description']).lower())]
    if sum(credit(p) for p in sections)>total:
        sections=[p for p in sections if p['relationship'] or p['container'] or credit(p)!=total]
    all_codes = listed(doc['curriculumStructure'])
    extras=children(doc['curriculumStructure'])
    advanced=set(c for r in extras if title(r)=='Advanced units' for c in listed(r))
    substitutions={
        'MTH1030':'MTH1035','MTH2010':'MTH2015','MTH2021':'MTH2025',
        'MTH2222':'MTH2225','MTH3020':'MTH3025','MTH3110':'MTH3115',
        'MTH3170':'MTH3175','MTH2137':'MTH3137','CHM1011':'CHM1051','CHM1022':'CHM1052'
    }
    if advanced:risks.add('进阶替代课须满足单科先修，且不可与其对应的普通课重复计入。')
    for r in extras:
        if title(r).startswith('Supporting studies'):
            risks.add('请按手册核实支持性课程 '+'、'.join(listed(r))+' 与主体学分的关系。')
        if title(r).startswith('Occupational health'):
            risks.add('跨学院学生须在本学院首学期另行注册零学分 OHS1000。')
    if code.startswith('EURL-'):
        risks.add('须按分级结果连续修读同一语种。境外修读、替换选修或第二语言路径请核实。')
    replacements={key:[] for key in ['cornerstone','capstone','core']}
    for p in sections:
        for key in replacements:
            if key in title(p).lower():
                replacements[key]+=listed(p)
    issues=set()
    def parse(part):
        label=title(part)
        desc=clean(part.get('description')).lower()
        cp=credit(part)
        candidates=subjects(part)
        nested=[p for p in children(part) if credit(p)>0]
        if code=='AINT-MIN' and label=='Art, design and architecture':
            risks.add('该分支只列 Design thinking with AI: Human-centred futures，2027 检索无对应单科代码。')
        if code=='GENG-EXTN' and label=='Elective units':
            candidates=[c for c in all_codes if c.startswith('GEN3')]
            candidates.extend(c for c,u in units.items() if c.startswith(('BCH','DEV','MIC')) and u['level']==3)
        if code=='CHIS-MIN' and label.startswith('Additional Chinese'):
            candidates+=[c for r in extras if title(r)=='Elective list' for c in listed(r)]
        if code=='EURL-MIN' and label.startswith('Level 2 or 3 elective'):
            candidates += [c for c in listed(parts[0]) if c[3] in '23']
        if code=='EURL-MAJ' and 'Entry point 2' in next((title(r) for r in extras if part in children(r)),'') and 'studies' in label:
            risks.add('中级起点可按既有学分获准调整语言课与选修课比例。')
        if code=='CHIS-MIN' and 'Advanced 4' in label:
            risks.add('Advanced 4 组标题列 18 cp，描述列 24 cp，请先向学院核准。')
        if code=='AGSE-MAJ' and label=='Additional units':
            return [group('Additional units A',['FIT2115','FIT2173'],6),
                    group('Additional units B',['FIT3077','FIT3184'],6)]
        if code=='BAIS-MAJ' and label=='Core units':
            risks.add('FIT1059 已在 C3002 核心，手册建议以 FIT2175 代替，须核准。')
            return [group('Core units',[s for s in candidates if s!='FIT1059'],42),
                    group('FIT1059 或建议替换课',['FIT1059','FIT2175'],6)]
        if code.startswith('EESC-') and label=='Core units':
            candidates+=['EAE2332']
        if advanced and not nested and label.startswith('Core units') and all(c in units for c in candidates):
            # Do not turn paired advanced substitutions into a choose-any list.
            mandatory=list(candidates)
            pairs=[]
            if code=='MATH-MIN':
                pairs.append(['MTH1020','MTH1110'])
            elif code=='PMTH-EXTN':
                pairs.extend([['MTH2140','MTH3140'],['MTH2141','MTH3141']])
            mandatory=[c for c in mandatory if not any(c in pair for pair in pairs)]
            if (len(mandatory)+len(pairs))*6==cp:
                required=[]
                for c in mandatory:
                    alt=substitutions.get(c)
                    if alt in advanced and alt in units:pairs.append([c,alt])
                    else:required.append(c)
                rows=[group(label,required,len(required)*6)] if required else []
                return rows+[group('二选一 · '+p[0],p,6)for p in pairs]
        if nested and sum(credit(p) for p in nested)==cp and not candidates:
            return [g for p in nested for g in parse(p)]
        if nested and all(credit(p)==cp for p in nested) and not candidates:
            local = next((p for p in nested if title(p)=='Clayton'),None)
            if local: return parse(local)
            risks.add('该组含互斥分支，须选定一条路径并逐项核实。')
        if nested and candidates and len(candidates)*6 + sum(credit(p) for p in nested)==cp:
            return [group(label,candidates,len(candidates)*6)] + [g for p in nested for g in parse(p)]
        if children(part):
            candidates += [k for p in children(part) if 'accreditation' not in title(p).lower() for k in listed(p)]
            if nested:
                risks.add('分组内含方向或配额条件，请核对分项要求。')
        if 'not already' in desc or 'remaining' in desc or 'not yet' in desc:
            for k,codes in replacements.items():
                if k in desc: candidates+=codes
            if ('listed above' in desc or 'from the above' in desc) and part in sections:
                candidates.extend(c for earlier in sections[:sections.index(part)] for c in listed(earlier))
        candidates.extend([substitutions[c] for c in candidates if substitutions.get(c) in advanced])
        if not candidates:
            candidates=alternative_units(code,part,units)
        if not candidates: risks.add('本组按学院或指定主题选课，详见原始要求。')
        if len(set(candidates))*6>cp and ('must complete the following unit' in desc or 'one of' in desc or 'at least' in desc):
            risks.add('部分课组还有选一、指定组合或课程级别条件。')
        unknown=[c for c in candidates if c not in units]
        if unknown: issues.update(unknown)
        candidates=[k for k in candidates if k in units]
        # A number of science areas publish a single list but prescribe exact
        # numbers of credits at distinct levels within that list.
        counts=re.findall(r'(?<!of )\b(?:one|two|three|four|five|six) units? at level ([123]) \((\d+) credit points?\)',desc.split('note')[0])
        if counts and len(counts)>1 and sum(int(n) for _,n in counts)==cp:
            by_level=[group(label+' · Level '+lev,[k for k in candidates if units[k]['level']==int(lev)],int(n))for lev,n in counts]
            if all(g['codes'] for g in by_level):
                if code=='ASPH-MIN' and label=='Core units' and 'ASP2062' in candidates:
                    by_level=[by_level[0],group('Level 2 必修',['ASP2062'],6),group('Level 2 另选',[c for c in by_level[1]['codes'] if c!='ASP2062'],6)]
                return by_level
        return [group(label,candidates,cp)]
    groups=[g for p in sections for g in parse(p)]
    if sum(g['min'] for g in groups)!=total:
        risks.add('该方向有多条课程分支，仅汇总候选课程和总学分。')
        issues.update(k for k in all_codes if k not in units)
        groups=[group('路径候选课程（按手册选一条分支）',[k for k in all_codes if k in units],total)]
    if issues: risks.add('手册列出本年度课程索引未收录的代码 '+', '.join(sorted(issues))+'。')
    return groups


IT_NAMES={
    'AGSE-MAJ':'智能体软件工程','AIAM-MAJ':'人工智能算法与模型','APAI-MAJ':'应用人工智能',
    'BAIS-MAJ':'商业人工智能系统','BAIS-MIN':'商业人工智能系统','CPSC-MAJ':'计算机科学',
    'CPSC-MIN':'计算机科学','CYSC-MAJ':'网络安全','CYSC-MIN':'网络安全','DASC-MAJ':'数据科学',
    'DASC-MIN':'数据科学','GIMM-MAJ':'游戏与沉浸式媒体','SWDV-MAJ':'软件开发','SWDV-MIN':'软件开发',
    '3DVR-MIN':'三维建模与虚拟现实','AINT-MIN':'人工智能','GMDE-MIN':'游戏设计','GMDV-MIN':'游戏开发',
    'HUCI-MIN':'人机交互','SWEG-MIN':'软件工程','MADV-MIN':'移动应用开发','WDEV-MIN':'网页开发'
}


def build_areas(doc,units):
    code=doc['code']
    kind='minor' if doc['contentTypeLabel']=='Minor' else 'major'
    faculty=doc['school']['value']
    campus=doc.get('aos_offering_locations') or ''
    statement=clean(doc.get('special_statements'))+' '+clean(doc.get('handbook_description'))
    variants=list(top_choices(doc))
    limits=area_limits(doc)
    for n,(label,parts) in enumerate(variants):
        blocked=''
        checks=set()
        if code in ('AIAM-MAJ','APAI-MAJ'):
            blocked='该主修的 2027 手册明确排除 C3002。'
        elif 'Engineering' in faculty and 'E3001' in statement:
            blocked='仅为指定的 E3001 工程学位方向开放。'
        elif campus and not re.search('Clayton|Caulfield|Peninsula|Parkville',campus):
            blocked='2027 年未列澳大利亚常规校区。'
        elif re.search('Indonesia|Malaysia',label):
            blocked='该课程分支属于海外校区的学位。'
        elif faculty in ('Faculty of Education','Faculty of Law','Faculty of Pharmacy and Pharmaceutical Sciences'):
            blocked='该学院的跨院选修限制不允许常规 C3002 注册。'
        if code.endswith('-EXTN'):
            checks.add('扩展主修超过 48 cp 的自由选修空间，须另核修读资格和总学分安排。')
        if 'Information Technology' not in faculty:
            checks.add('请核实跨院准入、课程级别与核心重叠学分。')
        elif kind=='minor':
            checks.add('C3002 无独立 specialisation，辅修课程若与核心重叠须核实认定。')
        if len(variants)>1:
            checks.add('请按学院、校区或分级测试确认适用分支。')
        if 'Clayton' not in campus: checks.add('须核实跨校区安排。')
        if code=='GIMM-MAJ': checks.add('IBL 学生请核实实践课程的替换要求。')
        groups=area_groups(doc,parts,units,checks)
        if any(not g['codes'] or sum(units[c]['credit'] for c in g['codes'])<g['min'] for g in groups):
            checks.add('部分课组无法仅用已发布的课程达到学分要求。')
        text=' · '.join(x for x in [doc['contentTypeLabel'],campus,faculty] if x)
        details=[]
        if 'level1max' in limits:details.append(f"一级最多 {limits['level1max']} cp")
        if 'level3min' in limits:details.append(f"三级至少 {limits['level3min']} cp")
        if 'sharedMax' in limits:details.append('主修与学位核心最多重叠两门')
        if details:text+='。'+'，'.join(details)+'。'
        suffix=' · '+label if label else ''
        if code.endswith('-EXTN'):suffix=' · Extended major'+suffix
        out={'id':code+('-'+str(n+1) if len(variants)>1 else ''),'baseId':code,
             'name':clean(doc['title'])+suffix,'kind':kind,
             'url':'https://handbook.monash.edu/2027/aos/'+code,
             'credit':credit(doc),'groups':groups,'note':text,**limits}
        if code in IT_NAMES: out['zh']=IT_NAMES[code]+suffix
        if blocked: out['blocked']=blocked
        elif checks: out['review']=''.join(sorted(checks))
        yield out
