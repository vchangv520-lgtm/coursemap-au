"""UNSW Handbook 2027. Discipline-specific entry via undergraduate study.

A subject can be listed in multiple majors/minors. Keep both level tests in
one discipline, and consider all published major/minor containers belonging
to that discipline. A language alternative excludes cultural studies.
"""
import hashlib
import json

GROUPS = {
    'ASIAB1': ['ASIAB1', 'ASIAB2'],
    'ATSIC1': ['ATSIC1', 'ATSIC2'],
    'AUSTB2': ['AUSTB2'],
    'COMDF1': ['COMDF1', 'COMDF2'],
    'CRIMC1': ['CRIMC1', 'CRIMC2'],
    'CRWTA1': ['CRWTA1', 'CRWTA2'],
    'ENGLC1': ['ENGLC1', 'ENGLC2'],
    'ENVPE1': ['ENVPE1', 'ENVPE2'],
    'EUROC1': ['EUROC1', 'EUROC2'],
    'FILMB1': ['FILMB1', 'FILMB2'],
    'GEOGK1': ['GEOGK1', 'GEOGK2'],
    'HISTD1': ['HISTD1', 'HISTD2'],
    'INSTC1': ['INSTC1'],
    'LINGC1': ['LINGC1', 'LINGC2'],
    'MDIAN1': ['MDIAN1', 'MDIAN2'],
    'MDIAO1': ['MDIAO1', 'MDIAO2'],
    'MDIAQ1': ['MDIAQ1', 'MDIAQ2'],
    'MDIAR1': ['MDIAR1', 'MDIAR2'],
    'MDIAT1': ['MDIAT1', 'MDIAT2'],
    'PHILE1': ['PHILE1', 'PHILE2'],
    'POLSG1': ['POLSG1', 'POLSG2'],
    'SOCAE1': ['SOCAE1', 'SOCAE2'],
    'SOSSB2': ['SOSSB2'],
    'SOSSC2': ['SOSSC2'],
    'SOSSD2': ['SOSSD2'],
    'SOSSE2': ['SOSSE2'],
    'SOSSG2': ['SOSSG2'],
    'THSTC1': ['THSTC1', 'THSTC2'],
    'WOMSC2': ['WOMSC2'],
}

