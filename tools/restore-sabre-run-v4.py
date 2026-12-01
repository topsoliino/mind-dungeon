"""Restore the approved V4 run, not a reconstruction. Blender 4.3."""
import bpy, copy, gzip, hashlib, json, os, struct, tempfile, subprocess
from pathlib import Path
ROOT=Path.cwd()
DIR=ROOT/'beta/art/sabre-animation'
REF='b9d39a1573053510e8eaf5fc48323e51bf80801d'
def historical(name, dst):
    with open(dst,'wb') as f:
        subprocess.run(['git','show',REF+':beta/art/sabre-animation/'+name],stdout=f,check=True)
def read_glb(path):
    raw=gzip.decompress(path.read_bytes())
    magic,version,total=struct.unpack_from('<4sII',raw)
    assert magic==b'glTF' and version==2 and total==len(raw)
    n,k=struct.unpack_from('<II',raw,12);assert k==0x4e4f534a
    doc=json.loads(raw[20:20+n])
    size,kind=struct.unpack_from('<II',raw,20+n);assert kind==0x004e4942
    return doc,bytearray(raw[28+n:28+n+size])
def signature(doc,blob,anim):
    def acc(i):
        a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']]
        assert 'sparse' not in a and v.get('buffer',0)==0
        start=v.get('byteOffset',0)
        return ({k:x for k,x in a.items() if k!='bufferView'},{k:x for k,x in v.items() if k not in ('byteOffset','buffer')},bytes(blob[start:start+v['byteLength']]))
    data={}
    for c in anim['channels']:
        target=c['target'];key=(doc['nodes'][target['node']]['name'],target['path'])
        assert key not in data,key
        s=anim['samplers'][c['sampler']]
        data[key]=(s.get('interpolation','LINEAR'),acc(s['input']),acc(s['output']))
    return data
def replace_glb(current,archived):
    doc,blob=read_glb(current);old,oblob=read_glb(archived)
    original={a['name']:signature(doc,blob,a) for a in doc['animations']}
    original_run=next(a for a in old['animations'] if a['name']=='run')
    expected=signature(old,oblob,original_run)
    assert set(original)=={a['name'] for a in old['animations']}
    # Map source animation target nodes by unique names. The same approved
    # armature is used by both revisions; preserve the current geometry.
    nodes={}
    for i,n in enumerate(doc['nodes']):
        if 'name' in n:nodes.setdefault(n['name'],[]).append(i)
    for c in original_run['channels']:
        n=old['nodes'][c['target']['node']]['name']
        assert len(nodes[n])==1,n
        target=doc['nodes'][nodes[n][0]]
        for k in ('translation','rotation','scale','matrix'):
            # Node defaults can differ because idle changed; the animation
            # carries all its authored transforms, so only names/topology
            # are used to map target joints.
            pass
    view_map={};acc_map={}
    def accessor(i):
        if i in acc_map:return acc_map[i]
        a=copy.deepcopy(old['accessors'][i]);assert 'sparse' not in a
        vi=a['bufferView']
        if vi not in view_map:
            v=copy.deepcopy(old['bufferViews'][vi]);assert v.get('buffer',0)==0
            start=v.get('byteOffset',0);data=oblob[start:start+v['byteLength']]
            while len(blob)%4:blob.append(0)
            v['byteOffset']=len(blob);blob.extend(data)
            view_map[vi]=len(doc['bufferViews']);doc['bufferViews'].append(v)
        a['bufferView']=view_map[vi]
        ai=len(doc['accessors']);doc['accessors'].append(a);acc_map[i]=ai
        return ai
    run=copy.deepcopy(original_run)
    for s in run['samplers']:
        s['input']=accessor(s['input']);s['output']=accessor(s['output'])
    for c in run['channels']:
        c['target']['node']=nodes[old['nodes'][c['target']['node']]['name']][0]
    doc['animations']=[run if a['name']=='run' else a for a in doc['animations']]
    assert signature(doc,blob,run)==expected,'V4 run channel data changed'
    for a in doc['animations']:
        if a['name']!='run':assert signature(doc,blob,a)==original[a['name']],a['name']
    doc['buffers'][0]['byteLength']=len(blob)
    while len(blob)%4:blob.append(0)
    j=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
    j+=b' '*((-len(j))%4)
    raw=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(blob))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(blob),0x004e4942)+blob
    current.write_bytes(gzip.compress(raw,compresslevel=6,mtime=0))
    check,bb=read_glb(current)
    for a in check['animations']:
        assert signature(check,bb,a)==(expected if a['name']=='run' else original[a['name']]),a['name']
    print('EXACT GLB: original V4 run and unchanged ten current animations',flush=True)
def action_signature(a):
    return [(f.data_path,f.array_index,[(tuple(k.co),k.interpolation) for k in f.keyframe_points]) for f in a.fcurves]
def main():
    m=json.loads((DIR/'manifest.json').read_text())
    assert m['revision'] in (7,8),m['revision']
    archive=json.loads((DIR/'motion-v4/manifest.json').read_text())
    assert archive['animationRevision']==4 and archive['modelSha256']==m['modelSha256']
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp);oldblend=tmp/'v4.blend';oldglb=tmp/'v4.glb.gz'
        historical('sabre-animated.blend',oldblend);historical('sabre-animated.glb.gz',oldglb)
        assert hashlib.sha256(oldglb.read_bytes()).hexdigest()==archive['sourceSha256']
        bpy.ops.wm.open_mainfile(filepath=str(DIR/'sabre-animated.blend'))
        bpy.context.preferences.filepaths.save_version=0
        rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
        track=next(t for t in rig.animation_data.nla_tracks if t.name=='run')
        old=track.strips[0].action
        other={t.name:action_signature(t.strips[0].action) for t in rig.animation_data.nla_tracks if t.name!='run'}
        track.strips.remove(track.strips[0])
        if rig.animation_data.action==old:rig.animation_data.action=None
        old.use_fake_user=False
        bpy.data.actions.remove(old)
        with bpy.data.libraries.load(str(oldblend),link=False) as (source,dest):
            assert 'run' in source.actions
            dest.actions=['run']
        action=dest.actions[0];assert action and action.name=='run'
        assert tuple(action.frame_range)==(1.,24.),tuple(action.frame_range)
        action.use_fake_user=True
        sig=action_signature(action);assert len(sig)>60
        strip=track.strips.new('run',1,action);strip.name='run';track.mute=True
        assert all(action_signature(t.strips[0].action)==other[t.name] for t in rig.animation_data.nla_tracks if t.name!='run')
        bpy.ops.wm.save_as_mainfile(filepath=str(DIR/'sabre-animated.blend'),compress=True)
        assert action_signature(action)==sig
        replace_glb(DIR/'sabre-animated.glb.gz',oldglb)
    m['clips']=[next(c for c in archive['clips'] if c['id']=='run') if c['id']=='run' else c for c in m['clips']]
    m.update(revision=8,versionLabel='V5.3 – V4-Rennen',changedClips=['run'],runSourceRevision=4,runSourceCommit=REF)
    m.pop('runContinuity',None);m.pop('runVerticalAudit',None)
    (DIR/'manifest.json').write_text(json.dumps(m,indent=2))
    print('EXACT V4 RUN RESTORED: 24 frames, original V4 curves; 10 other actions retained',flush=True)
if __name__=='__main__':main()
