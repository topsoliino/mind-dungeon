"""Rat motion V2: targeted material and tail revision of the immutable V1 rig.
No re-skinning, no changes to original geometry or non-tail animation curves.
"""
import bpy, math, json, gzip, hashlib, struct, os
from pathlib import Path
from mathutils import Vector, Quaternion
from math import sin, cos, pi
ROOT=Path.cwd()
src=Path(os.environ['RAT_V1_BLEND'])
old=json.loads(Path(os.environ['RAT_V1_MANIFEST']).read_text())
assert old['revision']==1 and old['modelRevision']==3
assert old['modelSha256']==hashlib.sha256((ROOT/'beta/art/rat-rebirth/rat-model.blend').read_bytes()).hexdigest()
out=ROOT/'beta/art/rat-animation';out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(src))
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
parts=[o for o in scene.objects if o.type=='MESH' and 'rig_target' in o]
assert len(rig.data.bones)==69 and len(parts)==old['boundMeshes']
names=['tail.%02d'%i for i in range(12)]
rest={n:rig.data.bones[n].matrix_local.to_quaternion() for n in names+['pelvis']}
direction={n:(rig.data.bones[n].tail_local-rig.data.bones[n].head_local).normalized() for n in names}
length={n:rig.data.bones[n].length for n in names}
def smooth(x):
    x=max(0.,min(1.,x));return x*x*(3-2*x)
def diff(a,b):
    return a.rotation_difference(b)
def angle(a,b):return math.degrees(a.angle(b))
def signature(action):
    # Compare exact non-tail keyframes, including handles and interpolation.
    h=hashlib.sha256()
    for c in action.fcurves:
        if any(c.data_path.startswith('pose.bones["'+n+'"]') for n in names):continue
        h.update(repr((c.data_path,c.array_index,[(tuple(p.co),tuple(p.handle_left),tuple(p.handle_right),p.interpolation) for p in c.keyframe_points])).encode())
    return h.hexdigest()
# Material revision is restricted to the coat and whiskers. Preserve the
# approved palette and eye/nose/tail skin reflectance.
material_audit={}
for m in bpy.data.materials:
    if not m.use_nodes:continue
    hair=m.name.startswith('Coat fibre ')
    substrate=m.name.startswith('Dark weathered charcoal undercoat')
    whisker=m.name.startswith('Muted grey-brown whisker')
    if not (hair or substrate or whisker):continue
    bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Specular IOR Level'].default_value=.10 if hair else .14
    bs.inputs['Coat Weight'].default_value=0.
    bs.inputs['Sheen Weight'].default_value=0.
    if hair or whisker:bs.inputs['Roughness'].default_value=.98 if hair else .94
    if substrate:
        for n in m.node_tree.nodes:
            if n.type=='NORMAL_MAP':n.inputs['Strength'].default_value=.26
    material_audit[m.name]={'specularIORLevel':float(bs.inputs['Specular IOR Level'].default_value),'roughness':float(bs.inputs['Roughness'].default_value),'normalStrength':.26 if substrate else None}
