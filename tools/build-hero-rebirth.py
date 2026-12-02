"""Hero base model V1. Approved reference: bald athletic male, linen braies,
bare toes with linen wraps. Blender 4.3.2, metres, Z up / -Y forward.
CC0 MakeHuman HM08 anatomy, original project-specific shaping and garments.
Model review only; no rigging, no live character replacement.
"""
import bpy, math, json, hashlib, os, gzip, urllib.request, collections
from pathlib import Path
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree
import numpy as np
from math import sin, cos, pi, tau, exp, sqrt
ROOT=Path.cwd()
OUT=ROOT/'beta/art/hero-rebirth';OUT.mkdir(parents=True,exist_ok=True)
CACHE=Path(os.environ.get('HERO_SOURCE_DIR','/tmp/mind-dungeon-hero-source'));CACHE.mkdir(parents=True,exist_ok=True)
REF='a8bc2d54ff0ac92e78ff71431b1023eda42bf482'
BASE='https://raw.githubusercontent.com/makehumancommunity/makehuman/'+REF+'/'
sources={}
def source(rel):
    p=CACHE/rel;p.parent.mkdir(parents=True,exist_ok=True)
    if not p.exists():
        with urllib.request.urlopen(BASE+rel,timeout=60) as r:p.write_bytes(r.read())
    b=p.read_bytes()
    sources[rel]=hashlib.sha256(b).hexdigest()
    return b.decode()
license_text=source('LICENSE.md')
assert 'CC0' in license_text
obj=source('makehuman/data/3dobjs/base.obj')
assert 'CC0' in obj[:1500]
verts=[];uvs=[];groups=collections.defaultdict(list);group=''
for line in obj.splitlines():
    p=line.split()
    if not p:continue
    if p[0]=='v':verts.append(tuple(map(float,p[1:4])))
    elif p[0]=='vt':uvs.append(tuple(map(float,p[1:3])))
    elif p[0]=='g':group=p[1]
    elif p[0]=='f':groups[group].append([tuple(int(v)-1 for v in x.split('/')[:2]) for x in p[1:]])
assert len(verts)==19158 and len(groups['body'])==13378
v=np.array(verts,dtype=np.float64)
# Blended young male facial morphs + athletic (not extreme bodybuilding) mass.
morphs={'caucasian-male-young':.50,'asian-male-young':.25,'african-male-young':.25,'universal-male-young-maxmuscle-averageweight':.68,'universal-male-young-averagemuscle-averageweight':.32}
for name,weight in morphs.items():
    text=source('makehuman/data/targets/macrodetails/'+name+'.target')
    assert 'CC0' in text[:1500]
    for line in text.splitlines():
        p=line.split()
        if len(p)==4 and p[0].isdigit():v[int(p[0])]+=weight*np.array(list(map(float,p[1:])))
