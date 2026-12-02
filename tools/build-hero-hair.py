"""Ten modular black hair styles fitted to the approved Hero V2 / Heroine V1.
Real volumetric locks, scalp-conforming groom, separate secondary-motion groups.
No simulation yet. World-space metres, -Y front, Z up.
blender -b --factory-startup --python-exit-code 1 -P tools/build-hero-hair.py -- male
"""
import bpy, math, sys, json, hashlib, random
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, tau, sqrt
import numpy as np
ROOT=Path.cwd()
sex=sys.argv[sys.argv.index('--')+1]
assert sex in ('male','female')
female=sex=='female'
base=ROOT/'beta/art'/('heroine-rebirth' if female else 'hero-rebirth-v2')
expected='a5ed839a256fc77f4aa795ff20f3595e73c257ef7ca24f38657d836dc5f9f296' if female else 'e7c6a1be625f24ea09ba74f6049223377e4dd3576f7073908ab4d6b32aa97e3a'
m=json.loads((base/'manifest.json').read_text())
assert m['glbSha256']==expected and hashlib.sha256((base/'hero-model.glb').read_bytes()).hexdigest()==expected
out=ROOT/'beta/art/hero-hair'/sex;out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(base/'hero-model.blend'))
scene=bpy.context.scene
body=bpy.data.objects['Continuous HM08 hero anatomy']
deps=bpy.context.evaluated_depsgraph_get();ev=body.evaluated_get(deps);me=ev.to_mesh()
verts=[ev.matrix_world@v.co for v in me.vertices]
bvh=BVHTree.FromPolygons(verts,[tuple(p.vertices) for p in me.polygons],all_triangles=False)
ev.to_mesh_clear()
eye=Vector(m['jointLandmarks']['joint-l-eye'])
head=Vector(m['jointLandmarks']['joint-head'])
top=max(v.z for v in verts)
C=Vector((0,m['jointLandmarks']['joint-head-2'][1],eye.z+.003))
H=top-C.z
assert .08<H<.15,(top,C,H)
scale=m['heightM']/1.82
rng=random.Random(27 if female else 19)
def clamp(x,a,b):return max(a,min(b,x))
def smooth(x):x=clamp(x,0,1);return x*x*(3-2*x)
def spherical(a,p):return Vector((sin(a)*sin(p),-cos(a)*sin(p),cos(p)))
def ray(a,p):
    d=spherical(a,p);hit,n,i,r=bvh.ray_cast(C,d,.40)
    if hit is None:raise RuntimeError('Missing scalp '+str((a,p)))
    return hit,d
def limit(a,short=False):
    # Front hairline above brows, temples rise over ears, rear reaches nape.
    f=(cos(a)+1)/2
    return 1.06+.88*(1-f)**1.4-.14*sin(a)**6-(.14*sin(a)**4 if short else 0)
def surface(a,t,volume=.010,short=False):
    p,d=ray(a,limit(a,short)*clamp(t,.001,1.0))
    return p+d*(.0028+volume*(.35+.65*sin(pi*clamp(t,0,1)*.86)))
# Actual black, subtly varying longitudinal pigment; no metallic shine,
# no individual subpixel glitter. Packed directional texture shared.
N=256
yy,xx=np.mgrid[0:N,0:N].astype(float)/N
grain=np.random.default_rng(515).random((N,N))-.5
stripe=.055*np.sin(tau*(xx*19+.045*np.sin(tau*yy)))+.025*np.sin(tau*xx*43)+.018*grain
def mat(name,base,rough):
    ma=bpy.data.materials.new(name);ma.use_nodes=True
    ma.diffuse_color=(*base,1)
    bs=ma.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=ma.diffuse_color
    bs.inputs['Roughness'].default_value=rough;bs.inputs['Specular IOR Level'].default_value=.18
    arr=np.ones((N,N,4),np.float32)
    arr[:,:,:3]=np.clip(np.asarray(base)[None,None,:]*(1+stripe[:,:,None]),0,1)
    im=bpy.data.images.new(name+' directional pigment',width=N,height=N,alpha=True)
    im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(arr.ravel());im.pack()
    tx=ma.node_tree.nodes.new('ShaderNodeTexImage');tx.image=im
    ma.node_tree.links.new(tx.outputs['Color'],bs.inputs['Base Color'])
    return ma
mats=[mat('Black hair / '+n,c,r) for n,c,r in [
 ('root',(.012,.010,.009),.83),('main',(.018,.016,.014),.78),('soft variation',(.024,.021,.018),.80)]]