assert sum(n.startswith('Coat fibre ') for n in material_audit)==6
# Pose targets are pelvis-relative; the original bone lengths, rest matrices
# and all surface weights remain intact. Each local quaternion corrects the
# cumulative original curvature, rather than adding a rotation at every joint.
def neutral(kind,u):
    gait=kind in ('walk','run','backward','strafe')
    stride={'walk':.07,'run':.105,'backward':.045,'strafe':.085}.get(kind,0.)
    # Same neutral endpoint for all clips; smooth cyclic envelope has zero
    # derivative at both ends. Distal segments have delayed lateral motion.
    envelope=sin(pi*u)**2
    straight=.87 if kind=='run' else .80 if gait else .76
    straighten=.76+(straight-.76)*envelope
    absolute={};local={};previous='pelvis'
    for i,n in enumerate(names):
        s=i/11
        d=direction[n]
        # Preserve the natural downward base and a small rearward bow.
        # Distal target has no downward component to avoid floor penetration.
        slope=min(0.,d.z)*(.95 if i<3 else .15) if i<4 else .012
        # Horizontal tangent points posterior (+Y in Blender). Soft S-curve,
        # not a rigid rod, with more lateral sway towards the tip.
        lateral=-.09-.12*s+stride*(.35+.65*s)*sin(2*pi*u-s*.95)*envelope
        if kind in ('jump','jump_bite','back_jump'):
            lateral+=.035*sin(2*pi*u-s*.6)*envelope
            slope+=.085*envelope*(.3+.7*s)
        target=Vector((lateral,1.,slope)).normalized()
        amount=straighten*(.52+.48*s) if i<3 else straighten
        desired=d.lerp(target,amount).normalized()
        absolute[n]=diff(d,desired)@rest[n]
        pq=absolute[previous] if previous in absolute else rest[previous]
        relative=rest[previous].inverted()@rest[n]
        local[n]=(pq@relative).inverted()@absolute[n]
        previous=n
    return local
def special_mix(kind,u):
    if kind=='death':return smooth(u/.28)
    if kind=='tail_sweep':return smooth(u/.23)*(1-smooth((u-.76)/.24))
    return 0.
def tail_shape(qs):
    orient=rest['pelvis'];p=Vector((0,0,0));dirs=[]
    previous='pelvis'
    for n in names:
        orient=orient@(rest[previous].inverted()@rest[n])@qs[n]
        d=orient@Vector((0,1,0));dirs.append(d.normalized());p+=d*length[n]
        previous=n
    return {'rearwardRatio':p.y/sum(length.values()),'chordRatio':p.length/sum(length.values()),'maxBendDeg':max(angle(a,b) for a,b in zip(dirs,dirs[1:]))}
def qangle(a,b):return math.degrees(2*math.acos(min(1.,abs(a.normalized().dot(b.normalized())))))
def tail_curves(action,n):
    path=rig.pose.bones[n].path_from_id('rotation_quaternion')
    fs=[action.fcurves.find(path,index=i) for i in range(4)]
    assert all(fs),(action.name,n)
    return fs
neutral_q=neutral('idle',0.)
audits={}
for c in old['clips']:
    kind=c['id'];action=bpy.data.actions[kind];end=c['frames']-1
    before=signature(action)
    curves={n:tail_curves(action,n) for n in names}
    original={n:[Quaternion([f.evaluate(i+1) for f in curves[n]]).normalized() for i in range(end+1)] for n in names}
    samples={n:[] for n in names};shapes=[];old_shapes=[]
    for i in range(end+1):
        u=i/end;q=neutral(kind,u);mix=special_mix(kind,u)
        for n in names:
            oq=original[n][i]
            if q[n].dot(oq)<0:oq=Quaternion(tuple(-v for v in oq))
            q[n]=q[n].slerp(oq,mix).normalized()
            if i and q[n].dot(samples[n][-1])<0:q[n]=Quaternion(tuple(-v for v in q[n]))
            samples[n].append(q[n].copy())
        shapes.append(tail_shape(q))
        old_shapes.append(tail_shape({n:original[n][i] for n in names}))
    for n in names:
        for k,f in enumerate(curves[n]):
            pts=f.keyframe_points
            # Reuse actual existing curves and frame positions.
            assert len(pts)==end+1,(kind,n,len(pts),end+1)
            for i,p in enumerate(pts):
                assert abs(p.co.x-(i+1))<1e-4
                p.co.y=samples[n][i][k];p.interpolation='LINEAR'
            f.update()
    assert signature(action)==before,kind
    start=max(qangle(samples[n][0],neutral_q[n]) for n in names)
    finish=max(qangle(samples[n][-1],neutral_q[n]) for n in names)
    assert start<.1 and (kind=='death' or finish<.1),(kind,start,finish)
    avg=lambda k,rows:sum(r[k] for r in rows)/len(rows)
    mid=round(end*.60)
    if kind not in ('death','tail_sweep'):
        assert avg('rearwardRatio',shapes)>avg('rearwardRatio',old_shapes)+.12,(kind,shapes[0],old_shapes[0])
        assert min(r['chordRatio'] for r in shapes)>.82,(kind,shapes)
    else:
        assert max(qangle(samples[n][mid],original[n][mid]) for n in names)<.1,(kind,mid)
    audit={'nonTailCurvesUnchanged':True,'startNeutralErrorDeg':start,'endNeutralErrorDeg':finish,'rearwardRatioV1':avg('rearwardRatio',old_shapes),'rearwardRatioV2':avg('rearwardRatio',shapes),'minChordRatio':min(r['chordRatio'] for r in shapes),'peakJointBendDeg':max(r['maxBendDeg'] for r in shapes),'specialMidPosePreserved':kind in ('death','tail_sweep')}
    c['tailAudit']=audit;audits[kind]=audit
    print('TAIL REVISION',kind,audit,flush=True)
