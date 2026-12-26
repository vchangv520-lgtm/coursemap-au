#!/usr/bin/env python3
"""Build 3779 factual records from a local snapshot created by unsw-download.py.

The website never calls the UNSW service. Free elective and general education
sets follow the programme's own search filters. A membership does not confer
permission to enrol. Fail closed on complex free-text conditions.
"""
import argparse
import collections
import html
import itertools
import json
import re
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://www.handbook.unsw.edu.au'
SYDNEY = {'Sydney', 'Paddington'}
VIP = {'ENGG2600': 42, 'ENGG3600': 72, 'ENGG4600': 114}
CODE = r'[A-Z]{4}[0-9]{4}'
COURSES = re.compile(CODE)
# These combinations are narrowed to the standalone 3779 route. Official
# diploma/other programme equivalents may also qualify via credit transfer.
BLOCKED = {
    'DESN1000': '只允许作为指定项目的必修课，不能计作自由选修或通识课。',
    **{c:'限本专业明确要求该科目的学生，3779 未将其列为必修。'
       for c in ('MATH2018','MATH2019','MATH2069')},
    **{c:'仅限 3447 国际研究学士学生。' for c in ('EXCH8033','EXCH8034','EXCH8035')},
    'COMP1337': '限 3777 网络安全学位。',
    'COMP1939': '限 3777 网络安全学位。',
    'COMP2949': '限 3777 网络安全学位。',
    'COMP3959': '限 3777 网络安全学位。',
    'COMP1911': '限非 CSE 学生。',
    'ENGG1811': '限非 CSE 学生。',
    'COMP4930': '为其他工程荣誉方向设置的论文。',
    'COMP4951': '限 CSE 工程学士荣誉项目。',
    'MATH2701': '还要求在读高等数学或高等科学项目。',
    'MATH3599': '限理学院指定数学专业或 3959 项目。',
    'MATH4001': '限数学荣誉方向。',
    'LAWS1052': '限法律学位在读学生。',
    'LAWS1055': '本校要求与 LAWS1052 同期注册，后者仅限法律学位。',
    'COMM1240': '限精算学位在读学生。',
    'MATH1099': '限指定学位 Co-op 学生。'
}
for c in ('COMP4931', 'COMP4952', 'COMP4953'):
    BLOCKED[c] = '须先完成其他工程项目的指定论文。'
for c in ('COMP4961', 'COMP4962', 'COMP4963'):
    BLOCKED[c] = '2027 T1 入学过渡表改用 COMP4940 和 COMP4941，不能同时计入两套论文。'
for c in ('COMP2218', 'COMP3443', 'COMP3444', 'COMP3445'):
    BLOCKED[c] = '要求仅 3777 课程路径开放的 COMP1337。'
for c in ('ADAD4100','ANAT1521','ARTS2852','ATSI3008','AVIA2117','BEIL6010','BIOC3671',
          'CHEM1041','CHEM1061','CHEM2051','CODE3100','INFS3202','INFS3303','INFS4831',
          'INFS4854','INFS4858','INFS4929','MINE2820','PHCM2100','PHCM3003'):
    BLOCKED[c] = '须在读其他项目或所属指定专业，3779 及其数学辅修不符合该要求。'
for c in ('LAWS1213','LAWS1214'):
    BLOCKED[c] = '必须同时在读法律专业的指定课程，不适用于 3779 标准路径。'
for c in ('BEES0006','BEES4516','CHEM4502','CHEM4506','CRIM3025','FINS2101',
          'MATS4020','MATS4022','MATS4025','MATS4026','MATS4027','MATS4100',
          'MDCN8000','MFAC1601','PHYS4143','SENG2991','SENG3993','SENG3994'):
    BLOCKED[c] = '课程简介明确限定其他在读学位、专业或奖学金计划。'
for c in ('MATH3000','MATH3001','MATH3002'):
    BLOCKED[c] = '只限数学主修学生且须经学院批准，MATHC2 数学辅修不符合条件。'
for c in ('SOMS1913','SENG2021','SOSS3006','SCIF3000'):
    BLOCKED[c] = '要求其他指定学位或方向，不适用于 3779 学生。'
for c in ('ACTL1101 ACTL2102 ACTL2111 ACTL3162 ACTL4003 AERO4110 BABS3301 '
          'BLDG4501 COMM3500 CVEN4050 DART2151 DART3203 DART4300 DDES4101 ECON2403 ECON4303 '
          'EDST5190 EDST6760 EDST6761 EXPT1155 FADA1010 FINS4792 INFS4886 INFS4887 INST2003 '
          'LAWJ2021 LAWJ3033 LAWJ3062 LAWJ3323 LAWJ3368 LAWS3368 LAWS3533 LAWS3901 '
          'MFAC4999 PSYC3361 SOSS3025').split():
    BLOCKED[c] = '要求其他指定专业、学位或其专属课程，不适用于 3779。'
for c in ('BEIL0008 BEIL6000 BENV6713 COMM2222 COMM2233 COMM2244 COMM3020 COMM3030 COMM3060 '
          'LAWS3198 LAWS3250 LAWS3304 LAWS3305 LAWS3396 LAWS3499 LAWS3555 LAWS3777').split():
    BLOCKED[c] = '指定领域的先修学分加本科目，超出 3779 的 36 UOC 自由选修和 12 UOC 通识总额度。'

