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
REVISION=2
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
coat=material('Dark charcoal-grey dense undercoat','424950','181d23',rough=.93,kind='leather')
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
hair_palette=['20252a','30373e','424a51','585b5c','393638','686967']
hairmats=[simple('Coat fibre '+n,linear_rgb(c),.87) for n,c in zip(['deep charcoal','slate','weathered grey','ash tips','dirt brown','guard hair'],hair_palette)]
whiskermat=simple('Muted grey-brown whisker',linear_rgb('70675c'),.80)
eyelidmat=material('Fitted dark eyelid skin','413b3c','201b1e',rough=.67,kind='leather')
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
 (-.37,.223,.035,.044),(-.28,.263,.102,.113),(-.16,.306,.129,.143),
 (-.015,.318,.142,.153),(.115,.332,.157,.157),(.235,.310,.158,.147),
 (.32,.260,.128,.116),(.405,.211,.047,.061),(.426,.197,.007,.01)
],coat,skincol,'spine.02'))
vol.append(loft('Wedge-shaped cranium and muzzle',[
 (-.568,.153,.009,.010),(-.545,.157,.028,.021),(-.50,.172,.040,.032),
 (-.443,.192,.060,.054),(-.385,.221,.087,.078),(-.326,.239,.094,.093),
 (-.268,.247,.080,.082),(-.23,.250,.035,.04)
],coat,skincol,'head'))
# Natural quadruped landmarks: fore humerus angled backwards, forearm
# forward to paw; tucked femur and long hock in rear limb.
limbs={}
for side,sig in [('L',1),('R',-1)]:
    fore=[(sig*.103,-.211,.300),(sig*.130,-.152,.202),(sig*.143,-.248,.064),(sig*.150,-.298,.033)]
    rear=[(sig*.112,.205,.306),(sig*.145,.111,.193),(sig*.151,.282,.095),(sig*.156,.190,.032)]
    # Include full muscle bellies and tendons in a unified surface.
    for stem,pts,radii in [('fore',fore,[.061,.043,.024,.019]),('hind',rear,[.087,.058,.027,.022])]:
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
rem=body.modifiers.new('Continuous anatomical sculpt union','REMESH');rem.mode='VOXEL';rem.voxel_size=.0035;rem.use_smooth_shade=True
bpy.ops.object.modifier_apply(modifier=rem.name)
sm=body.modifiers.new('Preserve muscle flow','SMOOTH');sm.factor=.65;sm.iterations=5;bpy.ops.object.modifier_apply(modifier=sm.name)
# Rebuild UVs after remesh. Surface projection uses longitudinal body axis.
me=body.data;me.update()
assert len(me.vertices)>10000,('Continuous anatomy unexpectedly small',len(me.vertices))
print('RAT BUILD | continuous anatomical mesh',len(me.vertices),'vertices',flush=True)
for layer in list(me.uv_layers):me.uv_layers.remove(layer)
uv=me.uv_layers.new(name='Longitudinal skin UV')
for poly in me.polygons:
    for li in poly.loop_indices:
        p=me.vertices[me.loops[li].vertex_index].co
        a=math.atan2(p.z-.23,p.x)/(2*pi)+.5
        uv.data[li].uv=(a,(p.y+.60)*1.45)
    poly.use_smooth=True
body.data.materials.clear();body.data.materials.append(coat);body.data.materials.append(skin)
# No artificial bald body patches. Shorten the groom gradually toward
# wrists and muzzle; only the actual nose and eye aperture remain bare.
from mathutils.bvhtree import BVHTree
eye_y=-.404;eye_z=.238
def bald(p):
    return (p.z<.042 and abs(p.x)>.095) or (p.y<-.555)
for poly in me.polygons:poly.material_index=int(bald(poly.center))
# Evaluate the sculpted head itself for orbital placement. Gently depress
# its lateral surface under each globe, creating a recessed eye pocket.
before_bvh=BVHTree.FromPolygons([v.co.copy() for v in me.vertices],[tuple(p.vertices) for p in me.polygons])
def lateral(tree,sig,y,z):
    hit,n,idx,dist=tree.ray_cast(V((sig*.45,y,z)),V((-sig,0,0)),.45)
    if hit is None:raise RuntimeError('No head surface at '+str((sig,y,z)))
    return sig*hit.x