# Preserve original V1 rig except tail channels/materials.
old['revision']=2;old['versionLabel']='V2 – mattes Fell, freier Schwanz'
old['previousRevision']=1
old['previousBlendSha256']=hashlib.sha256(src.read_bytes()).hexdigest()
old['tail']={'method':'pelvis-relative cumulative rest curvature correction; shared neutral boundaries, smooth special pose envelopes','neutralEndpoint':True,'runtimeCrossfadeSeconds':.18,'deathRetainsFinalPose':True,'tailSweepRetainsMidPose':True,'audits':audits}
old['fur']['materialRevision']=material_audit
scene['review_stage']='Rat motion V2: matte coat and transition-safe tail'
rig.animation_data.action=bpy.data.actions['idle']
for t in rig.animation_data.nla_tracks:t.mute=True
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'rat-animated.blend'),compress=True)
rig.animation_data.action=None
for t in rig.animation_data.nla_tracks:t.mute=False
bpy.ops.object.select_all(action='DESELECT');rig.hide_set(False);rig.select_set(True);bpy.context.view_layer.objects.active=rig
for o in parts:o.select_set(True)
opts=dict(filepath=str(out/'rat-animated.glb'),export_format='GLB',use_selection=True,export_animations=True,export_skins=True,export_extras=True,export_frame_range=False,export_force_sampling=True)
props=bpy.ops.export_scene.gltf.get_rna_type().properties
if 'export_animation_mode' in props:opts['export_animation_mode']='NLA_TRACKS'
elif 'export_nla_strips' in props:opts['export_nla_strips']=True
bpy.ops.export_scene.gltf(**opts)
raw=(out/'rat-animated.glb').read_bytes()
assert raw[:4]==b'glTF';n,k=struct.unpack_from('<II',raw,12);doc=json.loads(raw[20:20+n])
assert set(a['name'] for a in doc['animations'])=={c['id'] for c in old['clips']}
assert max(len(s['joints']) for s in doc['skins'])>=69
packed=gzip.compress(raw,compresslevel=5,mtime=0)
old['glbSha256']=hashlib.sha256(raw).hexdigest();old['compressedBytes']=len(packed);old['chunks']=[]
for f in out.glob('rat-animated.glb.gz*'):f.unlink()
for i,offset in enumerate(range(0,len(packed),80_000_000)):
    name='rat-animated.glb.gz' if len(packed)<=80_000_000 else 'rat-animated.glb.gz.part%02d'%i
    (out/name).write_bytes(packed[offset:offset+80_000_000]);old['chunks'].append(name)
old['blendPublished']=(out/'rat-animated.blend').stat().st_size<95_000_000
(out/'manifest.json').write_text(json.dumps(old,indent=2));(out/'rat-animated.glb').unlink()
print('RAT V2 EXPORTED',len(raw),len(packed),flush=True)