# Retain the hand-written details, approval notes and grade checks in unsw.js
# and eligibility.js where those encode the more specific 3779 track.
SPECIAL = {
    'COMP3151': dict(pre=['COMP1521','COMP2521']),
    'COMP4141': dict(pre=['MATH1081','COMP2521']),
    'COMP4941': dict(pre=['COMP4940']),
    'COMP6420': dict(pre=['COMP1521',['COMP3222','ELEC2141']]),
    'COMP3601': dict(pre=['COMP2121','COMP3222']),
    'COMP3121': dict(pre=['MATH1081','COMP2521']),
    'COMP3821': dict(pre=['MATH1081','COMP2521'], requirement='MATH1081 ≥ 70，COMP2521 ≥ 70'),
    'COMP3900': dict(pre=['COMP1531','COMP2521'], min=102),
    'COMP4920': dict(requirement='已完成至少 18 UOC 的 COMP 课程。'),
    'COMP4940': dict(min=120, requirement='3779 学生需 WAM ≥ 65，修完 66 UOC 共同核心和至少 30 UOC 三级及以上计算机选修。'),
    'COMP3431': dict(pre=['COMP2521'], requirement='WAM ≥ 70'),
    'COMP4128': dict(pre=['COMP3821']),
    'COMP6131': dict(pre=['MATH1081',['COMP6771','COMP2521']], requirement='COMP6771 或 COMP2521 ≥ 70，另需 MATH1081。'),
    'COMP6447': dict(pre=[['COMP6441','COMP6841']], requirement='COMP6441 ≥ 75 或 COMP6841 ≥ 65'),
    'COMP6733': dict(pre=['COMP3331'], wam=65),
    'COMP3891': dict(pre=[['COMP1521','COMP2121'],'COMP2521'], wam=75),
    'COMP4511': dict(pre=['COMP3511','COMP2511'], review='需核对 COMP3511 至少 70 分及 COMP2511 至少 65 分。'),
    'COMP9242': dict(pre=[['COMP3231','COMP3891']], requirement='COMP3231 或 COMP3891 至少 75 分。'),
    'COMP9491': dict(pre=['COMP3411'], wam=70, requirement='还需提前通过 COMP9444、COMP9417、COMP9517 和 COMP4418 中任两门。'),
    'COMP9417': dict(pre=[['COMP2521','MATH1081'],['COMP2521','COMP1531','COMP2041']]),
    'COMP6714': dict(pre=[['COMP2521','MATH1081'],['COMP2521','COMP1531','COMP2041']]),
    'COMP9312': dict(pre=['COMP2521','COMP3311']),
    'COMP9313': dict(pre=['COMP2521','COMP3311']),
    'COMP9315': dict(pre=['COMP2521','COMP3311']),
    'COMP6448': dict(pre=[['COMP6441','COMP6841']], review='须获授课教师同意。'),
    'MATH1241': dict(pre=['MATH1141'], requirement='3779 标准路径要求 MATH1141 ≥ 65。'),
    'MATH3411': dict(pre=['MATH1081'], requirement='本项目只需已修核心课 MATH1081。'),
    'MATH3191': dict(levelCredit=['MATH2',12], pre=[['MATH2011','MATH2111','MATH2018','MATH2019']],
                     review='如以 MATH2018 或 MATH2019 满足先修，须达到 DN。'),
    'MATH3611': dict(levelCredit=['MATH2',12], pre=[['MATH2111','MATH2011']],
                     review='二级数学平均成绩至少 70，使用 MATH2011 须达 CR。其他路径需系主任批准。'),
    'MATH3701': dict(levelCredit=['MATH2',12], pre=[['MATH2111','MATH2011'],['MATH2601','MATH2501']],
                     review='二级数学平均成绩至少 70。MATH2011、MATH2501 须达 CR。旧课 MATH2510（CR）或系主任豁免路径需复核。'),
    'MATH3711': dict(levelCredit=['MATH2',12], pre=[['MATH2601','MATH2501']],
                     review='二级数学平均成绩至少 70，使用 MATH2501 须达 CR。其他路径需系主任批准。'),
    'PSYC3221': dict(pre=['PSYC2001','PSYC2071'], review='手册并列两门先修，按均须完成排课。需另行确认等效资格。'),
    'MATH1011': {},
    'ECON1101': {},
    'ECON1102': {},
    'ECON1203': dict(exclude=['MATH2841','MATH2801','MATH2901','MATH2099','ACTL2002','ACTL2131']),
    'ENGG2997': dict(min=72, review='须事先落实相关实习并由学院审核。'),
    'COMM1120': dict(note='非商学院学生 2027 年仅可选 T2 或 T3。'),
    'CDEV3400': dict(min=96, minimumExclusive=65, review='WAM 须严格高于 65，另请核实实践项目准入。'),
    'COMM1150': dict(pre=['COMM1100'], exclude=['MGMT1101']),
    'COMM3000': dict(pre=[['ECON2112','ECON2206','ECON2209','FINS2624','RISK2002','MARK3087','MARK3054','MARK3088','MARK3089']]),
    'COMM3101': dict(min=48, repeatLimit=2, exclude=['DIPP1510','COMM2222'], review='需获 Co-op 团队批准。分两期完成，总计 12 UOC。'),
    'COMM3202': dict(pre=['COMM3101'], repeatLimit=2, exclude=['DIPP1510','COMM2222'],review='须修完第一阶段的两期共 12 UOC 并经批准。本科目也分两期完成。旧课 COMM2101 的折抵需复核。'),
    'COMM3614': dict(requirement='此前已修 48 UOC，或已通过 INFS2822 或 COMP1010。'),
    'ACTL3142': dict(pre=[['ACTL2131','MATH2901']])
}
SPECIAL.update({
    'ACCT3672':dict(pre=[['COMM1140','COMM1240']],wam=65),
    'ACTL3143':dict(pre=[['ACTL2131','MATH2901'],['ACTL2131','MATH2931'],
                         ['ACTL3142','MATH2901'],['ACTL3142','MATH2931']]),
    'ANAT2241':dict(min=30,pre=[['BABS1201','DPST1051']]),
    'ARTS3758':dict(pre=['ARTS3759'],review='须获得选课同意。'),
    'BABS3151':dict(pre=[['BABS2204','BABS2264']]),
    'BEES3223':dict(pre=['BIOS1301'],min=48),
    'BEIL6013':dict(min=96,review='本科生仅可在第三学年申请。'),
    'BIOS2061':dict(min=48),
    'BIOS3171':dict(pre=['BIOS1101'],min=48),
    'BLDG2021':dict(pre=['BLDG1011',['BLDG1021','BLDG1016']]),
    'CEIC4954':dict(pre=['CEIC4952'],co=['CEIC4953'],wam=65),
    'CRIM2021':dict(pre=['CRIM2020']),
    'CVEN9826':dict(pre=['ENGG2400','MATH2018'],wam=75),
    'DDES3100':dict(pre=['DDES2104','DDES2103']),
    'ECON3203':dict(pre=[['ECON3209','MATH2801','MATH2901']]),
    'ECON3208':dict(pre=['ECON2206']),
    'ECON4201':dict(pre=['ECON4103']),
    'FADA6700':dict(min=48,review='须保持良好学业状态。'),
    'FINS2622':dict(co=['FINS2618','FINS2624']),
    'FINS3644':dict(pre=['FINS2624']),
    'GEOS2821':dict(exclude=['GEOS2811']),
    'GMAT4061':dict(pre=['GMAT4060'],review='工程论文科目，需确认所属项目资格。'),
    'INFS3020':dict(min=96,review='须保持良好学业状态，已完成 30 UOC 的 INFS 课程或手册列明的五门 COMM 课程。'),
    'INFS3300':dict(min=96),
    'INFS3603':dict(pre=['COMM1190']),
    'LAWJ2000':dict(pre=['ARTS2115','INFS2604'],min=72),
    'LAWS2351':dict(pre=['LAWS1021','LAWS1022'],review='请核实 T1 的学院许可。'),
    'MERE2810':dict(pre=['GEOS1111']),
    'MGMT3110':dict(pre=['MGMT2102'],min=72),
    'MGMT3001':dict(requirement='先修 MGMT1001、COMM1100、COMM1120 或 COMM1170，或此前已修 12 UOC 商学院课程。'),
    'COMM3900':dict(min=108,review='须另外核实商学院第一年核心课程的认定。'),
    'MGMT3730':dict(pre=[['MGMT2718','MGMT2001','MGMT2102','ECON2206','ECON2209','RISK2002']]),
    'PHYS1116':dict(co=[['PHYS1121','PHYS1131','PHYS1141','DPST1021','DPST1023']]),
    'PHYS2116':dict(pre=[['MATH1131','MATH1141'],['MATH1231','MATH1241']]),
    'SOMS3299':dict(pre=['SOMS3199'], review='跨学期实践科目，需复核接续安排。'),
    'TABL3033':dict(pre=[['COMM1140','COMM1240','COMM1150','TABL2751']],min=84,wam=65,
                    review='须完成 Career Accelerator Essentials、保持良好学业状态并获准参加。'),
    'SCIF2041':dict(min=48, wam=70, review='研究实习须核对名额和审批。'),
    'SCIF3041':dict(min=72, wam=70, review='研究实习须核对名额和审批。'),
    'SCIF3199':dict(min=48, wam=65, review='请确认理学院实践项目资格。'),
    'SOMS2002':dict(minimumExclusive=65, review='须达到 WAM 严格高于 65 的门槛。'),
    'SOMS3001':dict(minimumExclusive=65, review='WAM 须严格高于 65。请确认研究实习资格。'),
    'SOSS2005':dict(levelCredit=['1',24]),
    'SOSS3003':dict(min=36, pre=['SOSS1000']),
    'TABL2710':dict(min=18),
    'TABL3333':dict(pre=['TABL3033'], wam=65, review='须保持良好学业状态并获准参与。'),
    'TELE9757':dict(review='本科路径建议 WAM 至少 65，需确认申请条件。')
})
for c in ('FINS3646','FINS3647'):
    SPECIAL[c] = dict(pre=['FINS2618'])
for c in ('LAND2311','LAND2351','LAND2411'):
    SPECIAL[c] = dict(min=108 if c=='LAND2411' else 78,review='须确认能否满足对应年级的景观建筑核心课要求。')
for c in ('TABL2731','TABL3761'):
    SPECIAL[c] = dict(requirement='此前已修 TABL1710、TABL2710 等认可先修课之一，或已修 12 UOC 商学院课程。')
for c in ('ELEC4952','ELEC4953','SOLA4952','SOLA4953'):
    SPECIAL[c] = dict(pre=[c[:-1]+str(int(c[-1])-1)],review='工程论文科目，需确认所属项目资格。')
# The exclusions for the following general education courses are for
# enrolment in specific non-engineering programs, not for 3779 students.
for c in ('GENC3004','GENL2021','GENL2033','GENM0295','GENS0401','GENS1111','GENS4015','GENS5013'):
    SPECIAL[c] = {}
SPECIAL['MSCI0501'] = dict(exclude=['GENS4625','MSCI2001','GENB5001'])
SPECIAL['ARTS1480'] = dict(exclude=['FREN1000','FREN1101','GENT0425'], review='高中已学 HSC Beginners、Continuers 或 Extension French 者不适用，须核实背景。')
SPECIAL['PHYS3118'] = dict(pre=['PHYS2111'])
SPECIAL['HUMS1009'] = dict(exclude=['MUSC2001'])
for c in ('FINS3645','FINS3648'):
    SPECIAL[c] = dict(pre=['FINS3646'])
for c in ('COMM1100','COMM1110','COMM1120','COMM1140'):
    SPECIAL[c] = dict(note='3779 属非商学院项目，2027 年只能在 T2 或 T3 注册此课。')
for c in ('LAWS1121','LAWS1122','LAWS1123','LAWS1124'):
    BLOCKED[c] = '仅适用于 7016 Humanities Pathway Program。'
for c in ('COMP9301','COMP9302'):
    SPECIAL[c] = dict(pre=[['COMP6441','COMP6841'],['COMP6443','COMP6843','COMP6445','COMP6845','COMP6447']],
                      review='仅限最后学年，需提前联系导师并确认获批。')
for c in VIP:
    SPECIAL[c] = dict(min=VIP[c], repeatLimit=3, review='须经项目审核。现行规则同年 T1 至 T3 每期 2 UOC，连续修满才得 6 UOC。2028 年起的安排需向学院确认。')
for c in ('MATH3101','MATH3121','MATH3161','MATH3171','MATH3231','MATH3261','MATH6781'):
    SPECIAL[c] = dict(pre=[], levelCredit=['MATH2',12], review='按 3779 数学路径核对可用的先修组合及各科成绩，其他等效路径须另行确认。')
for c in ('MATH2111','MATH2221','MATH2601','MATH2621'):
    SPECIAL[c] = dict(pre=[['MATH1241','MATH1231','MATH1251']], review='相应的数学 1B 先修课须至少 70 分。')