eye_seats={}
for side,sig in [('L',1),('R',-1)]:
    seat=lateral(before_bvh,sig,eye_y,eye_z)
    eye_seats[side]=seat
    for v in me.vertices:
        p=v.co
        if sig*p.x<seat-.027:continue
        q=((p.y-eye_y)/.021)**2+((p.z-eye_z)/.016)**2
        if q<1:p.x-=sig*.010*(1-q)**2
me.update()
head_bvh=BVHTree.FromPolygons([v.co.copy() for v in me.vertices],[tuple(p.vertices) for p in me.polygons])
# Hands/feet with actual separate tapering digits, pads, tendons, keratin claws.
digits=0
for (stem,side),pts in limbs.items():
    sig=1 if side=='L' else -1
    d=V(pts[-1]);isfore=stem=='fore';bind=stem+'.paw.'+side
    ell(stem+' palm '+side,(d.x,d.y-.017,.031),(.035 if isfore else .040,.044,.019),pawskin,detailcol,bind,28)
    ell(stem+' central pad '+side,(d.x,d.y-.012,.016),(.022,.024,.008),skin,detailcol,bind,20)
    n=4 if isfore else 5
    for i in range(n):
        spread=(i-(n-1)/2)*.016
        length=(.046 if isfore else .055)*(1-.095*abs(i-(n-1)/2))
        a=V((d.x+spread*.64,d.y-.029,.030));b=V((d.x+spread,d.y-.029-length*.55,.020));c=V((d.x+spread*1.14,d.y-.029-length,.015))
        tag=stem+'.digit.%d.'%i+side
        taper('Articulated toe '+tag,[a,b,c],[.010,.008,.006],pawskin,detailcol,tag,14,.82)
        ell('Toe pad '+tag,(b.x,b.y,.013),(.008,.011,.006),skin,detailcol,tag,16)
        taper('Curved horn claw '+tag,[c,c+V((0,-.013,.003)),c+V((0,-.023,-.001)),c+V((0,-.027,-.009))],[.0065,.005,.0027,.0007],claw,detailcol,tag,14,.83)
        digits+=1
# Ears: double-layered asymmetric shells with rounded physical rim,
# inner concha and folds; no solid flattened spheres.
for side,sig in [('L',1),('R',-1)]:
    center=V((sig*.083,-.314,.294));bind='ear.'+side
    u=V((sig*.81,.38,.07)).normalized();v=V((sig*.20,.44,.87)).normalized()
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
                width=.054*(1+.09*sin(a*3))*notch;height=.062*notch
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
# Eye geometry is seated inside the head, not a sphere placed on top.
# Closed globe with iris/pupil surface material bands, sculpt-following lid
# annulus, no separate protruding socket ball.
eye_audit={}
for side,sig in [('L',1),('R',-1)]:
    seat=eye_seats[side];cx=seat-.009
    rx,ry,rz=.015,.017,.013
    o=ell('Recessed globe '+side,(sig*cx,eye_y,eye_z),(rx,ry,rz),pupil,facecol,'head',48)
    o.data.materials.append(eye)
    # Amber annulus painted into the globe surface, black pupil and sclera.
    for poly in o.data.polygons:
        p=poly.center
        radial=math.hypot(p.y/.0085,p.z/.0085)
        poly.material_index=int(sig*p.x>0 and .48<radial<1.)
    vs=[];faces=[];uv=[];nt=64;nrings=7
    for k in range(nrings):
        q=k/(nrings-1)
        for j in range(nt):
            ang=2*pi*j/nt
            # Almond opening with slightly hooded upper eyelid.
            sn=sin(ang);cs=cos(ang)
            iy=.011*cs;iz=(.0074 if sn>0 else .0082)*sn
            oy=.022*cs;oz=.017*sn
            y=eye_y+(1-q)*iy+q*oy
            z=eye_z+(1-q)*iz+q*oz
            ix=cx+rx*sqrt(max(0,1-(iy/ry)**2-(iz/rz)**2))+.0006
            ox=lateral(head_bvh,sig,y,z)-.0006
            t=q*q*(3-2*q)
            xx=ix*(1-t)+ox*t+.0018*sin(pi*q)
            vs.append((sig*xx,y,z));uv.append((j/nt,q))
    for k in range(nrings-1):
        for j in range(nt):
            a=k*nt+j;b=k*nt+(j+1)%nt
            faces.append((a,b,b+nt,a+nt))
    o=mesh('Surface fitted orbital eyelids '+side,vs,faces,eyelidmat,facecol,'head',uv)
    # Thin physical lid thickness; inner aperture stays open.
    mod=o.modifiers.new('Skin thickness','SOLIDIFY');mod.thickness=.0011
    eye_audit[side]={'originalSurfaceX':seat,'globeCenterX':cx,'globeRadiusX':rx,'centerInsetM':seat-cx,'maxCapAboveOriginalM':cx+rx-seat,'openingWidthM':.022,'openingHeightM':.0156}
    assert eye_audit[side]['centerInsetM']>.008 and eye_audit[side]['maxCapAboveOriginalM']<.007
