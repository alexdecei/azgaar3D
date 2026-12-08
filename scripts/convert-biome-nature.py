"""Blender 3.6+, --background --python scripts/convert-biome-nature.py.
Convert the selected official CC0 .blend assets to compact, one-material GLBs.
Flat source material colors become linear vertex colors; no textures are invented.
"""
import bpy, json
from pathlib import Path
from mathutils import Vector

root = Path.cwd()
cache = root / '.tmp/biomes'
selection = json.loads((root / 'scripts/biome-selection.json').read_text(encoding='utf-8'))
dest = root / 'public/assets/quaternius'
dest.mkdir(parents=True, exist_ok=True)
report = []
for item in selection:
    bpy.ops.wm.open_mainfile(filepath=str(cache / 'nature/Blends' / (item['name'] + '.blend')))
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    if not meshes: raise ValueError('No mesh: ' + item['name'])
    corners = [o.matrix_world @ Vector(v) for o in meshes for v in o.bound_box]
    low = Vector(tuple(min(p[i] for p in corners) for i in range(3)))
    high = Vector(tuple(max(p[i] for p in corners) for i in range(3)))
    height = high.z - low.z
    if height < 1e-6: raise ValueError('No height: ' + item['name'])
    pivot = Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z))
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)
    for o in meshes:
        world = o.matrix_world.copy()
        o.parent = None
        for v in o.data.vertices: v.co = (world @ v.co - pivot) / height
        o.matrix_world.identity()
        col = o.data.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER')
        for poly in o.data.polygons:
            mat = o.data.materials[poly.material_index] if poly.material_index < len(o.data.materials) else None
            rgba = tuple(mat.diffuse_color) if mat else (.5, .5, .5, 1)
            if mat and mat.use_nodes:
                bsdf = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
                if bsdf: rgba = tuple(bsdf.inputs['Base Color'].default_value)
            if item.get('tint'):
                c = item['tint'].lstrip('#')
                srgb = [int(c[i:i+2],16)/255 for i in (0,2,4)]
                rgba = tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in srgb) + (1,)
            for li in poly.loop_indices: col.data[li].color = rgba
        o.data.materials.clear()
        for p in o.data.polygons: p.material_index = 0
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = item['id']
    mat = bpy.data.materials.new('SourceVertexColors')
    mat.use_nodes = True
    mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (1,1,1,1)
    mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .8
    obj.data.materials.append(mat)
    obj.data.calc_loop_triangles()
    target_triangles = item.get('triangleBudget', 700 if item['category'] in ['conifer','broadleaf'] else 250)
    if len(obj.data.loop_triangles) > target_triangles:
        mod = obj.modifiers.new('WebBudget', 'DECIMATE')
        mod.ratio = target_triangles / len(obj.data.loop_triangles)
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
        obj.data.calc_loop_triangles()
    bpy.ops.export_scene.gltf(filepath=str(dest / (item['id'] + '.glb')), export_format='GLB', use_selection=True,
        export_colors=True, export_normals=True, export_cameras=False, export_lights=False, export_yup=True)
    report.append(dict(id=item['id'], triangles=len(obj.data.loop_triangles), originalHeight=height))
    print('CONVERTED', item['id'], len(obj.data.loop_triangles), flush=True)
(cache / 'nature-measurements.json').write_text(json.dumps(report, indent=2), encoding='utf-8')

# The optional MegaKit contribution is limited to its two tree silhouettes.
# Keep leaf cards and alpha intact; simplify only the detailed bark meshes.
for asset_id, source in [('crimson-tree','CommonTree_1'),('crimson-tree-b','TwistedTree_1')]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(cache / 'megakit/glTF' / (source+'.gltf')))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    corners=[o.matrix_world @ Vector(v) for o in meshes for v in o.bound_box]
    low=Vector(tuple(min(p[i] for p in corners) for i in range(3)))
    high=Vector(tuple(max(p[i] for p in corners) for i in range(3)))
    pivot=Vector(((low.x+high.x)/2,(low.y+high.y)/2,low.z)); h=high.z-low.z
    for o in meshes:
        world=o.matrix_world.copy();o.parent=None
        for v in o.data.vertices:v.co=(world@v.co-pivot)/h
        o.matrix_world.identity()
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
    bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=meshes[0]
    bpy.ops.object.join()
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.separate(type='MATERIAL');bpy.ops.object.mode_set(mode='OBJECT')
    count=0
    for o in [o for o in bpy.context.scene.objects if o.type=='MESH']:
        bpy.context.view_layer.objects.active=o
        o.data.calc_loop_triangles()
        if any('Bark' in m.name for m in o.data.materials if m) and len(o.data.loop_triangles)>400:
            mod=o.modifiers.new('WebBark','DECIMATE');mod.ratio=400/len(o.data.loop_triangles)
            bpy.ops.object.modifier_apply(modifier=mod.name);o.data.calc_loop_triangles()
        count+=len(o.data.loop_triangles)
    bpy.ops.object.select_all(action='SELECT')
    for image in bpy.data.images:
        if image.size[0]>256 or image.size[1]>256: image.scale(256,256)
    bpy.ops.export_scene.gltf(filepath=str(dest/(asset_id+'.glb')),export_format='GLB',use_selection=True,export_yup=True)
    print('CONVERTED MEGAKIT',asset_id,count,flush=True)
