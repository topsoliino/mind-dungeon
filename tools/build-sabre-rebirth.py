"""Mind Dungeon: reference-driven sabre skeleton, MODEL REVIEW ONLY.
Run from repo root: blender -b --factory-startup --python-exit-code 1 -P tools/build-sabre-rebirth.py
Forward -Y, Z up, metres; old character height is the only inherited contract.
No animation, no replacement of existing gameplay assets.
"""
import bpy, math, random, json, hashlib, urllib.request, tempfile, re
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi
import numpy as np
rng=random.Random(72019)
out=Path('beta/art/sabre-rebirth')
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
V=Vector
parts=[]
REVISION=4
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
red=material('Oxblood linen | ash and torn weave','54332d','211917',0,.91,'cloth')
black=material('Soot grey wool | frayed weave','45413a','181715',0,.94,'cloth')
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
for sig,side in [(-1,'R'),(1,'L')]:
    shoulder,elbow,_=bones['upper_arm.'+side]
    _,wrist,_=bones['forearm.'+side]
    knee,ankle,_=bones['shin.'+side]
    shoulder,elbow,wrist,knee,ankle=map(V,(shoulder,elbow,wrist,knee,ankle))
    # One main shaped pauldron and a few overlapping lames, asymmetric by design.
    a=shoulder+V((-sig*.028,.014,.078));b=shoulder+V((sig*.041,.007,-.047))
    limb_plate('Shoulder domed steel cap '+side,a,b,[.042,.073,.086,.090,.079],[.055,.084,.093,.083,.061],3.72,'scapula.'+side)
    for k in range(2 if side=='R' else 1):
        a=shoulder.lerp(elbow,.20+k*.16);b=shoulder.lerp(elbow,.43+k*.16)
        limb_plate('Shoulder articulated lame '+side,a,b,[.062-k*.005,.065-k*.005,.061-k*.005,.055-k*.005],[.061,.066,.059,.054],3.30,'upper_arm.'+side)
    # A single long tapered vambrace with visible leather fastening behind it.
    a=elbow.lerp(wrist,.15);b=elbow.lerp(wrist,.90)
    for t,r in ((.27,.045),(.80,.036)):
        limb_strap('Vambrace fastening '+side,a,b,t,r,.019,'forearm.'+side)
    limb_plate('Forged tapered vambrace '+side,a,b,[.041,.048,.045,.040,.035,.029],[.041,.047,.045,.042,.037,.032],3.8,'forearm.'+side)
    # Knee cop and long shaped greave, no barrel-like ring stack.
    ell('Knee poleyn '+side,knee+V((0,-.045,.005)),(.047,.023,.051),iron,armor,'shin.'+side,24)
    a=knee.lerp(ankle,.18);b=knee.lerp(ankle,.96)
    for t,r in ((.20,.056),(.79,.039)):
        limb_strap('Greave fastening '+side,a,b,t,r,.022,'shin.'+side)
    limb_plate('Long ridged greave '+side,a,b,[.053,.058,.056,.048,.041,.035],[.049,.057,.055,.048,.041,.036],3.6,'shin.'+side)
    # Overlapping side-hung tassets: long shaped segments, not symmetrical cylinders.
    for k in range(3 if side=='R' else 2):
        a=V((sig*(.139+.012*k),-.035,1.027-.056*k));b=a+V((sig*.015,0,-.081))
        limb_plate('Hip tasset '+side,a,b,[.075,.083,.081,.063],[.081,.084,.079,.070],2.65,'pelvis')
    # Leather boot upper and a small set of realistic instep plates along the foot axis.
    x=sig*.155
    boot=ell('Worn leather boot upper '+side,(x,-.070,.058),(.051,.125,.047),leather,armor,'foot.'+side,32)
    ell('Leather sole '+side,(x,-.071,.019),(.055,.131,.013),black,armor,'foot.'+side,28)
    for k in range(3):
        y=-.052-k*.038
        # Plate arch over the instep. Side edges stay close to the leather shoe.
        verts=[];uv=[]
        for row in range(4):
            t=row/3
            for col in range(25):
                a=-1.42+2.84*col/24
                verts.append((x+.049*sin(a),y-.046*t,.036+(.058-.008*k)*cos(a)-.005*t));uv.append((col/24,t))
        faces=[(row*25+col,row*25+col+1,(row+1)*25+col+1,(row+1)*25+col) for row in range(3) for col in range(24)]
        solid(mesh('Instep steel plate '+side,verts,faces,iron,armor,'foot.'+side,uv),.003,.001)
    ell('Toe cap '+side,(x,-.168,.041),(.049,.041,.024),iron,armor,'toe.'+side,28)
