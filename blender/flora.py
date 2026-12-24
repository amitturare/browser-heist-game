# Renders CC0 scanned plants (Poly Haven) into one card atlas: colour with alpha, and view normal + occlusion.
# blender -b --factory-startup -P blender/flora.py -- <dir with asset folders> <out dir> [names,comma]
import bpy, sys, os, math, random, numpy as np
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT = A[0], A[1]; ONLY = A[2].split(',') if len(A) > 2 else None; os.makedirs(OUT, exist_ok=True); PX = 768
# name, file, object, kind: 'side' = whole plant seen from the side (yaw, tilt), 'bough' = piece of a crown (seed, length)
JOBS = [('oak%d' % i, 'tree_small_02', None, 'spray', i * 7 + 3, 1.0) for i in range(4)] + [('olive%d' % i, 'island_tree_02', None, 'spray', i * 5 + 2, .7) for i in range(3)] \
  + [('pine%d' % i, 'pine_sapling_small', 'pine_sapling_small_' + 'abc'[i], 'side', i * 70, 0) for i in range(3)] + [('fir%d' % i, 'fir_sapling', 'fir_sapling_' + 'abc'[i], 'side', i * 50, 0) for i in range(3)] \
  + [('fern%d' % i, 'fern_02', 'fern_02_' + 'bcb'[i], 'side', i * 120, 24) for i in range(3)] + [('shrub%d' % i, 'shrub_02', 'shrub_02_%s_LOD0' % 'abc'[i], 'side', i * 60, 5) for i in range(3)] \
  + [('sear%d' % i, 'searsia_lucida', 'searsia_lucida_%s_LOD0' % 'abc'[i], 'side', i * 60, 5) for i in range(3)] + [('dry%d' % i, 'wild_rooibos_bush', 'wild_rooibos_bush_' + 'abc'[i], 'side', i * 60, 5) for i in range(3)] \
  + [('grass%d' % i, 'grass_medium_02', 'grass_medium_02_' + 'dec'[i], 'side', i * 60, 6) for i in range(3)] + [('peri%d' % i, 'periwinkle_plant', 'periwinkle_plant_0%d_LOD0' % (i + 1), 'side', i * 60, 8) for i in range(2)] + [('leafy%d' % i, 'shrub_03', 'shrub_03_%s_LOD0' % 'ab'[i], 'side', i * 60, 8) for i in range(2)]
def mats(ob, mode):
    for m in {s.material for s in ob.material_slots if s.material}:
        nt = m.node_tree; O = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None) or nt.nodes.new('ShaderNodeOutputMaterial'); im = {n.image.name.split('.')[0].rsplit('_', 1)[-1]: n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image}
        if '_e' not in m: m['_e'] = 1; e = nt.nodes.new('ShaderNodeEmission'); e.name = 'E'; t = nt.nodes.new('ShaderNodeBsdfTransparent'); t.name = 'T'; x = nt.nodes.new('ShaderNodeMixShader'); x.name = 'X'; nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(e.outputs[0], x.inputs[2])
        e, x = nt.nodes['E'], nt.nodes['X']; a = im.get('alpha') or im.get('opacity')
        if a: nt.links.new(a.outputs[0], x.inputs[0])
        else: x.inputs[0].default_value = 1
        if mode == 'col': nt.links.new(im['diff'].outputs[0], e.inputs[0])
        else:
            g = nt.nodes.new('ShaderNodeNewGeometry'); v = nt.nodes.new('ShaderNodeVectorTransform'); v.vector_type = 'NORMAL'; v.convert_from = 'WORLD'; v.convert_to = 'CAMERA'; nt.links.new(g.outputs['Normal'], v.inputs[0]); s = nt.nodes.new('ShaderNodeVectorMath'); s.operation = 'MULTIPLY_ADD'; s.inputs[1].default_value = (.5, .5, 0); s.inputs[2].default_value = (.5, .5, 0); nt.links.new(v.outputs[0], s.inputs[0])
            ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = bpy.context.scene['aod']; ao.samples = 8; sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(s.outputs[0], sp.inputs[0]); cb = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(sp.outputs[0], cb.inputs[0]); nt.links.new(sp.outputs[1], cb.inputs[1]); nt.links.new(ao.outputs['AO'], cb.inputs[2]); nt.links.new(cb.outputs[0], e.inputs[0])
        nt.links.new(x.outputs[0], O.inputs[0]); m.use_backface_culling = False
        for l in list(O.inputs[2].links): nt.links.remove(l)
