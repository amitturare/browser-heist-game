import urllib.request,urllib.parse,os
os.makedirs('assets/rb/anim',exist_ok=True)
S={'walk':('xy','walk_neutral_01'),'run':('xy','run_neutral_01'),'idle':('static','idle_breathe_01'),'look':('static','idle_look_around_01'),'fast':('xy','run_fast_01'),'work':('static','work_mid'),'phone':('xyz','cell_phone_talk_01'),'nervous':('static','idle_nervous_01'),'talk':('static','gestic_talk_neutral_01'),'wait':('static','idle_waiting_01'),'quick':('xy','walk_fast_01')}
for g in 'fm':
    for k,(d,n) in S.items():
        if g=='m' and k=='phone': d='static'
        o=f'assets/rb/anim/{g}_{k}.fbx'
        if os.path.exists(o):continue
        u='https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Animations/all_animations_max_motextr_'+d+'/'+f'{g}_{n}.max.fbx'
        b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch/1.0'}),timeout=120).read();open(o,'wb').write(b)