# Stable Handbook condition fingerprints prevent a silent rule change.
RULES = {
    'ARTS2021': ('aca5432a531fc392', 'CRWTA1'),
    'ARTS3022': ('8794e16443b69af4', 'CRWTA1 ENGLC1'),
    'ARTS3023': ('8794e16443b69af4', 'CRWTA1 ENGLC1'),
    'ARTS3025': ('8794e16443b69af4', 'CRWTA1 ENGLC1'),
    'ARTS3030': ('30b7600d2fa6756a', 'ENGLC1'),
    'ARTS3039': ('0436cfeaebe8931d', 'ENGLC1'),
    'ARTS3040': ('0436cfeaebe8931d', 'ENGLC1'),
    'ARTS3047': ('0436cfeaebe8931d', 'ENGLC1'),
    'ARTS3048': ('0436cfeaebe8931d', 'ENGLC1'),
    'ARTS3049': ('0436cfeaebe8931d', 'ENGLC1'),
    'ARTS3054': ('0436cfeaebe8931d', 'ENGLC1'),
    'ARTS3060': ('bf83b3d977a92c38', 'FILMB1 MDIAN1'),
    'ARTS3062': ('bf83b3d977a92c38', 'FILMB1 MDIAN1'),
    'ARTS3063': ('bf83b3d977a92c38', 'FILMB1 MDIAN1'),
    'ARTS3064': ('bf83b3d977a92c38', 'FILMB1 MDIAN1'),
    'ARTS3065': ('bf83b3d977a92c38', 'FILMB1 MDIAN1'),
    'ARTS3066': ('caf24230e41c6ef6', 'FILMB1 MDIAN1 MDIAT1'),
    'ARTS3122': ('82242ebe79d1b50b', 'THSTC1'),
    'ARTS3123': ('bda3755613ac3218', 'THSTC1'),
    'ARTS3124': ('82242ebe79d1b50b', 'THSTC1'),
    'ARTS3125': ('53bc03a7c7d461b3', 'THSTC1'),
    'ARTS3132': ('82242ebe79d1b50b', 'THSTC1'),
    'ARTS3216': ('83293e2c301b5543', 'ASIAB1 INSTC1'),
    'ARTS3217': ('2d51b6412af76b01', 'ASIAB1 HISTD1 INSTC1'),
    'ARTS3218': ('5668663f915fe9a0', 'ASIAB1 HISTD1 INSTC1 WOMSC2'),
    'ARTS3220': ('c2baa852ceb123e2', 'ASIAB1 HISTD1 INSTC1'),
    'ARTS3241': ('eccff8a8d24f5108', 'ATSIC1 ENVPE1 GEOGK1 INSTC1'),
    'ARTS3242': ('58cdd10e7b63a721', 'ENVPE1 GEOGK1 HISTD1 INSTC1'),
    'ARTS3243': ('62cfc5fbffd6e9b4', 'ENVPE1 GEOGK1'),
    'ARTS3245': ('81d0c16c0f3f1692', 'ENVPE1 GEOGK1 INSTC1'),
    'ARTS3250': ('eda70027d2092ef6', 'GEOGK1'),
    'ARTS3270': ('d65a04ec0db3cda8', 'HISTD1'),
    'ARTS3283': ('d65a04ec0db3cda8', 'HISTD1'),
    'ARTS3289': ('d65a04ec0db3cda8', 'HISTD1'),
    'ARTS3290': ('d65a04ec0db3cda8', 'HISTD1'),
    'ARTS3292': ('51021c7674bd09dc', 'AUSTB2 HISTD1 INSTC1 SOSSC2'),
    'ARTS3295': ('ce82758625276dba', 'EUROC1 HISTD1 INSTC1'),
    'ARTS3298': ('dc7f116c36c6727c', 'HISTD1'),
    'ARTS3360': ('0d004db3961704e6', 'PHILE1'),
    'ARTS3368': ('0d004db3961704e6', 'PHILE1'),
    'ARTS3373': ('0d004db3961704e6', 'PHILE1'),
    'ARTS3377': ('0d004db3961704e6', 'PHILE1'),
    'ARTS3378': ('0d004db3961704e6', 'PHILE1'),
    'ARTS3380': ('0d004db3961704e6', 'PHILE1'),
    'ARTS3690': ('2a091024ad2edf87', 'LINGC1'),
    'ARTS3695': ('2a091024ad2edf87', 'LINGC1'),
    'ARTS3750': ('8ddd720e5c63e59d', 'COMDF1 GEOGK1 INSTC1 SOSSE2'),
    'ARTS3751': ('72b1b3653c754a21', 'COMDF1'),
    'ARTS3755': ('aca50cab9d8a8a83', 'COMDF1 INSTC1 SOSSE2'),
    'ARTS3756': ('ed065f7e49042907', 'COMDF1 GEOGK1 INSTC1'),
    'ARTS3780': ('ce82758625276dba', 'EUROC1 HISTD1 INSTC1'),
    'ARTS3783': ('7cd51827d545b908', 'INSTC1 POLSG1 SOSSD2'),
    'ARTS3786': ('fc5cef9ea93ec1ca', 'EUROC1 HISTD1 INSTC1'),
    'ARTS3812': ('e4e81a0a4b1ed9c0', 'INSTC1 POLSG1 SOSSB2'),
    'ARTS3814': ('7e2095163355b686', 'AUSTB2 POLSG1 SOSSC2 SOSSD2'),
    'ARTS3818': ('9846d2243143f475', 'POLSG1 SOSSB2 SOSSD2'),
    'ARTS3819': ('7cd51827d545b908', 'INSTC1 POLSG1 SOSSD2'),
    'ARTS3820': ('a42cd767815fa912', 'POLSG1 SOSSE2'),
    'ARTS3821': ('abee22fcf23d217d', 'POLSG1'),
    'ARTS3822': ('abee22fcf23d217d', 'POLSG1'),
    'ARTS3823': ('66b27dcec7df0c7f', 'POLSG1'),
    'ARTS3850': ('9846d2243143f475', 'POLSG1 SOSSB2 SOSSD2'),
    'ARTS3872': ('ef04c5caa9c3eded', 'INSTC1 SOCAE1 SOSSG2'),
    'ARTS3874': ('e176bfe5a1b2b0da', 'AUSTB2 COMDF1 GEOGK1 INSTC1 SOCAE1 SOSSE2'),
    'ARTS3876': ('d2f5a54a136bcd63', 'COMDF1 SOCAE1 SOSSC2 SOSSE2'),
    'ARTS3885': ('fd87c5610a670cdc', 'INSTC1 SOCAE1'),
    'ARTS3886': ('dbd3a7c148f12ce0', 'INSTC1 SOCAE1 SOSSC2'),
    'ARTS3900': ('afaaa9b533cb3a48', 'HISTD1 WOMSC2'),
    'ARTS3901': ('e7d64a20df7317b8', 'WOMSC2'),
    'CRIM3040': ('0a759670495059d3', 'CRIMC1'),
    'LING6000': ('9dd70d69b902af76', 'LINGC1'),
    'MDIA3000': ('e45e6d3cb312c851', 'MDIAR1'),
    'MDIA3002': ('21f18d578f051d6b', 'MDIAO1'),
    'MDIA3003': ('25b2a2e43a8ca893', 'MDIAO1 MDIAR1'),
    'MDIA3004': ('b4e8191c296407f4', 'MDIAT1'),
    'MDIA3005': ('e45e6d3cb312c851', 'MDIAR1'),
    'MDIA3006': ('b4e8191c296407f4', 'MDIAT1'),
    'MDIA3008': ('e45e6d3cb312c851', 'MDIAR1'),
    'MDIA3009': ('e45e6d3cb312c851', 'MDIAR1'),
    'MDIA3011': ('21f18d578f051d6b', 'MDIAO1'),
    'MDIA3012': ('e45e6d3cb312c851', 'MDIAR1'),
    'MDIA3013': ('21f18d578f051d6b', 'MDIAO1'),
    'MDIA3020': ('ad7cd454f94fb045', 'MDIAR1'),
    'MDIA3090': ('99f5f2428eed7d3c', 'MDIAQ1'),
    'MDIA3091': ('99f5f2428eed7d3c', 'MDIAQ1'),
    'MDIA3092': ('99f5f2428eed7d3c', 'MDIAQ1'),
    'MDIA3093': ('99f5f2428eed7d3c', 'MDIAQ1'),
    'MDIA3096': ('99f5f2428eed7d3c', 'MDIAQ1'),
    'MDIA3097': ('99f5f2428eed7d3c', 'MDIAQ1'),
}

