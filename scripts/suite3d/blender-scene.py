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
hinge = empty('hinge', (0, H/2, .0008), (D(g('a1', 58)), 0, 0), op)
ph = sheet('photo', W, H, img_mat('ph', '/tmp/bl3/photog.png', .45, .45), hinge); ph.location = (0, H/2, 0)

# thiệp gập kín phía trước: 2 lớp dưới + bìa
CW, CH = g('cw', .19), g('cw', .19)/2.21
cl = empty('closed', (g('cx', .03), g('cy', -.045), .0013), (D(g('ctx', 0)), 0, D(g('crz', -13))))
sheet('l1', CW, CH + .002, PAPER, cl).location = (0, -.001, 0)
sheet('l2', CW - .001, CH + .004, PAPER, cl).location = (0, -.002, .0005)
cov = sheet('cov', CW, CH - .002, img_mat('cov', '/tmp/bl3/stdg.png'), cl); cov.location = (0, .001, .0011); cov.rotation_euler = (D(-.5), 0, 0)

# ruy băng lụa: đường cong có bề rộng (extrude), quấn ngang bìa + nơ
RIB = col_mat('rib', tuple(float(x) for x in A.get('rc', '.92,.90,.87').split(',')), .22, .6)
RIB.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .6
RIB.node_tree.nodes['Principled BSDF'].inputs['Anisotropic'].default_value = .7
def ribbon(name, pts, width, tilt=0, parent=None):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.extrude = width/2; cu.twist_mode = 'MINIMUM'
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.use_endpoint_u = True; sp.order_u = 4
    for p, c in zip(sp.points, pts): p.co = (*c[:3], 1); p.tilt = c[3] if len(c) > 3 else tilt
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); o.data.materials.append(RIB)
    if parent: o.parent = parent
    return o
rx = g('rx', -.045); z0 = .0013 + .0011 + .0006; hy = CH/2 + .002; RW = g('rw2', .006)
band = ribbon('band', [(rx, -hy - .0005, -.001), (rx, -hy, z0), (rx, -hy*.3, z0+.0002), (rx, hy*.3, z0+.0002), (rx, hy, z0), (rx, hy + .0005, -.001)], RW, 0, cl)
bow = empty('bow', (rx, -.004, z0 + .0006), (0, 0, D(g('bowr', 28))), cl)
def loop(sx, L=g('bl', .024), Hh=g('bh', .006)):
    return [(0, 0, .0005), (sx*L*.35, Hh*.9, .004), (sx*L*.9, Hh*.8, .0035), (sx*L, 0, .002), (sx*L*.85, -Hh*.9, .001), (sx*L*.35, -Hh*.6, .0012), (0, 0, .0005)]
ribbon('loopL', [(*p, D(15)) for p in loop(-1)], RW*.95, 0, bow)
ribbon('loopR', [(*p, D(-15)) for p in loop(1, .022)], RW*.95, 0, bow)
ribbon('tailL', [(0, 0, .0005), (-.004, -.012, .0012), (-.002, -.026, .0004), (-.008, -.038, .0002)], RW*.9, 0, bow)
ribbon('tailR', [(0, 0, .0005), (.004, -.011, .0012), (.009, -.024, .0005), (.007, -.035, .0002)], RW*.9, 0, bow)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.0032, location=(0, 0, .0012)); k = bpy.context.object; k.scale = (1.3, 1, .6); k.data.materials.append(RIB); k.parent = bow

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