for c in ('COMP3901','COMP3902'):
    SPECIAL[c] = dict(pre=['COMP1511','COMP1521','COMP1531','COMP2521','COMP2511','MATH1081','MATH1141','MATH1241','COMP4920'],
                      review='按 3779 标准进度须修完前两年核心，COMP、SENG 或 BINF 课程 WAM 至少 80，并获导师同意。')
SPECIAL.update({
    'ACTL4001':dict(pre=[['COMM1140','COMM1240'],'ACTL3141','ACTL3182','COMM1180','ACTL3162','ACTL3151','ECON1102'],wam=60,note='历史替代课 ACCT1511、FINS1613 未列入 2027 在读目录。'),
    'ANAT3411':dict(pre=[['ANAT1521','ANAT2111','ANAT2511']]),
    'CVEN4951':dict(min=126,wam=70,review='还须完成本方向三年级核心课程，请确认跨专业资格。'),
    'MANF9550':dict(min=96,wam=65),
    'MECH9650':dict(min=138,wam=65),
})
BLOCKED['ARTS3013']='须已申报 Theatre and Performance Studies 方向或就读音乐学士，3779 未提供该方向。'
# Thresholds are local to one route. A student may meet another alternative
# without attaining the mark in this course (CR 65, DN 75).
PASS_MARKS = {
    'ACTL4306':dict(ACTL3142=65),
    'COMP4511':dict(COMP3511=70,COMP2511=65),
    'ANAT3411':dict(ANAT2111=55,ANAT2511=55),
    'MATH2301':dict(MATH1031=65),
    'MATH2931':dict(MATH2801=75),
    'MATH3051':dict(MATH2069=75),
    'MATH3101':dict(MATH2019=75,MATH2069=65),
    'MATH3121':dict(MATH2019=75,MATH2069=75),
    'MATH3161':dict(MATH2019=75,MATH2069=65),
    'MATH3171':dict(MATH2018=75,MATH2019=75,MATH2069=65),
    'MATH3191':dict(MATH2018=75,MATH2019=75),
    'MATH3201':dict(MATH2018=75,MATH2019=75,MATH2069=65),
    'MATH3261':dict(MATH2019=75,MATH2069=75),
    'MATH3361':dict(MATH2018=75,MATH2019=75,MATH2069=75,MATH2089=75,MATH2099=75),
    'MATH3371':dict(MATH2019=75,MATH2099=65),
    'MATH3611':dict(MATH2011=65),
    'MATH3701':dict(MATH2011=65,MATH2501=65),
    'MATH3711':dict(MATH2501=65),
    'MATH3901':dict(MATH2801=75),
    'MATH3911':dict(MATH2831=75)
}
for c in ('MATH2111','MATH2221','MATH2601','MATH2621'):
    PASS_MARKS[c]=dict(MATH1241=70,MATH1231=70,MATH1251=70)

MODE = {'In-person':'面授','Multimodal':'混合授课','Fully online':'全线上授课','Independent research':'独立研究'}
ASSESS = {
    'assignment':'作业','test':'测验','essay':'论文','examination':'考试','presentation':'展示',
    'project':'项目','portfolio':'作品集','report':'报告','tutorial_work':'习题课任务',
    'lab_work':'实验','performance':'表演','attendance':'出勤','other':'其他考核'
}


# Human-readable conditions in 2027 course pages that must be evaluated
# specifically for the stand-alone 3779 route. Do not import alternative
# degree-only exemptions. Keep the reason when a route is unavailable.
for code in ('CRIM2042','CRIM3000','CRIM3028'):
    BLOCKED[code]='须在读犯罪学项目或已申报相应专业方向，不适用于 3779。'
for code in ('EDST2094','EDST4080','EDST6727'):
    BLOCKED[code]='限教育学项目或指定教育学双学位。'
for code in ('MUSC3105','MUSC3805','MUSC3806','MUSC4101','MUSC4102'):
    BLOCKED[code]='须在读指定音乐、媒体或艺术项目或专业方向。'
for code in ('ARTS3810','DART3342','DDES2102','INST3900'):
    BLOCKED[code]='要求就读其他指定项目或正式申报其他主修，3779 的四个方向和数学辅修均不符合。'
BLOCKED['DESN2000']='课程说明仅向指定工程方向开放。CSE 路径只列 COMPBH、SENGAH 和 BINFAH。'
BLOCKED['LAWS3434']='须同时修读法学研究论文 LAWS3423 并获导师和学院许可。'
for code,prior in {
    'ATOM4100':'DESN3000','LAND1421':'LAND1322','PLAN3032':'PLAN3031','PTRL4010':'PTRL2114',
    'AVIA3410':'AVIA2401 或 AVIA2013','CVEN4507':'CVEN2501','HESC3504':'HESC2501',
    'HESC4501':'HESC2501','MUSC2602':'MUSC1602、MUSC1603','MUSC4103':'MUSC1603'
}.items():
    BLOCKED[code]=prior+' 未列入本届 2027 本科目录，常规路径无法修齐，旧学分须另获认可。'

SPECIAL.update({
    'ANAT2111':dict(pre=[['BABS1201','DPST1051'],['ANAT2241','BABS1202','DPST1052','BABS2202','BABS2204','BIOC2201','BIOS1101','HESC1501','PHSL2101','PHSL2121','VISN1101']]),
    'ARTS3061':dict(min=48,pre=[['ARTS1060','ARTS1064'],'ARTS2065']),
    'ARTS3330':dict(min=72,review='须有中高级语言主修背景或等效语言经验，须核实认定。'),
    'ARTS3759':dict(review='须已安排实习，经批准方可注册。'),
    'BEIL6020':dict(min=96,review='须获课程负责人和学科主任批准。'),
    'BIOC3111':dict(pre=['BIOC2101','BIOC2201'],review='按两门均须完成处理。LIFE2101 历史替代和组合关系请核实。'),
    'BLDG3014':dict(min=84,pre=['BLDG1013',['BLDG1016','BLDG1021']]),
    'CDEV2100':dict(review='须事先获批志愿服务岗位。'),
    'CDEV6400':dict(min=48,review='须处于良好学业状态。'),
    'CHEM1521':dict(pre=['CHEM1011'],exclude=['CHEM1021'],note='除 CHEM1011 外的同等资历须另行认定。'),
    'CHEM1777':dict(note='假定具备 10 年级普通科学背景。'),
    'CHEM2521':dict(note='建议具备化学 1A、1B 和 CHEM2041 的知识基础。'),
    'COMM1040':dict(review='需学校确认学业状态良好。'),
    'COMM3303':dict(review='仅接受申请入读。'),
    'CRIM2020':dict(levelCredit=['1',24],pre=['CRIM1010','CRIM1011']),
    'CVEN4301':dict(pre=['CVEN2303','CVEN3304'],note='另列的 CVEN3301 和 CVEN3302 未在本届目录。'),
    'CVEN4308':dict(pre=['CVEN2303','CVEN2002'],note='旧课 CVEN3301 及其他等效资格另行确认。'),
    'DART3200':dict(min=72,pre=[['DART2211','DART2221','DART2231','DART2241','DDES2111']]),
    'DDES4200':dict(review='须满足设计学荣誉研究项目的同修条件。'),
    'EDST2002':dict(min=72,pre=['EDST2009'],review='另须通过 LANTITE 测试。EDST1108 属旧课。'),
    'ENGG4111':dict(min=100),
    'MDIA2004':dict(min=24,pre=[['ARTS1064','MDIA1005','MDIA1010','ARTS1060','ARTS1062']]),
    'MDIA3010':dict(min=48,pre=[['MDIA2002','MDIA2003','MDIA2008']]),
    'MGMT3004':dict(min=96,review='另须处于良好学业状态。'),
    'MUSC2001':dict(exclude=['HUMS1009'],review='须确认附加选课条款及与 HUMS1009 的互斥关系。'),
    'MUSC3162':dict(pre=['MUSC1807','MUSC1808','MUSC1604'],note='其他历史课程和豁免须课程负责人认可。'),
    'PATH3210':dict(min=72,pre=[['ANAT2111','ANAT1521','ANAT2241','ANAT2521','ANAT2341','ANAT2511','BABS2011','BABS2202','BABS2204','BIOC2181','BIOC2101','MICR2011','NEUR2201','PATH2201','PHAR2011','PHSL2101','PHSL2121','PHSL2201','PHSL2221','CHEM2041']]),
    'SDES3404':dict(levelCredit=['2',6],review='二级学分须属于陶艺课程，请核实学科归属。'),
})
for code in ('BIOM4001','BIOM4951','ELEC4951','SOLA4951','CVEN4701'):
    SPECIAL[code]=dict(min=126,review='须修齐该方向三年级核心课程，请核实跨专业修读资格。')
for code in ('CVEN4201','CVEN4202','CVEN4204'):
    SPECIAL[code]=dict(pre=['CVEN3202','CVEN3203'],note='另列的历史替代 CVEN2201 和 CVEN3201 未在本届目录。')
for code,prior in {'ACCT3708':'ACCT2542','AVIA2601':'MATH1041','AVIA3025':'AVIA2225','AVIA3610':'AVIA2601'}.items():
    SPECIAL[code]=dict(approvedAlternative=[prior],requirement='先修 '+prior+'，或取得院系认可的例外批准。',review='若未按常规路径提前修读 '+prior+'，须获得专门批准。')