# Smaller tapered nose and nostrils embedded in the muzzle instead of a
# prominent pink bulb.
ell('Tapered wet nose',(0,-.565,.155),(.023,.014,.015),nosemat,facecol,'head',40)
for sig in (-1,1):
    ell('Nostril '+str(sig),(sig*.010,-.576,.155),(.0055,.0025,.0035),mouthmat,facecol,'head',20)
# Slightly parted mouth, separate lower jaw and paired curved rat incisors.
jaw=loft('Separate muscular lower jaw',[(-.538,.119,.012,.008),(-.503,.121,.030,.015),(-.443,.137,.046,.023),(-.389,.159,.047,.025),(-.343,.180,.024,.016)],coat,facecol,'jaw',48,10)
ell('Recessed oral opening',(0,-.487,.139),(.032,.054,.009),mouthmat,facecol,'jaw',32)
for sig in (-1,1):
    taper('Upper curved incisor '+str(sig),[(sig*.010,-.532,.144),(sig*.010,-.541,.132),(sig*.009,-.541,.119)],[.007,.006,.004],tooth,facecol,'head',16,.70)
    taper('Lower curved incisor '+str(sig),[(sig*.009,-.507,.119),(sig*.010,-.524,.128),(sig*.010,-.527,.135)],[.006,.005,.0035],tooth,facecol,'jaw',16,.74)
# Tapered flexible tail, ring geometry modelled in continuous surface.
tailpts=[];tailrad=[];segments=240
for i in range(segments+1):
    t=i/segments
    y=.386+.67*t-.10*sin(pi*t)
    x=-.40*t*t-.07*sin(pi*t)
    z=.20*(1-t)**5+.026+.010*sin(pi*t)
    tailpts.append(V((x,y,z)))
    r=.038*(1-t)**1.25+.003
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
choices=nr.choice(len(tris),size=90000,p=weights)
fv=[];ff=[];fi=[];fc=[];surface_count=0;guard_count=0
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
    if abs(p.x)>.035 and ((p.y-eye_y)/.013)**2+((p.z-eye_z)/.010)**2<1:continue
    # Short muzzle, long back and shoulders, damp coherent clumps.
    back=max(0,min(1,(p.z-.25)/.25));muzzle=max(0,min(1,(-p.y-.34)/.19))
    flow=V((.15*sin(p.y*48+p.z*31),1.,-.28+.14*sin(p.x*55)))
    flow=(flow-n*flow.dot(n)).normalized()
    if flow.length<.05:flow=V((0,1,0))
    clump=sin(p.x*42+p.y*63)*cos(p.z*58-p.y*29)
    guard=rng.random()<.17
    leg=max(0,min(1,(p.z-.045)/.14));L=(.010+.025*back+.010*rng.random())*(1-.80*muzzle)*(.32+.68*leg)*(1+.26*clump)*(1.60 if guard else 1)
    r=(.00049+.00034*rng.random())*(1-.45*muzzle)*(.72+.28*leg)*(0.68 if guard else 1)
    direction=(flow+n*(.28+.32*back)+V((rng.uniform(-.24,.24),rng.uniform(-.10,.10),rng.uniform(-.20,.20)))).normalized()
    mat=rng.choices(range(6),[34,35,18,4,7,2])[0]
    fibre(p+n*.0004,n,direction,L,r,mat,guard)
    surface_count+=1;guard_count+=int(guard)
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
    if n.z>.45 or p.y<-.535:continue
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
        a=V((sig*(.030+.014*rng.random()),-.52+.065*rng.random(),.144+.035*rng.random()))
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
plan('pelvis',(0,.22,.29),(0,.12,.32),'root')
plan('spine.01',(0,.12,.32),(0,-.015,.31),'pelvis')
plan('spine.02',(0,-.015,.31),(0,-.17,.30),'spine.01')
plan('neck',(0,-.17,.30),(0,-.30,.25),'spine.02')
plan('head',(0,-.30,.25),(0,-.55,.15),'neck')
plan('jaw',(0,-.34,.18),(0,-.52,.11),'head')
for side,sig in [('L',1),('R',-1)]:
    plan('ear.'+side,(sig*.083,-.314,.294),(sig*.11,-.29,.35),'head')
    for stem in ('fore','hind'):
        a,b,c,d=limbs[(stem,side)]
        parent='spine.02' if stem=='fore' else 'pelvis'
        plan(stem+'.upper.'+side,a,b,parent)
        plan(stem+'.lower.'+side,b,c,stem+'.upper.'+side)
        plan(stem+'.paw.'+side,c,d,stem+'.lower.'+side)
        for i in range(4 if stem=='fore' else 5):
            n=4 if stem=='fore' else 5;x=d[0]+(i-(n-1)/2)*.016
            plan(stem+'.digit.%d.'%i+side,(x,d[1]-.04,.035),(x,d[1]-.10,.018),stem+'.paw.'+side)
