"""Rat V3 motion review. Original geometry, Z up / -Y forward / metres.
Analytical quadruped IK, surface-rooted skin weights and baked secondary springs.
No live game changes. Blender 4.3, 30 Hz.
"""
import bpy, math, json, gzip, hashlib, collections, struct, os
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion
from mathutils.kdtree import KDTree
import numpy as np
from math import sin, cos, pi, sqrt
V=Vector
ROOT=Path.cwd()
src=ROOT/'beta/art/rat-rebirth/rat-model.blend'
source=json.loads((src.parent/'manifest.json').read_text())
assert source['revision']==3 and not source['animated']
assert source['referenceSha256']=='a208d8bf98f349a91851140f8661b90e28e831eb09a4deda7384e23fabf05568'
out=ROOT/'beta/art/rat-animation';out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(src))
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
parts=[o for o in scene.objects if o.type=='MESH' and 'rig_target' in o]
body=next(o for o in parts if o.name=='Continuous sculpted rat body')
groom=next(o for o in parts if o.name=='Dense undercoat and longer guard hairs')
chin=next(o for o in parts if o.name=='Short jaw and chin coat')
tail=next(o for o in parts if o.name.startswith('Continuous 72 annuli'))
rig.hide_set(False);rig.hide_render=False;rig.name='Rat V3 | deformation and secondary dynamics'
rig.show_in_front=True
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.context.view_layer.update()
base_names=[b.name for b in rig.data.bones]
assert len(base_names)==51
core=['pelvis','spine.01','spine.02','neck','head']
legs=[stem+'.'+seg+'.'+side for stem in ('fore','hind') for side in ('L','R') for seg in ('upper','lower','paw')]
fur_parents=core+legs+['jaw']
bpy.ops.object.mode_set(mode='EDIT')
for n in fur_parents:
    p=rig.data.edit_bones[n];b=rig.data.edit_bones.new('fur.'+n)
    b.head=p.head.copy();b.tail=p.tail.copy();b.roll=p.roll;b.parent=p;b.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT')
bones=list(rig.data.bones);names=[b.name for b in bones]
rest={b.name:b.matrix_local.copy() for b in bones}
parent={b.name:b.parent.name if b.parent else None for b in bones}
rel={n:rest[parent[n]].inverted()@rest[n] if parent[n] else rest[n] for n in names}
for b in rig.pose.bones:b.rotation_mode='QUATERNION'
def coords(o):
    a=np.empty(len(o.data.vertices)*3,dtype=np.float32);o.data.vertices.foreach_get('co',a)
    a=a.reshape(-1,3);m=np.array(o.matrix_world,dtype=np.float32)
    return a@m[:3,:3].T+m[:3,3]
def segdist(p,n):
    b=rig.data.bones[n];a=np.array(b.head_local);d=np.array(b.tail_local)-a
    t=np.clip(((p-a)*d).sum(axis=1)/max(1e-10,(d*d).sum()),0,1)
    return np.linalg.norm(p-a-t[:,None]*d,axis=1)
def smooth01(x):
    x=np.clip(x,0,1);return x*x*(3-2*x)
def topweights(scores):
    idx=np.argsort(scores,axis=1)[:,-2:][:,::-1]
    w=np.take_along_axis(scores,idx,axis=1)
    w=np.rint(32*w[:,0]/np.maximum(w.sum(axis=1),1e-12)).astype(np.int32)
    return idx,w