# A route is a conjunction of credit conditions. The outer list is OR.
def uoc(n,prefix='',level=None,units=None,faculty=None):
    return {k:v for k,v in dict(uoc=n,prefix=prefix.split(),level=level,units=units,faculty=faculty).items() if v}
SPECIAL['ACTL4306']=dict(pre=['ACTL3142'],review='先修 ACTL3142 或认可的等效课，须达到 65 分豁免线。')
def routes(codes,paths,description,**fields):
    for c in codes.split():
        SPECIAL[c]=dict(creditPaths=paths,requirement=description,**fields)
routes('BABS3021 MICR3621',[[uoc(12,units=['MICR2011','BABS2204','BABS2264','BIOC2201'])]],
       '先从 MICR2011、BABS2204、BABS2264、BIOC2201 中修满 12 UOC。旧课 BIOS2021、BIOS2621 另核。')
routes('BEES6741',[[uoc(30,faculty='Faculty of Science')]],'须先修满 30 UOC 理科课程。',review='按开课学院核算，跨学院理科学分归属须确认。')
routes('BIOS6692',[[uoc(6,units=['BIOS2091'])],[uoc(6,units=['MSCI1001']),uoc(48)]],
       '先修 BIOS2091，或先完成 MSCI1001 且累计修满 48 UOC。')
routes('NEUR2201',[[uoc(12,'BABS BIOS')],[uoc(12,'PSYC')]],
       '须先修满 36 UOC，其中含 12 UOC 的 BABS 或 BIOS 课程，或 12 UOC 的 PSYC 课程。',min=36)
routes('PHAR2011',[[uoc(6,'BABS BIOS',1),uoc(12,'CHEM',1),uoc(6,'MATH',1)]],
       '先修 PHSL2101，另须一级生物 6 UOC、化学 12 UOC 和数学 6 UOC。3779 不适用其他项目的生化替代。',pre=['PHSL2101'])
routes('PHSL2101',[[uoc(6,'BABS',1),uoc(6,'CHEM',1),uoc(6,'MATH',1)],
                   [uoc(6,'BABS',1),uoc(6,'CHEM',1),uoc(6,units=['PSYC1111'])]],
       '先修 6 UOC 一级 BABS、6 UOC 一级 CHEM，并修完 6 UOC 一级 MATH 或 PSYC1111。其他等效学分须核实。')


def clean(value):
    return ' '.join(html.unescape(re.sub('<[^>]*>', ' ', str(value or ''))).split()).strip()


def text(obj, key):
    value = obj.get(key) or ''
    return clean(value.get('value') if isinstance(value,dict) else value)


def assessment_summary(doc):
    weights = []
    for group in doc.get('hb_assessments') or []:
        if not isinstance(group, dict):
            continue
        totals = collections.Counter()
        for item in group.get('assessments') or []:
            if not isinstance(item, dict):
                continue
            name = ASSESS.get(text(item, 'assessment_type'))
            weight = text(item, 'weighting')
            if name and re.fullmatch(r'\d+(?:\.\d+)?', weight):
                totals[name] += float(weight)
        if sum(totals.values()) == 100:
            weights.append(', '.join(f'{k} {v:g}%' for k,v in totals.most_common() if v > 0))
    return weights[0].replace(', ', '、') if weights and len(set(weights)) == 1 else ''


# Use only terms appearing in the published subject overview, never inferred
# specialist content or copied description prose.
VOCAB = dict(row.split('|') for row in '''machine learning|机器学习
artificial intelligence|人工智能
large language model|大语言模型
computer vision|计算机视觉
statistical learning|统计学习
neural network|神经网络
language processing|语言处理
robotics|机器人学
decision tree|决策树
image processing|图像处理
linear algebra|线性代数
probability|概率
statistics|统计学
bayesian|贝叶斯方法
time series|时间序列
regression|回归分析
calculus|微积分
differential equation|微分方程
geometry|几何
number theory|数论
topology|拓扑
algebra|代数
finite element|有限元
mathematical modelling|数学建模
graph theory|图论
discrete mathematics|离散数学
numerical method|数值方法
optimisation|优化
optimization|优化
algorithms|算法
data structures|数据结构
cloud computing|云计算
data mining|数据挖掘
data science|数据科学
data visualisation|数据可视化
data analysis|数据分析
data analytics|数据分析
database|数据库
web development|网络应用开发
python|Python
java|Java
programming|编程
information system|信息系统
software engineering|软件工程
electronic circuit|电子电路
semiconductor|半导体
microprocessor|微处理器
electromagnetic|电磁学
power system|电力系统
control system|控制系统
signal processing|信号处理
telecommunications|电信
optical|光学
renewable energy|可再生能源
solar energy|太阳能
energy storage|储能
energy efficiency|能源效率
photovoltaic|光伏
quantum mechanics|量子力学
quantum computing|量子计算
particle physics|粒子物理
thermodynamics|热力学
fluid mechanics|流体力学
kinematics|运动学
oscillations|振动
astrophysics|天体物理
astronomy|天文学
organic chemistry|有机化学
inorganic chemistry|无机化学
physical chemistry|物理化学
chemical reaction|化学反应
materials science|材料科学
nanotechnology|纳米技术
polymer|聚合物
corrosion|腐蚀
sustainable development|可持续发展
climate change|气候变化
global warming|全球变暖
ecology|生态学
ecosystem|生态系统
biodiversity|生物多样性
geology|地质学
oceanography|海洋学
hydrology|水文学
sustainability|可持续性
land use|土地利用
transport planning|交通规划
urban design|城市设计
urban planning|城市规划
housing|住房
landscape architecture|景观建筑
architectural design|建筑设计
construction management|施工管理
built environment|建成环境
structural analysis|结构分析
structural design|结构设计
civil engineering|土木工程
mechanical engineering|机械工程
manufacturing|制造
product design|产品设计
engineering design|工程设计
project management|项目管理
user experience|用户体验
interaction design|交互设计
visual communication|视觉传达
creative practice|创意实践
design thinking|设计思维
animation|动画
digital media|数字媒体
photography|摄影
sculpture|雕塑
painting|绘画
art history|艺术史
film|电影
cinema|电影
performance art|行为艺术
sound design|声音设计
music theory|音乐理论
music production|音乐制作
musical performance|音乐表演
theatre|戏剧
creative writing|创意写作
poetry|诗歌
fiction|小说
storytelling|叙事
journalism|新闻学
social media|社交媒体
advertising|广告
public relations|公共关系
communication technology|通信技术
sociology|社会学
anthropology|人类学
philosophy|哲学
political theory|政治理论
international relations|国际关系
gender|性别研究
social justice|社会正义
cultural diversity|文化多样性
indigenous knowledge|原住民知识
colonialism|殖民主义
globalisation|全球化
human rights|人权
public policy|公共政策
theology|神学
language acquisition|语言习得
vocabulary|词汇
grammar|语法
phonetics|语音学
linguistics|语言学
pronunciation|发音
listening|听力
spoken language|口语
reading comprehension|阅读理解
academic writing|学术写作
experimental design|实验设计
research methods|研究方法
qualitative research|定性研究
quantitative research|定量研究
neuroscience|神经科学
cognition|认知
perception|知觉
developmental psychology|发展心理学
social psychology|社会心理学
mental health|心理健康
clinical psychology|临床心理学
educational psychology|教育心理学
teaching strategies|教学策略
classroom management|课堂管理
curriculum|课程设计
pedagogy|教学法
child development|儿童发展
inclusive education|融合教育
criminal law|刑法
constitutional law|宪法
contract law|合同法
corporate law|公司法
international law|国际法
administrative law|行政法
property law|财产法
legal research|法律研究
legal ethics|法律伦理
dispute resolution|争议解决
criminal justice|刑事司法
criminology|犯罪学
intellectual property|知识产权
privacy|隐私
corporate governance|公司治理
ethics|伦理
microeconomics|微观经济学
macroeconomics|宏观经济学
econometrics|计量经济学
monetary policy|货币政策
fiscal policy|财政政策
economic development|经济发展
game theory|博弈论
international trade|国际贸易
financial accounting|财务会计
management accounting|管理会计
financial statements|财务报表
financial reporting|财务报告
auditing|审计
taxation|税收
financial markets|金融市场
corporate finance|公司金融
portfolio management|投资组合管理
capital markets|资本市场
insurance|保险
actuarial|精算
investment|投资
risk management|风险管理
consumer behaviour|消费者行为
marketing strategy|营销战略
market research|市场研究
digital marketing|数字营销
operations management|运营管理
supply chain|供应链
organisational behaviour|组织行为
human resource management|人力资源管理
entrepreneurship|创业
innovation|创新
anatomy|解剖学
physiology|生理学
pharmacology|药理学
pathology|病理学
immunology|免疫学
epidemiology|流行病学
biochemistry|生物化学
microbiology|微生物学
molecular biology|分子生物学
cell biology|细胞生物学
genetics|遗传学
biomechanics|生物力学
physiotherapy|物理治疗
optometry|视光学
vision science|视觉科学
rehabilitation|康复
public health|公共卫生
nutrition|营养学
clinical practice|临床实践
patient care|患者照护
health promotion|健康促进'''.splitlines())
TOPIC_RE = re.compile(r'\b('+'|'.join(re.escape(k) for k in VOCAB)+r')s?\b', re.I)


