"""Mind Dungeon: reference-driven skeleton longbow archer, MODEL REVIEW ONLY.
Run from repo root: blender -b --factory-startup --python-exit-code 1 -P tools/build-archer-rebirth.py
Forward -Y, Z up, metres; old character height is the only inherited contract.
No animation, no replacement of existing gameplay assets.
"""
import bpy, math, random, json, hashlib, urllib.request, tempfile, re
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi
import numpy as np
rng=random.Random(83127)
out=Path('beta/art/archer-rebirth')
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
V=Vector
parts=[]
REVISION=4
HEAD_DROP=.032
def collection(name):
    c=bpy.data.collections.new(name); scene.collection.children.link(c); return c
anatomy=collection('01 | Osteology')
armor=collection('02 | Forged armour')
cloth=collection('03 | Shredded textiles')
equipment=collection('04 | Weapon and fittings')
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
bone=material('Aged cortical ivory | stained porous bone','a99d87','443c31',rough=.82)
joint=material('Trabecular bone | dark mineral ends','ab9578','42352a',rough=.87)
iron=material('Pitted black iron | orange corrosion','6a6b69','252320',.90,.51,'metal')
edge=material('Worn steel | polished edges','b1aa94','55514b',.92,.43,'metal')
brass=material('Oxidised bronze engravings','9f8052','463827',.72,.62,'metal')
red=material('Weathered slate-blue linen | ash and torn weave','536a7c','1c2936',0,.91,'cloth')
black=material('Midnight blue wool | frayed weave','394a5d','141c27',0,.94,'cloth')
lining=material('Faded storm-blue inner linen','71828e','293643',0,.93,'cloth')
birch=material('Seasoned pale birch | longitudinal grain','dfc9a0','897655',0,.58,'wood')
birchback=material('Birch sapwood | pale worked back','ead9b9','a08c6b',0,.64,'wood')
cord=material('Twisted flax bowstring','b3a28b','5b5146',0,.88,'cloth')
feather=material('Weathered slate raven fletching','5b6065','252a31',0,.91,'cloth')
leather=material('Cracked brown leather','79533b','2b201b',0,.84,'leather')
socket=material('Deep cavity','231c17','100e0c',0,.93)
ember=bpy.data.materials.new('Faint ember eyes');ember.use_nodes=True
bs=ember.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.24,.055,.008,1)
bs.inputs['Emission Color'].default_value=(1,.15,.008,1);bs.inputs['Emission Strength'].default_value=1.4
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
def ell(name,loc,scale,mat=bone,col=anatomy,bind='head',seg=24):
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
        r=radii[i] if isinstance(radii,(list,tuple)) else radii
        for j in range(sides):
            ang=2*pi*j/sides
            verts.append(p+r*(a*cos(ang)+b*sin(ang)*aspect));uv.append((j/sides,i/max(1,len(pts)-1)))
    faces=[(i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j) for i in range(len(pts)-1) for j in range(sides)]
    faces += [tuple(reversed(range(sides))),tuple((len(pts)-1)*sides+j for j in range(sides))]
    return mesh(name,verts,faces,mat,col,bind,uv)
def longbone(name,a,b,r,bind):
    a,b=V(a),V(b);d=b-a
    points=[a+d*t for t in (0,.055,.15,.35,.60,.83,.94,1)]
    tube(name,points,[r*.78,r*1.35,r*.95,r*.68,r*.70,r*.86,r*1.25,r*.78],bone,anatomy,bind,16,.91)
    for pos in (a+d*.055,a+d*.94):ell(name+' epiphysis',pos,(r*1.04,r*.85,r*.9),joint,anatomy,bind,16)
def solid(o,t=.005,bev=.0015):
    m=o.modifiers.new('Physical thickness','SOLIDIFY');m.thickness=t
    if bev:
        b=o.modifiers.new('Worn bevel','BEVEL');b.width=bev;b.segments=2
    return o
def torus(name,loc,R,r,rot,mat,col,bind):
    bpy.ops.mesh.primitive_torus_add(major_segments=16,minor_segments=6,location=loc,major_radius=R,minor_radius=r,rotation=rot)
    o=bpy.context.object;o.name=name;return assign(o,mat,col,bind)
def chain(name,points,bind):
    for i,p in enumerate(points):torus(name+' %02d'%i,p,.012,.0027,(pi/2 if i%2 else 0,pi/2 if i%2==0 else 0,0),iron,equipment,bind)
def cut(o,loc,scale):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=loc)
    c=bpy.context.object;c.scale=scale
    bpy.context.view_layer.objects.active=o;mod=o.modifiers.new('Anatomical excavation','BOOLEAN');mod.operation='DIFFERENCE';mod.object=c
    bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(c,do_unlink=True)
# Skull: hollow orbits and nasal aperture, separate mandible, maxilla and teeth.
sk=ell('Cranium | carved orbits and nasal cavity',(0,.026,1.722),(.103,.113,.123),bone,anatomy,'head',40)
for s in (-1,1):
    cut(sk,(s*.041,-.071,1.713),(.038,.065,.034))
    ell('Orbit deep shadow',(s*.041,-.039,1.713),(.027,.015,.022),socket,anatomy,'head')
    ell('Residual ember',(s*.041,-.055,1.713),(.006,.004,.006),ember,anatomy,'head',12)
    tube('Supraorbital ridge',[(s*.008,-.076,1.747),(s*.039,-.085,1.754),(s*.077,-.064,1.743)], [.009,.013,.008],bone,anatomy,'head')
    tube('Zygomatic arch',[(s*.045,-.075,1.68),(s*.09,-.046,1.691),(s*.097,.018,1.709)], [.013,.012,.009],bone,anatomy,'head')
cut(sk,(0,-.076,1.683),(.020,.050,.031))
ell('Nasal darkness',(0,-.040,1.683),(.013,.009,.023),socket,anatomy,'head')
ell('Maxilla',(0,-.052,1.658),(.063,.044,.026),bone,anatomy,'head')
jawpts=[(-.071,.018,1.688),(-.066,-.035,1.628),(-.04,-.071,1.618),(0,-.085,1.615),(.04,-.071,1.618),(.066,-.035,1.628),(.071,.018,1.688)]
tube('Mandible | separate hinge',jawpts,[.014,.016,.013,.016,.013,.016,.014],bone,anatomy,'jaw',12,.78)
for i in range(12):
    a=pi*(i+.5)/12
    x=.052*cos(a);y=-.035-.047*sin(a)
    for z,b in [(1.638,'head'),(1.634,'jaw')]:
        if i==3 and b=='jaw':continue
        ell('Individual tooth',(x,y,z+(0.003 if b=='head' else -0.003)),(.0047,.006,.008+rng.random()*.003),bone,anatomy,b,12)
# Anatomical thoracic cage: exactly 12 numbered pairs, with separate costal cartilage.
# Anterior -Y; posterior +Y. Rib heads attach along the thoracic vertebral column.
def spinal_y(z):
    return .073+.026*sin((z-1.10)*5.5)
for i in range(24):
    z=.972+i*.0267; y=spinal_y(z) if z<1.46 else .065-(z-1.46)*.30
    b='pelvis' if i<3 else 'spine.01' if i<8 else 'spine.02' if i<14 else 'chest' if i<19 else 'neck'
    r=.030 if i>=19 else .041
    ell('Vertebra %02d'%i,(0,y,z),(r,.035 if i<19 else .025,.014),joint,anatomy,b,20)
    tube('Spinous process',[(0,y+.016,z),(0,y+.054,z-.012)],[.010,.004],bone,anatomy,b,10)
    if i<19:
        for side in (-1,1):
            tube('Transverse process',[(side*.015,y,z),(side*.047,y+.009,z-.004)],[.009,.005],bone,anatomy,b,10)
