"""blender -b --factory-startup --python-exit-code 1 -P scripts/build-bodyparts-arm.py -- STL_DIR OUTPUT_DIR"""
import bpy
import sys
import json
import hashlib
import struct
from pathlib import Path

source, out = map(Path, sys.argv[-2:])
out.mkdir(parents=True, exist_ok=True)
parts = [
    (23130, 'bone', 'Kość ramienna', 'Humerus'),
    (23464, 'bone', 'Kość promieniowa', 'Radius'),
    (23467, 'bone', 'Kość łokciowa', 'Ulna'),
    (13395, 'bone', 'Łopatka', 'Scapula'),
    (13322, 'bone', 'Obojczyk', 'Clavicula'),
    (37668, 'muscle', 'Mięsień ramienny', 'Musculus brachialis'),
    (38486, 'muscle', 'Mięsień ramienno-promieniowy', 'Musculus brachioradialis'),
    (37686, 'muscle', 'Mięsień dwugłowy ramienia – głowa długa', 'Musculus biceps brachii, caput longum'),
    (37684, 'muscle', 'Mięsień dwugłowy ramienia – głowa krótka', 'Musculus biceps brachii, caput breve'),
    (37697, 'muscle', 'Mięsień trójgłowy ramienia – głowa boczna', 'Musculus triceps brachii, caput laterale'),
    (37699, 'muscle', 'Mięsień trójgłowy ramienia – głowa długa', 'Musculus triceps brachii, caput longum'),
    (37695, 'muscle', 'Mięsień trójgłowy ramienia – głowa przyśrodkowa', 'Musculus triceps brachii, caput mediale'),
    (34680, 'muscle', 'Mięsień naramienny – część obojczykowa', 'Musculus deltoideus, pars clavicularis'),
    (34682, 'muscle', 'Mięsień naramienny – część barkowa', 'Musculus deltoideus, pars acromialis'),
    (34684, 'muscle', 'Mięsień naramienny – część grzebieniowa', 'Musculus deltoideus, pars spinalis'),
    (32544, 'muscle', 'Mięsień nadgrzebieniowy', 'Musculus supraspinatus'),
    (32547, 'muscle', 'Mięsień podgrzebieniowy', 'Musculus infraspinatus'),
    (32553, 'muscle', 'Mięsień obły mniejszy', 'Musculus teres minor'),
    (32551, 'muscle', 'Mięsień obły większy', 'Musculus teres major'),
    (13414, 'muscle', 'Mięsień podłopatkowy', 'Musculus subscapularis'),
    (37665, 'muscle', 'Mięsień kruczo-ramienny', 'Musculus coracobrachialis'),
    (3953, 'artery', 'Tętnica podobojczykowa', 'Arteria subclavia'),
    (4755, 'vein', 'Żyła podobojczykowa', 'Vena subclavia'),
]
labels = {'bone':'Kości', 'muscle':'Mięśnie', 'artery':'Tętnice', 'vein':'Żyły', 'nervous':'Nerwy'}
pos, normals, indices = bytearray(), bytearray(), bytearray()
concepts, elements, groups = [], [], {}

def concept(key, name, **kwargs):
    concepts.append(dict(id=key, name=name, **({'el':[], 'pp':[], 'pc':[], 'ip':[], 'ic':[]} | kwargs)))
    return len(concepts)-1

root = concept('arm-r', 'Prawa kończyna górna – wybrane struktury')
bpy.ops.wm.read_factory_settings(use_empty=True)
for i, (fid, layer, name, latin) in enumerate(parts):
    key = f'FMA{fid}'
    path = source / (key+'.stl')
    bpy.ops.wm.stl_import(filepath=str(path), forward_axis='Y', up_axis='Z')
    obj = bpy.context.object
    modifier = obj.modifiers.new('Mobile', 'DECIMATE')
    modifier.ratio = min(1, 2000 / len(obj.data.polygons))
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    mesh = obj.data
    offset = len(pos)//12
    coords = []
    for v in mesh.vertices:
        x,y,z = v.co
        coords.append((x/1000,z/1000,-y/1000))
        pos.extend(struct.pack('<3f', *coords[-1]))
        x,y,z = v.normal
        normals.extend(struct.pack('<3h', *(round(32767*n) for n in (x,z,-y))))
    start = len(indices)//4
    for tri in mesh.loop_triangles:
        indices.extend(struct.pack('<3I', *(offset+j for j in tri.vertices)))
    if layer not in groups:
        groups[layer] = concept('group-'+layer, labels[layer], pp=[root])
        concepts[root]['pc'].append(groups[layer])
    g = groups[layer]
    c = concept(key,name,la=latin,el=[i],pp=[g],ip=[g])
    concepts[g]['pc'].append(c)
    concepts[g]['ic'].append(c)
    concepts[g]['el'].append(i)
    concepts[root]['el'].append(i)
    box = [fn(a) for fn in (min,max) for a in zip(*coords)]
    elements.append(dict(k=key,c=c,t=layer,o=start,n=len(indices)//4-start,b=box,
                         sourceSHA256=hashlib.sha256(path.read_bytes()).hexdigest()))
    bpy.data.objects.remove(obj,do_unlink=True)

if len(normals)%4:
    normals.extend(b'\0\0')
binary = pos + normals + indices
index = dict(searchAliases=True,format='open-anatomy-atlas/1', name='BodyParts3D · Prawa kończyna górna', version='3.0',
    attribution='BodyParts3D, © The Database Center for Life Science · CC BY-SA 2.1 JP · adapted',
    license='CC BY-SA 2.1 JP', licenseUrl='https://creativecommons.org/licenses/by-sa/2.1/jp/',
    sourceUrl='https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/tree/2c83c698788cff57f6317bddcf712e7acfbea7d8/assets/BodyParts3D_data/stl',
    bbox=[fn(e['b'][axis+off] for e in elements) for fn,off in [(min,0),(max,3)] for axis in range(3)],
    counts=dict(elements=len(elements),concepts=len(concepts),triangles=len(indices)//12,vertices=len(pos)//12),
    buffers=dict(positions=[0,len(pos)],normals=[len(pos),len(normals)],indices=[len(pos)+len(normals),len(indices)]),
    elements=elements,concepts=concepts,roots=dict(partof=[root],isa=list(groups.values())),
    sha256=hashlib.sha256(binary).hexdigest())
(out/'meshes.bin').write_bytes(binary)
(out/'index.json').write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(index['counts'],index['bbox'],len(binary))
