import bpy, math, sys, json
from mathutils import Vector, Euler
A = dict(a.split('=') for a in sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else {}
g = lambda k, d: float(A.get(k, d))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = int(g('spp', 48)); sc.cycles.use_denoising = True
sc.render.resolution_x = int(g('rw', 380)); sc.render.resolution_y = int(g('rh', 676)); sc.render.resolution_percentage = 100
sc.view_settings.view_transform = A.get('vt','Standard'); sc.view_settings.exposure = g('ex', 0)
D = math.radians

def img_mat(name, path, rough=.55, spec=.35):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); t.interpolation = 'Smart'
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    # vân giấy: bump từ noise mịn
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 900; n.inputs['Detail'].default_value = 6
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .08; bp.inputs['Distance'].default_value = .0002
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m
def col_mat(name, rgb, rough=.6, spec=.3, sheen=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    return m
PAPER = col_mat('paper', (.86, .84, .80), .7)

def sheet(name, w, h, mat, parent=None, th=.00045):
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.name = name
    o.scale = (w, h, 1); bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat); o.data.materials.append(PAPER)
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = th; s.offset = 1; s.material_offset_rim = 1; s.material_offset = 1
    o.modifiers.new('bv', 'BEVEL').width = .00015
    # mặt trên giữ ảnh, mặt dưới + mép là giấy
    if parent: o.parent = parent
    return o
def empty(name, loc=(0,0,0), rot=(0,0,0), parent=None):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = loc; e.rotation_euler = rot
    if parent: e.parent = parent
    return e