def subject_keywords(doc):
    text = clean(doc.get('description'))
    names = [VOCAB[m[1].lower()] for m in TOPIC_RE.finditer(text)]
    return list(dict.fromkeys(names))[:5]


def summary(doc):
    parts = []
    keywords = subject_keywords(doc)
    if keywords:
        parts.append('课程简介提及' + '、'.join(keywords))
    school = text(doc, 'academic_org')
    field = re.sub(r'^\d+\s*', '', text(doc, 'asced_detailed'))
    if school:
        parts.append('开课单位为 ' + school)
    if field:
        parts.append('学科分类为 ' + field)
    modes = [text(v, 'delivery_mode') for v in doc.get('hb_delivery_variations') or [] if isinstance(v, dict)]
    kinds = list(dict.fromkeys(MODE[m] for m in modes if m in MODE))
    if kinds:
        parts.append('教学形式包括' + '、'.join(kinds))
    weights = assessment_summary(doc)
    if weights:
        parts.append('手册所列考核包括' + weights)
    return '。'.join(parts) + '。' if parts else ''


def logic(expr):
    """Parse positive AND/OR expressions into AND over alternatives (CNF).

    Ambiguous precedence is deliberately left for the academic adviser.
    Never guess the meaning of a mixed list, arbitrary prose or a waiver.
    """
    expr = expr.upper().replace('[','(').replace(']',')')
    expr = re.sub(r',\s*(AND|OR)\b', r' \1 ', expr)
    expr = expr.replace('&',' AND ')
    # A comma-separated series with a single final AND/OR.
    seq = rf'{CODE}(?:\s*,\s*{CODE})+\s+(AND|OR)\s+{CODE}'
    expr = re.sub(seq, lambda m: m[0].replace(',', ' '+m[1]+' '), expr)
    if ' OR ' not in expr and ' AND ' in expr:
        expr = expr.replace(',', ' AND ')
    if re.fullmatch(rf'{CODE}(\s*/\s*{CODE})+', expr):
        expr = expr.replace('/', ' OR ')
    tokens = re.findall(CODE + r'|AND|OR|\(|\)', expr)
    if ''.join(tokens) != re.sub(r'\s+', '', expr):
        raise ValueError('Non-Boolean conditions')
    it = iter(tokens)

    def parse(nested):
        items, op = [], None
        for tok in it:
            if tok == '(':
                child = parse(True)
            elif COURSES.fullmatch(tok):
                child = [[tok]]
            else:
                raise ValueError('Missing argument')
            items.append(child)
            tok = next(it, None)
            if tok == ')' and nested or tok is None and not nested:
                break
            if tok not in ('AND', 'OR') or (op and op != tok):
                raise ValueError('Ambiguous or missing connector')
            op = tok
        else:
            raise ValueError('Missing ending')
        if op != 'OR':
            return list(itertools.chain.from_iterable(items))
        result = []
        for group in itertools.product(*items):
            if len(result) >= 32:
                raise ValueError('Large expression')
            result.append(list(dict.fromkeys(itertools.chain.from_iterable(group))))
        return result

    return parse(False)


def format_logic(clauses, known):
    result = []
    for group in clauses:
        codes = [x for x in group if x in known]
        if not codes:
            raise ValueError('No enrolled equivalents')
        # If (A or B) is required, a second (A or B or C) adds no constraint.
        if any(set(row) <= set(codes) for row in result):
            continue
        result = [row for row in result if not set(codes) < set(row)]
        result.append(codes)
    return [row[0] if len(row) == 1 else row for row in result]


def external_summary(rule):
    # Names, contacts and Handbook prose are not reproduced. Keep the factual
    # references for cross-checking without treating each as mandatory.
    tags = list(dict.fromkeys(re.findall(r'\b(?:[A-Z]{4}[0-9]{4}|\d+\s*UOC|\d{4})\b', rule.upper())))
    labels = []
    for pattern, label in [
        (r'permission|approval|consent|selection|approved|interview', '审批'),
        (r'WAM|mark|grade|\(CR\)|\(DN\)', '成绩要求'),
        (r'program|major|stream|specialisation|plan|faculty|co-op', '学位或方向限制'),
        (r'level|UOC|units of credit|completion', '修读进度'),
        (r'placement|training|industrial', '实践经历'),
        (r'language|placement test|HSC|equivalent', '背景或等效资格')
    ]:
        if re.search(pattern, rule, re.I):
            labels.append(label)
    summary = '、'.join(labels or ['组合条件'])
    if tags:
        summary += '。涉及 ' + '、'.join(tags[:14]) + '，逻辑关系见手册'
    return summary + '。'