# Embossed disk clasp and crown-band silhouette.
def medallion(name,x,y,z,R,bind):
    o=ell(name,(x,y,z),(R,.009,R),brass,equipment,bind,32)
    torus('Medallion embossed rim',(x,y-.009,z),R*.84,.003,(pi/2,0,0),edge,equipment,bind)
    for i in range(12):
        a=2*pi*i/12
        tube('Sunburst engraving',[(x+R*.18*cos(a),y-.012,z+R*.18*sin(a)),(x+R*.69*cos(a+.12),y-.011,z+R*.69*sin(a+.12))],.0018,edge,equipment,bind,6)
    return o
medallion('Shoulder heraldic disk',-.15,-.175,1.44,.028,'chest')
medallion('Temple disk',-.092,-.104,1.79,.019,'head')
shell('Rusted circlet',(0,.020,1.806),.113,.129,.026,-1.35,1.35,iron,'head')
for i in range(5):
    a=-.8+i*.4;x=.104*sin(a);y=.020-.129*cos(a)
    solid(mesh('Broken crown spike',[(x-.009,y,1.802),(x+.009,y,1.802),(x+.005,y+.009,1.845+rng.random()*.028)],[(0,1,2)],iron,armor,'head'),.005)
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
ribbon('Cross-body leather harness',[(-.18,-.142,1.48),(-.09,-.197,1.37),(.03,-.181,1.27),(.13,-.120,1.08)],.042,leather,equipment,'chest')
for i in range(2):
    pts=[(.173*sin(2*pi*j/40),-.120*cos(2*pi*j/40),1.04-i*.037+.014*sin(2*pi*j/40)) for j in range(41)]
    ribbon('Layered waist belt',pts,.031,leather,equipment,'pelvis')
medallion('Waist buckle',.02,-.137,1.025,.027,'pelvis')
# CLOSED sculpted hood: a dome from crown to nape, not an open cylinder.
# Each profile has elliptical fore-aft volume, an asymmetric facial opening and cloth folds.
profiles=[
 (1.892,.0005,.0005,.028,0.),
 (1.887,.055,.076,.025,0.),
 (1.868,.101,.117,.026,0.),
 (1.835,.128,.139,.028,0.),
 (1.794,.132,.143,.030,.55),
 (1.750,.132,.146,.034,.76),
 (1.704,.126,.144,.038,.84),
 (1.660,.120,.142,.043,.94),
 (1.617,.124,.145,.050,1.03),
 (1.574,.145,.151,.060,1.10),
 (1.542,.182,.147,.069,1.17)]
