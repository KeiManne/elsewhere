"""Rebuild the shared Afterglow prop with Blender 4.5 and Cycles.
Run with a Python environment containing bpy, or blender -b -t 4 -P cooler.py.
Blender is an authoring dependency only. The body, hinged lid and bail share one vertex buffer.
"""
import base64, json, struct
from pathlib import Path
import bpy
from math import pi

output = Path(__file__).resolve().parents[1] / "roam" / "coolerMesh.json"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.render.threads_mode = 'FIXED'
scene.render.threads = 4
scene.world = bpy.data.worlds.new('Port Nami')
scene.world.color = (.95, .95, .95)
paints = {}
def part(x, y, z, w, h, d, colour, radius=0, cyl=False, slant=0, group=0):
    loc = x, -z, y
    if cyl:
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=w/2, depth=h, location=loc)
    else:
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.dimensions = w, d, h
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if cyl:
        obj.rotation_euler.y = pi/2
    if slant:
        obj.rotation_euler.x = slant
    key = colour, group
    if key not in paints:
        paint = paints[key] = bpy.data.materials.new(f'{colour}-{group}')
        paint.diffuse_color = tuple((c/255)**2.2 for c in bytes.fromhex(colour))+(1,)
    obj.data.materials.append(paints[key])
    if radius:
        bevel = obj.modifiers.new('Rolled edge', 'BEVEL')
        bevel.width = radius
        bevel.segments = 3 if radius > .01 else 1
        bevel.harden_normals = True
        bpy.ops.object.modifier_apply(modifier=bevel.name)

pink, trim, cream, dark, foil = 'ed2667','a0113b','fff0d4','442538','c3c6c7'
# Moulded basin and foam insert. The smaller box is packed below the lip.
part(0,.106,0,.449,.17,.344,pink,.024)
for side in [-1,1]:
    part(0,.234,side*.154,.448,.16,.036,pink,.014)
    part(side*.207,.234,0,.034,.16,.311,pink,.012)
    part(0,.299,side*.16,.456,.034,.039,'ff6193',.006)
    part(side*.21,.299,0,.036,.034,.308,'ff6193',.006)
    part(0,.314,side*.164,.443,.009,.021,dark,.003)
    part(side*.21,.314,0,.02,.009,.312,dark,.003)
part(0,.185,0,.393,.042,.291,cream,.006)
part(0,.24,0,.322,.067,.227,trim,.008)
part(0,.27,0,.328,.028,.234,cream,.009)
part(0,.29,0,.227,.016,.106,'e0573a',.004)
for side in [-1,1]:
    part(side*.134,.28,0,.024,.012,.229,'327079',.003)
part(0,.05,0,.441,.064,.342,trim,.021)
part(0,.353,0,.478,.075,.38,cream,.025,group=1)
part(0,.39,0,.413,.014,.317,'f7d5b6',.007,group=1)
part(0,.514,0,.469,.044,.048,cream,.018,group=2)
part(0,.515,0,.241,.055,.055,trim,.018,group=2)
for s in [-1,1]:
    part(s*.232,.37,0,.03,.3,.044,cream,.014,group=2)
    part(s*.244,.248,0,.061,.019,.061,dark,.003,True)
    part(s*.255,.248,0,.041,.011,.041,foil,.003,True)
    for j in range(4):
        part(0,.102+j*.026,s*.173,.389,.009,.008,'ff4e84',.003)
    part(0,.193,s*.182,.173,.066,.014,'ffdc89',.006)
    # The two sides of the box carry the same stamped sunset.
    part(0,.2,s*.191,.061,.022,.006,'ed573f',.002)
    part(0,.184,s*.191,.127,.005,.006,trim)
    for k in [-1,1]:
        part(k*.143,.313,s*.185,.04,.051,.022,foil,.005)
        part(k*.143,.303,s*.20,.029,.035,.009,dark,.004)
        part(k*.143,.296,s*.205,.04,.011,.008,foil,.002)
        part(k*.168,.015,s*.121,.062,.019,.055,dark,.004)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.join()
obj = bpy.context.object
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
mesh = obj.data
ao = mesh.color_attributes.new(name='Cavity',type='FLOAT_COLOR',domain='CORNER')
mesh.color_attributes.active_color = ao
scene.render.bake.target='VERTEX_COLORS'
bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
mesh.calc_loop_triangles()
vertices, indices, ids = bytearray(), [bytearray() for _ in range(3)], {}
for tri in mesh.loop_triangles:
    colour, group = obj.material_slots[tri.material_index].material.name.split('-')
    rgb = bytes.fromhex(colour)
    for i in tri.loops:
        coord = mesh.vertices[mesh.loops[i].vertex_index].co
        normal = mesh.corner_normals[i].vector
        value = (0.23+.77*min(1,ao.data[i].color[0]))**.4545
        record = struct.pack('<3h3b3B',*(round(t*10000) for t in (coord.x,coord.z,-coord.y)),
                             *(round(t*127) for t in (normal.x,normal.z,-normal.y)),
                             *(round(t*value) for t in rgb))
        if record not in ids:
            ids[record] = len(ids)
            vertices.extend(record)
        indices[int(group)].extend(struct.pack('<H',ids[record]))
print('Afterglow',len(ids),'vertices,',sum(map(len, indices))//6,'triangles, AO', min(d.color[0] for d in ao.data),max(d.color[0] for d in ao.data))
output.write_text(json.dumps([base64.b64encode(a).decode() for a in (vertices,*indices)])+'\n')
