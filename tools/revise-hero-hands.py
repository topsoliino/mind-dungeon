"""Hero V2: repair distal arm deformation on immutable V1 anatomy.
Keep all non-arm vertices, topology, UVs, garments and materials exactly.
Source hand shape is restored via a single rigid transform per hand, with
a smooth forearm transition. No rigging or animation.
"""
import bpy, math, json, hashlib, gzip, shutil
from pathlib import Path
from mathutils import Vector, Matrix
import numpy as np
ROOT=Path.cwd()
V1=ROOT/'beta/art/hero-rebirth'
V2=ROOT/'beta/art/hero-rebirth-v2'
V2.mkdir(parents=True,exist_ok=True)
old=json.loads((V1/'manifest.json').read_text())
assert old['revision']==1 and old['glbSha256']=='ccd1bad8d90290402cadde092793f94198df35dd87013e18b631704c69125a71'
assert hashlib.sha256((V1/'hero-model.glb').read_bytes()).hexdigest()==old['glbSha256']
# Reuse the exact original, pinned source morph recipe, before posing.
recipe=(ROOT/'tools/build-hero-rebirth.py').read_text()
assert hashlib.sha1(('blob '+str(len(recipe.encode()))+'\0').encode()+recipe.encode()).hexdigest()=='c20a8da39ffff679ee62aeea47c8b79ae0d8edf9'
prefix=recipe.split('# Rotate the arm chain toward')[0]
exec(compile(prefix,'hero-source-morphs','exec'),globals())
assert sources==old['sourceSha256']
rest_v=v.copy()
# Reconstruct V1's final coordinates for a strict correspondence test.
pose_part=recipe[recipe.index('# Rotate the arm chain toward'):recipe.index('# The base contains')]
exec(compile(pose_part,'hero-v1-pose','exec'),globals())
v1=v.copy()
bpy.ops.wm.open_mainfile(filepath=str(V1/'hero-model.blend'))
scene=bpy.context.scene
body=bpy.data.objects['Continuous HM08 hero anatomy']
assert len(body.data.vertices)==len(body_ids)==old['bodyVertices']
actual=np.array([tuple(p.co) for p in body.data.vertices])
assert np.max(np.abs(actual-v1[body_ids]))<2e-6,'Source vertex correspondence failed'
def mesh_signature(o):
    h=hashlib.sha256()
    for p in o.data.vertices:h.update(np.asarray(p.co,dtype='<f4').tobytes())
    for p in o.data.polygons:h.update(np.asarray(p.vertices,dtype='<i4').tobytes())
    for u in o.data.uv_layers:
        for p in u.data:h.update(np.asarray(p.uv,dtype='<f4').tobytes())
    h.update(str([m.name for m in o.data.materials]).encode())
    return h.hexdigest()
other={o.name:mesh_signature(o) for o in scene.objects if o.type=='MESH' and o!=body}
topology=[tuple(p.vertices) for p in body.data.polygons]
uvsig=hashlib.sha256(b''.join(np.asarray(p.uv,dtype='<f4').tobytes() for u in body.data.uv_layers for p in u.data)).hexdigest()
fixed=actual.copy()
landmarks=dict(old['jointLandmarks'])
audits={}
def original(g):return Vector(rest_v[ids(g)].mean(axis=0))
def basis(axis,thumb):
    a=axis.normalized();b=(thumb-a*thumb.dot(a)).normalized();c=a.cross(b).normalized()
    return Matrix((a,b,c)).transposed()
for side,sign in [('l',1),('r',-1)]:
    tag='joint-'+side+'-'
    elbow=original(tag+'elbow');wrist=original(tag+'hand')
    lower=wrist-elbow
    wrist_target=Vector(old['jointLandmarks'][tag+'hand'])
    elbow_target=Vector(old['jointLandmarks'][tag+'elbow'])
    arm_axis=(wrist_target-elbow_target).normalized()
    forearm_rotation=lower.normalized().rotation_difference(arm_axis)
    knuckles=[original(tag+'finger-'+str(i)+'-1') for i in range(2,6)]
    palm=sum(knuckles,Vector((0,0,0)))/4-wrist
    thumb=knuckles[0]-knuckles[-1]
    # Thumb faces forward, fingers point down the forearm; rigidly preserve
    # palm width, digit lengths, nail geometry and the native relaxed curl.
    palm_axis=(arm_axis+Vector((-sign*.09,-.035,0))).normalized()
    hand_rotation=(basis(palm_axis,Vector((0,-1,0)))@basis(palm,thumb).transposed()).to_quaternion()
    def repair(p,baseline):
        t=(p-elbow).dot(lower)/lower.length_squared
        if p.x*sign<.28 or p.z<.85 or p.z>1.45 or t<=.22:return baseline,False,False
        blend=smooth(.22,.68,t)
        # Forearm twist occurs proximal to wrist; every finger and palm
        # vertex is beyond .92 and receives the SAME rigid hand transform.
        twist=smooth(.48,.92,t)
        q=forearm_rotation.slerp(hand_rotation,twist)
        target=wrist_target+q@(p-wrist)
        return baseline.lerp(target,blend),True,t>=.92
    changed=[];rigid=[]
    for j,i in enumerate(body_ids):
        p=Vector(rest_v[i]);q,affected,full=repair(p,Vector(actual[j]))
        if affected:
            fixed[j]=q;changed.append(j)
            if full:rigid.append(j)
    assert len(changed)>400 and len(rigid)>300,(side,len(changed),len(rigid))
    rigid_set=set(rigid)
    errors=[]
    for edge in body.data.edges:
        a,b=edge.vertices
        if a in rigid_set and b in rigid_set:
            l0=np.linalg.norm(rest_v[body_ids[a]]-rest_v[body_ids[b]])
            l1=np.linalg.norm(fixed[a]-fixed[b])
            if l0>1e-6:errors.append(abs(l1/l0-1))
    assert len(errors)>400 and max(errors)<.0002,(side,max(errors))
    finger_lengths={}
    for g in groups:
        if not (g.startswith(tag+'finger-') or g.startswith(tag+'hand')):continue
        point=original(g);q,affected,full=repair(point,Vector(old['jointLandmarks'][g]))
        assert full,(g,point)
        landmarks[g]=list(q)
    for digit in range(1,6):
        names=[tag+'finger-'+str(digit)+'-'+str(i) for i in range(1,5)]
        orig=[original(g) for g in names];new=[Vector(landmarks[g]) for g in names]
        a=[(b-a).length for a,b in zip(orig,orig[1:])]
        b=[(b-a).length for a,b in zip(new,new[1:])]
        assert max(abs(x-y) for x,y in zip(a,b))<1e-6
        finger_lengths[str(digit)]={'sourceM':a,'correctedM':b}
    audits[side]={'modifiedVertices':len(changed),'rigidHandVertices':len(rigid),'maxRigidEdgeRelativeError':max(errors),'digitSegments':finger_lengths,'wrist':list(wrist_target),'palmCenter':list(wrist_target+hand_rotation@palm),'handTransform':'single rigid transform; smooth forearm twist'}