def ids(g):return sorted({i for f in groups[g] for i,u in f})
body_ids=ids('body');low=float(v[body_ids,1].min());high=float(v[body_ids,1].max())
scale=1.82/(high-low)
v=np.column_stack((v[:,0],-v[:,2],v[:,1]-low))*scale
def center(g):return Vector(v[ids(g)].mean(axis=0))
def smooth(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def gauss(x,c,w):return exp(-((x-c)/w)**2)
# Shape the reference's long athletic torso, strong neck and natural waist.
# Work on every source vertex including clothing/joint helpers coherently.
for i,(x,y,z) in enumerate(v.copy()):
    ax=abs(x)
    trunk=1-smooth(.20,.34,ax)
    chest=gauss(z,1.39,.13)*trunk
    waist=gauss(z,1.12,.13)*trunk
    x*=1+.038*chest-.034*waist
    if z>1.55:
        jaw=gauss(z,1.615,.048)
        x*=1+.065*jaw
        y-=.0035*gauss(z,1.61,.045)*gauss(ax,.035,.040)
    v[i]=(x,y,z)
# Rotate the arm chain toward a relaxed A-pose using the morphed anatomical
# joint markers. Smooth axillary blend; hand/fingers follow one rigid transform.
for s,sign in [('l',1),('r',-1)]:
    shoulder=center('joint-'+s+'-shoulder');elbow=center('joint-'+s+'-elbow');wrist=center('joint-'+s+'-hand')
    upper=elbow-shoulder;lower=wrist-elbow
    q1=upper.rotation_difference(Vector((sign*.115,.005,-.245)).normalized()*upper.length)
    elbow2=shoulder+q1@upper
    q2=lower.rotation_difference(Vector((sign*.075,-.025,-.24)).normalized()*lower.length)
    for i,p in enumerate(v.copy()):
        p=Vector(p)
        if p.x*sign<.14 or p.z<.91 or p.z>1.57:continue
        rel=p-shoulder
        t=rel.dot(upper)/upper.length_squared
        side=smooth(.15,.28,abs(p.x))*smooth(.91,1.06,p.z)
        a=shoulder+q1@rel;b=elbow2+q2@(p-elbow)
        posed=a.lerp(b,smooth(.78,1.16,t))
        v[i]=p.lerp(posed,side)
# Mildly narrow the wide source stance without changing limb lengths much.
for i,(x,y,z) in enumerate(v.copy()):
    v[i,0]=x*(1-.18*(1-smooth(.35,.99,z)))
# The base contains internal oral and helper surfaces. Keep body topology,
# exclude ALL proxy/genital/hair/joint/teeth helpers from visual export.
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name!='Collection' and c.users==0:bpy.data.collections.remove(c)
scene=bpy.context.scene
def collection(name):
    c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
skincol=collection('01 | Human anatomy');eyescol=collection('02 | Eyes')
clothcol=collection('03 | Linen braies');wrapcol=collection('04 | Foot wraps')
studio=collection('05 | Review studio')
rng=np.random.default_rng(411)
def srgb(a):
    a=np.asarray(a);return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def image(name,rgb,colorspace):
    h,w=rgb.shape[:2];im=bpy.data.images.new(name,width=w,height=h,alpha=True)
    im.colorspace_settings.name=colorspace
    rgba=np.ones((h,w,4),np.float32);rgba[:,:,:3]=np.clip(rgb,0,1)
    im.pixels.foreach_set(rgba.ravel());im.pack();return im
N=1024
Y,X=np.mgrid[0:N,0:N].astype(float)/N
def noise(n):
    a=rng.random((n+1,n+1));x=X*n;y=Y*n;i=x.astype(int);j=y.astype(int)
    u=x-i;w=y-j;u=u*u*(3-2*u);w=w*w*(3-2*w)
    return (a[j,i]*(1-u)*(1-w)+a[j,i+1]*u*(1-w)+a[j+1,i]*(1-u)*w+a[j+1,i+1]*u*w)-.5
coarse=noise(12);medium=noise(53);fine=noise(220);grain=rng.random((N,N))-.5
def pbr(name,base,kind):
    if kind=='skin':
        # No hair, fine pores and subtle skin-colour variation; no painted shadows.
        factor=1+.12*coarse+.055*medium+.018*fine
        color=np.asarray(base)[None,None,:]*factor[:,:,None]
        color[:,:,0]+=.019*medium
        height=.20*medium+.28*fine+.12*grain
        rough=.66+.07*medium+.035*fine
    else:
        weave=.5*(np.sin(X*tau*210)*np.sin(Y*tau*203))
        factor=1+.22*coarse+.11*medium+.045*weave+.023*grain
        color=np.asarray(base)[None,None,:]*factor[:,:,None]
        height=.10*medium+.24*weave+.065*grain
        rough=.87+.045*medium
    gy,gx=np.gradient(height);normal=np.stack((-gx*2,-gy*2,np.ones_like(gx)),axis=2)
    normal/=np.linalg.norm(normal,axis=2,keepdims=True)
    orm=np.stack((np.ones_like(rough),rough,np.zeros_like(rough)),axis=2)
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    mat.diffuse_color=(*srgb(base),1)
    nd=mat.node_tree.nodes;lk=mat.node_tree.links;bs=nd.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=mat.diffuse_color;bs.inputs['Roughness'].default_value=float(np.mean(rough))
    bs.inputs['Specular IOR Level'].default_value=.28 if kind=='skin' else .12
    if kind=='skin':bs.inputs['Subsurface Weight'].default_value=.065
    def tex(label,data,space):
        n=nd.new('ShaderNodeTexImage');n.image=image(name+' '+label,data,space);return n
    col=tex('BaseColor',color,'sRGB');lk.new(col.outputs['Color'],bs.inputs['Base Color'])
    ormnode=tex('ORM',orm,'Non-Color');sep=nd.new('ShaderNodeSeparateColor');lk.new(ormnode.outputs['Color'],sep.inputs[0]);lk.new(sep.outputs['Green'],bs.inputs['Roughness']);lk.new(sep.outputs['Blue'],bs.inputs['Metallic'])
    norm=tex('Normal',normal*.5+.5,'Non-Color');nm=nd.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.24 if kind=='skin' else .36;lk.new(norm.outputs['Color'],nm.inputs['Color']);lk.new(nm.outputs['Normal'],bs.inputs['Normal'])
    return mat
skin=pbr('Weathered warm skin',(.56,.397,.30),'skin')
linen=pbr('Undyed worn flax linen',(.58,.52,.43),'cloth')
binding=pbr('Folded linen bindings',(.48,.43,.36),'cloth')
def simple(name,color,rough):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*srgb(color),1)
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=m.diffuse_color;b.inputs['Roughness'].default_value=rough;return m
sclera=simple('Muted ivory sclera',(.73,.68,.60),.32);iris=simple('Hazel grey iris',(.29,.25,.19),.38);pupil=simple('Dark pupil',(.045,.037,.031),.26)
def mesh(name,vs,fs,material,col,uv=None,sub=0):
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
    o=bpy.data.objects.new(name,me);col.objects.link(o);me.materials.append(material)
    o['review_layer']=col.name
    if uv:
        layer=me.uv_layers.new(name='UVMap')
        for poly,coords in zip(me.polygons,uv):
            for li,t in zip(poly.loop_indices,coords):layer.data[li].uv=t
    for p in me.polygons:p.use_smooth=True
    if sub:
        mod=o.modifiers.new('Anatomical subdivision','SUBSURF');mod.levels=sub;mod.render_levels=sub
    return o