for i in range(12):
    plan('tail.%02d'%i,tailpts[round(i*segments/12)],tailpts[round((i+1)*segments/12)],'pelvis' if i==0 else 'tail.%02d'%(i-1))
arm=bpy.data.armatures.new('Quadruped deformation blueprint');rig=bpy.data.objects.new('Rat V2 | unbound rig blueprint',arm);rigcol.objects.link(rig)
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
scene['reference']='seuchige_ratte_im_düsteren_kerker.png; original reference inspected: low head, high arched back, rough clumped fur, exposed patches, long annulated tail, narrow muzzle, elongated claws, dark amber eyes.'
scene['reference_sha256']='231d9f6d7aae80b785f43a4db4c54e132987c3369cb1f5008ea703a6848b80c6'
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
review('front-study.png',(2,-2.5,1.1),(0,.15,.25),1.86)
review('side-study.png',(3,0,.47),(0,.22,.24),1.92)
review('back-study.png',(-2,3,1.35),(0,.20,.24),1.90)
review('head-study.png',(1.2,-1.8,.65),(0,-.405,.22),.48,(768,768))
review('eye-study.png',(2,-.55,.45),(.05,-.404,.238),.23,(768,768))
review('coat-study.png',(2,1.0,.95),(0,.08,.32),.58,(768,768))
review('paw-study.png',(1.6,-1.8,.38),(.16,-.17,.085),.49,(768,768))
review('tail-study.png',(1.1,2.2,.65),(-.14,.66,.09),.87,(768,768))
for o in parts:o.hide_render=o.users_collection[0]==furcol
review('anatomy-study.png',(3,0,.58),(0,.11,.25),1.85)
for o in parts:o.hide_render=False
manifest={'stage':'model-review','asset':'dungeon-rat','revision':REVISION,'animated':False,'reference':'seuchige_ratte_im_düsteren_kerker.png','referenceSha256':scene['reference_sha256'],'anatomySource':'Original procedural anatomical sculpt; no external model','heightWorld':.51,'bodyLengthWorld':.994,'tailLengthApproxWorld':sum((a-b).length for a,b in zip(tailpts,tailpts[1:])),'meshParts':len(parts),'bodyVertices':len(body.data.vertices),'furFibres':surface_count,'jawFurFibres':jaw_count,'guardHairs':guard_count,'bodyBaldPatches':0,'eyeSeating':eye_audit,'hairPaletteSRGB':hair_palette,'digitCount':digits,'whiskers':whiskers,'tailAnnuli':72,'plannedBones':len(bones),'materials':len([m for m in bpy.data.materials if m.use_nodes]),'palette':'dark charcoal slate-grey, sRGB converted to linear, no body bald patches, recessed non-emissive amber eyes','furBinding':'deferred; future nearest surface skin weight transfer'}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
print('RAT MODEL',json.dumps(manifest),flush=True)