def bough(ob, seed, L):
    me = ob.data; n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); f = len(me.polygons); mi = np.empty(f, np.int32); me.polygons.foreach_get('material_index', mi); ls = np.empty(f, np.int32); me.polygons.foreach_get('loop_start', ls); lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', lv); v0 = lv[ls]
    leaf = [i for i, m in enumerate(me.materials) if 'lea' in m.name]; isl = np.isin(mi, leaf); C = co[v0[isl]]; R = np.random.default_rng(seed); top = C[:, 2].max(); mid = np.array([np.median(C[:, 0]), np.median(C[:, 1]), top * .45])
    best = None
    for t in range(400):
        p = C[R.integers(len(C))]; d = p - mid; r = np.linalg.norm(d); d /= r
        if d[2] < -.1 or r < .28 * top: continue
        base = p - d * L; q = C - base; u = q @ d; w = np.linalg.norm(q - u[:, None] * d, axis=1); ins = (u > 0) & (u < L * 1.05) & (w < L * .42); out = ((u > L * 1.02) & (u < L * 1.5) & (w < L * .4)).sum(); s = ins.sum() - 3 * out
        if best is None or s > best[0]: best = (s, base, d)
    s, base, d = best; q = co - base; u = q @ d; w = np.linalg.norm(q - u[:, None] * d, axis=1); k = u / L; lim = L * (.10 * np.clip(1 - k, 0, 1) + .42 * np.sin(np.clip(k, 0, 1.12) / 1.12 * np.pi) ** .8); h = np.sin(co[:, 0] * 9) * np.sin(co[:, 1] * 11 + 1) * np.sin(co[:, 2] * 10 + 2); sd = np.cross(d, (0, 0, 1.)); sd /= np.linalg.norm(sd); fr_ = np.cross(sd, d); dep = np.abs(q @ fr_); keep = (u > -.02 * L) & (u < L * 1.12) & (w < lim * (1 + .35 * h)) & (dep < .17 * L); trunk = [i for i, m in enumerate(me.materials) if 'trunk' in m.name or m.name == 'island_tree_02']; lt = np.empty(f, np.int32); me.polygons.foreach_get('loop_total', lt); bad = lv[np.repeat(np.isin(mi, trunk), lt)]; keep[bad] = False
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(~keep)[0]], context='VERTS'); nm = bpy.data.meshes.new('b'); bm.to_mesh(nm); bm.free()
    for m in me.materials: nm.materials.append(m)
    o = bpy.data.objects.new('b', nm); D = Vector(d); side = D.cross(Vector((0, 0, 1))).normalized(); fr = side.cross(D).normalized(); M = Matrix((side, -fr, D)); o.matrix_world = M.to_4x4() @ Matrix.Translation(-Vector(base)); return o