def source_mesh(g,name,mat,col,sub=0):
    used=ids(g);idx={old:i for i,old in enumerate(used)}
    return mesh(name,v[used].tolist(),[[idx[i] for i,u in f] for f in groups[g]],mat,col,[[uvs[u] for i,u in f] for f in groups[g]],sub)
body=source_mesh('body','Continuous HM08 hero anatomy',skin,skincol,2)
body['source_topology']='HM08 CC0 body group; anatomical edge loops and articulated digits'
# Source ocular helpers locate eye centres accurately. Their actual topology
# is retained and the iris/sclera are assigned on the forward surface.
for s in ('l','r'):
    eye=source_mesh('helper-'+s+'-eye','Seated anatomical eye '+s,sclera,eyescol,2)
    eye.data.materials.append(iris);eye.data.materials.append(pupil)
    c=center('helper-'+s+'-eye');radius=max((Vector(v[i])-c).length for i in ids('helper-'+s+'-eye'))
    for poly in eye.data.polygons:
        p=sum((eye.data.vertices[i].co for i in poly.vertices),Vector((0,0,0)))/len(poly.vertices)-c
        if p.y<-.50*radius:
            r=math.hypot(p.x,p.z)
            if r<.52*radius:poly.material_index=1
            if r<.22*radius:poly.material_index=2
# Tailor the braies directly to the morphed CC0 tights helper, with actual
# continuous crotch and separate leg openings. Cut polygons at exact heights.
def cut(poly,z,keep_above):
    out=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        A=(a[0][2]>=z) if keep_above else (a[0][2]<=z)
        B=(b[0][2]>=z) if keep_above else (b[0][2]<=z)
        if A:out.append(a)
        if A!=B:
            t=(z-a[0][2])/(b[0][2]-a[0][2])
            out.append((a[0].lerp(b[0],t),tuple(a[1][k]+t*(b[1][k]-a[1][k]) for k in range(2))))
    return out