def hood_surface(name,mat,offset=0.,lining=False):
    verts=[];uv=[];cols=65;rows=[]
    for i,(z,rx,ry,cy,opening) in enumerate(profiles):
        row=[]
        if i==0:
            row=[len(verts)]*cols;verts.append((.008,cy,z));uv.append((.5,0))
        else:
            for j in range(cols):
                if j==cols-1 and opening==0:
                    row.append(row[0]);continue
                u=j/(cols-1);a=opening+(2*pi-2*opening)*u
                fold=(.012*sin(5*a+z*13)+.006*cos(9*a-z*8))*min(1,i/3)
                radius=fold+offset
                hem=max(0,(i-7)/3)*(.012*sin(a*7)+.008*cos(a*13))
                row.append(len(verts));verts.append((max(.002,rx+radius)*sin(a)+.008*sin(i*.35),cy-max(.002,ry+radius)*cos(a),z+hem+.004*sin(a)*min(1,i/3)))
                uv.append((u*2,i/(len(profiles)-1)*2))
        rows.append(row)
    faces=[]
    for i in range(len(rows)-1):
        for j in range(cols-1):
            face=list(dict.fromkeys([rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]]))
            if len(face)>=3:faces.append(tuple(face))
    # Top cap is a welded triangular fan; the only open edge begins below the brow.
    o=solid(mesh(name,verts,faces,mat,cloth,'head',uv),.0035 if not lining else .0015,0)
    if not lining:
        for j in (0,cols-1):
            pts=[verts[rows[i][j]] for i in range(4,len(profiles))]
            tube('Thick folded hood face seam',pts,[.003,.004,.005,.005,.004,.003,.003],black,cloth,'head',12)
    return o
hood_surface('Hood inner dark lining',black,-.006,True)
hood_surface('Hood main folded oxblood cloth',red)
# Heavier overhanging brow fold following the crown, tapering into both side folds.
pts=[]
for j in range(33):
    a=-1.24+2.48*j/32
    pts.append((.128*sin(a),.024-.145*cos(a),1.810-.035*abs(sin(a))+.008*cos(3*a)))
tube('Hood rolled heavy brow fold',pts,[.003+.003*sin(pi*j/32) for j in range(33)],red,cloth,'head',14,.78)

# Mantle and cape: draped strips, controlled rips and ragged ends, separate simulation zones.
def rag(name,x,y,z,w,length,mat,bind,back=False):
    verts=[];uv=[];rows=26;cols=13
    end=[rng.uniform(.68,1.06) for _ in range(cols)]
    for i in range(rows):
        t=i/(rows-1)
        for j in range(cols):
            u=j/(cols-1);xx=x+w*(u-.5)*(1+.36*t)+.025*sin(t*6+u*4)
            yy=y+(.115 if back else -.025)*t+.028*sin(u*4*pi+t*2)+.018*sin(u*2*pi-t*4)+.036*sin(t*pi)
            zz=z-length*t*(1-(1-end[j])*t**4)
            verts.append((xx,yy,zz));uv.append((u*2,t*3))
    faces=[]
    for i in range(rows-1):
        for j in range(cols-1):
            if (i>rows*.57 and rng.random()<.085) or (i>rows*.83 and j%4==0 and rng.random()<.55):continue
            faces.append((i*cols+j,i*cols+j+1,(i+1)*cols+j+1,(i+1)*cols+j))
    o=solid(mesh(name,verts,faces,mat,cloth,bind,uv),.004,0)
    # visible individual loose warp threads
    for j in range(0,cols,2):
        p=V(verts[-cols+j]);tube(name+' loose thread',[p,p+V((.004,.003,-.02)),p+V((-.003,.005,-rng.uniform(.025,.055)))],.00065,mat,cloth,bind,5)
    return o
for i in range(7):
    x=-.22+i*.073
    rag('Shredded shoulder cape panel %d'%i,x,.179+(.025 if i%2 else 0),1.48-.04*abs(x)/.22,.105,.86+rng.uniform(-.12,.14),red if i%3==0 else black,'cape.%02d'%i,True)
for i in range(5):
    x=-.145+i*.073
    rag('Torn skirt panel %d'%i,x,-.142,1.02,.083,.41+rng.uniform(-.10,.11),red if i==2 else black,'skirt.%02d'%i)
for i in range(4):
    rag('Rear skirt strip',-.13+i*.085,.137,1.01,.10,.46+rng.uniform(-.09,.08),black,'skirt.back.%02d'%i,True)