# Only language requirements get this alternative. These are the explicitly
# listed language sequences, including advanced-entry sequences, not every
# course in a language major. INSTC1 labels its language course sets directly.
LANGUAGES = {
    'ARTS3216': ['Chinese'], 'ARTS3217': ['Chinese'], 'ARTS3218': ['Japanese'],
    'ARTS3295': ['German'], 'ARTS3780': ['German'],
    'ARTS3786': ['German', 'French', 'Spanish'],
}

def containers(g):
    yield g
    for child in g.get('container', []):
        yield from containers(child)

def indexes(path):
    members, names, languages = {}, {}, {}
    for key, ids in GROUPS.items():
        members[key] = set()
        for area in ids:
            data = json.loads((path/(area+'.json')).read_text())
            if data['code'] != area or data['implementation_year'] != '2027':
                raise ValueError(area+' wrong handbook')
            if names.setdefault(key, data['title']) != data['title']:
                raise ValueError(area+' wrong specialisation group')
            for g in containers(data['curriculumStructure']):
                if g.get('dynamic_relationship'):
                    raise ValueError(area+' requires a new dynamic selector')
                units = {r['academic_item_code'] for r in g.get('relationship', [])}
                members[key].update(units)
                if area == 'INSTC1' and g.get('title') in {n for seq in LANGUAGES.values() for n in seq}:
                    languages.setdefault(g['title'], set()).update(units)
        if not members[key]:
            raise ValueError(key+' has no courses')
    return members, names, languages

def register(path, special, uoc, clean):
    members, names, languages = indexes(path/'areachecks')

    def level(group, n):
        units = sorted(c for c in members[group] if c[4] == str(n))
        if not units:
            raise ValueError((group,n))
        return uoc(6, level=n, units=units)

    for code,(fingerprint, keys) in RULES.items():
        doc = json.loads((path/'json'/(code+'.json')).read_text())
        raw = ' '.join(clean(i['description']) for i in doc['enrolment_rules'] if i.get('active') != 'false')
        if hashlib.sha256(raw.encode()).hexdigest()[:16] != fingerprint:
            raise ValueError(code+' enrolment criteria changed')
        groups = keys.split()
        result = dict(min=24 if code=='ARTS2021' else 48)
        if code in ('ARTS2021','ARTS3030'):
            levels = [1]
        elif code.startswith('MDIA') or code=='ARTS3066':
            levels = [2]
        else:
            levels = [1,2]
        description = '、'.join(names[k] for k in groups)
        requirement = (('在同一领域的一级、二级各先修 6 UOC' if len(levels)==2
                       else '先修至少 6 UOC 的'+('一级' if levels[0]==1 else '二级')+'课程')
                       +'（'+description+'）')
        paths = [[level(k,n) for n in levels] for k in groups]
        titles = [names[k] for k in groups]
        if code=='ARTS3066':
            result['pre']=[['ARTS1060','ARTS1062','ARTS1064']]
        if code=='ARTS3125':
            paths.append([level('MDIAT1',2)])
            titles.append(names['MDIAT1'])
            requirement+='，或先修 6 UOC 二级 Screen Production 课程'
        if code in LANGUAGES:
            options=LANGUAGES[code]
            units=sorted(set().union(*(languages[n] for n in options)))
            paths.append([uoc(12,units=units)])
            titles.append('、'.join(options)+' 语言课')
            requirement+='，或先修 12 UOC 指定语言课（'+'、'.join(options)+'）'
        if code=='LING6000':
            result['review']='另须取得开课学院许可。'
        if code=='ARTS3876':
            result['review']='跨多个领域计分时须由学院确认。'
        result.update(creditPaths=paths,creditTitles=titles,requirement=requirement+'。',
                      disciplines=[s for k in groups for s in GROUPS[k]])
        if code=='ARTS3125':
            result['disciplines']+=GROUPS['MDIAT1']
        if code in LANGUAGES and 'INSTC1' not in result['disciplines']:
            result['disciplines'].append('INSTC1')
        special[code]=result
