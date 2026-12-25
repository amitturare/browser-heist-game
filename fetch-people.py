# Microsoft Rocketbox avatars (MIT). Usage: python3 fetch-people.py
import json,re,urllib.request,urllib.parse,os
from concurrent.futures import ThreadPoolExecutor
C={'wren':'Female_Adult_04','moth':'Delivery_Male_01','guardA':'Security_Male_01','guardB':'Security_Female_01','staffA':'Business_Female_01','staffB':'Business_Male_04','passer':'Male_Adult_05','officer':'Police_Male_01'}
t=[x for x in json.load(open('assets/rb/tree.json'))['tree'] if x['type']=='blob'];J=set()
for k,n in C.items():
    for x in t:
        p=x['path']
        if f'/{n}/' not in p:continue
        b=p.split('/')[-1]
        if b==n+'.fbx' or (b.endswith('.tga') and re.search(r'(color|normal|specular)\.tga$',b)):J.add((p,f'assets/rb/{k}/{b}'))
def g(j):
    p,o=j
    if os.path.exists(o):return
    os.makedirs(os.path.dirname(o),exist_ok=True);u='https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/'+urllib.parse.quote(p)
    d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch/1.0'}),timeout=200).read();open(o+'.part','wb').write(d);os.rename(o+'.part',o)
with ThreadPoolExecutor(8) as e:list(e.map(g,J))
open('assets/rb/LICENSE.md','wb').write(urllib.request.urlopen('https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/LICENSE.md').read())
# four more for the pavements, kept in their own folders for pack-crowd.mjs
K=['Female_Adult_15','Female_Adult_09','Male_Adult_16','Gardener_Male_01']
J={(x['path'],'assets/crowd/%s/%s'%(n,x['path'].split('/')[-1])) for n in K for x in t if f'/{n}/' in x['path'] and re.search(r'(color\.tga|'+n+r'\.fbx)$',x['path'])}
with ThreadPoolExecutor(8) as e:list(e.map(g,J))