# Cervical atlas bridges the upper neck and occipital base; no floating skull.
ell('Atlas and occipital articulation',(0,.028,1.615),(.041,.032,.022),joint,anatomy,'neck',24)
ell('Occipital condyles',(0,.026,1.626),(.048,.040,.021),bone,anatomy,'head',24)
cartilage=material('Mineralised costal cartilage','9e8c72','514437',rough=.85)
bootleather=material('Dark walnut leather | worn closed boots','483022','21150f',0,.86,'leather')
bootsole=material('Dark layered leather sole','33241b','17100d',0,.94,'leather')
trim=material('Weathered indigo woven braid','4e6478','27333d',0,.91,'cloth')
embroidery=material('Muted tarnished gold thread','a3926c','66533e',.12,.80,'cloth')
silverthread=material('Faded cool silver-grey thread','87949b','4a555d',.08,.88,'cloth')
# Irregular anatomical silhouettes; values specify each of the twelve distinct ribs.
widths=[.085,.117,.148,.169,.185,.194,.197,.193,.181,.164,.133,.097]
depths=[.083,.103,.119,.133,.141,.145,.143,.136,.125,.109,.087,.069]
drop=[.013,.024,.035,.044,.052,.056,.059,.059,.051,.041,.030,.020]
rib_names=[]
for side in (-1,1):
    for i,(w,d,fall) in enumerate(zip(widths,depths,drop)):
        n=i+1;z=1.458-i*.0245;back=spinal_y(z)
        end=pi*(.80 if n<=7 else [.75,.72,.69,.52,.43][n-8])
        pts=[];rr=[]
        for j in range(37):
            t=j/36;a=end*t
            x=side*(.025*cos(a)+w*sin(a))
            y=back-d*(1-cos(a))-.012*sin(a)
            zz=z-fall*sin(a*.90)-.010*t
            pts.append((x,y,zz));rr.append((.0105 if n<9 else .0085)*(1-.37*t+.12*sin(pi*t)))
        name='Rib %s %02d'%('L' if side>0 else 'R',n)
        rib_names.append(name)
        bind='chest' if n<=7 else 'spine.02'
        tube(name,pts,rr,bone,anatomy,bind,14,.78)
        ell('Costovertebral head',pts[0],(.012,.012,.010),joint,anatomy,bind,16)
        # 1–7 attach to sternum, 8–10 converge into the costal arch, 11–12 end freely.
        if n<=10:
            x,y,zz=pts[-1]
            targetz=1.438-(n-1)*.025 if n<=7 else 1.275+(10-n)*.015
            targetx=side*(.012 if n<=7 else .040+(n-8)*.026)
            tube('Costal cartilage %s %02d'%('L' if side>0 else 'R',n),
                 [pts[-1],(x*.69,y-.016,zz-.004),(targetx,-.159 if n<=7 else -.137,targetz)],
                 [.008,.007,.006],cartilage,anatomy,bind,12,.82)
    tube('Clavicle',[(side*.012,-.136,1.472),(side*.090,-.117,1.491),(side*.221,.003,1.464)], [.013,.016,.014],bone,anatomy,'chest')
    # Contoured scapular body, raised spine, glenoid and acromion.
    x=side
    v=[(x*.051,.148,1.446),(x*.184,.131,1.469),(x*.211,.102,1.433),(x*.151,.156,1.305),(x*.080,.167,1.318),(x*.124,.184,1.399)]
    solid(mesh('Scapula contoured blade',v,[(0,1,5),(1,2,5),(2,3,5),(3,4,5),(4,0,5)],bone,anatomy,'scapula.'+('L' if side>0 else 'R')),.012)
    tube('Scapular spine',[(x*.06,.155,1.421),(x*.125,.182,1.422),(x*.20,.117,1.457)], [.009,.014,.017],bone,anatomy,'scapula.'+('L' if side>0 else 'R'))
    ell('Glenoid socket',(x*.217,.020,1.455),(.025,.038,.036),joint,anatomy,'scapula.'+('L' if side>0 else 'R'))
    wing=ell('Iliac wing',(x*.085,.027,1.007),(.080,.083,.073),bone,anatomy,'pelvis',32)
    cut(wing,(x*.074,-.021,.975),(.033,.077,.031))
    tube('Pubis and ischium',[(x*.129,.038,.985),(x*.09,-.070,.927),(x*.025,-.083,.94),(x*.013,-.064,.987)],[.019,.014,.013,.013],bone,anatomy,'pelvis')
assert len(rib_names)==len(set(rib_names))==24
tube('Manubrium',[(0,-.139,1.469),(0,-.155,1.435),(0,-.157,1.406)],[.018,.027,.018],bone,anatomy,'chest',16,.52)
tube('Sternum body',[(0,-.157,1.407),(0,-.165,1.36),(0,-.164,1.316),(0,-.153,1.288)],[.017,.020,.017,.013],bone,anatomy,'chest',16,.55)
tube('Xiphoid process',[(0,-.153,1.288),(0,-.146,1.265),(0,-.137,1.250)],[.012,.008,.003],bone,anatomy,'chest',12,.60)
# A-pose for inspection, not old rig geometry. Distinct paired bones and fingers.
bones={}
for name,h,t,p in [('root',(0,0,0),(0,0,.2),None),('pelvis',(0,0,.94),(0,0,1.06),'root'),('spine.01',(0,0,1.06),(0,0,1.20),'pelvis'),('spine.02',(0,0,1.20),(0,0,1.33),'spine.01'),('chest',(0,0,1.33),(0,0,1.48),'spine.02'),('neck',(0,0,1.48),(0,0,1.61),'chest'),('head',(0,0,1.61),(0,0,1.83),'neck'),('jaw',(0,.018,1.688),(0,-.08,1.62),'head')]:bones[name]=(h,t,p)
for s,side in [(-1,'R'),(1,'L')]:
    shoulder=V((s*.225,.005,1.455)); elbow=V((s*.345,.005,1.205)); wrist=V((s*.421,-.035,.989))
    hip=V((s*.115,.015,.978));knee=V((s*.14,-.024,.535));ankle=V((s*.155,.008,.105))
    for n,a,b,parent in [('scapula',V((s*.06,.05,1.42)),shoulder,'chest'),('upper_arm',shoulder,elbow,'scapula.'+side),('forearm',elbow,wrist,'upper_arm.'+side),('hand',wrist,wrist+V((s*.012,0,-.066)),'forearm.'+side),('thigh',hip,knee,'pelvis'),('shin',knee,ankle,'thigh.'+side),('foot',ankle,V((s*.155,-.15,.055)),'shin.'+side),('toe',V((s*.155,-.15,.055)),V((s*.155,-.225,.055)),'foot.'+side)]:
        bones[n+'.'+side]=(a,b,parent)
    longbone('Humerus '+side,shoulder,elbow,.029,'upper_arm.'+side)
    for k in (-1,1):
        off=V((0,k*.018,0));longbone(('Radius' if k<0 else 'Ulna')+' '+side,elbow+off,wrist+off*.65,.014,'forearm.'+side)
    longbone('Femur '+side,hip,knee,.038,'thigh.'+side)
    longbone('Tibia '+side,knee,ankle,.028,'shin.'+side)
    longbone('Fibula '+side,knee+V((s*.043,.013,0)),ankle+V((s*.025,.006,0)),.012,'shin.'+side)
    ell('Patella',knee+V((0,-.034,0)),(.025,.014,.032),bone,anatomy,'shin.'+side)
    ell('Talus',ankle,(.038,.033,.027),joint,anatomy,'foot.'+side)
    for i in range(5):
        a=wrist+V((s*.012,(i-2)*.018,-.015));b=a+V((s*.008,-.002,-.051))
        if i==0:b=a+V((-s*.035,-.028,-.027))
        longbone('Metacarpal',a,b,.007,'hand.'+side)
        parent='hand.'+side
        for j in range(2 if i==0 else 3):
            d=V((-s*.013,-.014,-(.024 if j==0 else .017)))
            end=b+d;name='finger.%d.%d.%s'%(i,j,side)
            bones[name]=(b,end,parent);longbone('Phalanx '+name,b,end,.0047,name);parent=name;b=end
    for i in range(5):
        x=ankle.x+(i-2)*.019
        longbone('Metatarsal',(x,.014,.060),(x,-.128,.045),.009,'foot.'+side)
        longbone('Toe',(x,-.128,.045),(x,-.19+.008*abs(i-2),.034),.007,'toe.'+side)
# Curved, asymmetric armor shells; real thickness, edge piping, rivets.
def shell(name,center,rx,ry,h,start,end,mat,bind,tiers=4):
    x,y,z=center;verts=[];uv=[]
    for i in range(tiers+1):
        t=i/tiers
        for j in range(21):
            a=start+(end-start)*j/20; r=1-.19*t+.022*sin(pi*t)
            verts.append((x+rx*r*sin(a),y-ry*r*cos(a),z-h*t+.006*sin(3*a)*t-.022*abs(sin(a))*sin(pi*t)));uv.append((j/20,t))
    faces=[(i*21+j,i*21+j+1,(i+1)*21+j+1,(i+1)*21+j) for i in range(tiers) for j in range(20)]
    o=solid(mesh(name,verts,faces,mat,armor,bind,uv),.0035,.0012)
    tube(name+' | raised forged border',verts[-21:],.0017,edge,armor,bind,8)
    for j in (2,7,13,18):
        p=V(verts[21+j]);p.y-=.006
        ell('Bronze rivet',p,(.003,.0025,.003),brass,armor,bind,12)
    return o
