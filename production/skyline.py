"""Bake the Yarra skyline from the City of Melbourne's 2023 Building Footprints.
See Melbourne.md for credit, projection, bounds and regeneration instructions.
Blender 4.5, Blosm 2.9, Pillow and Shapely are authoring tools only.
"""
from collections import defaultdict
import json
from math import atan2, sin, cos, hypot
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy
import addon_utils
import shapely as sh

lat, lon = -37.819251149670734, 144.9682625320009
bearing = atan2(36.5183, 99.5136)
c, s = cos(bearing), sin(bearing)
out = Path(__file__).resolve().parents[1]/'roam'
source, addon = (Path(name).resolve() for name in sys.argv[1:3])
sys.path.insert(0, str(addon/'util'))
from transverse_mercator import TransverseMercator
projection = TransverseMercator(lat=lat, lon=lon)


def game(x, y):
    return c*x+s*y, s*x-c*y


def centre(p):
    a = p['geo_point_2d']
    return game(*projection.fromGeographic(a['lat'], a['lon'])[:2])


def selected():
    # Survey heights are elevations. Dropping a podium must never leave the
    # upper part of a tower hovering at the height of its original setback.
    seen = set()
    for feature in json.loads(source.read_text())['features']:
        p = feature['properties']
        if p['footprint_type'] != 'Structure':
            continue
        x, z = centre(p)
        dist = min(hypot(x, z-min(64, max(-829, z))), hypot(x-114, z+809))
        height = p['footprint_max_elevation']
        if height < max(6, dist*.092) or p['footprint_extrusion'] < 1.3:
            continue
        # Exclude the temporary works, Town Hall and the kitchen on Celestial Avenue.
        # Flinders Street, St Paul's, the Arts Centre and the hand-built
        # buildings on Federation Square and Southgate have their own meshes.
        if p['structure_id'] in ('804817', '819362', '814434', '816815', '810427', '818838', '900434', '803619') or (
                -109 < x < -10 and 23 < z < 146 or
                -168 < x < -12 and 145 < z < 252 and height < 50 or
                16 < x < 160 and -214 < z < -37 and height < 50):
            continue
        shape = sh.geometry.shape(feature['geometry'])
        ring = max(sh.get_parts(shape), key=lambda g: g.area).exterior
        poly = sh.Polygon([projection.fromGeographic(y,x)[:2] for x,y in ring.coords])
        if poly.area < max(11, dist*.36):
            continue
        poly = poly.simplify(min(4.5, .25+dist*.004))
        key = (*[round(a, 1) for a in poly.bounds], height)
        if key in seen:
            continue
        seen.add(key)
        yield p, poly


def import_survey(path, parts):
    # Local XML transports our council coordinates to Blosm. No online
    # provider, tiles, original OSM data or Blender materials are included.
    nodes, ways, records = [], [], {}
    for p, poly in parts:
        i = p['objectid']
        refs = []
        for x,y in list(poly.exterior.coords)[:-1]:
            a,b = projection.toGeographic(x,y)
            n = len(nodes)+1
            nodes.append(f'<node id="{n}" lat="{a}" lon="{b}"/>')
            refs.append(f'<nd ref="{n}"/>')
        h = p['footprint_extrusion']
        ways.append(f'<way id="{i}"><tag k="building" v="yes"/><tag k="height" v="{h}"/>'+
                    ''.join(refs)+refs[0]+'</way>')
        records[i] = p
    path.write_text('\n'.join(['<osm version="0.6" generator="Elsewhere">',
        f'<bounds minlat="{lat-.04}" minlon="{lon-.05}" maxlat="{lat+.04}" maxlon="{lon+.05}"/>',
        *nodes, *ways, '</osm>']))
    if addon.name != 'blosm':
        (path.parent/'blosm').symlink_to(addon, target_is_directory=True)
        sys.path.insert(0, str(path.parent))
    else:
        sys.path.insert(0, str(addon.parent))
    addon_utils.enable('blosm', default_set=True)
    bpy.context.preferences.addons['blosm'].preferences.dataDir = str(path.parent)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    settings = bpy.context.scene.blosm
    settings.commandLineMode = True
    settings.mode = '3Dsimple'
    settings.osmSource = 'file'
    settings.singleObject = settings.water = settings.forests = settings.vegetation = False
    settings.osmFilepath = str(path)
    assert 'FINISHED' in bpy.ops.blosm.import_data()
    assert abs(bpy.context.scene['lat']-lat)<1e-6 and abs(bpy.context.scene['lon']-lon)<1e-6
    return records


def horizon(rows):
    # Shear into the sun's horizontal basis. In that basis occlusion is
    # a prefix maximum along each scanline, including mutual tower shade.
    from PIL import Image, ImageDraw, ImageFilter
    import numpy as np
    atlas = Image.new('L', (1536,1536))
    path = ImageDraw.Draw(atlas)
    for _,lo,high,*coords in sorted(rows, key=lambda row: row[2]):
        x, z = 0,0
        ring = []
        for a,b in zip(coords[::2],coords[1::2]):
            x+=a/4
            z+=b/4
            ring.append(((x+1440)/1.5,(z+.286*x+1728)/1.5))
        path.polygon(ring, fill=round(high/5))
    heights = np.array(atlas,dtype='float32')
    # Direct light falls .254 m for each metre east of a roof.
    for x in range(1,1536):
        heights[:,x] = np.maximum(heights[:,x-1]-.254*1.5/1.25,heights[:,x])
    direct = Image.fromarray(heights.round().astype('uint8'))
    blue = atlas.filter(ImageFilter.GaussianBlur(9))
    Image.merge('RGB',(direct,blue,atlas)).save(out/'surfaces'/'yarra.webp',lossless=True,method=5)


def export(records):
    groups = defaultdict(list)
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        p = records[obj['id']]
        ring = []
        for v in obj.data.vertices:
            if v.co.z > .1:
                continue
            x, z = game(*(obj.matrix_world @ v.co)[:2])
            a = (round(x*4), round(z*4))
            if not ring or a != ring[-1]:
                ring.append(a)
        if len(set(ring)) < 3:
            continue
        high = p['footprint_max_elevation']
        groups[int(p['structure_id'])].append((high-obj.dimensions.z, high, ring))
    rows = []
    for building, parts in sorted(groups.items()):
        base = min(lo for lo, hi, ring in parts)
        for lo, hi, ring in sorted(parts):
            # Use 25 cm fixed point. Horizontal deltas compress well and
            # keep the distant building data independent of scene units.
            z = x = 0
            row = [building, round(lo*4) if lo>base+.45 else -8, round(hi*4)]
            for a,b in ring:
                row.extend((a-x, b-z))
                x,z = a,b
            rows.append(row)
    print(len(rows), 'volumes in', len(groups), 'buildings')
    assert len(rows) >= .975*len(records)
    horizon(rows)
    data = '\n'.join(json.dumps(r, separators=(',',':'))+',' for r in rows)
    return ('// Simplified City of Melbourne, 2023 Building Footprints (CC BY 4.0).\n'
            '// Regenerate with production/skyline.py. See production/Melbourne.md.\n'
            'export const blocks=[\n'+data+'\n];\n')


with TemporaryDirectory() as work:
    records = import_survey(Path(work)/'survey.osm', selected())
    (out/'yarraBlocks.js').write_text(export(records))