def crop(g,name,zlo,zhi,mat,col,warp,sub=1,side=0):
    vv=[];ff=[];uu=[];index={}
    for f in groups[g]:
        poly=[(Vector(v[i]),uvs[u]) for i,u in f]
        if side and sum(p.x for p,t in poly)*side<=0:continue
        # Exclude sleeves/hands of the full-body tights proxy from shorts.
        if zlo>.7 and any(abs(p.x)>.285 for p,t in poly):continue
        poly=cut(cut(poly,zlo,True),zhi,False)
        if len(poly)<3:continue
        row=[];tex=[]
        for p,t in poly:
            q=warp(p.copy());key=tuple(round(x,6) for x in q)
            if key not in index:index[key]=len(vv);vv.append(tuple(q))
            row.append(index[key]);tex.append(t)
        if len(set(row))>=3:ff.append(row);uu.append(tex)
    o=mesh(name,vv,ff,mat,col,uu,sub)
    so=o.modifiers.new('Real linen thickness','SOLIDIFY');so.thickness=.0025;so.offset=0
    return o
waist_z=1.085;hem_z=.795
def braieswarp(p):
    z=p.z;sg=1 if p.x>=0 else -1
    # radial folds widen toward free hems; preserve the joined crotch.
    center_x=sg*.105*(1-smooth(.86,1.035,z))
    cy=-.005
    dx=p.x-center_x;dy=p.y-cy;theta=math.atan2(dy,dx)
    amp=.005+.007*(1-smooth(hem_z,waist_z,z))
    pleat=amp*(.55*sin(11*theta+4*z)+.30*sin(17*theta-8*z)+.15*sin(23*theta+2*z))
    slack=.013+.019*(1-smooth(hem_z,waist_z,z))+pleat
    # Tights already follow the body; increase the shell from the local leg centre.
    if abs(dx)+abs(dy)>.006:
        n=Vector((dx,dy,0)).normalized();p+=n*slack
    return p
braies=crop('helper-tights','Tailored medieval linen braies',hem_z,waist_z,linen,clothcol,braieswarp,2)
# Obtain real cut edges of the original tailored mesh; rolled hems are
# mesh ribbons with folded thickness rather than painted stripes.
def edge_strip(name,obj,z,mat,col):
    me=obj.data;counts=collections.Counter(tuple(sorted((a,b))) for p in me.polygons for a,b in zip(p.vertices,list(p.vertices)[1:]+[p.vertices[0]]))
    edges=[e for e,n in counts.items() if n==1 and all(abs(me.vertices[i].co.z-z)<.0001 for i in e)]
    vv=[];ff=[];uv=[]
    for a,b in edges:
        p,q=me.vertices[a].co.copy(),me.vertices[b].co.copy()
        delta=Vector((0,0,.009 if z<1 else -.012))
        r=len(vv);vv.extend([p,q,q+delta,p+delta]);ff.append((r,r+1,r+2,r+3));uv.append(((0,0),(1,0),(1,.15),(0,.15)))
    if not ff:raise RuntimeError('No garment cut edge '+name)
    o=mesh(name,vv,ff,mat,col,uv)
    so=o.modifiers.new('Folded hem thickness','SOLIDIFY');so.thickness=.003;so.offset=1
    return o
waist=edge_strip('Gathered waistband',braies,waist_z,binding,clothcol)
hem=edge_strip('Rolled leg hems',braies,hem_z,linen,clothcol)
def cord(name,points,r,mat,col):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=12;cu.bevel_depth=r;cu.bevel_resolution=3
    sp=cu.splines.new('POLY');sp.points.add(len(points)-1)
    for a,p in zip(sp.points,points):a.co=(*p,1)
    o=bpy.data.objects.new(name,cu);col.objects.link(o);o.data.materials.append(mat);o['review_layer']=col.name
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return bpy.context.object
front=min(p.co.y for p in braies.data.vertices if abs(p.co.x)<.09 and p.co.z>1.025)-.008
for s in (-1,1):
    pts=[(s*(.006+.026*sin(pi*t)),front-.008*sin(pi*t),waist_z-.012-.044*t) for t in np.linspace(0,1,25)]
    cord('Linen drawstring '+str(s),pts,.0022,binding,clothcol)
