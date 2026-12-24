# Fetches CC0 assets from Poly Haven (1k). Usage: python3 fetch-assets.py
import urllib.request,json,os
from concurrent.futures import ThreadPoolExecutor
UA={'User-Agent':'asset-fetch/1.0'}
get=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
T='marble_01 plastered_wall painted_plaster_wall dark_brick_wall cobblestone_floor_04 black_walnut_veneer_01 herringbone_parquet concrete_floor_worn_001 brown_leather velour_velvet cotton_jersey denim_fabric poly_wool_herringbone knitted_fleece concrete_wall_006 metal_plate'.split()
M='modern_arm_chair_01 ArmChair_01 potted_plant_01 potted_plant_02 potted_plant_04 brass_vase_01 brass_vase_03 ceramic_vase_01 marble_bust_01 mantel_clock_01 vintage_grandfather_clock_01 hanging_picture_frame_01 fancy_picture_frame_01 desk_lamp_arm_01 classic_laptop book_encyclopedia_set_01 decorative_book_set_01 bench_vice_01 metal_tool_chest steel_frame_shelves_01 wooden_crate_01 wooden_crate_02 cardboard_box_01 metal_trash_can trashbag security_camera_01 street_lamp_01 industrial_wall_lamp planter_box_01 utility_box_01 power_box_01 wooden_bookshelf_worn Chandelier_02 metal_office_desk horse_statue_01 side_table_01 Camera_01'.split()
Hd='cobblestone_street_night entrance_hall'.split()
def save(p,u):
    if os.path.exists(p):return
    os.makedirs(os.path.dirname(p),exist_ok=True);d=get(u);open(p,'wb').write(d)
def one(a):
    k,n=a
    try:
        f=json.loads(get('https://api.polyhaven.com/files/'+n))
        if k=='t':
            for key,o in (('Diffuse','diff'),('nor_gl','nor'),('arm','arm')):
                if key in f:save(f'assets/tex/{n}_{o}.jpg',f[key]['1k']['jpg']['url'])
                else:print('missing',n,key,list(f))
        elif k=='h':save(f'assets/hdri/{n}.hdr',f['hdri']['1k']['hdr']['url'])
        else:
            g=f['gltf']['1k']['gltf'];save(f'assets/models/{n}/m.gltf',g['url'])
            for r,i in g['include'].items():
                assert '..' not in r and not r.startswith('/')
                save(f'assets/models/{n}/{r}',i['url'])
    except Exception as e:print('FAIL',a,e)
with ThreadPoolExecutor(8) as p:list(p.map(one,[('t',x)for x in T]+[('m',x)for x in M]+[('h',x)for x in Hd]))
