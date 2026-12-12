import json, os, re, subprocess, sys
from decimal import Decimal as Dc, ROUND_HALF_UP, ROUND_FLOOR
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = {'regular':[10,11,12,14,16,18,20],'part_4':[7,8,9,10,12,13,15],'part_3':[5,6,6,8,9,10,11],'part_2':[3,4,4,5,6,6,7],'part_1':[1,2,2,2,3,3,3]}
D = dict(work_pattern='regular',tenure_years=3.5,attendance_rate_pct=95.0,carryover_days=6.0,planned_grant_days=2,planned_use_days=4.0,hourly_leave_hours=0,is_retiring=False,wage_calc_method='normal',is_hourly_paid=False,monthly_base_salary=280000,monthly_scheduled_days=20,hourly_wage=1250,daily_scheduled_hours=8.0,past3m_total_wage=840000,past3m_calendar_days=91,past3m_worked_days=60,std_monthly_remuneration=280000)
rnd = lambda x: int(Dc(str(x)).quantize(Dc(1), rounding=ROUND_HALF_UP))
def calc(o):
    p = dict(D); p.update(o)
    t = p['tenure_years']; idx = 0 if t<1.5 else 1 if t<2.5 else 2 if t<3.5 else 3 if t<4.5 else 4 if t<5.5 else 5 if t<6.5 else 6
    g = 0 if (t<0.5 or p['attendance_rate_pct']<80) else T[p['work_pattern']][idx]
    tot = min(40.0, g+p['carryover_days']); hd = p['hourly_leave_hours']/p['daily_scheduled_hours']
    used = min(tot, p['planned_grant_days']+p['planned_use_days']+hd)
    exp_ = max(0.0, p['carryover_days']-min(p['carryover_days'], used))
    nxt = 0.0 if p['is_retiring'] else max(0.0, tot-used-exp_)
    lost = max(0.0, tot-used) if p['is_retiring'] else exp_
    m = p['wage_calc_method']
    if m=='average':
        a = p['past3m_total_wage']/p['past3m_calendar_days']; b = p['past3m_total_wage']/p['past3m_worked_days']*0.6 if p['is_hourly_paid'] else 0
        dw = rnd(max(a,b))
    elif m=='std_monthly':
        dw = int((Dc(p['std_monthly_remuneration'])/Dc(30)+5)/10) * 10
    else:
        dw = rnd(p['hourly_wage']*p['daily_scheduled_hours']) if p['is_hourly_paid'] else rnd(Dc(p['monthly_base_salary'])/Dc(p['monthly_scheduled_days']))
    return dict(granted_days=g,total_available_days=tot,total_used_days=used,lost_days=lost,next_carryover_days=nxt,daily_wage=dw,total_entitlement_value=rnd(Dc(str(tot))*dw),used_value=rnd(Dc(str(used))*dw),lost_value=rnd(Dc(str(lost))*dw),next_carryover_value=rnd(Dc(str(nxt))*dw))
fails = 0; checks = 0
cases = json.load(open(os.path.join(root,'tests','cases.json')))
for c in cases:
    r = calc(c['over'])
    for k,v in c['exp'].items():
        if k in r:
            checks += 1
            if abs(r[k]-v) > 1e-9: fails += 1; print('FAIL', c['id'], k, r[k], v)
        else: checks += 0
# static checks
files = {f: open(os.path.join(root,f),encoding='utf-8').read() for f in ['index.html','style.css','app.js','calc.js']}
allsrc = '\n'.join(files.values())
def st(cond, msg):
    global fails, checks
    checks += 1
    if not cond: fails += 1; print('STATIC FAIL', msg)
st('paid_leave_days_checker_v1' in files['app.js'], 'localStorage key')
st('Math.floor((std_monthly_remuneration / 30 + 5) / 10) * 10' not in files['calc.js'] and 'Math.floor((p.std_monthly_remuneration / 30 + 5) / 10) * 10' in files['calc.js'], 'std rounding formula')
for bad in ['twitter.com','x.com','hatena','a8.net','henachokoo.','http://','.env','fetch(','XMLHttpRequest']:
    st(bad not in allsrc, 'forbidden token '+bad)
st('note.com/wotaby' in files['index.html'] and 'tag=henachokoo09-22' in files['index.html'], 'approved links present')
st('参考目安（2026年12月時点）' in files['index.html'], 'preset badge')
st('viewport' in files['index.html'], 'viewport')
st(len(re.findall(r'<script[^>]+src="https?:', files['index.html']))==0, 'no external scripts')
# JS-vs-case run
r = subprocess.run(['node', os.path.join(root,'tests','run_cases.js')], capture_output=True, text=True)
print(r.stdout.strip()); checks += 1
if r.returncode: fails += 1; print(r.stderr)
print(f'verify_mvp: {checks} checks, {fails} failures'); sys.exit(1 if fails else 0)