def parse_rule(code, rule, known):
    if code in SPECIAL:
        return dict(SPECIAL[code])
    if rule.lower().strip(' .') in ('','none','nil','n/a','not applicable','no prerequisites'):
        return {}
    if code.startswith('SOCW') and re.search(r'enrolment in (?:either )?a Social Work program',rule,re.I):
        return {'blocked':'要求在读社会工作或指定相关项目。'}
    if code == 'TABL2741':
        rule = rule.split('and completion of ')[-1]
    # Keep exclusions independent from an explicitly labelled prerequisite.
    # In particular MMAN2300 precedes its required courses with exclusions.
    leading = re.fullmatch(r'Exclusion: (.+?) AND Prerequisite: (.+)', rule, re.I)
    if leading:
        rule = leading[2] + '. Exclusion: ' + leading[1]
    fallback = {'review': '请核对手册中的' + external_summary(rule)}
    placement = re.match(r'^Must complete ([A-Z]{4}\d{4}) .+ as a co-?requisite or pre-?requisite\b',rule,re.I)
    if placement and placement[1] in known:
        return {'co':[placement[1]],'review':'须同时获准参加所属学院的实践项目。'}
    rule = re.sub(r'^pre[- ]?req(?:uisite/s|s|usite|uiste)?\s*:|^pre\s*:|^prequisit(?:e|es):', 'Prerequisite: ', rule, flags=re.I)
    rule = re.sub(r'^Pre[- ]?requisites?\s+(?:or|/)\s+co-?requisite:', 'Corequisite:',rule,flags=re.I)
    rule = re.sub(r'(?:,|;)?\s*or completion of the UNSW College Diploma of Architecture\.?$', '',rule,flags=re.I)
    rule = re.sub(r'^Prerequisites?: Enrolment in 3831 Science \(Medicine\) Honours OR \(?Completed ([A-Z0-9 ]+)\)?\.?$',
                  r'\1',rule,flags=re.I)
    rule = re.sub(r'\.\s*(?:It is )?highly recommended .+$', '',rule,flags=re.I)
    if code in ('MARK3054','MARK3085','MARK3086','MARK3087','MARK3088','MARK3089'):
        listed = re.split(r'\.?\s+(?:If students|Students with)\b',rule,flags=re.I)[0]
        return {'pre':format_logic([COURSES.findall(listed)],known),
                'note':'已有同等统计学基础的学生可另行申请先修豁免。'}
    if re.search(r'language (?:level|placement|assessment)',rule,re.I):
        names = list(dict.fromkeys(c for c in COURSES.findall(rule) if c in known))
        if names and re.search(r'\bor language\b',rule,re.I):
            return {'languagePath':names,'requirement':'先修 '+' 或 '.join(names)+'，或通过语言分级审批。',
                    'review':'按语言背景核对适合的课程级别。如未完成列示先修，须取得分级批准。'}
    if code == 'ARTS3102' or re.match(r'^Prerequisites?: (?:at least )?one of the following courses,',rule,re.I):
        options = [c for c in COURSES.findall(rule) if c in known]
        if options:
            return {'pre':[options]}
    if code == 'DATA3002':
        return {'levelCredit':['2',12],'pre':format_logic([COURSES.findall(rule)],known)}
    if code in ('MUSC2901','MUSC2902','MUSC2903') and 'MUSC1707' in rule:
        return {'pre':format_logic([[x,'MUSC1707'] for x in ('MUSC1801','MUSC1802','MUSC1803')],known)}
    if code in ('PHYS2111','PHYS2113','PHYS2114','PHYS2801','CLIM2001','PHSL3211','PHSL3221','MATH3361',
                'BIOC2101','BIOC2181','BIOC2201','CHEM2921','BABS2202','BABS3081','MICR3061','MATS2001'):
        series = re.split(r'\band\b',rule,flags=re.I)
        groups = [COURSES.findall(re.sub(r'PHSL +(\d{4})',r'PHSL\1',part)) for part in series]
        if all(any(c in known for c in group) for group in groups):
            extra = {'review':'采用 MATH2018、2019、2069、2089 或 2099 时须达到 DN。'} if code == 'MATH3361' else {}
            return {'pre':format_logic(groups,known), **extra}
    if code in ('IDES2321','IDES2322','IDES2323','IDES3331','INTA1003','INTA2411','MUSC3302','BIOP2001','CEIC3006'):
        groups = [COURSES.findall(part) for part in re.split(r',\s*(?:and )?',rule,flags=re.I)]
        if all(any(c in known for c in group) for group in groups):
            return {'pre':format_logic(groups,known)}
    if code in ('MATH2871','BIOS3161','PATH2201','CHEM2701'):
        names = [x for x in COURSES.findall(rule) if x in known]
        if names:
            return {'pre': [names[0],names[1:]] if code=='PATH2201' else [names]}
    rule = re.sub(r'^must have completed\b', 'Completion of', rule, flags=re.I)
    rule = re.sub(r'\bcorerequisite:', 'Corequisite:', rule, flags=re.I)
    rule = re.sub(r'\ba minimum of\b', 'minimum of', rule, flags=re.I)
    rule = re.sub(r'\b(?:students must have completed|completion of) minimum of\b', 'Completion of', rule, flags=re.I)
    rule = re.sub(r'\b(\d+)units? of credit\b', r'\1 UOC', rule, flags=re.I)
    rule = re.sub(r'\band enrolment in program (?!3779)(\d{4}) or (?!3779)(\d{4})\.?$',
                  r'and enrolment in program \1 / \2', rule, flags=re.I)
    if not re.search(r'3779|COMP[CTIY]H|Computer Science|Faculty of Engineering|MATHC2|permission|waiver|consent|'
                     r'approval|except|exclu|\bnot\b|unless|in lieu',rule,re.I):
        if re.search(r'enrol(?:led|ment) in (?:a (?:science )?science program \(single or dual\) and '
                     r'(?:completing|majoring)|(?:the )?(?:Human Resource Management|International Business|'
                     r'Neuroscience) Honours|a Politics, Philosophy,? and Economics program|'
                     r'3895 Pharmaceutical Medicine/Pharmacy|3133 Materials Science and Engineering '
                     r'\(Honours\) / Biomedical Engineering|\(?(?:programs? )?\(?3805 Medicine or 3856 Medicine/Arts)|'
                     r'admission to economics honours \(program 4502 or stream ECONFH4501\) or Actuarial Honours|'
                     r'enrolled in (?:a )?law exchange or study abroad program',rule,re.I):
            return {'blocked':'须在读其他指定学位或方向。' + external_summary(rule)}
        if code.startswith('MUSC') and re.search(
            r'enrolment in (?:a |the )?(?:Music |single or double Music |one of the following streams, Music )',
            rule,re.I) and not re.search(r'\bor 48 UOC\b',rule,re.I):
            return {'blocked':'须在读音乐学位或相应专业。' + external_summary(rule)}
        if re.search(r'\b(?:and |including |must be |restricted to students |and be )enrol(?:led|ment) in '
                     r'(?:(?:a |an )?(?:undergraduate )?(?:Education \(Primary\)|Education \(Secondary\)|Commerce Program|'
                     r'Arts, Design and Architecture program|Environmental Humanities major|Legal Studies LEGL|'
                     r'Exchange or Study Abroad program)|(?:program )?[3-9]\d{3}|plan [A-Z]{4}\w{2}\d{4})',rule,re.I):
            return {'blocked':'要求在读其他指定项目或方向。' + external_summary(rule)}
        if re.match(r'^(?:prerequisites?:? *)?(?:enrol(?:led|ment) in|admission to) (?:an? )?'
                    r'(?:[A-Z]{4} (?:Honours|Hons)|Medicinal Chemistry Honours|Art Theory \(Honours\)|'
                    r'Honours in Marketing|Music specialisation|School of Social Sciences Honours|'
                    r'Construction Management and Property undergraduate)',rule,re.I):
            return {'blocked':'要求在读其他指定项目或方向。' + external_summary(rule)}
    if re.search(r'language (?:level|placement)|HSC (?:Beginners|Continuers)',rule,re.I):
        return {'review':'请按语言背景完成分级或核实先修豁免。' + external_summary(rule)}
    if re.search(r'(?:enrol(?:led|ment) in|admission to|academic program must be)',rule,re.I):
        # Never infer a block when approval, an alternate academic route or an
        # exception could apply. Keep uncertain restrictions for review.
        positive = re.sub(r'^pre[- ]?requisites?\s*:?\s*', '', rule, flags=re.I)
        direct = re.match(r'^(?:(?:must be |currently )?enrol(?:led|ment) in|admission to|academic program must be)\b', positive, re.I)
        exempt = re.search(r'3779|COMP[CTIY]H|Computer Science|(?<![A-Z])CSE\b|faculty of engineering|MATHC2|'
                           r'with approval|permission|consent|any (?:UG|degree|program|undergraduate)|'
                           r'\bnot\b|excluded|restricted to terms?|other programs|students outside|waiver',positive,re.I)
        alternatives = re.search(r'\bor\b',positive,re.I)
        if direct and not exempt:
            named = re.search(r'\b(?:[3-9]\d{3}|[A-Z]{4}[A-Z][A-Z0-9](?:\d{4})?)\b',positive)
            honours = re.search(r'\b(?:psychology|physics|aviation|accounting|education|science|commerce|economics|arts|music|film|'
                                r'literature|law|linguistics|history|language|philosophy|sociology|studies|anthropology|'
                                r'English|Chinese|French|German|Japanese|Korean|Spanish|econometrics|AVIA)\b',positive,re.I)
            if (named or honours) and (not alternatives or not COURSES.search(positive) and 'UOC' not in positive and named):
                return {'blocked':'要求在读其他指定项目或方向。' + external_summary(rule)}
    if re.search(r'\b(?:PROGRAM|PROGRAMME|ENROLMENT)\b', rule, re.I) and not re.search(r'\b3779\b|\bor\b|exclu|except|not |unless',rule,re.I):
        if re.fullmatch(r'(?:pre[- ]?requisites?\s*:?\s*)?(?:enrolled|enrolment) in (?:program )?\d{4}\b.{0,80}',rule,re.I):
            return {'blocked':'仅限指定学位，' + external_summary(rule)}
    if re.fullmatch(r'(?:program prerequisite|program)[: ]+[0-9, /]+',rule,re.I) and '3779' not in rule:
        return {'blocked':'限定指定学位。' + external_summary(rule)}
    if re.fullmatch(r'(?:pre[- ]?requisites?:? )?(?:enrolment in|admission to) .{1,70} honours (?:stream|program)\.?',rule,re.I) and 'computer' not in rule.lower() and '3779' not in rule:
        return {'blocked':'仅面向其他指定荣誉学位。'}
    rule = re.sub(r'\bunits? of credits?\b|\bunits? credit\b', 'UOC', rule, flags=re.I)
    rule = re.sub(r'^\s*pre[- ]?requisites?\s*:?\s*', '', rule, flags=re.I).strip('. ')
    rule = re.sub(r' or 18 UOC if enrolled in 4873 Social Sciences/Law$', '', rule, flags=re.I)
    rule = re.sub(r'^(?:(?:undergraduate )?students? (?:must|need to) have completed |minimum completion of |successful completion of |completion of |completed |at least |minimum of )', '', rule, flags=re.I)
    rule = re.sub(r'^(?:at least |a minimum |minimum |minimum of )(?=\d+)', '',rule,flags=re.I)
    rule = re.sub(r' (?:of any combination of courses taken|of courses|in their program)$','',rule,flags=re.I)
    rule = re.sub(r'(\d+\s*UOC) Prerequisites?:',r'\1 and ',rule,flags=re.I)
    rule = re.sub(r' (?:in order to enrol|prior to enrolling in this course|completed)$', '', rule, flags=re.I)
    # Replace named references, e.g. 'Principles of Private Law (LAWS1150)',
    # only when the complete argument is a title with an explicit course code.
    if code.startswith('LAWS'):
        rule = re.sub(r'(?:(?<=^)|(?<=, )|(?<= and )|(?<= or )|(?<=including ))[A-Za-z &/]+\(([A-Z]{4}[0-9]{4})\)', r'\1', rule)
    listed = re.fullmatch(r'(?:at least )?one of (?:the )?following(?: courses?)?[:, ]+((?:[A-Z]{4}\d{4}[^a-zA-Z0-9]*){2,})',rule,re.I)
    if listed:
        return {'pre':[COURSES.findall(listed[1].upper())]}
    values = {}
    trailing = re.match(r'^(.+?) and (?:completion of |completed )?(\d+)\s*UOC$',rule,re.I)
    if trailing:
        values['min'] = int(trailing[2])
        rule = trailing[1]
    rule = re.sub(rf'(?<={CODE})\s*/\s*(?={CODE})',' or ',rule)
    if re.fullmatch(rf'{CODE}(?:\s*[,;]\s*{CODE})+',rule,re.I):
        rule = re.sub('[,;]',' and ',rule)
    rule = re.sub(r',?\s+and either (.+)$',r' and (\1)',rule,flags=re.I)
    ex = re.search(r'(?:^|[.;,] *|\s+)exclu(?:sions?|ded)\s*:?\s*(.*)$', rule, re.I)
    if ex:
        excluded = re.findall(CODE, ex[1].upper())
        if excluded:
            values['exclude'] = excluded
        if re.search('[a-zA-Z0-9]',re.sub(rf'{CODE}|\bAND\b|\bOR\b','',ex[1].upper())):
            values.update(fallback)
        rule = rule[:ex.start()].strip('. ')
        if not rule:
            return values
    # Course, level, subject and programme-wide prior-credit minima.
    match = re.match(r'^(\d+)\s*UOC\b', rule, re.I)
    if match:
        n = int(match[1])
        tail = rule[match.end():].strip()
        tail = re.sub(r'^overall\b', '', tail, flags=re.I).strip()
        lv = re.match(r'^(?:in|of|at) (?:any )?(?:level ([1234]|II)|second year)\b(?: (mathematics|maths|[a-z]{4})\b(?: courses?)?)?', tail, re.I)
        subject = re.match(r'^(?:completed )?(?:in|of) ([A-Z]{4}) courses?\b', tail)
        if subject:
            prefix = subject[1]
            values['levelCredit'] = [prefix, n]
            if prefix == 'LAWS' and n >= 48:
                values['blocked'] = '需提前修满 '+str(n)+' UOC 法律课，超出本项目一般选修及通识总额度。'
            tail = tail[subject.end():].strip()
        elif lv:
            prefix = (lv[2] or '').upper()
            if prefix in ('MATHEMATICS','MATHS'):
                prefix = 'MATH'
            level = lv[1] or '2'
            values['levelCredit'] = [prefix + ('2' if level == 'II' else level), n]
            tail = tail[lv.end():].strip()
        elif tail and not re.match(r'^(?:,|including|and )',tail,re.I):
            return fallback
        else:
            values['min'] = n
            if re.search(r'6 UOC at level 1 and 6 UOC at level 2 in',tail,re.I) and not re.search(r'\. or\b',tail,re.I):
                area = re.split(r'following specialisations?[,:]? |level 2 in ',tail,flags=re.I)[-1]
                area = re.split(r' OR completion of IEST5001',area,flags=re.I)[0]
                values['levelNeeds'] = ['1','2']
                values['review'] = '一级和二级各须至少 6 UOC，所属领域须核对（'+area+'）。'
                return values
            if re.search(r'6 UOC from level 2 ',tail,re.I) and not re.search(r'\. or\b',tail,re.I):
                area = re.split(r'6 UOC from level 2 ',tail,flags=re.I)[-1]
                values['levelCredit'] = ['2',6]
                values['review'] = '须核对二级学分中至少 6 UOC 来自 '+area+'。'
                return values
        tail = re.sub(r'^,?\s*(?:including|and|which must include)\s*:?\s*', '', tail, flags=re.I)
        if not tail:
            return values
        rule = tail
    wam = re.fullmatch(r'(?:a )?(?:minimum )?WAM (?:of )?(?:at least )?(\d+)', rule, re.I)
    if wam:
        return {**values, 'wam':int(wam[1])}
    bits = re.split(r'\b(?:co[- ]?requisites?|pre[- ]?requisite or co[- ]?requisite)\s*:\s*', rule, flags=re.I)
    if len(bits)>2:
        return fallback
    for name, expr in zip(('pre','co'),bits):
        expr = re.sub(r'\s*(?:[;,.]|\band)\s*$', '', expr, flags=re.I).strip()
        if not expr:
            continue
        if re.search(r'\((?:CR|DN|HD|CREDIT|DISTINCTION)\)',expr,re.I):
            values.update(fallback)
            expr = re.sub(r'\s*\((?:CR|DN|HD|CREDIT|DISTINCTION)\)', '', expr,flags=re.I)
        try:
            values[name] = format_logic(logic(expr), known)
        except ValueError:
            values.update(fallback)
    return values