tie=bpy.data.materials.new('Blackened linen hair tie');tie.diffuse_color=(.025,.018,.012,1);tie.use_nodes=True
bs=tie.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=tie.diffuse_color;bs.inputs['Roughness'].default_value=.95
styles=(
 [('crop','Kurzer Kriegerschnitt'),('sweep','Seitenscheitel'),('shag','Wilde Stufen'),('half-tied','Halb gebunden'),('ponytail','Tiefer Pferdeschwanz')]
 if not female else
 [('bob','Kinnlanger Bob'),('shoulder','Schulterlange Stufen'),('crown-bun','Geflochtener Kronendutt'),('braid','Langer Flechtzopf'),('long','Lange offene Wellen')])
allcols=[];catalog=[]
class Batch:
    def __init__(self):self.v=[];self.f=[];self.uv=[];self.mi=[];self.chains=[]
    def quad(self,inds,uv,mi):self.f.append(inds);self.uv.append(uv);self.mi.append(mi)
    def lock(self,pts,width,depth,mi=1,dynamic=False,label='lock',taper=True):
        # Flattened, lobed elliptical lock with continuous centreline and
        # oriented cross-section. Ring order root->tip retained for skinning.
        pts=[Vector(p) for p in pts];start=len(self.v);n=len(pts);sides=10
        assert n>=4
        for i,p in enumerate(pts):
            t=i/(n-1)
            tangent=(pts[min(n-1,i+1)]-pts[max(0,i-1)]).normalized()
            radial=Vector((p.x-C.x,p.y-C.y,(p.z-C.z)*.65))
            if p.z<C.z-.06:radial.z=0
            normal=radial-tangent*radial.dot(tangent)
            if normal.length<1e-5:normal=Vector((0,1,0))-tangent*tangent.y
            if normal.length<1e-5:normal=Vector((1,0,0))-tangent*tangent.x
            normal.normalize();cross=tangent.cross(normal).normalized()
            w=(.42+.58*sin(pi*t)**.55)*((1-t)**.38 if taper else 1)
            w=max(.035,w) if taper else max(.45,w)
            for k in range(sides):
                q=k*tau/sides
                ridge=1+.09*cos(3*q+.7*t)
                self.v.append(tuple(p+cross*(width*w*cos(q)*ridge)+normal*(depth*w*sin(q))))
        for i in range(n-1):
            for k in range(sides):
                j=(k+1)%sides
                self.quad((start+i*sides+k,start+i*sides+j,start+(i+1)*sides+j,start+(i+1)*sides+k),
                          ((k/sides,i/(n-1)),((k+1)/sides,i/(n-1)),((k+1)/sides,(i+1)/(n-1)),(k/sides,(i+1)/(n-1))),mi)
        self.quad(tuple(reversed(range(start,start+sides))),tuple((.5,.0) for _ in range(sides)),mi)
        self.quad(tuple(range(start+(n-1)*sides,start+n*sides)),tuple((.5,1) for _ in range(sides)),mi)
        if dynamic:
            # One guide per volumetric lock. Root weights pin first two
            # rings; secondary guides are ordered in metres, not simulated.
            length=sum((a-b).length for a,b in zip(pts,pts[1:]))
            if length>.055:
                ids=sorted(set([0,1,*[round((n-1)*k/5) for k in range(1,6)]]))
                self.chains.append({'id':label,'vertexStart':start,'rings':n,'sides':sides,'guide':[list(pts[i]) for i in ids],'pinnedRings':2,'lengthM':length})
    def object(self,name,col,region):
        if not self.f:return None
        me=bpy.data.meshes.new(name);me.from_pydata(self.v,[],self.f);me.update()
        o=bpy.data.objects.new(name,me);col.objects.link(o)
        for ma in [*mats,tie]:me.materials.append(ma)
        uv=me.uv_layers.new(name='Longitudinal UV')
        for p,coords,mi in zip(me.polygons,self.uv,self.mi):
            p.use_smooth=True;p.material_index=mi
            for li,u in zip(p.loop_indices,coords):uv.data[li].uv=u
        # Recalculate coherent outside normals, including the cap.
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
        o['hair_region']=region;o['head_socket']='joint-head';o['physics_stage']='planned' if self.chains else 'rigid-to-head'
        if self.chains:
            pinned=o.vertex_groups.new(name='HeadPinned')
            free=o.vertex_groups.new(name='SecondaryMotion')
            for ch in self.chains:
                st=ch['vertexStart'];n=ch['rings'];k=ch['sides']
                for i in range(n):
                    w=smooth((i-1)/max(1,n-2));ids=list(range(st+i*k,st+(i+1)*k))
                    if w<1:pinned.add(ids,1-w,'REPLACE')
                    if w>0:free.add(ids,w,'REPLACE')
            o['guide_count']=len(self.chains)
        return o