# Layered cowl: high neck wrap connects the hood to broad asymmetric shoulder mantle.
# Wrapped surfaces have closed circumferences, volume, helical drift and multiple fold frequencies.
for k,(rx,ry,z0,span) in enumerate([(.095,.107,1.61,.083),(.131,.137,1.568,.098),(.163,.150,1.515,.085),(.210,.168,1.469,.073)]):
    verts=[];uv=[];rings=11;cols=81
    for j in range(cols):
        a=2*pi*j/(cols-1)
        for i in range(rings):
            t=i/(rings-1)
            fold=.009*sin(a*4+t*6+k)+.008*sin(t*pi*3+a)
            r=1+.04*t
            verts.append(((rx*r+fold)*sin(a),.023-(ry*r+fold)*cos(a),z0-span*t-.024*cos(a)+.017*sin(a+k)*sin(pi*t)))
            uv.append((j/20,t))
    faces=[(j*rings+i,(j+1)*rings+i,(j+1)*rings+i+1,j*rings+i+1) for j in range(cols-1) for i in range(rings-1)]
    solid(mesh('Layered scarf wrap %02d'%k,verts,faces,red if k in (0,2) else black,cloth,'neck' if k==0 else 'chest',uv),.003,0)
    tube('Scarf rolled lower edge',[verts[j*rings+rings-1] for j in range(cols)],.0018,red if k in (0,2) else black,cloth,'neck' if k==0 else 'chest',10)
# Shoulder-to-back drape and two asymmetrical long fabric tails.
rag('Hood left descending fabric tail',-.116,.105,1.70,.079,.40,red,'hood.tail.L',True)
rag('Hood right descending fabric tail',.112,.119,1.69,.062,.28,black,'hood.tail.R',True)
rag('Mantle loose trailing fabric',-.19,.192,1.48,.118,.63,red,'cape.00',True)
for k in range(27):
    side=(-1 if k<15 else 1);x=side*rng.uniform(.109,.138);y=rng.uniform(-.032,.087);z=rng.uniform(1.66,1.76)
    tube('Hood broken warp fibre',[(x,y,z),(x+side*.009,y+.009,z-.035),(x+side*.022,y+.019,z-.065-rng.random()*.055)],.001,black if k%3 else red,cloth,'head',6)

# Fine mineral fractures across the brow, subtle embossed curling lines on metal plates.
for sgn in (-1,1):
    tube('Cranial mineral fissure',[(sgn*.015,-.074,1.797),(sgn*.026,-.083,1.78),(sgn*.020,-.087,1.765)],.0012,joint,anatomy,'head',6)
# Pale embroidered branching motif on front panel.
for k in range(5):
    z=.91-k*.047
    tube('Faded heraldry thread',[(.004,-.124,z),(.025,-.125,z+.022),(.041,-.126,z+.029)],.0015,bone,cloth,'skirt.02',5)
    tube('Faded heraldry thread',[(.004,-.124,z),(-.025,-.125,z+.019)],.0015,bone,cloth,'skirt.02',5)
tube('Heraldry central seam',[(.004,-.124,.71),(.004,-.124,.95)],.0017,bone,cloth,'skirt.02',5)
# Chainmail curtains: individually modelled interlocking iron rings.
for panel,x,y,z,w,h,bind in [('Hip mail',.08,-.105,.99,.10,.22,'skirt.03'),('Shoulder mail',-.205,-.015,1.405,.09,.13,'upper_arm.R')]:
    for row in range(int(h/.017)):
        for j in range(int(w/.017)):
            if row>h/.017*.75 and rng.random()<.25:continue
            torus(panel,(x-w/2+j*.017+(row%2)*.008,y+.007*sin(j),z-row*.017),.010,.0021,(pi/2,.35*(-1)**(row+j),0),iron,armor,bind)
chain('Waist draped chain',[(.15-.30*i/17,-.13-.012*sin(pi*i/17),1.00-.086*sin(pi*i/17)) for i in range(18)],'pelvis')
# Curved, single-edged saber. Right hand weapon, visible blade belly and separate edge.
grip=V((-.429,-.045,.942));direction=V((-.17,-.73,-.60)).normalized()
side=direction.cross(V((0,0,1))).normalized()
normal=side.cross(direction).normalized()
tube('Sabre leather grip',[grip-direction*.073,grip+direction*.06],[.019,.018],leather,equipment,'weapon',16)
for j in range(9):
    p=grip+direction*(-.065+j*.014)
    tube('Grip wrap ridge',[p-direction*.004,p+direction*.004],[.020,.020],leather,equipment,'weapon',16)