def requirement_text(doc):
    # The detail view already renders interactive pre/co/min and exclusions.
    # Reserve prose here for additional constraints outside those checklists.
    clauses = []
    if doc.get('levelCredit'):
        part,n = doc['levelCredit']
        label = 'Level ' + part if part.isdigit() else part + '*' * (8-len(part))
        clauses.append(f'此前完成至少 {n} UOC 的 {label} 课程')
    if doc.get('wam'):
        clauses.append(f"WAM ≥ {doc['wam']}")
    if doc.get('minimumExclusive'):
        clauses.append(f"WAM > {doc['minimumExclusive']}")
    return ' · '.join(clauses)


def enrolment_record(doc,known):
    code = doc['code']
    raw = ' '.join(clean(item['description']) for item in doc.get('enrolment_rules',[]) if item.get('active')!='false')
    result = parse_rule(code, raw, known)
    if code == 'MMAN2300':
        result['requirement'] = ('先修 ENGG1300 或等效课，并满足下列数学组合之一。'
                                 'MATH2018、MATH2019、MATH2111 + MATH2221、'
                                 'MATH2011 + MATH2121、MATH2069 + MATH2121。')
    excluded = set(result.pop('exclude', []))
    for field in ('exclusion', 'eqivalents'):
        excluded.update(text(item,'associated_ai_cl_id') for item in doc.get(field) or [])
    excluded.discard(code)
    if excluded:
        result['exclude'] = sorted(c for c in excluded if COURSES.fullmatch(c))
    if 'requirement' not in result:
        value = requirement_text(result)
        if value:
            result['requirement'] = value
    return result


def build_one(item, doc, sets):
    code = item['code']
    is_pg = code in sets['theoryAlt']
    if doc['code'] != code or doc['implementation_year'] != '2027':
        raise ValueError(code + ': Wrong academic year or code')
    level = doc['study_level_single']['value']
    if level != ('pgrd' if is_pg else 'ugrd'):
        raise ValueError(code + ': Unexpected career')
    faculty = text(doc,'parent_academic_org')
    campus = text(doc,'campus')
    attrs = {x['code'] for x in doc.get('attributes',[]) if isinstance(x,dict)}
    course = {
        'name':text(doc,'title'), 'credit':int(doc['credit_points']),
        'faculty':faculty, 'campus':campus, 'desc':summary(doc),
        'url':BASE + item['uri'], **enrolment_record(doc,sets['known'])
    }
    if code in PASS_MARKS:
        course['passMarks']=PASS_MARKS[code]
        course['requirement']='。'.join(filter(None,[course.get('requirement'),
            '如采用以下先修课，各课门槛为 '+'、'.join(k+' ≥ '+str(v) for k,v in PASS_MARKS[code].items())]))
    terms = []
    offering = doc['offering_detail'].get('offering_terms') or ''
    if offering and campus not in SYDNEY:
        course['periods'] = offering
    for term in offering.split(', '):
        if re.fullmatch('Term [123]',term):
            terms.append('T'+term[-1])
        elif term.lower().startswith('summer'):
            terms.append('SU')
        elif term.lower().startswith('winter'):
            terms.append('WI')
        elif term.startswith('Semester '):
            terms.append('CAN' + term[-1])
        elif term:
            terms.append(term)
    if code in ('COMM1100','COMM1110','COMM1120','COMM1140'):
        terms = [t for t in terms if t in ('T2','T3')]
    # S1/S2 are placeholders for 2028 onward. Only a T/SU value asserts a
    # 2027 Sydney offering. The site shows future offerings as unconfirmed.
    course['terms'] = list(dict.fromkeys(terms + ['S1','S2']))
    if not terms:
        course['notOffered2027'] = True
    school_rule = clean(doc.get('notes'))
    description = clean(doc.get('description'))
    restricted = ' '.join((description,school_rule,course['name'],clean(doc.get('additional_information'))))
    for legacy in re.findall(r'completed ([A-Z]{4}\d{4}) cannot enrol in '+code+r'\b',restricted,re.I):
        course['exclude']=sorted(set(course.get('exclude',[]))|{legacy.upper()})
    consent=re.search(r'only available in (T[123]) by School Consent',restricted,re.I)
    if consent:
        course['review']='2027 年 '+consent[1].upper()+' 班次须先取得法学院许可，其他班次另核实适用资格。'
    if code=='CHEM2521':
        course['review']='须获化学学院批准后才可注册。'
    if code=='BEES6601':
        course['review']='本地学生须经许可，BEES 学院主修学生不得修读。'
    if code=='CHEM1001':
        course['note']='只能作为选修课，不能替代主修或项目规定的化学要求。'
    if code in BLOCKED:
        course['blocked'] = BLOCKED[code]
    elif re.search(r'restricted to students enrolled in the Bachelor of Exercise Physiology 3871',restricted,re.I):
        course['blocked'] = '限 3871 运动生理学项目。'
    elif not campus or not any(k in campus for k in SYDNEY):
        if campus and ('Canberra' in campus or 'Bengaluru' in campus):
            course['blocked'] = f'手册只列 {campus}，不属于悉尼在校选课。'
        else:
            course['review'] = '须先确认授课地点和跨校区选课资格。'
    elif doc['no_enrolment']=='true' or item.get('noEnrolment'):
        course['blocked'] = '手册标为不接受选课。'
    elif 'unsw_college' in attrs:
        course['blocked'] = 'UNSW College 课程，独立 3779 在读生不能直接选入。'
    elif not course['credit']:
        course['blocked'] = '该科目为 0 UOC，不能填入学位的计学分选修。'
    elif code.startswith('REGZ'):
        course['review'] = '学业预备课程，请先核对在读生资格及是否可计入学位。'
    elif re.search(r'\bCo[- ]?op\b',course['name'],re.I):
        course['review'] = '须确认相应 Co-op 项目或行业实践资格。'
    elif 'offered_in_limited_circumstances' in attrs or 'work_integrated_learning' in attrs:
        course.setdefault('review','须确认特殊开课条件、实践名额或学院批准。')
    elif 'multi-term_course' in attrs and code not in ('COMP4940','COMP4941'):
        course.setdefault('review','跨学期科目，请核对整组课程的先后、连续注册与计分办法。')
    elif re.search(r'language level assessment|heritage language|placement test|prior knowledge of (?:Chinese|French|Japanese)', restricted,re.I):
        course.setdefault('review','须按已有语言水平与语言分级要求确认能否注册。')
    elif code not in SPECIAL and re.search(
        r'(?:enrol(?:l?ment)?|registration) (?:is )?(?:restricted|limited|requires|by |only)|'
        r'(?:available|open|offered) only to|only (?:open|available|offered) to|must (?:obtain|be enrolled)|'
        r'(?:available|open) to students (?:in|enrolled|studying)|by application only|by school consent|'
        r'(?:is )?restricted to students|only available in|\bmulti-term\b|\bcapstone\b|'
        r'(?:permission|consent|approval) (?:of |from |(?:is )?required)|'
        r'(?:required|must) (?:to )?(?:complete|submit) (?:the |an? )?(?:application|survey)|'
        r'(?:approval|permission|consent) (?:prior to|before) enrol|by invitation only|'
        r'prior to enrolment|cannot enrol|must not (?:be )?enrol|not permitted to enrol|'
        r'can only be taken|\bthesis\b|\binternship\b|\bindustrial training\b|\bprofessional placement\b|'
        r'\bhonours (?:program|degree|course|project|plan|research)\b|\bexchange program\b|'
        r'\bstudy abroad\b|\bresearch project\b|\bpracticum\b',
        restricted,re.I):
        course.setdefault('review','课程简介另列资格、实践或审批提示，请按手册核对。')
    if doc.get('pre_requisites') or doc.get('requisites'):
        course.setdefault('review','手册另有先修条款，须核实。')
    if not terms and code!='COMP4941':
        course.setdefault('note','2027 手册未列开课时段。请查看拟修年份的安排。')
    if 'offered_irregularly_or_alternate_years' in attrs:
        course.setdefault('review','不定期或隔年开设，请核对当年安排。')
    if code in sets['aiAlt'] or is_pg:
        course['approval'] = '作为方向指定选修的替代课时须由 Director of Studies 批准，最多替代一门。'
    if is_pg:
        course.pop('blocked',None)
        course['review'] = '研究生科目，须先取得方向替代批准并确认能否豁免学位限制。'
    pools = []
    if code not in sets['core'] and not course.get('blocked'):
        if not is_pg:
            pools.append('free')
        if code in sets['gen'] and not code.startswith(('MATH','DATA')) and faculty != 'Faculty of Engineering':
            pools.append('gen')
        if code in sets['comp'] or code in VIP:
            pools.append('comp')
        if code in sets['upper']:
            pools.append('upper')
        for k in ('aiAlt','theoryAlt'):
            if code in sets[k]:
                pools.append(k)
    course['pools'] = pools
    if course.get('blocked'):
        course.pop('review',None)
    return course


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def list_codes(container):
    return sorted({r['academic_item_code'] for r in container['relationship']})


