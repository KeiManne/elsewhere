"""Build the plaza, blocks and kerbs from NYC Open Data. See Broadway.md."""
from math import sin, cos, radians
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import sys

import bpy
import shapely as sh
from blosm_import import import_survey

source, addon = (Path(name).resolve() for name in sys.argv[1:3])
sys.path.insert(0, str(addon/'util'))
from transverse_mercator import TransverseMercator

origin = (40.758, -73.9855)
projection = TransverseMercator(lat=origin[0], lon=origin[1])
c, s = cos(radians(28.91)), sin(radians(28.91))
route = sh.LineString([(0, -164), (0, 234)])
extent = sh.box(-146, -315, 160, 385)


def orient(x,y):
    return x*c-y*s, -x*s-y*c


def shapes(code, street=False):
    for f in json.loads((source/(code+'.geojson')).read_text())['features']:
        if not f['geometry']:
            continue
        for ring in f['geometry']['coordinates']:
            vertices = [projection.fromGeographic(y, x)[:2] for x, y in ring[0]]
            if street:
                vertices = [orient(*p) for p in vertices]
            poly = sh.Polygon(vertices)
            if poly.is_valid and poly.area > .03:
                yield f['properties'], poly


def selected():
    for index,(p,poly) in enumerate(shapes('5zhs-2jue'),1):
        x,z = orient(*poly.centroid.coords[0])
        dist = sh.Point(x,z).distance(route)
        if dist > 915:
            continue
        # Ruby steps, plaza concessions, subway and station booths are
        # separate walkable meshes. Keep their space clear of extrusions.
        code = int(p['bin'])
        if code in (1085637,1090950,1090889,1088995):
            continue
        height = float(p['height_roof'] or 0)*.3048
        if height <= 0 and dist<135:
            height = 18.
        if height < max(3, (dist-125)*.147) or poly.area < max(16, dist*.49):
            continue
        yield dict(objectid=str(index), bin=code, footprint_extrusion=round(height,2)), poly.simplify(min(3,.16+max(0,dist-120)*.005))


def encode(points):
    # Decimetres. Preserve setbacks when the street turns diagonally.
    x = z = 0
    deltas = []
    for u,v in points:
        a,b = round(10*u),round(10*v)
        if (a,b)!=(x,z) or not deltas:
            deltas.extend((a-x,b-z))
            x,z = a,b
    return deltas


def blocks(records):
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        corners = [orient(*(obj.matrix_world @ v.co)[:2]) for v in obj.data.vertices if v.co.z < .1]
        yield [records[obj['id']]['bin'],round(10*obj.dimensions.z),*encode(corners)]


def row(poly):
    return encode(list(poly.exterior.coords)[:-1])


def section(name, rows):
    body = '\n'.join(json.dumps(r,separators=(',',':'))+',' for r in sorted(rows))
    return f'export const {name}=[\n'+body+'\n];\n'


def main():
    with TemporaryDirectory() as work:
        records = import_survey(Path(work)/'survey.osm',selected(),projection,addon,*origin)
        towers = list(blocks(records))
        assert len(towers) >= .98*len(records)
    roads = sh.union_all([g for _,g in shapes('i36f-5ih7',True) if g.intersects(extent)],grid_size=.012)
    sidewalks = extent.difference(roads.buffer(.08)).buffer(.08).intersection(extent)
    islands = [row(g.simplify(.12)) for g in sh.get_parts(sidewalks) if g.area>4 and g.length>10]
    plazas = [row(g.simplify(.1)) for p,g in shapes('k5k6-6jex',True) if p['plazaname']=='Times Square Plaza' and g.area>700]
    print(len(towers),'buildings,',len(islands),'kerbs and',len(plazas),'plazas')
    assert len(plazas)==5
    out = Path(__file__).resolve().parents[1]/'roam'/'midtown.js'
    out.write_text('// City of New York, NYC Open Data. See production/Broadway.md.\n'
                   '// Regenerate with production/midtown.py.\n'+section('blocks',towers)+section('pavements',islands)+section('plazas',plazas))


main()
