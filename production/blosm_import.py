"""Build individual Blender volumes from local survey polygons via Blosm."""
import sys
import bpy
import addon_utils


def import_survey(path, parts, projection, addon, lat, lon):
    # Local XML transports survey coordinates to Blosm. No online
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