ell('Sabre pommel',grip-direction*.09,(.025,.022,.025),brass,equipment,'weapon')
guard=grip+direction*.078
tube('Curved brass crossguard',[guard+side*t+direction*(.027*(abs(t)/.095)**2) for t in np.linspace(-.095,.095,13)],.009,brass,equipment,'weapon',12)
verts=[];uv=[]
for i in range(33):
    t=i/32;c=guard+direction*(.027+.69*t)+side*(.205*t*t)
    width=(.049+.012*sin(pi*t))*(1-t**6)+.001
    if i in (11,21,26):width*=.87
    verts.extend([c-side*width*.42,c-side*width*.34+normal*.007,c+side*width*.35+normal*.003,c+side*width*.58,c+side*width*.35-normal*.003,c-side*width*.34-normal*.007]);uv.extend([(j/5,t*4) for j in range(6)])
faces=[(i*6+j,i*6+(j+1)%6,(i+1)*6+(j+1)%6,(i+1)*6+j) for i in range(32) for j in range(6)]
faces += [tuple(reversed(range(6))),tuple(32*6+j for j in range(6))]
blade=mesh('Single-edged curved sabre | chipped forged blade',verts,faces,iron,equipment,'weapon',uv);blade.data.materials.append(edge)
for i,p in enumerate(blade.data.polygons):
    if i<192 and i%6 in (2,3):p.material_index=1
rag('Pommel torn red ribbon',grip.x,grip.y,grip.z-.08,.032,.20,red,'weapon.ribbon')
# Armature blueprint, no skin/animation yet. Explicit segment identities for the next phase.
bones['hood.tail.L']=((-.116,.105,1.70),(-.12,.16,1.49),'head')
bones['hood.tail.R']=((.112,.119,1.69),(.13,.16,1.49),'head')
bones['weapon']=(grip,grip+direction*.15,'hand.R')
bones['weapon.ribbon']=(grip-direction*.08,grip-direction*.08+V((0,0,-.10)),'weapon')
for i in range(7):
    x=-.22+i*.073;name='cape.%02d'%i
    bones[name]=((x,.18,1.44),(x,.23,1.12),'chest')
    bones[name+'.tip']=((x,.23,1.12),(x,.29,.70),name)
for i in range(5):
    x=-.145+i*.073;name='skirt.%02d'%i
    bones[name]=((x,-.10,1.02),(x,-.12,.80),'pelvis')
    bones[name+'.tip']=((x,-.12,.80),(x,-.13,.60),name)
for i in range(4):
    x=-.13+i*.085;name='skirt.back.%02d'%i
    bones[name]=((x,.09,1.01),(x,.12,.78),'pelvis')
# V3 anatomical replacement. All synthetic bones/eyes are discarded. The atlas is
# BodyParts3D 3.0, adapted by OrganUI; attribution and CC-BY-SA-2.1-JP accompany outputs.
# Immutable upstream commit and SHA-256 prevent silent source changes.
source_url='https://raw.githubusercontent.com/organui/skeleton-3d/120fc17278559057b37aff516eee89d263b604c6/public/models/skeleton.glb'
source_sha='c68b05d97d70c4d33363bf71d9885c191eb25f61a82dbba935a726ddd8e60ac8'
import os
cached=os.environ.get('SABRE_ANATOMY_GLB')
with tempfile.TemporaryDirectory() as tmp:
    path=Path(cached) if cached else Path(tmp)/'anatomy.glb'
    if not cached:
        req=urllib.request.Request(source_url,headers={'User-Agent':'MindDungeon-Blender/3'})
        with urllib.request.urlopen(req,timeout=60) as res:path.write_bytes(res.read())
    assert hashlib.sha256(path.read_bytes()).hexdigest()==source_sha,'Anatomy source checksum mismatch'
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
 ('head',(-.083,-.116,1.625),(.083,.103,1.850)),
 ('neck',(-.046,-.024,1.455),(.046,.070,1.645)),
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
for side in ('R','L'):
    sig=-1 if side=='R' else 1
    for g,bn in [('arm','upper_arm'),('forearm','forearm'),('thigh','thigh'),('shin','shin')]:
        k=g+side;a,b,_=bones[bn+'.'+side];fits[k]=limb_fit(groups[k],a,b)
    # Whole hands preserve carpals and finger geometry, feet preserve tarsal anatomy.
    x=sig*.421
    fits['hand'+side]=fitting(groups['hand'+side],(x-.043,-.080,.816),(x+.043,.015,.997))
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