# mặt đá
bpy.ops.mesh.primitive_cube_add(size=1); rock = bpy.context.object
rock.scale = (1.2, g('sd', .5), .06); rock.location = (0, g('sd', .5)/2 - .25, -.03); bpy.ops.object.transform_apply(scale=True)
bv = rock.modifiers.new('bv', 'BEVEL'); bv.width = g('rbv', .02); bv.segments = 8
m = bpy.data.materials.new('rock'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
tc = nt.nodes.new('ShaderNodeTexCoord')
n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 18; n1.inputs['Detail'].default_value = 12; n1.inputs['Roughness'].default_value = .65
v1 = nt.nodes.new('ShaderNodeTexVoronoi'); v1.inputs['Scale'].default_value = 60
ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (.008, .008, .009, 1); ramp.color_ramp.elements[1].color = (.07, .065, .06, 1); ramp.color_ramp.elements[0].position = .35; ramp.color_ramp.elements[1].position = .7
nt.links.new(n1.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'ADD'; nt.links.new(n1.outputs['Fac'], mx.inputs[0]); nt.links.new(v1.outputs['Distance'], mx.inputs[1])
bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 1; bp.inputs['Distance'].default_value = .012
n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 260; n2.inputs['Detail'].default_value = 8
mx2 = nt.nodes.new('ShaderNodeMath'); mx2.operation = 'MULTIPLY_ADD'
nt.links.new(n2.outputs['Fac'], mx2.inputs[0]); mx2.inputs[1].default_value = .6; nt.links.new(mx.outputs['Value'], mx2.inputs[2]); nt.links.new(mx2.outputs['Value'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
b.inputs['Roughness'].default_value = .85
rock.data.materials.append(m)

# nền xa: ảnh cưới (cây lá), nhoè bởi độ sâu trường ảnh
bpy.ops.mesh.primitive_plane_add(size=1); bd = bpy.context.object
bd.scale = (2.2, 2.2*g('bgar',.75), 1); bd.rotation_euler = (D(90), 0, 0); bd.location = (0, .9, g('bgz',.55))
mb = bpy.data.materials.new('bd'); mb.use_nodes = True; nt = mb.node_tree; nt.nodes.remove(nt.nodes['Principled BSDF'])
em = nt.nodes.new('ShaderNodeEmission'); t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(A.get('bgimg','/tmp/bl3/bgtop.jpg'))
em.inputs['Strength'].default_value = g('bgs', .55); nt.links.new(t.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs['Emission'], nt.nodes['Material Output'].inputs['Surface'])
bd.data.materials.append(mb)

# thiệp mở: tấm lời mời trên đá, tấm ảnh dựng theo nếp gập
W, H = .20, .20/2.1
op = empty('open', (g('ox', -.01), g('oy', .035), 0), (0, 0, D(g('orz', 3))))
inv = sheet('inv', W, H, img_mat('inv', '/tmp/bl3/invg.png'), op); inv.location = (0, 0, .0003)
hinge = empty('hinge', (0, H/2, .0006), (D(g('a1', 58)), 0, 0), op)
ph = sheet('photo', W, H, img_mat('ph', '/tmp/bl3/photog.png', .45, .45), hinge); ph.location = (0, H/2, 0)
bpy.ops.mesh.primitive_cylinder_add(radius=.0006, depth=W, vertices=24, rotation=(0, D(90), 0)); crease = bpy.context.object
crease.data.materials.append(PAPER); crease.parent = op; crease.location = (0, H/2, .0006)

# thiệp gập kín phía trước: 2 lớp dưới + bìa
CW, CH = g('cw', W), g('cw', W)/2.1
cl = empty('closed', (g('cx', .03), g('cy', -.045), g('cz0', .0013)), (D(g('ctx', 0)), 0, D(g('crz', -13))))
sheet('l1', CW, CH + .002, PAPER, cl).location = (0, -.001, 0)
sheet('l2', CW - .001, CH + .004, PAPER, cl).location = (0, -.002, .0005)
cov = sheet('cov', CW, CH - .002, img_mat('cov', '/tmp/bl3/stdg.png'), cl); cov.location = (0, .001, .0011); cov.rotation_euler = (D(-.5), 0, 0)

# ruy băng lụa: đường cong có bề rộng (extrude), quấn ngang bìa + nơ
RIB = col_mat('rib', tuple(float(x) for x in A.get('rc', '.92,.90,.87').split(',')), .28, .7)
RIB.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = 0
RIB.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = g('rr2', .5)
RIB.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = g('rsp', .35)
RIB.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = g('rsh', .5)
RIB.node_tree.nodes['Principled BSDF'].inputs['Anisotropic'].default_value = g('ran', 0)
def ribbon(name, pts, width, tilt=0, parent=None):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.extrude = width/2; cu.twist_mode = 'MINIMUM'
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.use_endpoint_u = True; sp.order_u = 4
    for p, c in zip(sp.points, pts): p.co = (*c[:3], 1); p.tilt = c[3] if len(c) > 3 else tilt
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); o.data.materials.append(RIB)
    if parent: o.parent = parent
    return o
from mathutils import Vector as V
def crom(pts, n=12):
    P = [V(p) for p in pts]; P = [P[0]] + P + [P[-1]]; out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i-1], P[i], P[i+1], P[i+2]
        for k in range(n):
            t = k / n; t2, t3 = t*t, t*t*t
            out.append(.5*((2*p1) + (-p0+p2)*t + (2*p0-5*p1+4*p2-p3)*t2 + (-p0+3*p1-3*p2+p3)*t3))
    out.append(P[-2]); return out
def strip(name, pts, width, ref=(0,0,1), parent=None, vcut=False, th=.00012):
    c = crom(pts); R = V(ref); verts = []; faces = []
    for i, p in enumerate(c):
        t = (c[min(i+1, len(c)-1)] - c[max(i-1, 0)]).normalized()
        w = t.cross(R)
        if w.length < 1e-6: w = t.cross(V((0,1,0)))
        w = w.normalized() * width / 2
        if vcut and i == len(c) - 1: verts += [p + w + t*width*.5, p, p - w + t*width*.5]
        else: verts += [p + w, p, p - w]
    for i in range(len(c) - 1):
        a0 = 3*i; b0 = 3*(i+1)
        faces += [(a0, b0, b0+1, a0+1), (a0+1, b0+1, b0+2, a0+2)]
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.data.materials.append(RIB)
    so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = th; so.use_even_offset = True
    for f in o.data.polygons: f.use_smooth = False  # mặt lụa phẳng: không làm mượt (2 mép mỏng sẽ làm dải trông như ống)
    if parent: o.parent = parent
    return o
rx = g('rx', -.045); z0 = .00168; hy = CH/2 + .0012; RW = g('rw2', .006)
# dải quấn sát mặt bìa, gập gọn qua 2 mép rồi luồn xuống dưới thiệp
strip('band', [(rx, -hy + .006, -.00025), (rx, -hy - .0002, -.0001), (rx, -hy - .0004, z0*.5), (rx, -hy - .0002, z0), (rx, -hy*.5, z0), (rx, hy*.5, z0), (rx, hy + .0002, z0), (rx, hy + .0004, z0*.5), (rx, hy + .0002, -.0001), (rx, hy - .006, -.00025)], RW, (0,0,1), cl)
bow = empty('bow', (rx, g('bwy', -.003), z0 + .0002), (0, 0, D(g('bowr', 24))), cl)
L, Hh = g('bl', .026), g('bh', .007)
def loop(sx, L, Hh, dy):  # quai nơ: từ nút đi ra, phồng lên, vòng về; mặt lụa nằm ngang
    return [(0, 0, .0006), (sx*L*.35, dy*.4, Hh*.85), (sx*L*.85, dy, Hh*.7), (sx*L*1.0, dy*.8, Hh*.25), (sx*L*.8, dy*.5, .0006), (sx*L*.35, dy*.15, .0008), (0, 0, .0006)]
strip('loopL', loop(-1, L, Hh, .004), RW, (0,0,1), bow)
strip('loopR', loop(1, L*.92, Hh*.9, -.003), RW, (0,0,1), bow)
strip('tailL', [(0, 0, .0008), (-.004, -.008, .0005), (-.006, -.02, .0003), (-.004, -.032, .0002), (-.009, -.042, .0002)], RW*.95, (0,0,1), bow, True)
strip('tailR', [(0, 0, .0008), (.004, -.007, .0005), (.008, -.018, .0003), (.006, -.029, .0002), (.011, -.038, .0002)], RW*.95, (0,0,1), bow, True)
# nút thắt: 1 đoạn lụa ngắn quấn quanh gốc 2 quai
strip('knot', [(-.0012, -.003, .0005), (-.0014, 0, .0032), (0, .003, .0006)], RW*.75, (1,0,0), bow)
strip('knot2', [(.0012, -.003, .0005), (.0014, 0, .0032), (0, .003, .0006)], RW*.75, (1,0,0), bow)

# nghiêng cả mặt đặt + thiệp như tựa trên đá dốc
root = empty('root', (0, 0, 0), (D(g('slope', 0)), 0, 0))
for o in [x for x in [globals().get('rock'), globals().get('fl'), globals().get('pl'), op, cl] if x]: o.parent = root
# ánh sáng: cửa sổ lớn mềm phía trên trái + đèn phụ ấm
bpy.ops.object.light_add(type='AREA', location=(g('lx', -.35), g('ly', -.05), g('lz', .55))); L = bpy.context.object
L.data.size = g('ls', .45); L.data.energy = g('le', 55); L.data.color = (1, .97, .92)
L.rotation_euler = (Vector((0, .02, 0)) - L.location).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.object.light_add(type='AREA', location=(.4, -.3, .25)); F = bpy.context.object; F.data.size = .6; F.data.energy = g('fe', 8)
F.rotation_euler = (Vector((0, 0, 0)) - F.location).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (.06, .07, .05, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = g('ws', .6)

# máy ảnh: chụp gần, nghiêng xuống, nhoè xa gần
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (g('camx', .02), g('camy', -.29), g('camz', .27)); tgt = Vector((g('tx', 0), g('ty', .02), 0))
cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.rotation_euler.rotate_axis('Z', D(g('roll', 0)))
cd.lens = g('lens', 40); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = g('sw', 20.24); cd.dof.use_dof = True; cd.dof.aperture_fstop = g('f', 2.8)
cd.dof.focus_distance = (Vector((g('fx', 0), g('fy', 0), 0)) - cam.location).length
sc.render.filepath = A.get('out', '/tmp/bl3/r.png'); sc.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)
from bpy_extras.object_utils import world_to_camera_view
bpy.context.view_layer.update()
pts = [world_to_camera_view(sc, cam, ph.matrix_world @ Vector((x, y, 0))) for x in (-W/2, W/2) for y in (-H/2, H/2)]
xs = [p.x*100 for p in pts]; ys = [(1-p.y)*100 for p in pts]
json.dump({'l': round(min(xs),2), 't': round(min(ys),2), 'w': round(max(xs)-min(xs),2), 'h': round(max(ys)-min(ys),2)}, open(sc.render.filepath + '.json', 'w'))