def cap(batch,volume,short):
    S=112;R=30
    batch.v.append(tuple(surface(0,.001,volume,short)))
    for i in range(1,R+1):
        for j in range(S):
            a=j*tau/S;t=i/R
            p=surface(a,t,volume,short)
            # Fine but coherent grooves in the cap rather than isolated hairs.
            p+=spherical(a,limit(a,short)*t)*(.00065*sin(34*a+3*t)*sin(pi*t))
            batch.v.append(tuple(p))
    for j in range(S):
        k=(j+1)%S
        batch.quad((0,1+j,1+k),((.5,0),(j/S,1/R),((j+1)/S,1/R)),0)
    for i in range(R-1):
        for j in range(S):
            k=(j+1)%S;a=1+i*S
            batch.quad((a+j,a+S+j,a+S+k,a+k),((j/S,(i+1)/R),(j/S,(i+2)/R),((j+1)/S,(i+2)/R),((j+1)/S,(i+1)/R)),1)
def scalp_locks(batch,style,volume,short):
    for k in range(220):
        a=rng.uniform(-pi,pi);root=rng.uniform(.06,.77)
        if style=='crop':end=min(1.015,root+rng.uniform(.22,.47));sweep=rng.uniform(-.35,.35);lift=.007
        elif style=='sweep':end=min(1.02,root+rng.uniform(.40,.73));sweep=.57+(.22 if a>0 else -.10);lift=.008
        elif style in ('half-tied','ponytail','crown-bun','braid'):
            end=min(1.0,root+rng.uniform(.40,.78));sweep=(pi-abs(a))* .65*(1 if a>=0 else -1);lift=.004
        else:end=min(1.03,root+rng.uniform(.38,.72));sweep=rng.uniform(-.19,.25);lift=.007
        pts=[]
        for i in range(15):
            t=i/14;ang=a+sweep*smooth(t)+.055*sin(pi*t)*sin(k*1.72)
            p=surface(ang,root+(end-root)*t,volume,short)
            p+=spherical(ang,limit(ang,short)*min(1,root+(end-root)*t))*(.0018+lift*sin(pi*t)**1.2)
            pts.append(p)
        batch.lock(pts,rng.uniform(.005,.010)*scale,rng.uniform(.0028,.0055)*scale,1 if k%4 else 2)
def outside(p,margin=.009):
    # Keep falling hair outside the head/neck/upper torso in the neutral
    # pose. A radial ray at the same height gives an anatomical clearance.
    r=Vector((p.x-C.x,p.y-C.y,0))
    if r.length<.00001:return p
    o=Vector((C.x,C.y,p.z));d=r.normalized()
    hit,n,i,dist=bvh.ray_cast(o,d,.60)
    if hit is not None and r.length<dist+margin:return o+d*(dist+margin)
    return p
def curtain(batches,style,volume):
    params={'shag':(.11,.055,100),'half-tied':(.20,.05,110),'bob':(.19,.012,130),'shoulder':(.32,.058,145),'long':(.50,.115,165)}
    length,variation,count=params[style]
    for k in range(count):
        a=rng.uniform(.73,tau-.73)
        # no central forehead curtain; side locks frame the face.
        sg=1 if sin(a)>=0 else -1
        back=(1-cos(a))/2
        if style=='half-tied' and back>.78 and k%3==0:continue
        root=rng.uniform(.28,.65);start=surface(a,root,volume)
        edge=surface(a,1,volume)
        length_k=(length+rng.uniform(-variation,variation))*scale
        # Hair ends aligned to jaw/shoulder/back by cut; deliberately
        # varied for shag / layered styles, nearly level for bob.
        if style=='bob':end_z=C.z-.14*scale+rng.uniform(-.009,.009)*scale
        else:end_z=edge.z-length_k*(.70+.30*back)
        end_z=max(C.z-.54*scale,end_z)
        pts=[]
        for i in range(27):
            t=i/26
            if t<=.40:
                u=t/.40;ang=a+.09*sin(pi*u)*sg
                p=surface(ang,root+(1-root)*u,volume)+spherical(ang,limit(ang)*u)*.002
            else:
                u=(t-.40)/.60
                radial=Vector((sin(a),-cos(a),0))
                # Thick locks roll away from the head, not through the face.
                p=edge.copy();p.z=(1-u)*edge.z+u*end_z
                wave=(.006 if style=='bob' else .016)*scale*sin(tau*u*(1.15 if style=='long' else .77)+k*.38)*sin(pi*u)
                p+=radial*(.013*sin(pi*u)+wave)
                if style=='bob':p-=radial*(.012*u)
                else:p+=radial*(.012*u)
                p.x+=sg*(.016*u if style in ('shoulder','long') else .004*u)
                p=outside(p,.011*scale)
            pts.append(p)
        region='back-fall' if back>.64 else ('left-fall' if sg>0 else 'right-fall')
        batches[region].lock(pts,rng.uniform(.008,.015)*scale,rng.uniform(.0038,.007)*scale,1 if k%5 else 2,True,region+'-'+str(k))