def groups(doc, title):
    return next(g for g in doc['curriculumStructure']['container'] if g['title'].strip() == title)


def build_math(doc):
    options = groups(doc,'Mathematics Electives')
    # The first of two same-titled groups is a prose subset rule.
    if not options['container']:
        options = next(g for g in doc['curriculumStructure']['container'] if g['title']=='Mathematics Electives' and g['container'])
    electives = list_codes(options['container'][0])
    pairs = [list_codes(c) for c in groups(doc,'Level 1 Core Courses')['container']]
    pairs.sort()
    assert len(electives)==36 and len(pairs)==2 and 'MATH6781' in electives
    return {
        'id':'MATHC2','name':doc['title'],'zh':'数学','kind':'minor','credit':36,
        'url':BASE+'/undergraduate/specialisations/2027/MATHC2',
        'note':'两门一年级数学在 3779 共同核心中已安排。另选至少 24 UOC 指定数学课，其中至少 6 UOC 取自列出的三级数学或 MATH6781。方向核心重叠不增加学位总学分。',
        'review':'请向学院确认 MATH1141、MATH1241 与学位核心重叠时的辅修认定，以及剩余自由选修名额。',
        'groups':[
            {'label':'数学 1A','codes':pairs[0],'min':6},
            {'label':'数学 1B','codes':pairs[1],'min':6},
            {'label':'数学指定选修','codes':electives,'min':24},
            {'label':'其中三级数学或 MATH6781','codes':[c for c in electives if c.startswith('MATH3') or c=='MATH6781'],'min':6,'subset':True}
        ]
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--cache', type=Path, default=Path(tempfile.gettempdir()) / 'unsw-3779')
    cli.add_argument('--partial',type=Path,help='Development preview to a different output path')
    args = cli.parse_args()
    if not args.partial or (args.cache/'areachecks').exists():
        from unsw_disciplines import register
        register(args.cache, SPECIAL, uoc, clean)
    pub = args.cache / 'pub'
    ugrad = pub / 'res-any-course.json'
    if args.partial and not ugrad.exists():
        ugrad = pub / 'any-course.json'
    idx = {r['code']:r for r in read(ugrad)}
    ug_count = len(idx)
    assert ug_count==len(read(ugrad))
    sets = {'gen':{r['code'] for r in read(pub/'res-any-General-Education-course.json')}}
    maths = build_math(read(pub/'MATHC2.json'))
    for tag,name in [('aiAlt','COMPIH'), ('theoryAlt','COMPTH')]:
        group = groups(read(pub/(name+'.json')),'Alternative Electives')
        sets[tag] = set(list_codes(group))
        if tag=='theoryAlt':
            for row in group['relationship']:
                code = row['academic_item_code']
                assert code not in idx
                idx[code] = {'uri':row['academic_item_url'],'code':code}
    sets['known'] = set(idx)
    sets['core'] = set(list_codes(groups(read(pub/'COMPCH.json'),'Core Courses'))) | {'COMP4940','COMP4941'}
    levels = {}
    for level in (3,4,6,9):
        data = pub/f'res-any-Level-{level}-Computer-Science-course.json'
        if data.exists():
            levels[level] = {r['code'] for r in read(data)}
        elif args.partial:
            levels[level] = {c for c in idx if c.startswith(f'COMP{level}')}
        else:
            raise FileNotFoundError(data)
    sets['upper'] = levels[4] | levels[6] | levels[9]
    sets['comp'] = sets['upper'] | levels[3]
    courses = {}
    for code,item in sorted(idx.items()):
        path = args.cache / 'json' / (code+'.json')
        if not path.exists() and args.partial:
            continue
        doc = read(path)
        if doc['code']!=code or not item['uri'].endswith('/'+code):
            raise ValueError(code)
        c = courses[code] = build_one(item,doc,sets)
        if not c['name'] or not c['credit'] and 'blocked' not in c:
            raise ValueError(code)
    # Courses that are incompatible with the common 66 UOC core are kept
    # searchable, as are courses whose sole prerequisite is unavailable.
    conflicts = set()
    for k in sets['core']:
        conflicts.update(courses.get(k, {}).get('exclude', []))
    for code,c in courses.items():
        if code in conflicts or sets['core'].intersection(c.get('exclude', [])):
            c.setdefault('blocked','与 3779 必修课程互斥或等效，不能重复计入。')
    while True:
        changes = 0
        for code,c in courses.items():
            if c.get('blocked') or (c.get('review') and not c.get('co')) or code in sets['core']:
                continue
            for clause in [*c.get('pre',[]),*c.get('co',[])]:
                row = [clause] if isinstance(clause,str) else clause
                if row and all(courses.get(k,{}).get('blocked') for k in row):
                    c['blocked'] = '在 3779 标准路径中无法满足此项先修或同修要求。'
                    changes += 1
                    break
        if not changes:
            break
    for code,c in courses.items():
        if c.get('blocked'):
            c['pools'] = []
            c.pop('review',None)
    if not args.partial:
        assert len(courses)==len(idx) and all(c in courses for g in maths['groups'] for c in g['codes'])
        for code, c in courses.items():
            for clause in [*c.get('pre',[]),*c.get('co',[])]:
                row = [clause] if isinstance(clause,str) else clause
                if not row or set(row) - sets['known']:
                    raise ValueError(f'{code} lists unavailable prerequisite {row}')
    ordered = ['free','gen','comp','upper','aiAlt','theoryAlt']
    counts = {key:sum(key in c['pools'] for c in courses.values()) for key in ordered}
    summary = {
        'undergraduate':ug_count, 'postgraduate':len(sets['theoryAlt']),
        'captured':len(courses), 'genSelector':len(sets['gen']),
        'blocked':sum('blocked' in c for c in courses.values()),
        'review':sum('review' in c for c in courses.values()), **counts
    }
    print(summary)
    path = args.partial or ROOT/'data'/'unsw-records.js'
    def js(value):
        return json.dumps(value,ensure_ascii=False,separators=(',',':'))
    with path.open('w',encoding='utf-8') as f:
        f.write('// Generated by scripts/unsw-build.py from the 2027 UNSW public Handbook.\n')
        f.write('export const counts = '+js(summary)+'\n')
        f.write('export const mathMinor = '+js(maths)+'\n')
        f.write('export const courses = {\n')
        for code,course in courses.items():
            f.write('  '+js(code)+':'+js(course)+',\n')
        f.write('}\n')


if __name__ == '__main__':
    main()
