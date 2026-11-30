"""Verify the actual exported meshes, metadata, independent slots and rig targets."""
import gzip
import json
import struct
from pathlib import Path

root=Path(__file__).resolve().parents[1]/'beta/art/player-study'
def read_glb(path):
    data=path.read_bytes()
    if data[:2]==b'\x1f\x8b': data=gzip.decompress(data)
    magic,version,length=struct.unpack_from('<4sII',data)
    assert (magic,version,length)==(b'glTF',2,len(data)),path
    size,kind=struct.unpack_from('<II',data,12)
    assert kind==0x4e4f534a,path
    return json.loads(data[20:20+size])
def clean(name):
    return name.replace('.','').replace('_','').replace('-','')
armor=read_glb(root/'guardian-equipment.glb')
rig=read_glb(root/'guardian-rig.glb.gz')
armory=read_glb(root/'guardian-armory.glb')
names=lambda doc:{clean(node.get('name','')) for node in doc['nodes']}
sets='wanderer scholar hunter knight shadow pathfinder bastion emberheart windstep plain'.split()
slots='helmet chest legs boots'.split()
pieces={f'{a}-{b}':[] for a in sets for b in slots}
for node in armor['nodes']:
    extra=node.get('extras',{})
    if 'guardian_equipment' not in extra: continue
    ident=extra['guardian_equipment']
    bone=extra['guardian_bone']
    assert ident in pieces,ident
    assert bone in names(armor) and bone in names(rig),bone
    assert 'mesh' in node or 'children' in node,node
    pieces[ident].append(bone)
for ident,bones in pieces.items():
    assert bones,ident
    if ident.endswith('-legs'):
        assert {'ThighL','ThighR','ShinL','ShinR'}<=set(bones),ident
    if ident.endswith('-boots'):
        assert {'BootL','BootR'}<=set(bones),ident
    if ident.endswith('-helmet'):
        assert set(bones)=={'Head'},ident
    if ident.endswith('-chest'):
        assert {'Chest','Hips','ArmL','ArmR','ForearmL','ForearmR'}<=set(bones),ident
for ident in ['spear','farm-scythe','dark-scythe','great-scythe','greatsword','dagger','staff','bow','nockedArrow','rapier','blade']:
    matches=[node for node in armory['nodes'] if node.get('name')==ident]
    assert len(matches)==1 and matches[0].get('children'),ident
print('Verified all 36 catalog pieces, four unarmored fallbacks, four polearms and five previous armory models.')