def body_weights(p):
    candidates=core+legs
    x,y,z=p.T
    weights=[]
    for n in candidates:
        d=segdist(p,n)
        if n in core:
            radius={'pelvis':.135,'spine.01':.13,'spine.02':.12,'neck':.082,'head':.077}[n]
            score=np.exp(-((d/radius)**2)*2.1)
            if n=='head':score*=.25+3.0*smooth01((-.31-y)/.08)
        else:
            stem,seg,side=n.split('.');sig=1 if side=='L' else -1
            r={'upper':.068 if stem=='hind' else .052,'lower':.032,'paw':.027}[seg]
            lateral=smooth01((sig*x-.025)/.070)
            low=smooth01((.285-z)/.11) if seg=='upper' else smooth01((.19-z)/.08)
            score=np.exp(-2*(d/r)**2)*lateral*low*5
        weights.append(score)
    s=np.stack(weights,axis=1)
    # The excavated eye sockets and all muzzle geometry must follow the head
    # rigidly, not deform independently of the inset eye and eyelid meshes.
    mask=y<-.39
    s[mask,:]=0;s[mask,candidates.index('head')]=1
    # Distal skin follows the closest bone, tapering to the paw joint.
    for j,n in enumerate(candidates):
        if '.paw.' in n:
            stem,_,side=n.split('.');sig=1 if side=='L' else -1
            a=np.array(rig.data.bones[n].head_local)
            mask=(z<.065)&(sig*x>.085)&(np.abs(y-a[1])<.09)
            s[mask,j]*=4
    idx,w=topweights(s)
    return candidates,idx,w
def add_groups(o,batches):
    o.vertex_groups.clear()
    groups={}
    for (n,w),ids in batches.items():
        if not ids or not w:continue
        if n not in groups:groups[n]=o.vertex_groups.new(name=n)
        # Keep RNA calls bounded on the million-vertex groom.
        for start in range(0,len(ids),100000):groups[n].add(ids[start:start+100000],w/32,'REPLACE')
    m=o.modifiers.new('Rat V3 skin and secondary bones','ARMATURE');m.object=rig;m.use_deform_preserve_volume=False
    mw=o.matrix_world.copy();o.parent=rig;o.matrix_world=mw
    m.show_viewport=False
def apply_pair(o,candidates,idx,w):
    buckets=collections.defaultdict(list)
    for i,((a,b),k) in enumerate(zip(idx,w)):
        k=int(k);buckets[(candidates[a],k)].append(i)
        if k<32:buckets[(candidates[b],32-k)].append(i)
    add_groups(o,buckets)
    return buckets