# Forged anatomical plate shells: a longitudinal ridge, flared edges and variable
# cross section, oriented along the real limb axis instead of stacked horizontal bowls.
def limb_plate(name,a,b,widths,depths,arc,bind,metal=iron):
    a,b=V(a),V(b);d=(b-a).normalized()
    front=V((0,-1,0));front=(front-d*front.dot(d)).normalized();side=d.cross(front).normalized()
    rows=len(widths);cols=33;verts=[];uv=[]
    for i,(w,h) in enumerate(zip(widths,depths)):
        t=i/(rows-1)
        for j in range(cols):
            u=j/(cols-1);theta=(u-.5)*arc
            # A subtle raised central keel and irregular chipped edge, not a tube.
            ridge=.0055*max(0,1-abs(theta)*3.2)*sin(pi*t)
            v=a.lerp(b,t)+side*(w*sin(theta))+front*(h*cos(theta)+ridge)
            if i==rows-1:v+=d*(.008*cos(theta*1.6)+.002*sin(j*2.7))
            if i==0:v-=d*(.006*cos(theta))
            verts.append(v);uv.append((u*1.4,t*2))
    faces=[(i*cols+j,i*cols+j+1,(i+1)*cols+j+1,(i+1)*cols+j) for i in range(rows-1) for j in range(cols-1)]
    o=solid(mesh(name,verts,faces,metal,armor,bind,uv),.0035,.0011)
    # Rolled edges on the longitudinal sides; thin polished seam.
    for j in (0,cols-1):
        tube(name+' forged rim',[verts[i*cols+j] for i in range(rows)],.0014,edge,armor,bind,8)
    for i in (1,rows-2):
        for j in (5,cols-6):
            pos=verts[i*cols+j]+front*.002
            ell('Small iron rivet',pos,(.0026,.0026,.0026),brass,armor,bind,12)
    return o
def limb_strap(name,a,b,t,r,width,bind):
    a,b=V(a),V(b);p=a.lerp(b,t);axis=(b-a).normalized()
    front=V((0,-1,0));front=(front-axis*front.dot(axis)).normalized();side=axis.cross(front).normalized()
    verts=[];uv=[]
    for j in range(49):
        a0=2*pi*j/48;q=front*cos(a0)+side*sin(a0)
        for k in (-1,1):
            verts.append(p+q*r+axis*(k*width/2));uv.append((j/12,(k+1)/2))
    faces=[(2*j,2*j+2,2*j+3,2*j+1) for j in range(48)]
    solid(mesh(name,verts,faces,leather,armor,bind,uv),.003,0)
    # Small rectangular buckle on the side; no oversized golden fixtures.
    center=p+side*(r+.003)
    pts=[center+axis*dz+front*dy for dz,dy in [(-.009,-.007),(.009,-.007),(.009,.007),(-.009,.007),(-.009,-.007)]]
    tube(name+' buckle',pts,.0017,iron,armor,bind,8)
# New asymmetric archer equipment, with lighter draw-side shoulder armour.
for sig,side in [(-1,'R'),(1,'L')]:
    shoulder,elbow,_=bones['upper_arm.'+side]
    _,wrist,_=bones['forearm.'+side]
    knee,ankle,_=bones['shin.'+side]
    shoulder,elbow,wrist,knee,ankle=map(V,(shoulder,elbow,wrist,knee,ankle))
    if side=='R':
        a=shoulder+V((.016,.005,.044));b=shoulder.lerp(elbow,.40)
        limb_plate('Archer light shoulder shell R',a,b,[.043,.061,.071,.066,.052],[.039,.056,.064,.059,.046],3.05,'scapula.R')
        for k in range(2):
            a=shoulder.lerp(elbow,.24+k*.16);b=shoulder.lerp(elbow,.49+k*.16)
            limb_plate('Articulated leather shoulder lame',a,b,[.054,.058,.053,.045],[.051,.055,.05,.043],3.45,'upper_arm.R',leather)
    a=elbow.lerp(wrist,.12);b=elbow.lerp(wrist,.92)
    for t,r in ((.22,.043),(.78,.034)):
        limb_strap('Archer forearm fastening '+side,a,b,t,r,.019,'forearm.'+side)
    limb_plate('Bow arm leather bracer' if side=='L' else 'Draw arm narrow iron guard',a,b,[.040,.044,.041,.035,.030],[.038,.042,.038,.033,.030],3.45,'forearm.'+side,leather if side=='L' else iron)
    a=knee.lerp(ankle,.32);b=knee.lerp(ankle,.95)
    limb_plate('Soft leather shin gaiter '+side,a,b,[.045,.044,.039,.034,.029],[.044,.042,.039,.035,.031],4.7,'shin.'+side,leather)
    for t in (.15,.38,.63,.85):
        limb_strap('Gaiter leather binding '+side,a,b,t,.042-.010*t,.016,'shin.'+side)
    # Closed shoes generated after fitting real anatomical foot meshes.

# Embossed disk clasp and crown-band silhouette.
def medallion(name,x,y,z,R,bind):
    o=ell(name,(x,y,z),(R,.009,R),brass,equipment,bind,32)
    torus('Medallion embossed rim',(x,y-.009,z),R*.84,.003,(pi/2,0,0),edge,equipment,bind)
    for i in range(12):
        a=2*pi*i/12
        tube('Sunburst engraving',[(x+R*.18*cos(a),y-.012,z+R*.18*sin(a)),(x+R*.69*cos(a+.12),y-.011,z+R*.69*sin(a+.12))],.0018,edge,equipment,bind,6)
    return o