arm=bpy.data.armatures.new('Sabre anatomy blueprint');rig=bpy.data.objects.new('Sabre rig blueprint | unbound',arm);rigcol.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
for name,(a,b,p) in bones.items():
    eb=arm.edit_bones.new(name);eb.head=a;eb.tail=b
    if p:eb.parent=arm.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True;rig.hide_set(True);rig.hide_render=True
missing=sorted(set(o['rig_target'] for o in parts)-set(bones))
assert not missing,missing
# Review file is editable, packed textures, no environment geometry in exported mesh.
scene.unit_settings.system='METRIC'
scene['review_stage']='Model only. No animation or gameplay integration.'
scene['reference']='Generated sabre skeleton: corroded armour, red hood, ragged cloak, exposed bones, curved sabre.'
scene['rig_plan']='Rigid bone shells; separate mandible; scapula, pelvis/spine/neck, phalanges, paired radius/ulna, foot/toe, weapon socket, cape/skirt chains; IK, roll/twist helpers, collision and skinning deferred.'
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
bpy.ops.wm.save_as_mainfile(filepath=str((out/'sabre-skeleton.blend').resolve()))
bpy.ops.export_scene.gltf(filepath=str((out/'sabre-skeleton.glb').resolve()),export_format='GLB',use_selection=True,export_animations=False,export_extras=True)
# Separate review renders, including pure side silhouette and unclothed thorax.
scene.cycles.samples=48
def review(name,loc,focus,scale,res=(840,1000)):
    co.location=loc;co.rotation_euler=(V(focus)-co.location).to_track_quat('-Z','Y').to_euler()
    cam.ortho_scale=scale;scene.render.resolution_x,scene.render.resolution_y=res
    scene.render.filepath=str((out/name).resolve());bpy.ops.render.render(write_still=True)
review('front-study.png',(2.6,-6,2.45),(0,-.05,.98),2.72)
review('side-study.png',(6,0,1.14),(0,0,.98),2.58)
review('back-study.png',(-2,6,2.2),(0,.03,.98),2.65)
review('head-study.png',(1.5,-4,2.3),(0,.0,1.62),.65,(800,800))
for o in parts:
    o.hide_render=o.users_collection[0]!=anatomy
review('anatomy-study.png',(3,-5,2.1),(0,.02,1.34),1.06,(800,800))
review('anatomy-side.png',(5,0,1.42),(0,.02,1.34),1.06,(800,800))
for o in parts:o.hide_render=o!=cranium
review('skull-front.png',(0,-4,1.75),(0,0,1.74),.33,(800,800))
review('skull-side.png',(4,0,1.74),(0,0,1.74),.33,(800,800))
review('skull-three-quarter.png',(2,-4,2.1),(0,0,1.74),.33,(800,800))
for o in parts:o.hide_render=False

print('MODEL REVIEW:',len(parts),'separate mesh parts;',len(bones),'planned bones')
(out/'manifest.json').write_text(json.dumps({'stage':'model-review','revision':REVISION,'ribPairs':len(rib_names)//2,'heightWorld':1.9,'anatomySource':'BodyParts3D / OrganUI','anatomyLicense':'CC-BY-SA-2.1-JP','skullObjects':1,'skullSourceStructures':len(sources),'meshParts':len(parts),'plannedBones':len(bones),'animated':False,'materials':len([m for m in bpy.data.materials if m.use_nodes])},indent=2))