changed_count=int(np.sum(np.linalg.norm(fixed-actual,axis=1)>1e-7))
assert 0<changed_count<len(body_ids)*.4
for p,co in zip(body.data.vertices,fixed):p.co=co
body.data.update()
assert [tuple(p.vertices) for p in body.data.polygons]==topology
assert hashlib.sha256(b''.join(np.asarray(p.uv,dtype='<f4').tobytes() for u in body.data.uv_layers for p in u.data)).hexdigest()==uvsig
assert other=={o.name:mesh_signature(o) for o in scene.objects if o.type=='MESH' and o!=body}
# Reject gross stretch in the transition, relative to the original source.
max_stretch=0
for edge in body.data.edges:
    a,b=edge.vertices
    if np.linalg.norm(fixed[a]-actual[a])+np.linalg.norm(fixed[b]-actual[b])<1e-7:continue
    before=np.linalg.norm(rest_v[body_ids[a]]-rest_v[body_ids[b]])
    after=np.linalg.norm(fixed[a]-fixed[b])
    if before>1e-5:max_stretch=max(max_stretch,after/before)
assert max_stretch<3.0,max_stretch
# Keep the same studio and camera for exact full-body A/B. Reuse unchanged
# head/cloth renders; generate true close-ups of both hands.
cam=scene.camera
def render(name,loc,focus,ortho,w=850,h=1000):
    cam.location=loc;cam.rotation_euler=(Vector(focus)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=ortho
    scene.render.resolution_x=w;scene.render.resolution_y=h
    scene.render.filepath=str(V2/(name+'.png'));bpy.ops.render.render(write_still=True)
    print('RENDERED',name,flush=True)
for name,loc,focus,ortho in [('front-study',(0,-5,.93),(0,0,.91),2.13),('side-study',(5,0,.93),(0,0,.91),2.13),('back-study',(0,5,.93),(0,0,.91),2.13),('iso-study',(3,-4,3.1),(0,0,.92),2.35)]:render(name,loc,focus,ortho)
for side,sign in [('l',1),('r',-1)]:
    focus=Vector(audits[side]['palmCenter'])+Vector((0,0,-.045))
    render('hand-'+side+'-study',focus+Vector((sign*1.1,-1.7,.3)),focus,.31,900,900)
    render('hand-'+side+'-palm-study',focus+Vector((-sign*1.1,-.8,.12)),focus,.31,900,900)
for name in ['head-study.png','cloth-study.png','SOURCE-LICENSE.md']:shutil.copy2(V1/name,V2/name)
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
    if o.type=='MESH' and 'review_layer' in o:o.select_set(True)
bpy.context.view_layer.objects.active=body
scene['review_stage']='Hero V2 | hands repaired, original V1 body and clothing retained'
bpy.ops.wm.save_as_mainfile(filepath=str(V2/'hero-model.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(V2/'hero-model.glb'),export_format='GLB',use_selection=True,export_animations=False,export_extras=True,export_apply=True)
raw=(V2/'hero-model.glb').read_bytes()
(V2/'hero-model.glb.gz').write_bytes(gzip.compress(raw,compresslevel=5,mtime=0))
old.update(revision=2,previousRevision=1,previousGlbSha256=old['glbSha256'],glbSha256=hashlib.sha256(raw).hexdigest(),jointLandmarks=landmarks,handAudit=audits,changedBodyVertices=changed_count,maxTransitionEdgeStretch=max_stretch,unchangedOtherMeshes=len(other),topologyAndUvPreserved=True)
(V2/'manifest.json').write_text(json.dumps(old,indent=2))
print('HANDS VERIFIED',json.dumps(audits), 'transition stretch',max_stretch,flush=True)