bp=coords(body);candidates,bi,bw=body_weights(bp)
apply_pair(body,candidates,bi,bw)
tree=KDTree(len(bp))
for i,p in enumerate(bp):tree.insert(V(p),i)
tree.balance()
print('BODY BOUND',len(bp),flush=True)
def bind_fur(o,body_coat):
    # Every fibre is a contiguous 3-sided tube terminated by its triangle cap.
    # Root, middle and tip rings share the exact same sampled skin weights;
    # only the tip gains a fraction of its parent's secondary spring transform.
    gp=coords(o);batches=collections.defaultdict(list);start=0;count=0;max_dist=0.;root_errors=[]
    for poly in o.data.polygons:
        if len(poly.vertices)!=3:continue
        stop=max(poly.vertices)+1
        length=stop-start
        assert length in (9,12),(o.name,start,stop,length)
        root=gp[start:start+3].mean(axis=0)
        if body_coat:
            _,j,d=tree.find(V(root));max_dist=max(max_dist,d);root_errors.append(d)
            a,b=bi[j];k=int(bw[j]);pair=[(candidates[a],k),(candidates[b],32-k)]
        else:pair=[('jaw',32)]
        for ring in range(length//3):
            u=ring/(length//3-1);ids=list(range(start+ring*3,start+ring*3+3))
            for n,w in pair:
                if not w:continue
                q=round(w*.62*u*u)
                if w-q:batches[(n,w-q)].extend(ids)
                if q:batches[('fur.'+n,q)].extend(ids)
        start=stop;count+=1
    assert start==len(gp),(o.name,start,len(gp))
    add_groups(o,batches)
    print('FUR BOUND',o.name,count,'max root distance',max_dist,flush=True)
    return {'fibres':count,'vertices':len(gp),'maxRootSampleDistanceM':max_dist,'p95RootSampleDistanceM':float(np.percentile(root_errors,95)) if root_errors else 0,'rootSecondaryWeight':0,'tipSecondaryWeightMax':.625}
groom_audit=bind_fur(groom,True);chin_audit=bind_fur(chin,False)
tail_names=['tail.%02d'%i for i in range(12)]
def tail_weights(p):
    d=np.stack([segdist(p,n) for n in tail_names],axis=1)
    return topweights(np.exp(-((d/.045)**2)))
for o in parts:
    if o in (body,groom,chin):continue
    target=o['rig_target']
    if target.startswith('tail.'):
        idx,w=tail_weights(coords(o));apply_pair(o,tail_names,idx,w)
    else:add_groups(o,{(target,32):list(range(len(o.data.vertices)))})
# Audit actual groups, including the roots of the real groom. A bound vertex
# must carry normalized weights and the GLB limit of four influences.
for o in parts:
    bad=0
    for v in o.data.vertices:
        if len(v.groups)>4 or abs(sum(g.weight for g in v.groups)-1)>1e-5:bad+=1
    assert bad==0,(o.name,bad)
    assert any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)
print('RIG VERIFIED',len(parts),len(names),flush=True)
# Pose math uses armature-local matrices, with a two-segment analytical IK
# solve for each leg. No expensive dependency graph evaluation per sample.
I=Matrix.Identity(4)
def clamp(x,a=0.,b=1.):return max(a,min(b,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
def key(seq,u):
    if u<=seq[0][0]:return seq[0][1]
    for (a,x),(b,y) in zip(seq,seq[1:]):
        if u<=b:return x+(y-x)*smooth((u-a)/(b-a))
    return seq[-1][1]
def axis(a,angle):return Quaternion(a,angle)
def localrot(n,x=0,y=0,z=0):
    q=rest[n].to_quaternion()
    return q.inverted()@(axis((0,0,1),z)@axis((0,1,0),y)@axis((1,0,0),x))@q
def make(t=(0,0,0),q=None):
    return Matrix.LocRotScale(V(t),q if q is not None else Quaternion(),V((1,1,1)))
def pose(kind,u,t,spring):
    bases={n:I.copy() for n in names};world={}
    def setlocal(n,q=None,loc=(0,0,0)):bases[n]=make(loc,q)
    def get(n):
        if n not in world:
            p=parent[n];world[n]=(get(p) if p else I)@rel[n]@bases[n]
        return world[n]
    def invalidate():world.clear()
    def setglobal(n,m):
        p=parent[n];bases[n]=rel[n].inverted()@(get(p).inverted() if p else I)@m;invalidate()
    gait=kind in ('walk','run','backward','strafe')
    run=kind=='run';jump=kind in ('jump','jump_bite','back_jump')
    yaw=roll=pitch=lift=bob=shift=jaw=arch=attack=0.;stride=.0;side_stride=0.;step_h=.0
    if kind=='idle':
        bob=.003*sin(2*pi*u);pitch=.022*sin(2*pi*u);jaw=.018*(1+sin(4*pi*u));arch=.016*sin(2*pi*u)
    if gait:
        stride={'walk':.066,'run':.105,'backward':-.055,'strafe':.022}[kind]
        side_stride=.060 if kind=='strafe' else 0
        step_h=.047 if run else .026
        bob=(.016 if run else .005)*sin(4*pi*u);arch=(.11 if run else .035)*sin(2*pi*u)
        pitch=(.070 if run else .025)*sin(4*pi*u);roll=.035*sin(2*pi*u)
    if kind=='bite':
        shift=key([(0,0),(.22,.035),(.48,-.052),(.62,-.046),(1,0)],u)
        pitch=key([(0,0),(.22,.09),(.46,-.16),(.60,-.12),(1,0)],u)
        jaw=key([(0,0),(.30,.08),(.44,.62),(.53,.04),(.70,.10),(1,0)],u)
        arch=key([(0,0),(.25,.13),(.47,-.15),(1,0)],u);attack=sin(pi*u)
    if jump:
        take=.25;land=.76;air=clamp((u-take)/(land-take))
        height=.31 if kind=='jump_bite' else .26 if kind=='jump' else .20
        lift=4*height*air*(1-air) if take<u<land else 0.
        bob=key([(0,0),(.18,-.045),(.25,0),(.76,0),(.83,-.045),(1,0)],u)
        pitch=key([(0,0),(.20,.15),(.34,-.24),(.54,0),(.73,.23),(1,0)],u)
        if kind=='back_jump':pitch*=-.75
        arch=key([(0,0),(.18,.18),(.37,-.20),(.62,.10),(.82,.18),(1,0)],u)
        if kind=='jump_bite':jaw=key([(0,0),(.32,.08),(.52,.65),(.62,.04),(1,0)],u)
        attack=sin(pi*u)
    if kind=='hit':
        shift=key([(0,0),(.12,.075),(.32,.025),(1,0)],u)
        roll=key([(0,0),(.15,-.28),(.42,.10),(1,0)],u);pitch=key([(0,0),(.18,.18),(.42,-.07),(1,0)],u);bob=-.018*sin(pi*u)
        jaw=.18*sin(pi*u);attack=sin(pi*u)
    if kind=='death':
        q=smooth((u-.12)/.65)
        roll=-1.52*q;bob=-.060*q;pitch=.12*sin(pi*u)
        jaw=.12*q+.17*sin(pi*u);arch=.13*q;attack=sin(pi*u)*(.9 if u<.6 else .3)
    if kind=='tail_sweep':
        wind=key([(0,0),(.22,-.48),(.34,-.26)],u)
        yaw=wind if u<.34 else -.26+(2*pi+.26)*smooth((u-.34)/.48)
        bob=-.024*sin(pi*u);arch=.09*sin(pi*u);roll=.08*sin(2*pi*u)
        attack=key([(0,0),(.22,.45),(.45,1),(.72,.8),(1,0)],u)
    rq=axis((0,0,1),yaw)@axis((0,1,0),roll)@axis((1,0,0),pitch)
    # Rotate about the floor root; for death lower the torso only modestly
    # since a side-lying rat still has its lateral body radius above floor.
    root_z=lift+bob
    if kind=='death':root_z=.15*smooth((u-.12)/.65)+bob
    setglobal('root',make((0,shift,root_z),rq)@rest['root'])
    for n,amt in [('pelvis',-.4),('spine.01',.8),('spine.02',.7),('neck',-.5),('head',-.35)]:
        setlocal(n,localrot(n,x=arch*amt,z=.025*sin(2*pi*u)*amt if gait else 0))
    setlocal('jaw',localrot('jaw',x=jaw))
    for side,sig in [('L',1),('R',-1)]:
        flick=.055*sin(2*pi*u+sig*.7)+(.10*attack*sig)
        setlocal('ear.'+side,localrot('ear.'+side,x=flick,y=.045*sin(4*pi*u+sig)))
    invalidate()
    # Foot target paths: stance slides rearward in the in-place clip, swing
    # returns forward along a raised arc. Separate root tracks drive gameplay.
    for stem in ('fore','hind'):
        for side,sig in [('L',1),('R',-1)]:
            upper=stem+'.upper.'+side;lower=stem+'.lower.'+side;paw=stem+'.paw.'+side
            A0=rest[upper].translation;B0=rest[lower].translation;C0=rest[paw].translation
            l1=(B0-A0).length;l2=(C0-B0).length
            off=V((0,0,0));toe=0.
            if gait:
                phase=(u+({('hind','L'):0,('fore','L'):.25,('hind','R'):.5,('fore','R'):.75}[(stem,side)] if not run else ((0 if stem=='fore' else .48)+(0 if side=='L' else .12))))%1
                stance=.62 if not run else .44
                if phase<stance:k=phase/stance;progress=-1+2*k;z=0.
                else:k=(phase-stance)/(1-stance);progress=1-2*smooth(k);z=step_h*sin(pi*k)
                off=V((-side_stride*progress,stride*progress,z));toe=.24*sin(pi*k) if phase>=stance else 0.
            elif jump:
                a=clamp((u-.25)/.51);f=sin(pi*a) if .25<u<.76 else 0.
                off=V((sig*.008*f,(-.072 if stem=='fore' else .05)*f,.075*f));toe=.38*f
            elif kind=='bite':
                f=key([(0,0),(.24,0),(.40,1),(.66,1),(1,0)],u)
                off=V((sig*.01*f,-.035*f if stem=='fore' else .012*f,0))
            elif kind=='tail_sweep':off=V((sig*.016*attack,(-.016 if stem=='fore' else .012)*attack,.012*attack*(1 if side=='L' else 0)))
            if kind=='death':
                f=smooth((u-.18)/.5)
                for n,val in [(upper,.43*f),(lower,-.72*f),(paw,.45*f)]:
                    setlocal(n,localrot(n,x=val,y=sig*.30*f));invalidate()
            else:
                yq=axis((0,0,1),yaw)
                target=yq@(C0+off)+V((0,0,lift))
                a=get(upper).translation.copy();delta=target-a
                d=clamp(delta.length,abs(l1-l2)+.0001,l1+l2-.0001);e=delta.normalized() if delta.length>.0001 else V((0,0,-1))
                bend=rq@(B0-A0);bend-=e*bend.dot(e)
                if bend.length<1e-6:bend=V((0,1,0))-e*e.y
                bend.normalize();x=(l1*l1-l2*l2+d*d)/(2*d);h=sqrt(max(0,l1*l1-x*x))
                b=a+e*x+bend*h;c=a+e*d
                for n,aa,bb,ra,rb in [(upper,a,b,A0,B0),(lower,b,c,B0,C0)]:
                    ref=rq@(rb-ra);q=ref.rotation_difference(bb-aa)@rq@rest[n].to_quaternion()
                    setglobal(n,make(aa,q))
                setglobal(paw,make(c,yq@axis((1,0,0),toe)@rest[paw].to_quaternion()))
            for n in names:
                if n.startswith(stem+'.digit.') and n.endswith('.'+side):
                    setlocal(n,localrot(n,x=.18*toe));invalidate()
    # Damped second-order springs in the rig's local reference frame.
    # Distal tail joints lag the base; tip coat moves without moving roots.
    dt=1/30
    for i,n in enumerate(tail_names):
        if kind=='tail_sweep':
            goal=attack*(.32+.045*i)*sin(pi*(u*2.7-i*.045))
            elev=.15*attack*sin(pi*(u-i*.035))
        else:
            amp=.14 if run else .075 if gait else .09 if jump else .035
            goal=amp*sin(2*pi*u-i*.24)+(.10*attack*sin(pi*u-i*.18))
            elev=.026*sin(2*pi*u-i*.30)+(.075*attack if jump else 0)
        if kind=='death':goal*=1-smooth(u);elev*=1-smooth(u)
        a,v=spring.step(n,goal,dt,16-i*.43,0.82)
        b,_=spring.step(n+'.z',elev,dt,13-i*.25,.87)
        setlocal(n,localrot(n,x=b,z=a));invalidate()
    for i,n in enumerate(fur_parents):
        fn='fur.'+n;phase=2*pi*u-i*.11
        # Measured acceleration of the actual animated parent, plus an
        # authored air-drag/impact term. Integrate in parent-local coordinates.
        # Acceleration includes actual pose, yaw, vertical lift and impacts.
        pos=get(n).translation.copy()
        acc=spring.acceleration(fn,pos,dt)
        local_acc=get(n).to_quaternion().inverted()@acc
        speed_hint=(.0038 if run else .0018 if gait else .0007)*sin(phase)
        impact=.003*attack*sin(3*pi*u-i*.13)
        force=V((-.00012*local_acc.x,-.00012*local_acc.y,-.00012*local_acc.z))
        force+=rest[n].to_quaternion().inverted()@V((.28*speed_hint,speed_hint+impact,-.6*impact))
        if kind=='death':force*=1-smooth(u)
        loc=V([spring.step(fn+'.'+str(j),clamp(force[j],-.008,.008),dt,24-j,0.8)[0] for j in range(3)])
        if loc.length>.009:loc*=.009/loc.length
        setlocal(fn,None,loc)
    return bases
class Springs:
    def __init__(self):self.data={};self.history={}
    def acceleration(self,n,pos,dt):
        previous,velocity=self.history.get(n,(pos.copy(),V((0,0,0))))
        v=(pos-previous)/dt;acc=(v-velocity)/dt
        self.history[n]=(pos.copy(),v)
        if acc.length>60:acc*=60/acc.length
        return acc
    def step(self,n,goal,dt,w,damping):
        x,v=self.data.get(n,(0.,0.))
        for _ in range(4):
            h=dt/4;v+=(w*w*(goal-x)-2*damping*w*v)*h;x+=v*h
        self.data[n]=(x,v);return x,v
# IDs, labels, frame intervals, loop, planar root velocity/trajectory events.
CLIPS=[
 ('idle','Idle / Atmen und Wittern',96,True,0,0,[]),
 ('bite','Biss',24,False,0,.14,[('bite',12)]),
 ('jump','Springen',36,False,0,.62,[('takeoff',9),('land',27)]),
 ('jump_bite','Sprungbiss',39,False,0,.83,[('takeoff',10),('bite',22),('land',30)]),
 ('walk','Laufen',36,True,0,.34,[('footstep',0),('footstep',9),('footstep',18),('footstep',27)]),
 ('run','Rennen',20,True,0,.45,[('footstep',0),('footstep',10)]),
 ('hit','Trefferreaktion',23,False,0,-.09,[('impact',3)]),
 ('death','Tod',66,False,0,0,[('collapse',29),('settled',61)]),
 ('tail_sweep','Schwanzangriff / 360°',48,False,0,0,[('windup',10),('sweep_start',20),('sweep_hit',28),('sweep_end',38)]),
 ('backward','Rückwärtslaufen',36,True,0,-.28,[('footstep',0),('footstep',9),('footstep',18),('footstep',27)]),
 ('strafe','Seitwärtslaufen (rechts)',36,True,.30,0,[('footstep',0),('footstep',9),('footstep',18),('footstep',27)]),
 ('back_jump','Rückwärtssprung',33,False,0,-.51,[('takeoff',8),('land',25)])
]
scene.render.fps=30;scene.render.fps_base=1
rig.animation_data_create()
manifest={'asset':'dungeon-rat','stage':'animation-review','modelRevision':3,'revision':1,'modelSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'fps':30,'bones':len(names),'baseBones':51,'tailBones':12,'secondaryFurBones':len(fur_parents),'boundMeshes':len(parts),'fur':{'body':groom_audit,'jaw':chin_audit,'method':'surface-nearest root skin weights, fixed roots, acceleration-driven damped spring-bone tip deformation baked at 30Hz; not individual strand collision simulation'},'clips':[]}
actions=[]
for kind,label,end,loop,dx,forward,events in CLIPS:
    spring=Springs();samples={n:[] for n in names};previous={}
    if loop:
        for i in range(end*3):pose(kind,(i%end)/end,i/30,spring)
    for f in range(end+1):
        p=pose(kind,f/end,f/30,spring)
        for n in names:
            loc,q,scale=p[n].decompose()
            if loop and f==end:
                loc=V(samples[n][0][:3]);q=Quaternion(samples[n][0][3:7])
            if n in previous and q.dot(previous[n])<0:q=Quaternion(tuple(-v for v in q))
            previous[n]=q.copy();samples[n].append(list(loc)+list(q))
    action=bpy.data.actions.new(kind);action.use_fake_user=True
    for n in names:
        b=rig.pose.bones[n]
        for prop,offset,width in [('location',0,3),('rotation_quaternion',3,4)]:
            for k in range(width):
                fc=action.fcurves.new(b.path_from_id(prop),index=k,action_group=n)
                fc.keyframe_points.add(end+1)
                fc.keyframe_points.foreach_set('co',[v for i,row in enumerate(samples[n]) for v in (float(i+1),row[offset+k])])
                for pt in fc.keyframe_points:pt.interpolation='LINEAR'
                fc.update()
    ev=[{'name':name,'frame':f,'time':f/30} for name,f in events]
    for e in ev:action.pose_markers.new(e['name']).frame=e['frame']+1
    actions.append(action)
    def movement(u):
        if loop:return u
        if kind in ('jump','jump_bite','back_jump'):return clamp((u-.25)/.51)
        if kind=='bite':return smooth((u-.23)/.33)
        if kind=='hit':return smooth(u/.27)
        return smooth(u)
    motion=[[f/30,dx*movement(f/end),-forward*movement(f/end)] for f in range(end+1)]
    manifest['clips'].append({'id':kind,'label':label,'duration':end/30,'frames':end+1,'loop':loop,'events':ev,'rootMotion':motion})
    print('BAKED',kind,end+1,'frames',flush=True)
for action in actions:
    track=rig.animation_data.nla_tracks.new();track.name=action.name;strip=track.strips.new(action.name,1,action);strip.name=action.name;track.mute=True
scene.frame_start=1;scene.frame_end=CLIPS[0][2]+1
rig.animation_data.action=actions[0]
for o in parts:
    for m in o.modifiers:
        if m.type=='ARMATURE':m.show_viewport=True
scene.frame_set(1);scene['review_stage']='Rat motion only; no dungeon integration'
# Packed master, preserving all material textures and full-resolution coat.
bpy.ops.wm.save_as_mainfile(filepath=str(out/'rat-animated.blend'),compress=True)
rig.animation_data.action=None
for track in rig.animation_data.nla_tracks:track.mute=False
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
for o in parts:o.select_set(True)
# Exact same export convention as the existing archer motion pipeline.
opts=dict(filepath=str(out/'rat-animated.glb'),export_format='GLB',use_selection=True,export_animations=True,export_skins=True,export_extras=True,export_frame_range=False,export_force_sampling=True)
props=bpy.ops.export_scene.gltf.get_rna_type().properties
if 'export_animation_mode' in props:opts['export_animation_mode']='NLA_TRACKS'
elif 'export_nla_strips' in props:opts['export_nla_strips']=True
bpy.ops.export_scene.gltf(**opts)
raw=(out/'rat-animated.glb').read_bytes()
assert raw[:4]==b'glTF'
n,k=struct.unpack_from('<II',raw,12);doc=json.loads(raw[20:20+n])
assert set(a['name'] for a in doc['animations'])=={c['id'] for c in manifest['clips']}
assert max(len(s['joints']) for s in doc['skins'])>=len(names)
packed=gzip.compress(raw,compresslevel=5,mtime=0)
manifest['glbSha256']=hashlib.sha256(raw).hexdigest()
manifest['compressedBytes']=len(packed);manifest['chunks']=[]
# Split if GitHub's 100 MB single-file limit would be approached.
for i,offset in enumerate(range(0,len(packed),80_000_000)):
    name='rat-animated.glb.gz' if len(packed)<=80_000_000 else 'rat-animated.glb.gz.part%02d'%i
    (out/name).write_bytes(packed[offset:offset+80_000_000]);manifest['chunks'].append(name)
manifest['blendPublished']=(out/'rat-animated.blend').stat().st_size<95_000_000
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
(out/'rat-animated.glb').unlink()
print('EXPORTED',len(raw),len(packed),len(doc['animations']),flush=True)
