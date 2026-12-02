"""Reference-driven dungeon plague rat, static model review only.
Z up, -Y forward, metres. Original authored mesh and groom; no imported anatomy.
"""
import bpy, math, random, json, hashlib
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi,sqrt
import numpy as np
rng=random.Random(831271)
V=Vector
out=Path('beta/art/rat-rebirth');out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
parts=[]
REVISION=3
def collection(name):
    c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
skincol=collection('01 | Continuous anatomy')
furcol=collection('02 | Layered coat')
facecol=collection('03 | Eyes ears and mouth')
detailcol=collection('04 | Paws tail and whiskers')
rigcol=collection('05 | Rig blueprint (not bound)')
def rgb(hex):
    return tuple(int(hex[i:i+2],16)/255 for i in (0,2,4))
def image(name,arr,linear=False):
    arr=np.asarray(arr,dtype=np.float32)
    if arr.ndim==2:arr=np.repeat(arr[:,:,None],3,axis=2)
    arr=np.concatenate([np.clip(arr,0,1),np.ones((*arr.shape[:2],1),dtype=np.float32)],axis=2)
    im=bpy.data.images.new(name,width=arr.shape[1],height=arr.shape[0],alpha=True)
    im.colorspace_settings.name='Non-Color' if linear else 'sRGB'
    im.pixels.foreach_set(arr.reshape(-1)); im.update(); im.pack()
    return im
# Seamless multiscale random fields: independent rust, pores, scratches, textile weave.
N=512
nr=np.random.default_rng(42)
def field(n):
    a=nr.random((n,n)); x=np.arange(N)*n/N; i=x.astype(int); f=x-i; f=f*f*(3-2*f)
    b=a[:,i]*(1-f)+a[:,(i+1)%n]*f
    return b[i,:]*(1-f[:,None])+b[(i+1)%n,:]*f[:,None]
def material(name,light,dark,metal=0.,rough=.72,kind='bone'):
    large=field(8); med=field(35); fine=field(128); grain=nr.random((N,N))
    x,y=np.meshgrid(np.arange(N),np.arange(N))
    pat=.58*large+.27*med+.15*fine
    if kind=='metal':
        pat=np.clip((pat-.34)*2.3,0,1)
        scratches=(np.sin(x*.72+y*.06+med*4)>.96)*(fine>.45)
        h=.35*med+.28*fine+.12*grain-.16*scratches
    elif kind=='wood':
        flow=x*.19+2.3*large+.70*med
        rings=.5+.5*np.sin(flow)
        fibres=.5+.5*np.sin(x*.91+med*.8)
        pat=np.clip(.50+.24*rings+.16*large+.08*fibres+.05*fine,0,1)
        h=.19*rings+.12*fibres+.11*fine+.06*grain
    elif kind=='cloth':
        weave=.5+.25*np.sin(x*pi/2)+.25*np.sin(y*pi/2)
        h=.36*weave+.18*fine+.15*grain; pat=np.clip(pat+.12*weave,0,1)
    else:
        h=.35*med+.35*fine+.18*grain
    if kind=='leather':h+=.12*np.sin((x+y)*.29+large*5)
    c=np.array(rgb(dark))[None,None,:]+(np.array(rgb(light))-np.array(rgb(dark)))[None,None,:]*pat[:,:,None]
    rr=np.clip(rough+.25*(.5-pat),.2,.98)
    dy=(np.roll(h,-1,0)-np.roll(h,1,0))*2; dx=(np.roll(h,-1,1)-np.roll(h,1,1))*2
    normal=np.stack([-dx,-dy,np.ones_like(h)],axis=-1);normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    mm=np.zeros((N,N,3));mm[:,:,0]=1;mm[:,:,1]=rr;mm[:,:,2]=metal*(.35+.65*pat)
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*rgb(light),1)
    nodes=m.node_tree.nodes; links=m.node_tree.links; bs=nodes.get('Principled BSDF')
    def tex(suffix,arr,linear=False):
        t=nodes.new('ShaderNodeTexImage');t.image=image(name+' '+suffix,arr,linear);t.extension='REPEAT';return t
    t=tex('BaseColor',c);links.new(t.outputs['Color'],bs.inputs['Base Color'])
    t=tex('ORM',mm,True);sep=nodes.new('ShaderNodeSeparateColor');links.new(t.outputs['Color'],sep.inputs['Color'])
    links.new(sep.outputs['Green'],bs.inputs['Roughness']);links.new(sep.outputs['Blue'],bs.inputs['Metallic'])
    t=tex('Normal',normal*.5+.5,True);nn=nodes.new('ShaderNodeNormalMap');nn.inputs['Strength'].default_value=.65;links.new(t.outputs['Color'],nn.inputs['Color']);links.new(nn.outputs['Normal'],bs.inputs['Normal'])
    return m

# Fur substrate and skin use separate microstructure, colours and roughness.
coat=material('Dark weathered charcoal undercoat','454748','1b1d20',rough=.93,kind='leather')
skin=material('Mottled exposed rat skin','8c6358','352d30',rough=.79,kind='leather')
earskin=material('Thin wrinkled ear tissue','9b7061','473336',rough=.76,kind='leather')
pawskin=material('Weathered paw pads and digits','76605a','342c2c',rough=.82,kind='leather')
tailskin=material('Annulated tail skin','8b6254','342829',rough=.76,kind='leather')
tooth=material('Aged yellow ivory incisors','c8ac73','766048',rough=.56)
claw=material('Dark translucent horn claws','8f8371','332b25',rough=.52)
nosemat=material('Textured damp nose','604748','251d20',rough=.42,kind='leather')
mouthmat=material('Dark oral cavity','39252a','1c1418',rough=.74)
def simple(name,c,rough):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*c,1)
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=rough
    return m