# an open spray: a forked twig set with single leaf clusters, all turned roughly to the lens, with daylight between them
def spray(ns, stem, seed, L):
    random.seed(seed); leaves = [o for o in bpy.data.objects if o.type == 'MESH' and '_leaves_' in o.name and o.name.endswith(('LOD0', 'LOD1')) and len(o.data.polygons) > 40]; hi = [o for o in leaves if o.name.endswith('LOD0')]; leaves = hi or leaves
    bark = next(m for m in bpy.data.materials if 'branch' in m.name); made = []
    def put(p, d, s):
        o = random.choice(leaves); n = len(o.data.vertices); co = np.empty(n * 3, np.float32); o.data.vertices.foreach_get('co', co); c = co.reshape(-1, 3).mean(0); f = Vector((c[0], c[1], c[2] * .3)); f = f.normalized() if f.length > 1e-3 else Vector((0, 1, 0)); up = Vector((0, 0, 1)); side = f.cross(up).normalized(); up = side.cross(f)
        A = Matrix((f, side, up)); face = Vector((random.uniform(-.55, .55), -1, random.uniform(-.35, .65))); F = Vector(d).normalized(); U = (face - F * face.dot(F)).normalized(); B = Matrix((F, F.cross(U).normalized() * -1, U)).transposed(); q = bpy.data.objects.new('l', o.data.copy()); q.matrix_world = Matrix.Translation(p) @ (B @ A).to_4x4() @ Matrix.Scale(s, 4); ns.collection.objects.link(q); made.append(q)
    def twig(a, b, r0, r1):
        d = b - a; bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r0, radius2=r1, depth=d.length, location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler()); o = bpy.context.object; o.data.materials.clear(); o.data.materials.append(bark); made.append(o)
    def grow(p, d, l, r, k):
        n = 4; q = p
        for i in range(n):
            e = (d + Vector((random.uniform(-.16, .16), random.uniform(-.10, .10), random.uniform(-.10, .14)))).normalized(); w = q + e * l / n * (.45 if k == 2 and i == 0 else 1); twig(q, w, r * (1 - i / n * .6), r * (1 - (i + 1) / n * .6)); t = (i + 1) / n
            if k:
                s = 1 if i % 2 else -1; a = random.uniform(.62, 1.0) * s; g = Vector((e.x * math.cos(a) + e.z * math.sin(a), random.uniform(-.2, .2), -e.x * math.sin(a) + e.z * math.cos(a))); grow(w, g.normalized(), l * random.uniform(.40, .58) * (1.15 - .45 * t), r * .55, k - 1)
            else:
                for s in (-1, 1):
                    if random.random() < .62: a = random.uniform(.5, 1.1) * s; put(w, Vector((e.x * math.cos(a) + e.z * math.sin(a), random.uniform(-.25, .25), -e.x * math.sin(a) + e.z * math.cos(a))), random.uniform(.55, .85) * SC)
            q, d = w, e
        put(q, d, random.uniform(.7, .95) * SC)
    SC = 1.18 if stem == 'tree_small_02' else 1.45
    grow(Vector((0, 0, 0)), Vector((0, 0, 1)), L, .011 * L, 2)
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in made: o.select_set(True)
    bpy.context.view_layer.objects.active = made[0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
cur = None; meta = {}
for J in JOBS:
    name, f, on, kind, a, b = J
    if ONLY and not any(name.startswith(x) for x in ONLY): continue
    bpy.ops.wm.open_mainfile(filepath='%s/%s/%s.blend' % (SRC, f, f)); sc = bpy.context.scene; ob = bpy.data.objects[on] if on else None
    for m in list(ob.modifiers) if ob else []: ob.modifiers.remove(m)
    ns = bpy.data.scenes.new('S'); bpy.context.window.scene = ns; ns.render.engine = 'CYCLES'; ns.cycles.device = 'CPU'; ns.cycles.samples = 24; ns.cycles.use_denoising = False; ns.cycles.transparent_max_bounces = 128; ns.cycles.max_bounces = 0; ns.render.film_transparent = True; ns.render.resolution_x = ns.render.resolution_y = PX; ns.render.resolution_percentage = 100; ns.render.image_settings.file_format = 'PNG'; ns.render.image_settings.color_mode = 'RGBA'; ns.render.image_settings.color_depth = '8'; ns.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
    if kind == 'spray': o = spray(ns, f, a, b)
    else: o = bpy.data.objects.new('b', ob.data); o.matrix_world = Matrix.Rotation(math.radians(b), 4, 'X') @ Matrix.Rotation(math.radians(a), 4, 'Z')
    if kind != 'spray': ns.collection.objects.link(o)
    bpy.context.view_layer.update(); n = len(o.data.vertices); co = np.empty(n * 3, np.float32); o.data.vertices.foreach_get('co', co); W = np.array(o.matrix_world); P = co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; x0, x1 = P[:, 0].min(), P[:, 0].max(); z0, z1 = P[:, 2].min(), P[:, 2].max(); s = float(max(x1 - x0, z1 - z0) * 1.03); cx = float((x0 + x1) / 2); z0 = float(z0)
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = s; cd.clip_end = 100; c = bpy.data.objects.new('c', cd); c.location = (cx, -20, z0 + s / 2 - s * .01); c.rotation_euler = (math.pi / 2, 0, 0); ns.collection.objects.link(c); ns.camera = c; ns['aod'] = float(s) * .10
    for mode in ('col', 'nor'):
        mats(o, mode); ns.view_settings.view_transform = 'Standard' if mode == 'col' else 'Raw'; ns.view_settings.look = 'None'; ns.render.filepath = '%s/%s_%s.png' % (OUT, name, mode); bpy.ops.render.render(write_still=True, scene=ns.name)
    print('DONE', name, 'size', round(float(s), 3), 'faces', len(o.data.polygons), 'root', round(float((0 - cx) / s + .5), 3), flush=True)