# Foot wraps follow actual ankle cross sections from the morphed tights.
for side,sign in [('L',1),('R',-1)]:
    cx=center('joint-'+side.lower()+'-ankle').x
    def wrapwarp(p):
        theta=math.atan2(p.y+.012,p.x-cx)
        n=Vector((p.x-cx,p.y+.012,0))
        if n.length>.0001:n.normalize()
        phase=(p.z-.055)*tau/.026+theta*.75
        p+=n*(.007+.0023*cos(phase)+.0011*cos(2*phase))
        return p
    wrap=crop('helper-tights','Layered linen ankle wrap '+side,.065,.205,binding,wrapcol,wrapwarp,1,sign)
# Ground and head-size checks; no armature or weapons in model stage.
for o in bpy.data.objects:
    if o.type=='MESH':o['rig_target']='future anatomical binding'
bpy.context.view_layer.update()
# Grounded neutral studio. Four orthographic studies plus head and hand.
world=bpy.data.worlds.new('Hero neutral studio');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.105,.10,.095,1);world.node_tree.nodes['Background'].inputs[1].default_value=.55;scene.world=world
def area(name,loc,energy,color,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size
    o=bpy.data.objects.new(name,d);studio.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.94))-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',(-3,-4,4),620,(1,.88,.76),3);area('Fill',(3,-2,2.7),280,(.78,.87,1),2.6);area('Rim',(1,3,3.8),460,(1,.94,.87),2.5)
camera_data=bpy.data.cameras.new('Review camera');camera_data.type='ORTHO'
cam=bpy.data.objects.new('Review camera',camera_data);studio.objects.link(cam);scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=850;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
for name,loc,focus,ortho in [
 ('front-study',(0,-5,.93),(0,0,.91),2.13),('side-study',(5,0,.93),(0,0,.91),2.13),
 ('back-study',(0,5,.93),(0,0,.91),2.13),('iso-study',(3,-4,3.1),(0,0,.92),2.35),
 ('head-study',(1,-4,1.75),(0,-.03,1.67),.39),('cloth-study',(1,-4,1.12),(0,0,.94),.62)]:
    cam.location=loc;cam.rotation_euler=(Vector(focus)-cam.location).to_track_quat('-Z','Y').to_euler();camera_data.ortho_scale=ortho
    scene.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
    print('RENDERED',name,flush=True)
# Neutral master with editable source topology, UVs and packed textures.
bpy.ops.object.select_all(action='DESELECT')
for c in (skincol,eyescol,clothcol,wrapcol):
    for o in c.objects:o.select_set(True)
bpy.context.view_layer.objects.active=body
scene['review_stage']='Hero V1 | base model, reference-driven, no motion'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'hero-model.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'hero-model.glb'),export_format='GLB',use_selection=True,export_animations=False,export_extras=True,export_apply=True)
raw=(OUT/'hero-model.glb').read_bytes()
(OUT/'hero-model.glb.gz').write_bytes(gzip.compress(raw,compresslevel=5,mtime=0))
manifest={'asset':'player-hero','revision':1,'stage':'model-review','animated':False,'heightM':1.82,'reference':'Approved four-view bald male hero in medieval linen braies and foot wraps, conversation image 88c51b7f-a87e-4684-8076-d91515652fd3','sourceRepository':'https://github.com/makehumancommunity/makehuman','sourceCommit':REF,'sourceLicense':'CC0-1.0','sourceSha256':sources,'morphs':morphs,'bodyVertices':len(body.data.vertices),'bodyFaces':len(body.data.polygons),'garmentVertices':len(braies.data.vertices),'layers':[c.name for c in (skincol,eyescol,clothcol,wrapcol)],'jointLandmarks':{g: list(center(g)) for g in groups if g.startswith('joint-')},'glbSha256':hashlib.sha256(raw).hexdigest()}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2))
(OUT/'SOURCE-LICENSE.md').write_text('MakeHuman HM08 base mesh and morph target assets, CC0 1.0 Universal. Source: '+BASE+'LICENSE.md\n\n'+license_text)
print('HERO V1',manifest['bodyVertices'],manifest['bodyFaces'],len(raw),flush=True)