def tendrils(batch,style):
    if style=='crop':return
    for sg in (-1,1):
        for j in range(6 if style in ('half-tied','braid','crown-bun','ponytail') else 10):
            a=sg*(.60+.044*j);p0=surface(a,.63,.009)
            p1=surface(a,1,.009)
            length=(.10 if style in ('crown-bun','braid','ponytail','half-tied') else .045)*scale
            pts=[]
            for i in range(21):
                u=i/20
                if u<.55:p=surface(a+sg*.06*u,.63+.37*u/.55,.009)
                else:
                    t=(u-.55)/.45;p=p1+Vector((sg*(.008+.012*t),-.007*sin(pi*t),-length*t))
                    p=outside(p,.008)
                pts.append(p)
            batch.lock(pts,.0045*scale,.0028*scale,1,True,'temple-'+str(sg)+'-'+str(j))
def tie_ring(batch,center,r,axis):
    axis=axis.normalized();u=axis.cross(Vector((1,0,0))).normalized()
    if u.length<.1:u=Vector((0,1,0))
    v=axis.cross(u).normalized()
    pts=[center+r*(cos(i*tau/32)*u+sin(i*tau/32)*v) for i in range(33)]
    batch.lock(pts,.004*scale,.003*scale,3,False,taper=False)
def pony(batch,knots,style):
    start=surface(pi,.76 if style=='half-tied' else .95,.009)
    start.y+=.016*scale
    length=(.25 if style=='half-tied' else .36)*scale
    tie_ring(knots,start,.028*scale,Vector((0,.45,-1)))
    for k in range(65):
        a=k*2.399963;rad=.026*scale*sqrt((k+.5)/65)
        pts=[]
        for i in range(31):
            t=i/30;spread=(1+.38*sin(pi*t))*(1-.82*t)
            p=start+Vector((rad*cos(a)*spread+.012*sin(tau*t+k*.04)*t,rad*sin(a)*spread+.035*sin(pi*t)+.024*t,-length*t))
            pts.append(outside(p,.012))
        batch.lock(pts,.0068*scale,.0045*scale,1 if k%5 else 2,True,'tail-'+str(k))
def plait(batch,knots,path,width,turns,label,dynamic=True):
    # Three interwoven swept locks, not stacked spheres; grooves on each
    # plait from separate smaller constituent bundles.
    for strand in range(3):
        for detail in range(5):
            pts=[]
            for i in range(101):
                t=i/100;c=path(t)
                tang=(path(min(1,t+.004))-path(max(0,t-.004))).normalized()
                u=tang.cross(Vector((0,1,0)))
                if u.length<.01:u=tang.cross(Vector((1,0,0)))
                u.normalize();v=tang.cross(u).normalized()
                phase=t*tau*turns+strand*tau/3
                r=width*(1-.45*t)
                # Cross each strand over and under its neighbours.
                p=c+u*(r*.64*cos(phase))+v*(r*.49*sin(phase))
                p+=u*((detail-2)*r*.13)
                pts.append(p)
            batch.lock(pts,width*.22,width*.17,1 if detail%3 else 2,dynamic,label+'-'+str(strand)+'-'+str(detail),False)