medallion('Weathered shoulder heraldic brooch',-.167,-.158,1.426,.028,'chest')
# No head covering or head fittings.
# Shoulder straps and pelvic belts use ribbons rather than tubes.
def ribbon(name,pts,width,mat,col,bind):
    verts=[]
    for i,p in enumerate(pts):
        p=V(p);d=V(pts[min(i+1,len(pts)-1)])-V(pts[max(0,i-1)])
        a=d.cross(V((0,1,0)))
        if a.length<.00001:a=V((0,0,1))
        a=a.normalized()*width/2
        verts.extend([p-a,p+a])
    return solid(mesh(name,verts,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pts)-1)],mat,col,bind,[(i%2,(i//2)/max(1,len(pts)-1)) for i in range(len(verts))]),.004,.001)
# Back-quiver harness, asymmetrical open robe, true layered garment meshes.
ribbon('Quiver diagonal chest harness',[(-.18,-.116,1.47),(-.105,-.188,1.38),(.015,-.177,1.24),(.145,-.113,1.05)],.045,leather,equipment,'chest')
ribbon('Quiver diagonal rear harness',[(-.18,.116,1.47),(-.14,.206,1.35),(.015,.194,1.18),(.145,.113,1.05)],.044,leather,equipment,'chest')
for i in range(2):
    pts=[(.180*sin(2*pi*j/64),-.126*cos(2*pi*j/64),1.045-i*.044+.011*sin(2*pi*j/64)) for j in range(65)]
    ribbon('Layered waist belt',pts,.035 if i==0 else .025,leather,equipment,'pelvis')
medallion('Oxidised waist buckle',.025,-.143,1.037,.024,'pelvis')
def garment(name,a0,a1,z0,length,r0,r1,mat,bind,phase=0,back=False):
    rows,cols=43,31
    verts=[];uv=[]
    ends=[.92+.045*sin(j*.71+phase)+.055*sin(j*1.73+phase)+rng.uniform(-.026,.026) for j in range(cols)]
    holes=[(rng.uniform(.62,.92),rng.uniform(.13,.87),rng.uniform(.045,.085),rng.uniform(.05,.13)) for _ in range(5)]
    for i in range(rows):
        t=i/(rows-1)
        for j in range(cols):
            u=j/(cols-1);a=a0+(a1-a0)*u+.028*sin(6*t+phase)
            fold=(.012+.019*t)*sin(u*5*pi+t*3+phase)+.008*sin(u*11*pi-t*6+phase)
            rx=r0[0]+(r1[0]-r0[0])*t+fold;ry=r0[1]+(r1[1]-r0[1])*t+fold
            x=rx*sin(a)+.012*sin(t*5+phase)*t
            y=-ry*cos(a)+(.085*t*t if back else 0)
            z=z0-length*t*(1-(1-ends[j])*t**5)+.011*sin(u*4*pi+phase)*sin(pi*t)
            verts.append((x,y,z));uv.append((u*2,t*4))
    faces=[]
    for i in range(rows-1):
        for j in range(cols-1):
            t=(i+.5)/(rows-1);u=(j+.5)/(cols-1)
            if any(((t-v)/h)**2+((u-w)/r)**2<1 for v,w,h,r in holes):continue
            if t>.84 and (u<.07 or u>.93) and rng.random()<.30:continue
            faces.append((i*cols+j,i*cols+j+1,(i+1)*cols+j+1,(i+1)*cols+j))
    o=solid(mesh(name,verts,faces,mat,cloth,bind,uv),.0032,0)
    for j in (0,cols-1):
        tube(name+' folded selvedge',[verts[i*cols+j] for i in range(rows-4)],.0018,mat,cloth,bind,7)
    for j in range(1,cols-1,2):
        p=V(verts[-cols+j]);tube(name+' frayed warp',[p,p+V((.002,.002,-.012)),p+V((rng.uniform(-.006,.006),.007,-rng.uniform(.019,.046)))],.00065,mat,cloth,bind,5)
    for j in range(2,cols-2,3):
        p=V(verts[cols+j]);q=V(verts[cols+j+1])
        tube(name+' faded upper stitch',[p+V((0,-.002,0)),q+V((0,-.002,0))],.00075,cord,cloth,bind,5)
    # Ornament follows the existing garment grid, leaving tears intact.
    if name.startswith(('Long shredded shoulder drape','Long torn slate-blue overskirt')):
        def surface(i,j,lift=.0025):
            p=V(verts[i*cols+j]);radial=V((p.x,p.y-.085*(i/(rows-1))**2 if back else p.y,0))
            if radial.length<.0001:radial=V((0,-1,0))
            return p+radial.normalized()*lift
        active={(f[0]//cols,f[0]%cols) for f in faces}
        chosen=[(i,j) for i,j in sorted(active) if (j in (1,2,cols-4,cols-3) and i<rows-4) or (i in (23,24) and 2<j<cols-3)]
        vv=[];ff=[];uvv=[]
        for i,j in chosen:
            k=len(vv)
            vv.extend([surface(i,j,.0019),surface(i,j+1,.0019),surface(i+1,j+1,.0019),surface(i+1,j,.0019)])
            ff.append((k,k+1,k+2,k+3));uvv.extend([(0,0),(1,0),(1,1),(0,1)])
        if ff:mesh('Mantle woven indigo border | '+name,vv,ff,trim,cloth,bind,uvv)
        for j in range(4,cols-5,5):
            for i0 in (19,26):
                ij=[(i0,j),(i0+2,j+2),(i0,j+4),(i0-2,j+2),(i0,j)]
                if all((max(0,min(rows-2,i)),min(cols-2,k)) in active for i,k in ij):
                    tube('Mantle worn lozenge embroidery | '+name,[surface(i,k,.0030) for i,k in ij],.00115,embroidery,cloth,bind,6)
        for j in (2,cols-3):
            for i in range(3,rows-6,3):
                if (i,j) in active and (i+1,j) in active:
                    tube('Mantle silver edge stitch | '+name,[surface(i,j,.0031),surface(i+1,j,.0031)],.00085,silverthread,cloth,bind,5)
    return o
# Low mantle, visible exposed ribs and bare skull.
for k,(rx,ry,z0,span) in enumerate([(.137,.126,1.535,.074),(.186,.155,1.485,.084),(.225,.179,1.445,.090)]):
    verts=[];uv=[];rings=11;cols=81
    for j in range(cols):
        a=2*pi*j/(cols-1)
        for i in range(rings):
            t=i/(rings-1);fold=.008*sin(a*4+t*6+k)+.006*sin(t*pi*3+a)
            verts.append(((rx*(1+.05*t)+fold)*sin(a),.018-(ry*(1+.05*t)+fold)*cos(a),z0-span*t-.022*cos(a)+.015*sin(a+k)*sin(pi*t)))
            uv.append((j/20,t))
    faces=[(j*rings+i,(j+1)*rings+i,(j+1)*rings+i+1,j*rings+i+1) for j in range(cols-1) for i in range(rings-1)]
    solid(mesh('Open neck layered blue mantle %02d'%k,verts,faces,red if k!=1 else lining,cloth,'chest',uv),.003,0)
    tube('Mantle rolled seam',[verts[j*rings+rings-1] for j in range(cols)],.0017,black,cloth,'chest',9)
for i,(a,b) in enumerate([(-1.65,-.42),(.42,1.65)]):
    garment('Open sleeveless robe chest panel '+str(i),a,b,1.42,.39,(.224,.168),(.182,.136),red,'chest',i)
# Ankle-length split layered robe, with independent planned simulation chains.
for i,(a,b,L) in enumerate([(-2.95,-1.62,.75),(-1.69,-.30,.72),(.30,1.69,.78),(1.62,2.95,.80),(2.87,3.41,.84)]):
    name='robe.%02d'%i
    garment('Long inner robe panel '+str(i),a,b,1.00,L,(.176,.126),(.239,.155),lining if i%2 else black,name,i*.8,abs(a)>1.6)
    mid=(a+b)/2
    garment('Long torn slate-blue overskirt '+str(i),a+.10,b-.05,1.04,L*.94,(.192,.140),(.269,.181),red,name,i*1.8,abs(a)>1.6)
    x=.17*sin(mid);y=-.12*cos(mid)
    bones[name]=((x,y,1.02),(x*1.12,y*1.12,.66),'pelvis')
    bones[name+'.tip']=((x*1.12,y*1.12,.66),(x*1.35,y*1.35,.27),name)
for i in range(5):
    a=1.43+i*.70;b=a+.81;mid=(a+b)/2;name='cape.%02d'%i
    garment('Long shredded shoulder drape '+str(i),a,b,1.43-.015*(i%2),1.13+.05*sin(i),(.234,.188),(.30,.214),red if i%2==0 else black,name,2+i,True)
    x=.23*sin(mid);y=-.18*cos(mid)
    bones[name]=((x,y,1.43),(x*.95,y+.05,.96),'chest')
    bones[name+'.tip']=((x*.95,y+.05,.96),(x*1.25,y+.11,.37),name)
for k in range(10):
    z=.99-k*.024;x=-.09-.012*sin(k*.38)
    tube('Faded sash embroidery',[(x,-.148,z),(x+.018,-.150,z+.010),(x+.031,-.148,z)],.0010,cord,cloth,'robe.01',6)
chain('Utility belt draped chain',[(.13-.26*i/15,-.141-.017*sin(pi*i/15),1.0-.077*sin(pi*i/15)) for i in range(16)],'pelvis')
ell('Worn leather utility pouch',(-.181,-.060,.94),(.062,.044,.091),leather,equipment,'pelvis',32)
ribbon('Utility pouch flap',[(-.225,-.100,1.00),(-.18,-.112,.993),(-.135,-.100,.998)],.043,leather,equipment,'pelvis')
ell('Pouch iron closure',(-.18,-.119,.98),(.009,.004,.009),iron,equipment,'pelvis',14)
# Continuous tapered, rounded D-section birch longbow; 1.63m tip separation.
grip=V((.433,-.047,.930));axis=V((0,-1,0))
# Horizontal carry: string plane above the stave.
front=V((0,0,-1))
lateral=axis.cross(front).normalized()
def bow_center(t):
    return grip+axis*(.815*t)-front*(.175*abs(t)**2.1)
verts=[];uv=[];rows=97;cols=24
for i in range(rows):
    t=-1+2*i/(rows-1);u=abs(t);c=bow_center(t)
    width=.0155*(1-u)**.68+.0032;depth=.014*(1-u)**.78+.0034
    for j in range(cols):
        a=2*pi*j/cols;q=cos(a);d=depth*(q if q>=0 else .68*q)
        verts.append(c+lateral*(width*sin(a)*(1+.025*sin(i*.31)))+front*d)
        uv.append((j/cols,(t+1)*2.5))
faces=[(i*cols+j,i*cols+(j+1)%cols,(i+1)*cols+(j+1)%cols,(i+1)*cols+j) for i in range(rows-1) for j in range(cols)]
faces+=[tuple(reversed(range(cols))),tuple((rows-1)*cols+j for j in range(cols))]
stave=mesh('Birch longbow | continuous tapered stave',verts,faces,birch,equipment,'bow',uv)
stave.data.materials.append(birchback)
for i,p in enumerate(stave.data.polygons):
    if i<(rows-1)*cols and cos(2*pi*(i%cols+.5)/cols)<-.25:p.material_index=1
tube('Leather longbow grip',[bow_center(t) for t in np.linspace(-.090,.090,13)],.021,leather,equipment,'bow',24,.87)
for i in range(13):
    p=bow_center(-.084+i*.014)
    pts=[p+lateral*.022*cos(a)+front*.019*sin(a)+axis*.002*sin(a) for a in np.linspace(0,2*pi,29)]
    tube('Grip spiral raised binding',pts,.0015,leather,equipment,'bow',7)
for sig in (-1,1):
    for k in range(5):
        c=bow_center(sig*(.955+.009*k))
        pts=[c+lateral*.0063*cos(a)+front*.0055*sin(a) for a in np.linspace(0,2*pi,25)]
        tube('Linen reinforced nock binding',pts,.0010,cord,equipment,'bow',7)
nocklo=bow_center(-.981);nockhi=bow_center(.981);stringmid=(nocklo+nockhi)*.5
tube('Taut flax bowstring lower',[nocklo,stringmid],.00145,cord,equipment,'bowstring.lower',10)
tube('Taut flax bowstring upper',[stringmid,nockhi],.00145,cord,equipment,'bowstring.upper',10)
bones['bow']=(grip,grip+axis*.17,'hand.L')
bones['bow.limb.upper']=(grip,bow_center(1),'bow')
bones['bow.limb.lower']=(grip,bow_center(-1),'bow')
bones['bowstring.upper']=(nockhi,stringmid,'bow')
bones['bowstring.lower']=(nocklo,stringmid,'bow')
bones['bowstring.nock']=(stringmid,stringmid+V((0,0,.06)),'bow')
# Hollow back quiver with diagonal harness and ten individual fletched arrows.
qb=V((.13,.205,.99));qt=V((-.24,.245,1.57));qa=(qt-qb).normalized()
qx=qa.cross(V((0,1,0))).normalized();qy=qa.cross(qx).normalized()
def qring(t,r,cols=40):
    c=qb.lerp(qt,t);return [c+r*(qx*cos(2*pi*j/cols)+qy*sin(2*pi*j/cols)*.88) for j in range(cols)]
qverts=[];quv=[];qr=21;qc=40
for i in range(qr):
    t=i/(qr-1);r=.054+.019*t+.004*sin(pi*t)
    qverts.extend(qring(t,r,qc));quv.extend((j/qc,t*2) for j in range(qc))
qfaces=[(i*qc+j,i*qc+(j+1)%qc,(i+1)*qc+(j+1)%qc,(i+1)*qc+j) for i in range(qr-1) for j in range(qc)]
qfaces.append(tuple(reversed(range(qc))))
solid(mesh('Quiver | hollow tapered stitched leather body',qverts,qfaces,leather,equipment,'quiver',quv),.004,.0008)
for t,r in ((.07,.058),(.91,.077),(1,.076)):
    ring=qring(t,r);tube('Quiver forged rim',ring+[ring[0]],.0033,iron,equipment,'quiver',9)
for i in range(20):
    t=.07+i*.043
    for a in (-.22,.22):
        c=qb.lerp(qt,t)+(.059+.019*t)*(qx*cos(a)+qy*sin(a)*.88);d=qa*.009+qy*.005
        tube('Quiver sewn leather stitch',[c-d*.5,c+d*.5],.00095,cord,equipment,'quiver',6)
for i in range(10):
    a=i*2.399963;rad=.014+.030*(i/9)**.5
    start=qb+qa*.08+qx*(rad*cos(a))+qy*(rad*sin(a))
    direction=(qa+qx*(.04*cos(a))+qy*(.05*sin(a))).normalized()
    length=.78+rng.uniform(-.035,.04);end=start+direction*length
    tube('Quiver arrow %02d | birch shaft'%i,[start,end],.0031,birch,equipment,'quiver',10)
    fx=direction.cross(V((0,1,0))).normalized();fy=direction.cross(fx).normalized()
    for k in range(3):
        radial=fx*cos(k*2*pi/3)+fy*sin(k*2*pi/3);p=end-direction*.13
        fv=[p,p+direction*.019+radial*.016,p+direction*.070+radial*.020,p+direction*.101+radial*.006,p+direction*.106]
        solid(mesh('Individual split feather vane',fv,[(0,1,2,3,4)],feather,equipment,'quiver',[(0,0),(1,.16),(1,.65),(.4,1),(0,1)]),.00065,0)
        for j in range(4):
            q=p+direction*(.025+j*.016)
            tube('Fletching vane rib',[q,q+radial*(.013 if j<3 else .009)-direction*.006],.00045,cord,equipment,'quiver',5)
bones['quiver']=(qb,qt,'chest')
# No animation, deformation or binding in this review stage.

# V3 anatomical replacement. All synthetic bones/eyes are discarded. The atlas is
# BodyParts3D 3.0, adapted by OrganUI; attribution and CC-BY-SA-2.1-JP accompany outputs.
# Immutable upstream commit, Git blob identity and byte count prevent silent source changes.
source_url='https://raw.githubusercontent.com/organui/skeleton-3d/120fc17278559057b37aff516eee89d263b604c6/public/models/skeleton.glb'
source_blob='f03d480e9fe49a0b9eb896364b1b1c522d8abbb9'
source_size=5221116
import os
cached=os.environ.get('SABRE_ANATOMY_GLB')
with tempfile.TemporaryDirectory() as tmp:
    path=Path(cached) if cached else Path(tmp)/'anatomy.glb'
    if not cached:
        req=urllib.request.Request(source_url,headers={'User-Agent':'MindDungeon-Blender/3'})
        with urllib.request.urlopen(req,timeout=60) as res:path.write_bytes(res.read())
    payload=path.read_bytes()
    assert len(payload)==source_size,'Anatomy source size mismatch'
    git_blob=hashlib.sha1(('blob %d\0'%len(payload)).encode('ascii')+payload).hexdigest()
    assert git_blob==source_blob,('Anatomy git blob mismatch',git_blob,source_blob)
    print('Verified pinned anatomy blob',git_blob,'SHA256',hashlib.sha256(payload).hexdigest(),flush=True)
    existing=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    imported=[o for o in bpy.data.objects if o not in existing and o.type=='MESH']
atlas={}
for o in imported:
    name=o.get('structureId',o.name)
    atlas[name]=(o,[o.matrix_world @ v.co for v in o.data.vertices])
assert len(atlas)>=200 and 'mandible' in atlas and 'frontal-bone' in atlas
# Coordinate orientation is inferred from real landmarks, not guessed from file axes.
def center(id):
    a=atlas[id][1];return sum(a,V((0,0,0)))/len(a)
front_sign=-1 if center('body-of-sternum').y<center('first-thoracic-vertebra-t1').y else 1
right_sign=-1 if center('right-femur').x<center('left-femur').x else 1
def orient_atlas(v):return V((-right_sign*v.x,-front_sign*v.y,v.z))
# Refit independent anatomical regions as groups, preserving all internal contacts.
oriented={k:[orient_atlas(v) for v in item[1]] for k,item in atlas.items()}
def bounds(keys):
    pts=[v for k in keys for v in oriented[k]]
    return V(tuple(min(v[i] for v in pts) for i in range(3))),V(tuple(max(v[i] for v in pts) for i in range(3)))
def fitting(keys,lo,hi):
    a,b=bounds(keys);lo,hi=V(lo),V(hi)
    return lambda v:V(tuple(lo[i]+(v[i]-a[i])*(hi[i]-lo[i])/max(1e-8,b[i]-a[i]) for i in range(3)))
ordinals=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth']
def side_name(k):return 'R' if k.startswith('right-') else 'L'
def anatomy_region(k):
    if k.endswith(('-rib','-costal-cartilage','-costal-cartilages')) or 'sternum' in k or k=='xiphoid-process' or 'thoracic-vertebra' in k or re.search(r'disc-t[0-9]+-t',k):return 'thorax'
    if 'cervical-vertebra' in k or k in ('atlas-c1','axis-c2','hyoid-bone') or 'disc-c' in k:return 'neck'
    if 'lumbar-vertebra' in k or 'disc-l' in k or 'disc-t12-l' in k:return 'lumbar'
    if 'hip-bone' in k or k=='sacrum' or 'coccyx' in k:return 'pelvis'
    if 'clavicle' in k or 'scapula' in k:return 'shoulder'
    if 'humerus' in k:return 'arm'+side_name(k)
    if 'radius' in k or 'ulna' in k:return 'forearm'+side_name(k)
    if any(n in k for n in ('metacarpal','finger','thumb','scaphoid','lunate','triquetral','pisiform','trapezium','trapezoid','capitate','hamate')):return 'hand'+side_name(k)
    if 'femur' in k:return 'thigh'+side_name(k)
    if any(n in k for n in ('patella','tibia','fibula')):return 'shin'+side_name(k)
    if any(n in k for n in ('talus','calcaneus','navicular','cuboid','cuneiform','metatarsal','toe','sesamoid')):return 'foot'+side_name(k)
    return 'head'
groups={}
for k in atlas:groups.setdefault(anatomy_region(k),[]).append(k)
fits={}
for g,lo,hi in [
 ('head',(-.083,-.116,1.625-HEAD_DROP),(.083,.103,1.850-HEAD_DROP)),
 ('neck',(-.046,-.024,1.455),(.046,.070,1.645-.010)),
 ('thorax',(-.197,-.167,1.16),(.197,.160,1.482)),
 ('lumbar',(-.048,.033,1.020),(.048,.116,1.225)),
 ('pelvis',(-.174,-.087,.903),(.174,.111,1.083)),
 ('shoulder',(-.232,-.100,1.28),(.232,.139,1.492))]:
    if g in groups:fits[g]=fitting(groups[g],lo,hi)
# Align real limb bones along the intended neutral pose; orient on their own longitudinal axis.
# For each group map source endpoints to anatomical pivots, preserving transverse profiles.
def limb_fit(keys,a,b,width_factor=1):
    lo,hi=bounds(keys);a,b=V(a),V(b);mid=(lo+hi)*.5
    direction=(b-a).normalized()
    from mathutils import Quaternion
    q=V((0,0,-1)).rotation_difference(direction)
    scale=(b-a).length/max(.001,hi.z-lo.z)
    def f(v):
        t=(hi.z-v.z)/max(.001,hi.z-lo.z)
        transverse=q@V(((v.x-mid.x)*scale*width_factor,(v.y-mid.y)*scale*width_factor,0))
        return a.lerp(b,t)+transverse
    return f
hand_frames={}
for side in ('R','L'):
    sig=-1 if side=='R' else 1
    for g,bn in [('arm','upper_arm'),('forearm','forearm'),('thigh','thigh'),('shin','shin')]:
        k=g+side;a,b,_=bones[bn+'.'+side];fits[k]=limb_fit(groups[k],a,b)
    # Anatomical palmar orientation from carpals and metacarpals.
    from mathutils import Matrix
    prefix='left-' if side=='L' else 'right-'
    def hc(name):return sum(oriented[prefix+name],V((0,0,0)))/len(oriented[prefix+name])
    wrist0=(hc('scaphoid')+hc('lunate'))*.5
    palm0=sum([hc(n+'-metacarpal-bone') for n in ('second','third','fourth','fifth')],V((0,0,0)))/4
    srcD=(palm0-wrist0).normalized()
    across=hc('second-metacarpal-bone')-hc('fifth-metacarpal-bone')
    across=(across-srcD*across.dot(srcD)).normalized()
    srcP=srcD.cross(across).normalized()
    if srcP.dot(hc('pisiform')-hc('triquetral'))<0:srcP=-srcP
    srcW=srcD.cross(srcP).normalized()
    wrist=V(bones['hand.'+side][0])
    D=V((sig*.12,0,-1)).normalized()
    P=V((-sig,0,0));P=(P-D*P.dot(D)).normalized()
    W=D.cross(P).normalized()
    R=Matrix((D,P,W)).transposed()@Matrix((srcD,srcP,srcW))
    extent=max((v-wrist0).dot(srcD) for k in groups['hand'+side] for v in oriented[k])
    scale=.158/max(extent,.0001)
    def handfit(v,R=R,scale=scale,wrist=wrist,wrist0=wrist0,D=D):
        return wrist+D*.005+R@((v-wrist0)*scale)
    fits['hand'+side]=handfit
    hand_frames[side]={'D':D,'P':P,'W':W,'wrist':wrist}
    bones['hand.'+side]=(wrist,wrist+D*.066,'forearm.'+side)
    x=sig*.155
    fits['foot'+side]=fitting(groups['foot'+side],(x-.047,-.209,.012),(x+.047,.058,.116))
# Remove all procedural osteology, including the cartoon emissive eyes.
for o in list(parts):
    if o.users_collection[0]==anatomy:
        parts.remove(o);bpy.data.objects.remove(o,do_unlink=True)
rib_names=[]
for k,(o,pts) in atlas.items():
    g=anatomy_region(k);side=side_name(k)
    bind={'head':'jaw' if k=='mandible' else 'head','neck':'neck','thorax':'chest','lumbar':'spine.01','pelvis':'pelvis','shoulder':'scapula.'+side}.get(g)
    if not bind:
        base=g[:-1];bind={'arm':'upper_arm','forearm':'forearm','thigh':'thigh','shin':'shin','hand':'hand','foot':'foot'}[base]+'.'+side
        if base=='hand' and ('finger' in k or 'thumb' in k):
            digit=next((i for i,n in enumerate(['thumb','index','middle-finger','ring','little']) if n in k),2)
            seg=0 if 'proximal' in k else 1 if 'middle-phalanx' in k or digit==0 else 2
            bind='finger.%d.%d.%s'%(digit,seg,side)
        if base=='foot' and 'phalanx' in k:bind='toe.'+side
    name='Anatomy | '+k
    if k.endswith('-rib'):
        n=next(i+1 for i,w in enumerate(ordinals) if '-'+w+'-' in k);name='Rib %s %02d'%(side,n);rib_names.append(name)
        if n>7:bind='spine.02'
    verts=[fits[g](v) for v in oriented[k]]
    faces=[tuple(p.vertices) for p in o.data.polygons]
    # Two coordinate reflections are possible; correct winding if determinant negative.
    if right_sign*front_sign<0:faces=[tuple(reversed(f)) for f in faces]
    new=mesh(name,verts,faces,cartilage if ('cartilage' in k or 'disc' in k) else bone,anatomy,bind)
    new['source_structure']=k
    bpy.data.objects.remove(o,do_unlink=True)
# Pose individual anatomical phalanges, preserving their rigid geometry.
hand_audit={}
def pose_hand(side):
    frame=hand_frames[side];D,P,W=frame['D'],frame['P'],frame['W']
    prefix='left-' if side=='L' else 'right-'
    lookup={o.get('source_structure'):o for o in parts if o.get('source_structure')}
    digits=('thumb','index-finger','middle-finger','ring-finger','little-finger')
    metanames=('first','second','third','fourth','fifth')
    mcp=[];finger_ends=[]
    def verts(o):return [o.matrix_world@v.co for v in o.data.vertices]
    def centroid(o):
        a=verts(o);return sum(a,V((0,0,0)))/len(a)
    thumb_cross=W if (centroid(lookup[prefix+'second-metacarpal-bone'])-centroid(lookup[prefix+'first-metacarpal-bone'])).dot(W)>0 else -W
    for digit,dname in enumerate(digits):
        segments=('proximal','distal') if digit==0 else ('proximal','middle','distal')
        objs=[lookup[prefix+dname+'-'+seg+'-phalanx'] for seg in segments]
        meta=lookup[prefix+metanames[digit]+'-metacarpal-bone']
        centers=[centroid(o) for o in objs]
        previous=centroid(meta);parent='hand.'+side;last=None
        for j,o in enumerate(objs):
            vs=verts(o);c=centers[j]
            xyz=np.array([tuple(v-c) for v in vs])
            _,_,vh=np.linalg.svd(xyz,full_matrices=False)
            old=V(vh[0]).normalized()
            direction=(centers[j+1]-c) if j+1<len(objs) else c-previous
            if old.dot(direction)<0:old=-old
            projs=[(v-c).dot(old) for v in vs]
            lo,hi=float(np.quantile(projs,.025)),float(np.quantile(projs,.975))
            base=c+old*lo;length=hi-lo
            if last is None:
                last=base
                if digit:mcp.append(base.copy())
            if side=='L':
                if digit==0:
                    aim=(D*.40+P*.84+thumb_cross*.36).normalized() if j==0 else (D*.12+P*.50+thumb_cross*.85).normalized()
                else:
                    ang=math.radians((32,105,159)[j]+(digit-2)*3)
                    aim=(D*cos(ang)+P*sin(ang)).normalized()
            else:
                if digit==0:aim=(old+P*.16).normalized()
                else:
                    ang=math.radians((8,19,29)[j]+(digit-2)*2)
                    aim=(D*cos(ang)+P*sin(ang)).normalized()
            rot=old.rotation_difference(aim)
            inverse=o.matrix_world.inverted()
            for v,world in zip(o.data.vertices,vs):v.co=inverse@(last+rot@(world-base))
            o.data.update()
            key='finger.%d.%d.%s'%(digit,j,side)
            end=last+aim*(length+.001)
            bones[key]=(last,end,parent)
            o['rig_target']=key
            parent=key;last=end;previous=c
        finger_ends.append(last.copy())
    knuckles=sum(mcp,V((0,0,0)))/len(mcp)
    hand_audit[side]={'palmInwardDot':float(P.dot(V((-1 if side=='L' else 1,0,0)))),'knuckles':list(knuckles),'fingertips':[list(p) for p in finger_ends]}
    return knuckles,D,P,W
pose_hand('R')
knuckles,D,P,W=pose_hand('L')
# Centre the handle within the curled fingers; nocking point is separate.
new_grip=knuckles+D*.023+P*.024
shift=new_grip-grip
for o in parts:
    if str(o.get('rig_target','')).startswith('bow'):
        inv=o.matrix_world.inverted()
        for v in o.data.vertices:v.co=inv@(o.matrix_world@v.co+shift)
        o.data.update()
for key in list(bones):
    if key.startswith('bow'):
        h,t,p=bones[key];bones[key]=(V(h)+shift,V(t)+shift,p)
grip=new_grip
stringmid+=shift;nocklo+=shift;nockhi+=shift
bow_audit={'grip':list(grip),'stringMid':list(stringmid),'staveAxis':list(axis),'stringUp':list((stringmid-grip).normalized()),'braceHeight':float((stringmid-grip).length),'socketParent':'hand.L'}
assert bow_audit['stringUp'][2]>.99 and all(v['palmInwardDot']>.95 for v in hand_audit.values())
print('HAND AND BOW SOCKETS',json.dumps({'hands':hand_audit,'bow':bow_audit}),flush=True)
# Fit a closed, anatomically sized boot to the actual imported feet.
def closed_boot(side):
    sig=-1 if side=='R' else 1;x0=sig*.155
    foot=[o for o in parts if o.users_collection[0]==anatomy and o.get('rig_target') in ('foot.'+side,'toe.'+side)]
    points=[o.matrix_world@v.co for o in foot for v in o.data.vertices]
    assert len(points)>100
    ymin=min(v.y for v in points)-.006;ymax=max(v.y for v in points)+.006
    count=49;rows=[];step=(ymax-ymin)/(count-1)
    # Tight local envelope rather than a broad generic shoe last.
    # Both neighbouring samples cover every anatomical vertex.
    for i in range(count):
        u=i/(count-1);y=ymin+(ymax-ymin)*u
        near=[v for v in points if abs(v.y-y)<=step*1.15]
        width=.013+.020*sin(pi*u)**.5
        if near:width=max(width,max(abs(v.x-x0) for v in near)+.0055)
        rows.append((y,width,.021))
    for _ in range(2):
        rows=[(y,max(w,.25*rows[max(0,i-1)][1]+.5*w+.25*rows[min(count-1,i+1)][1]),h) for i,(y,w,h) in enumerate(rows)]
    # Account for the rounded cross-section, not merely its bounding box.
    # Use the narrowest adjacent section for a conservative clearance.
    for i,(y,w,_) in enumerate(rows):
        u=i/(count-1)
        near=[v for v in points if abs(v.y-y)<=step*1.15]
        narrow=min(rows[k][1] for k in range(max(0,i-1),min(count,i+2)))
        top=.023+.046*math.exp(-((u-.77)/.22)**2)
        for v in near:
            r=min(.999,abs(v.x-x0)/max(narrow,abs(v.x-x0)+.004))
            factor=max(.02,(1-r*r)**.125)
            top=max(top,.009+(v.z-.009+.005)/factor)
        rows[i]=(y,w,top)
    for _ in range(2):
        rows=[(y,w,max(h,.25*rows[max(0,i-1)][2]+.5*h+.25*rows[min(count-1,i+1)][2])) for i,(y,w,h) in enumerate(rows)]
    # Resolve any residual interpolation error locally, retaining the slim
    # outline instead of globally inflating the entire toe box.
    for v in points:
        q=(v.y-ymin)/(ymax-ymin)*(count-1);i=min(count-2,max(0,int(q)));t=q-i
        w=rows[i][1]*(1-t)+rows[i+1][1]*t
        if abs(v.x-x0)+.003>w:
            for k in (i,i+1):
                y,r,h=rows[k];rows[k]=(y,max(r,abs(v.x-x0)+.004),h)
        w=rows[i][1]*(1-t)+rows[i+1][1]*t
        factor=max(.02,(1-(abs(v.x-x0)/w)**2)**.125)
        req=.009+(v.z-.009+.004)/factor
        h=rows[i][2]*(1-t)+rows[i+1][2]*t
        if h<req:
            for k in (i,i+1):
                y,r,z=rows[k];rows[k]=(y,r,max(z,req))
    cols=33;verts=[];uv=[]
    for i,(y,w,h) in enumerate(rows):
        for j in range(cols):
            a=pi*j/(cols-1)
            xx=w*cos(a)
            zz=.009+(h-.009)*max(0,sin(a))**.25
            verts.append((x0+xx,y,zz));uv.append((j/(cols-1),i/(count-1)*2))
    faces=[(i*cols+j,(i+1)*cols+j,(i+1)*cols+j+1,i*cols+j+1) for i in range(count-1) for j in range(cols-1)]
    faces += [tuple(range(cols)),tuple((count-1)*cols+j for j in reversed(range(cols)))]
    faces += [(i*cols,(i+1)*cols,(i+1)*cols+cols-1,i*cols+cols-1) for i in range(count-1)]
    upper=mesh('Closed walnut leather boot '+side,verts,faces,bootleather,armor,'foot.'+side,uv)
    upper['encloses_anatomical_foot']=True
    for v in points:
        q=(v.y-ymin)/(ymax-ymin)*(count-1);i=min(count-2,max(0,int(q)));t=q-i
        w=rows[i][1]*(1-t)+rows[i+1][1]*t
        h=rows[i][2]*(1-t)+rows[i+1][2]*t
        r=min(1.,abs(v.x-x0)/w)
        ceiling=.009+(h-.009)*(max(0,1-r*r)**.125)
        assert abs(v.x-x0)<w and v.z<=ceiling+.002,('Boot envelope',side,tuple(v),w,ceiling)
    perimeter=[V((x0+w,y,.009)) for y,w,h in rows]+[V((x0-w,y,.009)) for y,w,h in reversed(rows)]
    sv=[(v.x,v.y,z) for z in (.003,.012) for v in perimeter];n=len(perimeter)
    sf=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    sole=mesh('Closed boot layered dark sole '+side,sv,sf,bootsole,armor,'foot.'+side)
    bevel=sole.modifiers.new('Worn sole edge','BEVEL');bevel.width=.001;bevel.segments=2
    tube('Boot raised welt '+side,perimeter+[perimeter[0]],.0010,bootleather,armor,'foot.'+side,8)
    for i in range(0,n,3):
        a=perimeter[i];b=perimeter[(i+1)%n]
        tube('Boot welt stitch '+side,[a+V((0,0,.002)),a.lerp(b,.55)+V((0,0,.002))],.00065,embroidery,armor,'foot.'+side,5)
    for i in (24,30,36):
        pts=[V(verts[i*cols+j])+V((0,0,.0014)) for j in range(4,cols-4)]
        tube('Boot contoured vamp seam '+side,pts,.0012,bootleather,armor,'foot.'+side,7)
    boot_measurements[side]={'length':round(ymax-ymin,5),'width':round(2*max(w for y,w,h in rows),5),'height':round(max(h for y,w,h in rows),5)}
    return upper
boot_measurements={}
for side in ('R','L'):closed_boot(side)

# V4: correct the entire facial profile with one continuous deformation, then
# fuse cranial/facial bones into a single sculpt. Keep the jaw as a named vertex
# group within the same mesh so the later rig can articulate it without remodelling.
cranial=[o for o in parts if o.get('source_structure') and o['rig_target']=='head']
mandible=next(o for o in parts if o.get('source_structure')=='mandible')
assert len(cranial)>=15
for o in cranial+[mandible]:
    for v in o.data.vertices:
        x,y,z=v.co
        # Smooth anterior-only compression, shared across every facial bone and jaw.
        # Posterior cranium and crown stay in the approved position.
        t=max(0.,min(1.,(-y-.015)/.10));t=t*t*(3-2*t)
        v.co.y=y+.018*t
    o.data.update()
# Reconstruct the atlanto-occipital joint from the original atlas landmarks.
# The separate fitted head and neck bounding boxes do not preserve contact;
# match the source articular surface pairs, not the low point of the jaw.
from mathutils.kdtree import KDTree
occ=oriented['occipital-bone'];c1=oriented['atlas-c1']
kd=KDTree(len(c1))
for i,v in enumerate(c1):kd.insert(v,i)
kd.balance()
contacts=[]
for v in occ:
    p,index,d=kd.find(v)
    contacts.append((d,v,c1[index]))
contacts.sort(key=lambda c:c[0])
# Both condyles contribute; use a stable median of closest original pairs.
mid=(min(v.x for v in c1)+max(v.x for v in c1))*.5
pairs=[]
for side in (-1,1):
    ranked=[p for p in contacts if side*(p[2].x-mid)>=0]
    pairs.extend(ranked[:max(8,min(32,len(ranked)//8))])
assert len(pairs)>=16
def compressed_head(v):
    q=fits['head'](v)
    t=max(0.,min(1.,(-q.y-.015)/.10));q.y+=.018*t*t*(3-2*t)
    return q
head_pts=[compressed_head(v) for _,v,p in pairs]
neck_pts=[fits['neck'](p) for _,v,p in pairs]
deltas=[b-a for a,b in zip(head_pts,neck_pts)]
delta=V(tuple(float(np.median([d[i] for d in deltas])) for i in range(3)))
# Seat the two joint surfaces with a 1.5mm overlap rather than a visible gap.
delta.z-=.0015
assert delta.length<.15,('Unreasonable skull seating offset',tuple(delta))
for o in cranial+[mandible]:
    for v in o.data.vertices:v.co+=delta
    o.data.update()
joint_center=sum(neck_pts,V((0,0,0)))/len(neck_pts)
head_base=sum(head_pts,V((0,0,0)))/len(head_pts)+delta
joint_error=(head_base-joint_center).length
# Move the future joint pivots with the geometry, and anchor the head bone
# at the measured articulation instead of the prior arbitrary neck height.
h,t,p=bones['head'];shift=delta-V((0,0,HEAD_DROP))
bones['head']=(joint_center,V(t)+shift,p)
h,t,p=bones['neck'];bones['neck']=(h,joint_center,p)
h,t,p=bones['jaw'];bones['jaw']=(V(h)+shift,V(t)+shift,p)
contact_audit={'deltaFromV2':list(delta),'jointCenter':list(joint_center),'meanLandmarkGapM':round(joint_error,6),'sourcePairs':len(pairs)}
assert joint_error<.025,contact_audit
print('ATLANTO-OCCIPITAL SEATING',json.dumps(contact_audit),flush=True)
sources=[o['source_structure'] for o in cranial]+['mandible']
bpy.ops.object.select_all(action='DESELECT')
for o in cranial:o.select_set(True)
cranium=cranial[0];bpy.context.view_layer.objects.active=cranium
for o in cranial[1:]:parts.remove(o)
bpy.ops.object.join()
# Fine voxel union bridges cranial sutures without replacing the atlas geometry
# with a primitive. Resolution is well below the size of the orbits/nasal aperture.
cranium.data.remesh_voxel_size=.00085
cranium.data.use_remesh_preserve_volume=True
bpy.ops.object.voxel_remesh()
# Gentle surface relaxation only; preserve orbital, nasal and zygomatic relief.
smooth=cranium.modifiers.new('Submillimetre suture relaxation','SMOOTH')
smooth.factor=.24;smooth.iterations=2
bpy.ops.object.modifier_apply(modifier=smooth.name)
for poly in cranium.data.polygons:poly.use_smooth=True
cranium.data.materials.clear();cranium.data.materials.append(bone)
# Rebuild UVs after the union; jaw keeps its source geometry.
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.018)
bpy.ops.object.mode_set(mode='OBJECT')
head_group=cranium.vertex_groups.new(name='head')
head_group.add(list(range(len(cranium.data.vertices))),1.0,'REPLACE')
jaw_group=mandible.vertex_groups.new(name='jaw')
jaw_group.add(list(range(len(mandible.data.vertices))),1.0,'REPLACE')
bpy.ops.object.select_all(action='DESELECT')
cranium.select_set(True);mandible.select_set(True);bpy.context.view_layer.objects.active=cranium
parts.remove(mandible);bpy.ops.object.join()
cranium.name='Anatomy | Unified skull and articulated jaw'
cranium.data.name='Unified anatomical skull'
cranium['rig_target']='head'
cranium['source_structure']='unified-skull'
cranium['source_structures']=json.dumps(sources)
cranium['jaw_vertex_group']='jaw'
cranium['review_layer']=anatomy.name
assert cranium.vertex_groups.get('head') and cranium.vertex_groups.get('jaw')
assert sum(1 for o in parts if o.get('source_structure') and o['rig_target']=='head')==1
assert len(rib_names)==len(set(rib_names))==24
# Remove obsolete cosmetic features based on the old sculpt; no bright dot eyes or floating cracks.
for o in list(parts):
    if o.name.startswith('Cranial mineral fissure'):
        parts.remove(o);bpy.data.objects.remove(o,do_unlink=True)
for o in list(bpy.data.objects):
    if o not in parts and o.type=='EMPTY':bpy.data.objects.remove(o,do_unlink=True)
(out/'ANATOMY-LICENSE.txt').write_text('BodyParts3D, © The Database Center for Life Science, CC Attribution-Share Alike 2.1 Japan. Adapted from OrganUI Skeleton (https://github.com/organui/skeleton-3d), commit 120fc17278559057b37aff516eee89d263b604c6. Changes: pose fitting, scale, surface material and integration in a fantasy character. The adapted anatomical model and combined character mesh are distributed under CC BY-SA 2.1 Japan: https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en . Original Mind Dungeon code and unrelated game assets are not relicensed.\n')

arm=bpy.data.armatures.new('Archer anatomy blueprint');rig=bpy.data.objects.new('Archer rig blueprint | unbound',arm);rigcol.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
for name,(a,b,p) in bones.items():
    eb=arm.edit_bones.new(name);eb.head=a;eb.tail=b
    if p:eb.parent=arm.edit_bones[p]
    if name=='bow':eb.align_roll(V((0,0,1)))
    elif name.startswith('hand.'):
        eb.align_roll(hand_frames[name[-1]]['P'])
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True;rig.hide_set(True);rig.hide_render=True
missing=sorted(set(o['rig_target'] for o in parts)-set(bones))
assert not missing,missing
# Review file is editable, packed textures, no environment geometry in exported mesh.
scene.unit_settings.system='METRIC'
scene['review_stage']='Model only. No animation or gameplay integration.'
scene['reference']='Generated archer reference: layered light armour, back quiver, exposed anatomy, long ragged cloth; overrides bare skull, slate-blue robes and pale birch longbow.'
scene['rig_plan']='Rigid bone shells; separate mandible; scapula, pelvis/spine/neck, phalanges, paired radius/ulna, foot/toe, left-hand bow socket, limb/string blueprint, quiver, cape/robe chains; IK, roll/twist helpers, collision and skinning deferred.'
scene.world=bpy.data.worlds.new('Review world');scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.075,.075,.075,1)
def light(name,loc,power,color,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(V((0,0,1.0))-o.location).to_track_quat('-Z','Y').to_euler()
light('Warm key',(-3,-4,4),460,(1,.82,.67),3)
light('Cold rim',(2,2,3),550,(.65,.78,1),2)
light('Soft fill',(3,-3,1.5),200,(1,.95,.87),3)
cam=bpy.data.cameras.new('Review camera');co=bpy.data.objects.new('Review camera',cam);scene.collection.objects.link(co);scene.camera=co
co.location=(3,-6,2.5);co.rotation_euler=(V((0,0,.98))-co.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';cam.ortho_scale=2.72
scene.render.engine='CYCLES';scene.cycles.samples=64;scene.cycles.use_denoising=False
for layer in scene.view_layers:layer.cycles.use_denoising=False
scene.render.resolution_x=1000;scene.render.resolution_y=1200;scene.render.resolution_percentage=100
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0]
# Set convenient Material viewport defaults.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=3.4;area.spaces.active.region_3d.view_location=(0,0,1)
            area.spaces.active.shading.color_type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str((out/'archer-skeleton.blend').resolve()),compress=True)
bpy.ops.export_scene.gltf(filepath=str((out/'archer-skeleton.glb').resolve()),export_format='GLB',use_selection=True,export_animations=False,export_extras=True)
# Separate review renders, including pure side silhouette and unclothed thorax.
scene.cycles.samples=32
def review(name,loc,focus,scale,res=(768,960)):
    co.location=loc;co.rotation_euler=(V(focus)-co.location).to_track_quat('-Z','Y').to_euler()
    cam.ortho_scale=scale;scene.render.resolution_x,scene.render.resolution_y=res
    scene.render.filepath=str((out/name).resolve());bpy.ops.render.render(write_still=True)
review('front-study.png',(2.6,-6,2.45),(0,-.05,.98),2.72)
review('side-study.png',(6,0,1.14),(0,0,.98),2.58)
review('back-study.png',(-2,6,2.2),(0,.03,.98),2.65)
review('head-study.png',(1.5,-4,2.3),(0,.0,1.62),.65,(768,768))
review('boots-study.png',(2,-4,.65),(0,-.04,.12),.65,(768,768))
review('mantle-detail.png',(-3,5,1.7),(0,.17,.80),1.25,(768,960))
review('bow-study.png',(4,-2,2.1),(grip.x,grip.y,grip.z),1.95,(960,640))
review('grip-study.png',(3,-2,1.65),tuple(grip),.32,(800,800))
review('grip-inward-study.png',(-3,-2,1.55),tuple(grip),.32,(800,800))
review('quiver-study.png',(-3,4,2.4),(-.10,.22,1.48),.98,(768,768))
for o in parts:
    o.hide_render=o.users_collection[0]!=anatomy
review('anatomy-study.png',(3,-5,2.1),(0,.02,1.34),1.06,(800,800))
review('anatomy-side.png',(5,0,1.42),(0,.02,1.34),1.06,(800,800))
review('neck-joint-study.png',(5,0,1.66),(joint_center.x,joint_center.y,joint_center.z+.075),.42,(768,768))
for o in parts:o.hide_render=o!=cranium
review('skull-front.png',(0,-4,1.75),(delta.x,delta.y,1.708+delta.z),.33,(800,800))
review('skull-side.png',(4,0,1.74),(delta.x,delta.y,1.708+delta.z),.33,(800,800))
review('skull-three-quarter.png',(2,-4,2.1),(delta.x,delta.y,1.708+delta.z),.33,(800,800))
for o in parts:o.hide_render=False

print('MODEL REVIEW:',len(parts),'separate mesh parts;',len(bones),'planned bones')
(out/'manifest.json').write_text(json.dumps({'stage':'model-review','asset':'skeleton-archer','headwear':False,'weapon':'birch longbow','bowLengthWorld':1.63,'clothPalette':'slate blue','reference':'skelett_bogenschütze_im_ruinenkorridor.png','revision':REVISION,'headDropWorld':HEAD_DROP,'jointSeating':contact_audit,'handPose':hand_audit,'bowSocket':bow_audit,'bootMeasurements':boot_measurements,'closedBoots':2,'mantleOrnament':'woven indigo border, muted gold lozenges and silver-grey stitches','ribPairs':len(rib_names)//2,'heightWorld':1.9,'anatomySource':'BodyParts3D / OrganUI','anatomyLicense':'CC-BY-SA-2.1-JP','skullObjects':1,'skullSourceStructures':len(sources),'meshParts':len(parts),'plannedBones':len(bones),'animated':False,'materials':len([m for m in bpy.data.materials if m.use_nodes])},indent=2))