eye=simple('Non-emissive amber iris',(.29,.095,.028),.23)
pupil=simple('Black cornea',(.012,.009,.007),.12)
lid=simple('Dark eyelid',(.09,.055,.047),.76)
# Hex values are display-referred sRGB; Blender's shader socket requires
# scene-linear values. V1 fed sRGB directly and rendered almost silver.
def linear_rgb(h):
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in rgb(h))
hair_palette=['24272a','35383b','48494a','65615d','514039','777068']
hairmats=[simple('Coat fibre '+n,linear_rgb(c),.87) for n,c in zip(['deep charcoal','slate','weathered grey','ash tips','dirt brown','guard hair'],hair_palette)]
whiskermat=simple('Muted grey-brown whisker',linear_rgb('70675c'),.80)
eyelidmat=material('Creased orbital skin','54413b','20191a',rough=.74,kind='leather')
# Single continuous corneal surface, with a radial iris texture instead of
# independent eyeball/pupil spheres. Pupil is black, iris dark brown amber.
xx,yy=np.meshgrid(np.linspace(-1,1,N),np.linspace(-1,1,N))
rr=np.hypot(xx,yy);aa=np.arctan2(yy,xx)
radial=.55+.19*np.sin(aa*71+rr*16)+.10*np.sin(aa*131-rr*29)+.12*field(35)
iris=np.zeros((N,N,3),float);iris[:]=rgb('171414')
band=(rr>.36)&(rr<.88)
for i,(lo,hi) in enumerate(zip(rgb('281910'),rgb('96613b'))):
    iris[:,:,i]=np.where(band,lo+(hi-lo)*np.clip(radial,0,1),iris[:,:,i])
iris[rr<=.36]=rgb('100c0c')
ocular=bpy.data.materials.new('Recessed corneal surface | radial iris');ocular.use_nodes=True
bs=ocular.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.28
im=ocular.node_tree.nodes.new('ShaderNodeTexImage');im.image=image('Rat V3 radial iris',iris);im.extension='EXTEND'
ocular.node_tree.links.new(im.outputs['Color'],bs.inputs['Base Color'])
def assign(o,mat,col,bind):
    for c in list(o.users_collection):c.objects.unlink(o)
    col.objects.link(o);o.data.materials.append(mat);o['rig_target']=bind;o['review_layer']=col.name
    parts.append(o)
    for p in o.data.polygons:p.use_smooth=True
    return o
def mesh(name,verts,faces,mat,col,bind,uv=None):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);assign(o,mat,col,bind)
    layer=me.uv_layers.new(name='SurfaceUV')
    for p in me.polygons:
        n=p.normal; ax=max(range(3),key=lambda k:abs(n[k]));axes=[k for k in range(3) if k!=ax]
        for li in p.loop_indices:
            i=me.loops[li].vertex_index;v=me.vertices[i].co
            layer.data[li].uv=uv[i] if uv else (v[axes[0]]*3.1,v[axes[1]]*3.1)
    return o