def braid_style(batch,knots,style):
    start=surface(pi,.73,.011);start.y+=.027*scale
    if style=='braid':
        def path(t):return outside(start+Vector((.025*sin(pi*t),.035*sin(pi*t)+.022*t,-.42*scale*t)),.016)
        plait(batch,knots,path,.025*scale,7,'long-braid',True)
        tie_ring(knots,path(.97),.013*scale,Vector((0,0,1)))
        for k in range(12):
            pts=[path(1)+Vector((.010*cos(k*tau/12)*(1-t),.010*sin(k*tau/12)*(1-t),-.05*t*scale)) for t in np.linspace(0,1,15)]
            batch.lock(pts,.004*scale,.003*scale,1,True,'braid-tip-'+str(k))
    else:
        def crown(t):
            a=t*tau
            p=surface(a,.61+.09*cos(a),.018)
            return p+spherical(a,limit(a)*.65)*.012*scale
        plait(batch,knots,crown,.020*scale,11,'crown',False)
        center=surface(pi,.77,.013);center.y+=.035*scale
        for ring in range(2):
            def bun(t,ring=ring):
                a=t*tau*(1.15 if ring==0 else .95)
                r=(.039 if ring==0 else .023)*scale
                return center+Vector((r*cos(a),(.014+.013*ring)*scale,r*sin(a)))
            plait(batch,knots,bun,.016*scale,5,'bun-'+str(ring),False)
for ix,(style,label) in enumerate(styles):
    col=bpy.data.collections.new('Hair | '+style);scene.collection.children.link(col);allcols.append(col)
    batches={n:Batch() for n in ('scalp','scalp-locks','left-fall','right-fall','back-fall','temples','tail','braid','ties')}
    short=style in ('crop','ponytail')
    volume=(.005 if style=='crop' else .009 if style in ('ponytail','braid','crown-bun') else .016 if style in ('shag','shoulder','long') else .012)*scale
    cap(batches['scalp'],volume,short)
    scalp_locks(batches['scalp-locks'],style,volume,short)
    if style in ('shag','half-tied','bob','shoulder','long'):curtain(batches,style,volume)
    tendrils(batches['temples'],style)
    if style in ('half-tied','ponytail'):pony(batches['tail'],batches['ties'],style)
    if style in ('crown-bun','braid'):braid_style(batches['braid'],batches['ties'],style)
    objects=[];physics=[]
    for region,batch in batches.items():
        o=batch.object(style+' / '+region,col,region)
        if o:
            objects.append(o)
            if batch.chains:physics.append({'mesh':o.name,'chains':batch.chains})
    assert len(objects)>=2
    count=sum(len(o.data.polygons) for o in objects)
    assert 10000<count<350000,(style,count)
    for o in objects:
        assert all(math.isfinite(x) for v in o.data.vertices for x in v.co)
    for c in allcols:c.hide_render=c!=col;c.hide_viewport=c!=col
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    glb=out/(style+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',use_selection=True,export_animations=False,export_extras=True,export_apply=True)
    assert glb.stat().st_size>10000 and glb.stat().st_size<35_000_000
    # Editable guide data matches original master vertex order (GLB may
    # split UV vertices, so later rigging must use the Blender master).
    guide={'style':style,'headSocket':'joint-head','space':'Blender world metres','simulationImplemented':False,
           'collisionTargets':['head','neck','shoulders','upper-back','armor'],'groups':physics,
           'suggestedSolver':'damped spring chains, pinned roots, capsule collisions, offline bake'}
    (out/(style+'-guides.json')).write_text(json.dumps(guide,separators=(',',':')))
    for c in allcols:c.hide_render=c!=col;c.hide_viewport=c!=col
    cam=scene.camera;cam.data.ortho_scale=.66 if style in ('long','braid','ponytail','shoulder','half-tied') else .47
    focus=Vector((0,C.y,C.z-(.13 if cam.data.ortho_scale>.5 else .035)*scale))
    scene.render.resolution_x=720;scene.render.resolution_y=820;scene.cycles.samples=20
    for view,offset in [('front',(0,-3,.10)),('back',(0,3,.1)),('iso',(2,-3,1.7))]:
        cam.location=focus+Vector(offset);cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(out/(style+'-'+view+'.png'));bpy.ops.render.render(write_still=True)
    catalog.append({'id':style,'label':label,'file':glb.name,'sha256':hashlib.sha256(glb.read_bytes()).hexdigest(),
                    'meshes':len(objects),'faces':count,'guideFile':style+'-guides.json','secondaryGuides':sum(len(g['chains']) for g in physics),
                    'renders':[style+'-'+x+'.png' for x in ('front','back','iso')]})
    print('HAIR VERIFIED',style,count,catalog[-1]['secondaryGuides'],flush=True)
# All five independent collections are retained with the original body for fitting.
for i,c in enumerate(allcols):c.hide_render=i!=0;c.hide_viewport=i!=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'hair-master.blend'),compress=True)
(out/'manifest.json').write_text(json.dumps({'revision':1,'variant':sex,'baseSha256':expected,'color':'black','staticModel':True,'physicsImplemented':False,'headCenter':list(C),'styles':catalog},indent=2))