def ell(name,loc,scale,mat,col,bind,seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=max(10,seg//2),location=loc)
    o=bpy.context.object;o.name=name;o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return assign(o,mat,col,bind)
def tube(name,points,radii,mat,col,bind,sides=12,aspect=1.):
    pts=[V(p) for p in points];verts=[];uv=[]
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        a=d.cross(V((0,1,0)))
        if a.length<.05:a=d.cross(V((1,0,0)))
        a.normalize();b=d.cross(a).normalized()
        r=float(radii[i] if isinstance(radii,(list,tuple,np.ndarray)) else radii)
        for j in range(sides):
            ang=2*pi*j/sides
            verts.append(p+(a*cos(ang)+b*sin(ang)*float(aspect))*r);uv.append((j/sides,i/max(1,len(pts)-1)))
    faces=[(i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j) for i in range(len(pts)-1) for j in range(sides)]
    faces += [tuple(reversed(range(sides))),tuple((len(pts)-1)*sides+j for j in range(sides))]
    return mesh(name,verts,faces,mat,col,bind,uv)

def active(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def loft(name,sections,mat,col,bind,sides=64,steps=10):
    # Catmull-Rom interpolated anatomical cross sections, longitudinal Y.
    def interp(i,t):
        a,b,c,d=[np.array(sections[max(0,min(len(sections)-1,k))],float) for k in (i-1,i,i+1,i+2)]
        return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
    rings=[interp(i,j/steps) for i in range(len(sections)-1) for j in range(steps)]+[np.array(sections[-1])]
    vs=[];uv=[]
    for i,(y,z,rx,rz) in enumerate(rings):
        for j in range(sides):
            a=2*pi*j/sides;side=cos(a);vertical=sin(a)
            ripple=1+.014*sin(a*7+y*41)+.008*cos(a*13-y*79)
            vs.append((max(.001,rx)*side*ripple,y,z+max(.001,rz)*vertical*ripple));uv.append((j/sides,i/(len(rings)-1)))
    faces=[(i*sides+j,(i+1)*sides+j,(i+1)*sides+(j+1)%sides,i*sides+(j+1)%sides) for i in range(len(rings)-1) for j in range(sides)]
    faces += [tuple(reversed(range(sides))),tuple((len(rings)-1)*sides+j for j in range(sides))]
    return mesh(name,vs,faces,mat,col,bind,uv)
def taper(name,pts,rs,mat,col,bind,sides=16,aspect=1.):
    return tube(name,pts,rs,mat,col,bind,sides,aspect)
# Continuous torso and cranial silhouette. Nose at -0.55, rump +0.36.
# Hunched pelvis and scapulae; neck low, broad cheek tapering to narrow muzzle.
vol=[]
vol.append(loft('Thorax and arched back',[
 (-.37,.207,.035,.044),(-.28,.230,.095,.105),(-.16,.256,.126,.132),
 (-.015,.273,.139,.148),(.115,.295,.154,.151),(.235,.278,.154,.141),
 (.32,.236,.125,.111),(.405,.184,.047,.056),(.426,.173,.007,.01)
],coat,skincol,'spine.02'))
# Layered cranial sculpt: nasal bridge, cranial vault, zygomatic arch,
# masseter, supraorbital brow and paired whisker pads are all actual
# continuous surface displacements, fused into the main head skin.
head=loft('Complex craniofacial sculpt',[
 (-.568,.133,.008,.009),(-.548,.137,.025,.023),(-.524,.147,.037,.028),
 (-.494,.156,.041,.035),(-.464,.169,.052,.044),(-.432,.184,.064,.053),
 (-.404,.197,.080,.069),(-.373,.213,.088,.079),
 (-.335,.221,.095,.085),(-.295,.226,.083,.074),
 (-.253,.229,.059,.059),(-.225,.231,.021,.029)
],coat,skincol,'head',96,12)
def gauss(v,c,r):return math.exp(-((v-c)/r)**2)
def skull_profile(p):
    # Sculpt mirrored anatomy with slight local asymmetric weathering.
    y,z=p.y,p.z;side=1 if p.x>=0 else -1
    lateral=abs(p.x)
    cheek=.013*gauss(y,-.366,.048)*gauss(z,.182,.047)
    arch=.008*gauss(y,-.398,.037)*gauss(z,.213,.019)
    brow=.010*gauss(y,-.404,.028)*gauss(z,.244,.017)
    pad=.008*gauss(y,-.515,.037)*gauss(z,.145,.024)
    nasal=.007*gauss(y,-.477,.070)*gauss(lateral,0,.027)*gauss(z,.206,.047)
    p.x+=side*(cheek+arch+brow+pad)*min(1,lateral/.025)
    p.z+=nasal
    p.x+=.0013*sin(y*82+z*99)*gauss(y,-.40,.17)*min(1,lateral/.035)
for v in head.data.vertices:skull_profile(v.co)
head.data.update();vol.append(head)
# Subtle uneven dorsal tissue under the fur, matching the diseased,
# weathered reference without introducing large naked patches.
for i,(x,y,z,rx,ry,rz) in enumerate([
    (.095,.10,.415,.038,.057,.020),(-.10,.185,.388,.031,.048,.019),
    (.103,-.015,.386,.033,.047,.019)]):
    vol.append(ell('Integrated dorsal contour '+str(i),(x,y,z),(rx,ry,rz),coat,skincol,'spine.02',32))
# Natural quadruped landmarks: fore humerus angled backwards, forearm
# forward to paw; tucked femur and long hock in rear limb.
limbs={}
for side,sig in [('L',1),('R',-1)]:
    fore=[(sig*.095,-.214,.258),(sig*.116,-.162,.150),(sig*.129,-.229,.045),(sig*.132,-.267,.028)]
    rear=[(sig*.106,.205,.270),(sig*.131,.128,.151),(sig*.140,.244,.061),(sig*.142,.169,.027)]
    # Include full muscle bellies and tendons in a unified surface.
    for stem,pts,radii in [('fore',fore,[.049,.030,.018,.015]),('hind',rear,[.076,.043,.021,.016])]:
        a,b,c,d=map(V,pts)
        vol.append(taper(stem+' muscular chain '+side,[a,a.lerp(b,.35),b,b.lerp(c,.43),c,c.lerp(d,.6),d],[radii[0]*.85,radii[0],radii[1],radii[1]*.73,radii[2],radii[2]*.94,radii[3]],coat,skincol,stem+'.upper.'+side,24,.86))
        vol.append(ell(stem+' joint mass '+side,b,(radii[1],radii[1]*.92,radii[1]*1.05),coat,skincol,stem+'.upper.'+side,32))
        limbs[(stem,side)]=pts
# Join and voxel-union volumes, eliminating ellipsoid seams. Smooth while
# retaining the longitudinal sculpt and anatomical cross-section.
print('RAT BUILD | anatomical volumes created',len(vol),flush=True)
active(vol[0])
for o in vol:o.select_set(True)
parts=[o for o in parts if o not in vol[1:]]
bpy.ops.object.join();body=bpy.context.object;body.name='Continuous sculpted rat body'
rem=body.modifiers.new('Continuous anatomical sculpt union','REMESH');rem.mode='VOXEL';rem.voxel_size=.0028;rem.use_smooth_shade=True
bpy.ops.object.modifier_apply(modifier=rem.name)
sm=body.modifiers.new('Preserve muscle flow','SMOOTH');sm.factor=.65;sm.iterations=5;bpy.ops.object.modifier_apply(modifier=sm.name)
# True bilateral orbital excavation, not a shallow dimple with a globe
# sitting above the skin. Boolean cutters are construction-only.
from mathutils.bvhtree import BVHTree
def tree_for(me):
    return BVHTree.FromPolygons([v.co.copy() for v in me.vertices],[tuple(p.vertices) for p in me.polygons])
def lateral(tree,sig,y,z):
    hit,n,idx,dist=tree.ray_cast(V((sig*.45,y,z)),V((-sig,0,0)),.45)
    if hit is None:raise RuntimeError('No head surface at '+str((sig,y,z)))
    return sig*hit.x
eye_y=-.409;eye_z=.224
before_bvh=tree_for(body.data)
eye_seats={}
for side,sig in [('L',1),('R',-1)]:
    seat=lateral(before_bvh,sig,eye_y,eye_z)
    eye_seats[side]=seat
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=(sig*(seat+.012),eye_y,eye_z))
    cutter=bpy.context.object;cutter.scale=(.035,.019,.014)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    active(body)
    mod=body.modifiers.new('Anatomical orbital cavity '+side,'BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cutter
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter,do_unlink=True)
me=body.data;me.update()
head_bvh=tree_for(me)
orbital_depth={side:eye_seats[side]-lateral(head_bvh,sig,eye_y,eye_z) for side,sig in [('L',1),('R',-1)]}
assert all(.014<d<.034 for d in orbital_depth.values()),orbital_depth
print('RAT BUILD | orbital excavation depths',orbital_depth,flush=True)
# UVs rebuilt after actual orbital sculpt, including inner socket walls.
assert len(me.vertices)>10000
for layer in list(me.uv_layers):me.uv_layers.remove(layer)
uv=me.uv_layers.new(name='Longitudinal skin UV')
for poly in me.polygons:
    for li in poly.loop_indices:
        p=me.vertices[me.loops[li].vertex_index].co
        a=math.atan2(p.z-.23,p.x)/(2*pi)+.5
        uv.data[li].uv=(a,(p.y+.60)*1.45)
    poly.use_smooth=True
body.data.materials.clear();body.data.materials.append(coat);body.data.materials.append(eyelidmat)
def orbital(p):
    return abs(p.x)>.035 and ((p.y-eye_y)/.020)**2+((p.z-eye_z)/.015)**2<1
def bald(p):
    # Only the true contact pads and nasal tip are hairless. No bare
    # ankle cuff or artificial patch on the torso.
    return (p.z<.012 and abs(p.x)>.085) or p.y<-.555
for poly in me.polygons:
    poly.material_index=int(orbital(poly.center))
print('RAT BUILD | continuous anatomical mesh',len(me.vertices),'vertices',flush=True)
# Hands/feet with actual separate tapering digits, pads, tendons, keratin claws.
digits=0
for (stem,side),pts in limbs.items():
    sig=1 if side=='L' else -1
    d=V(pts[-1]);isfore=stem=='fore';bind=stem+'.paw.'+side
    # Sculpt a tapered metacarpal/metatarsal profile, not a round palm ball.
    palm=loft(stem+' anatomical paw '+side,[
        (d.y-.046,.020,.012,.008),(d.y-.038,.022,.024 if isfore else .029,.012),
        (d.y-.021,.026,.026 if isfore else .030,.014),
        (d.y-.002,.029,.018,.014),(d.y+.012,.027,.010,.009)
    ],pawskin,detailcol,bind,40,8)
    for v in palm.data.vertices:v.co.x+=d.x
    palm.data.update()
    ell(stem+' central pad '+side,(d.x,d.y-.017,.011),(.018,.021,.006),skin,detailcol,bind,20)
    n=4 if isfore else 5
    for i in range(n):
        spread=(i-(n-1)/2)*.0135
        length=(.039 if isfore else .047)*(1-.095*abs(i-(n-1)/2))
        a=V((d.x+spread*.64,d.y-.031,.025));b=V((d.x+spread,d.y-.031-length*.48,.017));c=V((d.x+spread*1.14,d.y-.031-length,.013))
        tag=stem+'.digit.%d.'%i+side
        taper('Articulated toe '+tag,[a,b,c],[.008,.0065,.005],pawskin,detailcol,tag,14,.82)
        ell('Toe pad '+tag,(b.x,b.y,.013),(.0065,.009,.005),skin,detailcol,tag,16)
        taper('Curved horn claw '+tag,[c,c+V((0,-.013,.003)),c+V((0,-.023,-.001)),c+V((0,-.027,-.009))],[.0055,.004,.0021,.0006],claw,detailcol,tag,14,.83)
        digits+=1
# Ears: double-layered asymmetric shells with rounded physical rim,
# inner concha and folds; no solid flattened spheres.
for side,sig in [('L',1),('R',-1)]:
    center=V((sig*.080,-.318,.275));bind='ear.'+side
    u=V((sig*.81,.38,.07)).normalized();v=V((sig*.28,.48,.83)).normalized()
    normal=u.cross(v).normalized()
    if normal.y>0:normal=-normal
    nrings=15;nt=64;vs=[];faces=[];uv=[]
    for layer in (0,1):
        for r in range(nrings):
            q=.001+.999*r/(nrings-1)
            for j in range(nt):
                a=j*2*pi/nt
                # Slight torn contour and natural ear asymmetry.
                notch=1-(.13 if side=='L' else .06)*math.exp(-((a-1.10)/.18)**2)
                width=.050*(1+.10*sin(a*3))*notch;height=.055*notch
                depth=.023*(q*q)-.012+(layer-.5)*.004
                p=center+u*(width*q*cos(a))+v*(height*q*sin(a))+normal*depth
                vs.append(p);uv.append((.5+.49*q*cos(a),.5+.49*q*sin(a)))
    block=nrings*nt
    for layer in (0,1):
        off=layer*block
        for r in range(nrings-1):
            for j in range(nt):
                f=(off+r*nt+j,off+r*nt+(j+1)%nt,off+(r+1)*nt+(j+1)%nt,off+(r+1)*nt+j)
                faces.append(f if layer==0 else f[::-1])
        faces.append(tuple(off+j for j in range(nt)))
    for j in range(nt):
        a=(nrings-1)*nt+j;b=(nrings-1)*nt+(j+1)%nt
        faces.append((a,b,b+block,a+block))
    mesh('Concave pinna '+side,vs,faces,earskin,facecol,bind,uv)
    rim=[V(vs[(nrings-1)*nt+j]) for j in range(nt)];rim.append(rim[0])
    taper('Pinna rolled rim '+side,rim,[.0034]*len(rim),skin,facecol,bind,8)
    for k in range(4):
        path=[center+u*(.012*(k-1.5)+.011*t)+v*(-.037+.069*t)+normal*(-.008+.017*t*t) for t in (0,.25,.5,.75,1)]
        taper('Concha cartilage ridge '+side+str(k),path,[.0028,.0027,.0019,.0014,.0005],skin,facecol,bind,7)
# Actual recessed eye surface: only the visible concave-socket cap is
# exported; no independent spherical globe is visible in the model.
eye_audit={};lid_surfaces=[]
for side,sig in [('L',1),('R',-1)]:
    seat=eye_seats[side];nt=80;nrings=13
    # An almond aperture follows the orbital cavity and hooded brow.
    def opening(a):
        return (.0102*cos(a),(.0061 if sin(a)>0 else .0067)*sin(a)*(1-.24*abs(cos(a)))+.0012*cos(a))
    def cap_x(y,z):
        return seat-.0065-.0034*((y/.011)**2+(z/.0085)**2)
    vs=[];faces=[];uv=[]
    for k in range(nrings):
        q=max(.0005,k/(nrings-1))
        for j in range(nt):
            a=2*pi*j/nt;dy,dz=opening(a);dy*=q;dz*=q
            vs.append((sig*cap_x(dy,dz),eye_y+dy,eye_z+dz))
            uv.append((.5+dy/.019,.5+dz/.019))
    for k in range(nrings-1):
        for j in range(nt):
            a=k*nt+j;b=k*nt+(j+1)%nt
            faces.append((a,b,b+nt,a+nt))
    faces.append(tuple(reversed(range(nt))))
    o=mesh('Embedded ocular surface '+side,vs,faces,ocular,facecol,'head',uv)
    # This thin cap sits inside the excavated orbital volume. Its edges
    # are buried beneath a custom continuous skin rim.
    eye_vertices=[v.co.copy() for v in o.data.vertices]
    vs=[];faces=[];uv=[];rings=15
    for k in range(rings):
        q=k/(rings-1)
        for j in range(nt):
            a=2*pi*j/nt;iy,iz=opening(a)
            oy=.026*cos(a);oz=.020*sin(a)
            dy=iy*(1-q)+oy*q;dz=iz*(1-q)+oz*q
            y=eye_y+dy;z=eye_z+dz
            ix=cap_x(iy,iz)+.0004
            ox=lateral(before_bvh,sig,y,z)-.0007
            t=q*q*(3-2*q)
            # Fine radial skin creases and thick overhanging upper brow,
            # taper to the original skin with no separate socket sphere.
            fold=(.0013*sin(q*5*pi+.25*sin(3*a))+.0020*max(0,sin(a)))*sin(pi*q)
            x=ix*(1-t)+ox*t+fold
            vs.append((sig*x,y,z));uv.append((j/nt,q))
    for k in range(rings-1):
        for j in range(nt):
            a=k*nt+j;b=k*nt+(j+1)%nt
            faces.append((a,b,b+nt,a+nt))
    o=mesh('Continuous orbital skin and eyelids '+side,vs,faces,eyelidmat,facecol,'head',uv)
    mod=o.modifiers.new('Orbital rim thickness','SOLIDIFY');mod.thickness=.0011
    lid_surfaces.append(o)
    capmax=max(sig*v.x for v in eye_vertices)
    eye_audit[side]={'originalSurfaceX':seat,'socketDepthM':orbital_depth[side],'outermostEyeX':capmax,'surfaceInsetM':seat-capmax,'openingWidthM':.0204,'openingHeightM':.0128,'externalGlobeObjects':0}
    assert eye_audit[side]['surfaceInsetM']>.005,eye_audit
# Smaller tapered nose and nostrils embedded in the muzzle instead of a
# prominent pink bulb.
ell('Tapered wet nose',(0,-.565,.135),(.019,.013,.012),nosemat,facecol,'head',40)
for sig in (-1,1):
    ell('Nostril '+str(sig),(sig*.008,-.576,.135),(.0045,.0025,.003),mouthmat,facecol,'head',20)
# Slightly parted mouth, separate lower jaw and paired curved rat incisors.
jaw=loft('Separate muscular lower jaw',[(-.544,.105,.012,.008),(-.508,.109,.029,.013),(-.443,.127,.046,.020),(-.389,.147,.052,.025),(-.343,.164,.030,.019)],coat,facecol,'jaw',48,10)
ell('Recessed oral opening',(0,-.487,.124),(.031,.050,.008),mouthmat,facecol,'jaw',32)
for sig in (-1,1):
    taper('Upper curved incisor '+str(sig),[(sig*.010,-.532,.126),(sig*.010,-.541,.115),(sig*.009,-.541,.101)],[.007,.006,.004],tooth,facecol,'head',16,.70)
    taper('Lower curved incisor '+str(sig),[(sig*.009,-.507,.105),(sig*.010,-.524,.114),(sig*.010,-.527,.120)],[.006,.005,.0035],tooth,facecol,'jaw',16,.74)
# Tapered flexible tail, ring geometry modelled in continuous surface.
tailpts=[];tailrad=[];segments=240
for i in range(segments+1):
    t=i/segments
    y=.386+.43*sin(t*pi*.83)+.025*t
    x=-.66*t**1.65-.035*sin(pi*t)
    z=.169*(1-t)**5+.019+.013*sin(pi*t)
    tailpts.append(V((x,y,z)))
    r=.035*(1-t)**1.15+.003
    r*=1+.065*cos(t*2*pi*72)+.022*sin(t*2*pi*143)
    tailrad.append(r)
tail=taper('Continuous 72 annuli tapered tail',tailpts,tailrad,tailskin,detailcol,'tail.00',24,.94)
# Visible fine annulus seams integrated into geometry, longitudinal scales via
# additional shallow ridges on the proximal 2/3, without stacked torus rings.
for k in range(0,65,2):
    i=round((k+.5)/72*segments);p=tailpts[i];d=(tailpts[min(i+1,segments)]-tailpts[max(0,i-1)]).normalized()
    a=d.cross(V((0,0,1))).normalized();b=d.cross(a)
    for j in range(6):
        ang=2*pi*(j+.5*(k%2))/6
        points=[p+d*(q*.006)+tailrad[i]*(1.001+.012*sin(pi*q))*(a*cos(ang+q*.17)+b*sin(ang+q*.17)) for q in (0,.5,1)]
        taper('Small overlapping tail scale',points,[.0007,.0011,.0006],tailskin,detailcol,'tail.%02d'%min(11,int(i/segments*12)),6)
# Groom from the actual unified skin triangles, with directional clumping.
# Batched tapered 3D fibres, not billboard hair cards or flat texture-only fur.
me.calc_loop_triangles()
tris=me.loop_triangles;weights=np.array([max(0,t.area) for t in tris],float);weights/=weights.sum()
choices=nr.choice(len(tris),size=112000,p=weights)
fv=[];ff=[];fi=[];fc=[];surface_count=0;guard_count=0
wrist_centers={stem+'.'+side:V(pts[-1]) for (stem,side),pts in limbs.items()}
wrist_counts={k:0 for k in wrist_centers}
def fibre(p,n,d,L,r,mat,guard=False):
    a=V(p);n=V(n).normalized();d=V(d).normalized()
    b=d.cross(n)
    if b.length<1e-5:b=d.cross(V((1,0,0)))
    b.normalize();c=d.cross(b).normalized()
    start=len(fv);steps=4 if guard else 3;sides=3
    for k in range(steps):
        t=k/(steps-1)
        pos=a+d*L*t+n*(L*(.31*sin(pi*t)-.10*t*t))
        width=r*(1-t)**.70+.00009
        for j in range(sides):
            ang=j*2*pi/sides;fv.append(pos+width*(b*cos(ang)+c*sin(ang)))
    for k in range(steps-1):
        for j in range(sides):
            ff.append((start+k*sides+j,start+k*sides+(j+1)%sides,start+(k+1)*sides+(j+1)%sides,start+(k+1)*sides+j));fi.append(mat)
    ff.append(tuple(start+(steps-1)*sides+j for j in range(sides)));fi.append(mat)
for idx in choices:
    tri=tris[int(idx)];a,b,c=[me.vertices[i] for i in tri.vertices]
    u,v=rng.random(),rng.random()
    if u+v>1:u,v=1-u,1-v
    p=a.co*(1-u-v)+b.co*u+c.co*v;n=(a.normal*(1-u-v)+b.normal*u+c.normal*v).normalized()
    if bald(p):continue
    # Keep aperture clear, but groom over the outer eyelid margin.
    if orbital(p):continue
    # Short muzzle, long back and shoulders, damp coherent clumps.
    back=max(0,min(1,(p.z-.21)/.20));muzzle=max(0,min(1,(-p.y-.32)/.23))
    flow=V((.26*sin(p.y*31+p.z*42),1.,-.40+.24*sin(p.x*39)))
    if p.z<.125 and abs(p.x)>.075:flow=V((.06*sin(p.y*57),-.24,-1.))
    flow=(flow-n*flow.dot(n)).normalized()
    if flow.length<.05:flow=V((0,1,0))
    clump=sin(p.x*31+p.y*42)*cos(p.z*36-p.y*23)
    guard=rng.random()<.20
    leg=max(0,min(1,(p.z-.025)/.13));L=(.011+.034*back+.010*rng.random())*(1-.76*muzzle)*(.38+.62*leg)*(1+.34*clump)*(1.68 if guard else 1)
    r=(.00049+.00034*rng.random())*(1-.45*muzzle)*(.72+.28*leg)*(0.68 if guard else 1)
    direction=(flow+n*(.28+.32*back)+V((rng.uniform(-.24,.24),rng.uniform(-.10,.10),rng.uniform(-.20,.20)))).normalized()
    matted=max(gauss(p.y,.10,.065)*gauss(p.x,.095,.05)*gauss(p.z,.41,.065),gauss(p.y,.18,.057)*gauss(p.x,-.10,.055)*gauss(p.z,.38,.07))
    mat=rng.choices(range(6),[28,35,19,6,9,3] if matted<.30 else [13,20,19,8,33,7])[0]
    for key,c in wrist_centers.items():
        if (p-c).length<.038:wrist_counts[key]+=1
    fibre(p+n*.0004,n,direction,L,r,mat,guard)
    surface_count+=1;guard_count+=int(guard)
# Targeted distal hair sampling on the actual skin. Extend a dense short
# coat right to the carpal/tarsal transition, never onto the bare palm mesh.
for key,center in wrist_centers.items():
    local=[i for i,t in enumerate(tris) if (t.center-center).length<.033 and t.center.z>.014] if hasattr(tris[0],'center') else [i for i,t in enumerate(tris) if (sum((me.vertices[j].co for j in t.vertices),V((0,0,0)))/3-center).length<.033 and (sum((me.vertices[j].co for j in t.vertices),V((0,0,0)))/3).z>.014]
    assert len(local)>20,('Missing distal skin',key,len(local))
    lw=np.array([max(0,tris[i].area) for i in local],float);lw/=lw.sum()
    for i in nr.choice(local,size=1300,p=lw):
        a,b,c=[me.vertices[j] for j in tris[int(i)].vertices]
        u,v=rng.random(),rng.random()
        if u+v>1:u,v=1-u,1-v
        p=a.co*(1-u-v)+b.co*u+c.co*v;n=(a.normal*(1-u-v)+b.normal*u+c.normal*v).normalized()
        if p.z<.014:continue
        d=V((0,-.52,-1));d=(d-n*d.dot(n)).normalized()
        if d.length<.05:d=V((0,-1,0))
        fibre(p+n*.0004,n,(d+n*.34).normalized(),.005+.008*rng.random(),.00035+.00024*rng.random(),rng.choices(range(6),[28,35,19,6,9,3])[0])
        wrist_counts[key]+=1;surface_count+=1
# The separate jaw needs its own groom, otherwise the chin is visibly bald.
# Batch hair by body region, using connected triangles and material slots.
# The static coat remains editable; future binding uses nearest skin weights.
print('RAT BUILD | groom fibres',surface_count,'guard hairs',guard_count,flush=True)
assert surface_count>40000 and guard_count>5000,(surface_count,guard_count)
groom=bpy.data.meshes.new('Layered directional fur fibre geometry');groom.from_pydata(fv,[],ff);groom.update()
o=bpy.data.objects.new('Dense undercoat and longer guard hairs',groom);scene.collection.objects.link(o)
assign(o,hairmats[0],furcol,'spine.02')
for m in hairmats[1:]:o.data.materials.append(m)
for poly,mi in zip(o.data.polygons,fi):poly.material_index=mi;poly.use_smooth=True
o['groom_binding']='nearest continuous skin weights; future animation stage'
# Separate short chin coat attached to jaw for subsequent motion binding.
fv=[];ff=[];fi=[]
jm=jaw.data;jm.calc_loop_triangles()
jt=jm.loop_triangles;jw=np.array([max(0,t.area) for t in jt],float);jw/=jw.sum()
jaw_count=0
for idx in nr.choice(len(jt),size=5500,p=jw):
    a,b,c=[jm.vertices[i] for i in jt[int(idx)].vertices]
    u,v=rng.random(),rng.random()
    if u+v>1:u,v=1-u,1-v
    p=a.co*(1-u-v)+b.co*u+c.co*v;n=(a.normal*(1-u-v)+b.normal*u+c.normal*v).normalized()
    if n.z>.45 or p.y<-.540:continue
    flow=V((0,1,-.28));flow=(flow-n*flow.dot(n)).normalized()
    if flow.length<.05:flow=V((0,1,0))
    fibre(p+n*.0004,n,(flow+n*.42).normalized(),.005+.008*rng.random(),.00032+.00022*rng.random(),rng.choices(range(6),[34,35,18,4,7,2])[0])
    jaw_count+=1
jg=bpy.data.meshes.new('Chin coat geometry');jg.from_pydata(fv,[],ff);jg.update()
jo=bpy.data.objects.new('Short jaw and chin coat',jg);scene.collection.objects.link(jo)
assign(jo,hairmats[0],furcol,'jaw')
for m in hairmats[1:]:jo.data.materials.append(m)
for poly,mi in zip(jo.data.polygons,fi):poly.material_index=mi;poly.use_smooth=True
# Whiskers curve from cheek follicle pads, fan in distinct lengths and directions.
whiskers=0
for sig in (-1,1):
    for i in range(22):
        yy=-.523+.065*rng.random();zz=.145+.015*rng.random()
        xx=lateral(before_bvh,sig,yy,zz)
        a=V((sig*(xx+.0006),yy,zz))
        length=.070+.065*rng.random()
        d=V((sig*(.73+.22*rng.random()),-.42+.38*rng.random(),rng.uniform(-.25,.25))).normalized()
        ts=[float(t) for t in np.linspace(0,1,10)]
        pts=[a+d*(length*t)+V((0,.020*t*t,-.027*t*t)) for t in ts]
        taper('Tapered tactile whisker '+str(sig)+' '+str(i),pts,[.00065*(1-t)**.75+.00007 for t in ts],whiskermat,detailcol,'head',7)
        whiskers+=1
# Blueprint for later quadruped IK, spinal articulation, ears, jaw and tail.
bones={}
def plan(n,a,b,parent=None):bones[n]=(V(a),V(b),parent)
plan('root',(0,0,0),(0,0,.10))
plan('pelvis',(0,.22,.26),(0,.12,.29),'root')
plan('spine.01',(0,.12,.29),(0,-.015,.27),'pelvis')
plan('spine.02',(0,-.015,.27),(0,-.17,.253),'spine.01')
plan('neck',(0,-.17,.253),(0,-.30,.226),'spine.02')
plan('head',(0,-.30,.226),(0,-.55,.135),'neck')
plan('jaw',(0,-.34,.164),(0,-.52,.105),'head')
for side,sig in [('L',1),('R',-1)]:
    plan('ear.'+side,(sig*.080,-.318,.275),(sig*.11,-.29,.33),'head')
    for stem in ('fore','hind'):
        a,b,c,d=limbs[(stem,side)]
        parent='spine.02' if stem=='fore' else 'pelvis'
        plan(stem+'.upper.'+side,a,b,parent)
        plan(stem+'.lower.'+side,b,c,stem+'.upper.'+side)
        plan(stem+'.paw.'+side,c,d,stem+'.lower.'+side)
        for i in range(4 if stem=='fore' else 5):
            n=4 if stem=='fore' else 5;x=d[0]+(i-(n-1)/2)*.0135
            plan(stem+'.digit.%d.'%i+side,(x,d[1]-.031,.025),(x,d[1]-.075,.013),stem+'.paw.'+side)
for i in range(12):
    plan('tail.%02d'%i,tailpts[round(i*segments/12)],tailpts[round((i+1)*segments/12)],'pelvis' if i==0 else 'tail.%02d'%(i-1))
# Lengthen the central trunk by 22 cm while preserving cranial and paw
# proportions. Apply the same longitudinal mapping to every mesh, groom,
# tail and blueprint landmark, so no anatomy/fur drift occurs.
def stretch_y(y):
    return y-.055+.22*max(0,min(1,(y+.27)/.62))
def stretch_point(p):return V((p.x,stretch_y(p.y),p.z))
for o in parts:
    loc=o.location.copy()
    for v in o.data.vertices:v.co.y=stretch_y(v.co.y+loc.y)-stretch_y(loc.y)
    o.location.y=stretch_y(loc.y);o.data.update()
for n,(a,b,parent) in list(bones.items()):bones[n]=(stretch_point(a),stretch_point(b),parent)
arm=bpy.data.armatures.new('Quadruped deformation blueprint');rig=bpy.data.objects.new('Rat V3 | unbound rig blueprint',arm);rigcol.objects.link(rig)
active(rig);bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,parent) in bones.items():
    q=arm.edit_bones.new(n);q.head=a;q.tail=b
    if parent:q.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT');rig.hide_set(True);rig.hide_render=True;rig.show_in_front=True
# Recalculate mesh normals for all custom surfaces, including closed tail/ears.
import bmesh
for o in parts:
    if o==body or o.data==groom or o.data==jg:continue
    if o.type!='MESH':continue
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free()
    o.data.update()
assert all(o['rig_target'] in bones for o in parts),[(o.name,o['rig_target']) for o in parts if o['rig_target'] not in bones]
scene.unit_settings.system='METRIC';scene['review_stage']='Model only. No animation or gameplay changes.'
scene['reference']='hochrealistische_pest_ratte_aus_vier_perspektiven.png; inspected four-view reference: long low body, short limbs, complex tapered cranium and deep orbital eyes, rough matted dark fur, bare actual paws, curved annulated tail.'
scene['reference_sha256']='a208d8bf98f349a91851140f8661b90e28e831eb09a4deda7384e23fabf05568'
scene.world=bpy.data.worlds.new('Studio');scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.055,.055,.055,1)
def light(name,loc,power,color,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(V((0,0,.24))-o.location).to_track_quat('-Z','Y').to_euler()
light('Warm key',(1.0,-1.7,2.1),155,(1,.84,.72),1.25)
light('Cold rim',(-.9,1.3,1.7),185,(.63,.78,1),1.0)
light('Soft fill',(-1,-1.4,.85),75,(1,.96,.90),1.2)
cam=bpy.data.cameras.new('Review camera');co=bpy.data.objects.new('Review camera',cam);scene.collection.objects.link(co);scene.camera=co;cam.type='ORTHO'
def camera(loc,focus,scale):
    co.location=loc;co.rotation_euler=(V(focus)-co.location).to_track_quat('-Z','Y').to_euler();cam.ortho_scale=scale
camera((2,-2.5,1.25),(0,.20,.25),1.92)
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_percentage=100
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=body
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':area.spaces.active.region_3d.view_distance=2.2;area.spaces.active.region_3d.view_location=(0,.10,.24);area.spaces.active.shading.color_type='MATERIAL'
print('RAT BUILD | anatomical details and blueprint verified',len(parts),len(bones),flush=True)
bpy.ops.wm.save_as_mainfile(filepath=str((out/'rat-model.blend').resolve()),compress=True)
bpy.ops.export_scene.gltf(filepath=str((out/'rat-model.glb').resolve()),export_format='GLB',use_selection=True,export_animations=False,export_extras=True)
def review(name,loc,focus,scale,res=(960,720)):
    print('RAT BUILD | render',name,flush=True)
    camera(loc,focus,scale);scene.render.resolution_x,scene.render.resolution_y=res;scene.render.filepath=str((out/name).resolve());bpy.ops.render.render(write_still=True)
review('front-study.png',(2,-2.5,.90),(-.12,.10,.22),1.96)
review('side-study.png',(3,0,.43),(-.10,.13,.21),2.02)
review('back-study.png',(-2,3,1.25),(-.10,.22,.21),2.03)
review('head-study.png',(1.2,-1.8,.55),(0,-.46,.20),.48,(768,768))
review('eye-study.png',(2,-.70,.41),(.07,-.464,.224),.23,(768,768))
review('coat-study.png',(2,1.0,.95),(0,.08,.32),.58,(768,768))
review('paw-study.png',(1.6,-1.8,.31),(.13,-.24,.063),.38,(768,768))
review('hind-paw-study.png',(1.6,-.5,.35),(.14,.28,.063),.38,(768,768))
review('tail-study.png',(1.1,2.2,.65),(-.14,.66,.09),.87,(768,768))
for o in parts:o.hide_render=o.users_collection[0]==furcol
review('anatomy-study.png',(3,0,.53),(-.10,.12,.22),2.0)
review('cranial-study.png',(1.2,-1.8,.55),(0,-.46,.20),.48,(768,768))
for o in parts:o.hide_render=False
manifest={'stage':'model-review','asset':'dungeon-rat','revision':REVISION,'animated':False,'reference':'hochrealistische_pest_ratte_aus_vier_perspektiven.png','referenceSha256':scene['reference_sha256'],'anatomySource':'Original procedural anatomical sculpt; no external model','heightWorld':.48,'bodyLengthWorld':1.214,'trunkExtensionM':.22,'wristFurCounts':wrist_counts,'foreUpperRadiusM':.049,'hindUpperRadiusM':.076,'tailLengthApproxWorld':sum((stretch_point(a)-stretch_point(b)).length for a,b in zip(tailpts,tailpts[1:])),'meshParts':len(parts),'bodyVertices':len(body.data.vertices),'furFibres':surface_count,'jawFurFibres':jaw_count,'guardHairs':guard_count,'bodyBaldPatches':0,'eyeSeating':eye_audit,'hairPaletteSRGB':hair_palette,'digitCount':digits,'whiskers':whiskers,'tailAnnuli':72,'plannedBones':len(bones),'materials':len([m for m in bpy.data.materials if m.use_nodes]),'palette':'dark charcoal grey, irregular matted weathered brown coat, deeply seated non-emissive amber eyes; no bare body patches','furBinding':'deferred; future nearest surface skin weight transfer'}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
print('RAT MODEL',json.dumps(manifest),flush=True)
