"""Author actual Ash Warden Blender actions and export Guardian-style GLBs.
Run after tools/build-ash-wardens.py. All armour stays bone-parented and editable.
"""
import bpy
import gzip
import json
import hashlib
import math
import subprocess
from mathutils import Vector as V, Matrix, Euler, Quaternion
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT=Path.cwd()/'beta/art/ash-warden'
FPS=24
N=37
CLIPS=('idle','run','swing','thrust','horn','drink','slam','climb-up','climb-down','death')
SPECS={'short':(.78,.48),'medium':(.91,.56),'long':(1.05,.68),'morningstar':(1.28,.86)}
# Evaluate the exact JS motion contract used by collision and the software rig.
# This keeps authored Blender pose timing and game damage from drifting apart.
def motion_table():
    script = """
global.window={};require('./beta/dungeon-enemies.js');
const rules=window.DungeonEnemies;
const n=Number(process.argv[1]);
const out={};
for(const v of ['short','medium','long','morningstar']){
  out[v]={};
  for(const clip of ['swing','thrust','slam'])
    out[v][clip]=Array.from({length:n},(_,i)=>rules.ashMotion(v,clip,i/(n-1)));
}
process.stdout.write(JSON.stringify(out));
"""
    return json.loads(subprocess.check_output(['node','-e',script,str(N)],text=True))
MOTION=motion_table()

def bake(variant):
    path=ROOT/f'ash-warden-{variant}.blend'
    bpy.ops.wm.open_mainfile(filepath=str(path))
    bpy.context.preferences.filepaths.save_version=0
    rig=bpy.data.objects['Ash Warden rig']
    scene=bpy.context.scene
    bones=rig.pose.bones
    rest={b.name:(b.head_local.copy(),b.tail_local.copy()) for b in rig.data.bones}
    guard={b.name:b.matrix_basis.copy() for b in bones}
    action=bpy.data.actions.new('Ash Warden | packed 24 fps')
    rig.animation_data_create()
    rig.animation_data.action=action
    action.use_fake_user=True
    heavy=variant=='morningstar'
    wind,recover=SPECS[variant]
    impact=.66
    guard_dir=V((-.85,-.06,.53)).normalized()
    guard_right=V((.22,-.28,1.18))
    def update(): bpy.context.view_layer.update()
    def orient(name,pos,rotation):
        anchor=rest[name][0]
        bones[name].matrix=Matrix.Translation(pos)@rotation.to_4x4()@Matrix.Translation(-anchor)@rig.data.bones[name].matrix_local
        update()
    def point(name,a,b):
        axis=(rest[name][1]-rest[name][0]).normalized()
        orient(name,a,axis.rotation_difference(b-a).to_matrix())
    def solve(upper,lower,start,goal,bias):
        ab=(rest[upper][1]-rest[upper][0]).length
        bc=(rest[lower][1]-rest[lower][0]).length
        delta=goal-start
        if delta.length<.001: delta=V((0,-.01,0))
        axis=delta.normalized()
        dist=max(abs(ab-bc)+.001,min(ab+bc-.001,delta.length))
        normal=bias-axis*axis.dot(bias)
        if normal.length<.001:normal=axis.cross(V((0,1,0)))
        normal.normalize()
        along=(ab*ab-bc*bc+dist*dist)/(2*dist)
        elbow=start+axis*along+normal*math.sqrt(max(0,ab*ab-along*along))
        target=start+axis*dist
        point(upper,start,elbow);point(lower,elbow,target)
        return target
    def arms(right,direction,left=None,stow=False):
        direction=direction.normalized()
        # Find a feasible rigid two-hand grip before solving either arm.
        # Move the common shaft, never let a supporting hand slide off it.
        right=right.copy()
        if left is None:
            for _ in range(12):
                for side,offset in [('L',direction*.35),('R',V((0,0,0)))]:
                    a=bones['Arm.'+side].head.copy()
                    upper='Arm.'+side; lower='Forearm.'+side
                    reach=(rest[upper][1]-rest[upper][0]).length+(rest[lower][1]-rest[lower][0]).length-.012
                    delta=right+offset-a
                    if delta.length>reach:
                        right+=delta.normalized()*(reach-delta.length)
        for side in ('R','L'):
            goal=right if side=='R' else (left if left is not None else actual+direction*.35)
            arm='Arm.'+side;fore='Forearm.'+side;glove='Glove.'+side
            a=bones[arm].head.copy()
            sign=1 if side=='R' else -1
            target=solve(arm,fore,a,goal,V((sign*.65,.24,-.7)))
            orient(glove,target,V((0,0,-1)).rotation_difference(-direction).to_matrix())
            # Shoulder armor follows part of the upper arm movement.
            bones['Pauldron.'+side].rotation_mode='QUATERNION'
            bones['Pauldron.'+side].rotation_quaternion=bones[arm].matrix_basis.to_quaternion().slerp(Quaternion(),.55)
            update()
            if side=='R': actual=target
        if stow:orient('Grip.R',V((.17,.23,1.12)),V((0,0,1)).rotation_difference(V((-.24,.04,.97))).to_matrix())
        else:orient('Grip.R',actual,V((0,0,1)).rotation_difference(direction).to_matrix())
    def leg(side,travel,lift):
        thigh='Thigh.'+side;shin='Shin.'+side;boot='Boot.'+side
        hip=bones[thigh].head.copy()
        goal=rest[boot][0]+V((0,travel,lift))
        pos=solve(thigh,shin,hip,goal,V((0,-1,.06)))
        orient(boot,pos,Matrix.Identity(3))
    def blend(t,keys):
        for (t0,v0),(t1,v1) in zip(keys,keys[1:]):
            if t<=t1:
                k=max(0,min(1,(t-t0)/(t1-t0))); k=k*k*(3-2*k)
                return v0.lerp(v1,k)
        return keys[-1][1]
    def pose(clip,t):
        for name,b in guard.items(): bones[name].matrix_basis=b.copy()
        update()
        phase=math.tau*t
        if clip=='idle':
            arms(guard_right+V((0,0,.012*math.sin(phase))),guard_dir)
        elif clip=='run':
            sway=math.sin(phase)
            orient('Hips',rest['Hips'][0]+V((.018*sway,0,.032*math.cos(2*phase)-.025)),Euler((.045,0,-.055*sway)).to_matrix())
            orient('Chest',bones['Chest'].head.copy(),Euler((.07,0,.10*sway)).to_matrix())
            for side,offset in [('L',0),('R',.5)]:
                q=(t+offset)%1
                swing=q>.60
                k=(q-.60)/.40 if swing else q/.60
                travel=.24-.48*(k*k*(3-2*k)) if swing else -.24+.48*k
                lift=.16*math.sin(math.pi*k) if swing else 0
                leg(side,travel,lift)
            arms(guard_right+V((0,.025*sway,.032*math.cos(2*phase))),guard_dir)
        elif clip in ('swing','thrust','slam'):
            m=MOTION[variant][clip][round(t*(N-1))]
            shift,crouch,twist,lean=(m[k] for k in ('shift','crouch','twist','lean'))
            # Pelvis leads the movement; chest follows with larger rotation.
            orient('Hips',rest['Hips'][0]+V((0,shift,-crouch)),Euler((lean*.35,0,twist*.42)).to_matrix())
            orient('Chest',bones['Chest'].head.copy(),Euler((lean,0,twist)).to_matrix())
            orient('Head',bones['Head'].head.copy(),Euler((lean*.32,0,twist*.28)).to_matrix())
            # Feet stay planted through anticipation and the actual strike.
            leg('L',-.105,0)
            leg('R',.105,0)
            arms(V(m['right']),V(m['shaft']),V(m['left']) if m['left'] is not None else None)
        elif clip in ('horn','drink'):
            event=1.05/(1.55 if clip=='horn' else 1.65)
            prop='Horn' if clip=='horn' else 'Potion'
            stored=rest[prop][0]
            mouth=V((-.045,-.22,1.57))
            pickup=V((-.32,.0,1.03)) if clip=='horn' else V((.20,-.08,1.02))
            left=blend(t,[(0,guard_right+guard_dir*.35),(.18,pickup),(.40,mouth),(event+.08,mouth),(.85,pickup),(1,guard_right+guard_dir*.35)])
            arms(guard_right,V((.22,0,.98)),left)
            if .18<=t<=.85:
                pos=bones['Glove.L'].head.copy()
                if clip=='drink':rot=Euler((-.85,0,0)).to_matrix()
                else:rot=Euler((0,0,-math.pi/2)).to_matrix()
                orient(prop,pos,rot)
        elif clip.startswith('climb'):
            q=phase if clip=='climb-up' else -phase
            right=V((.19,-.28,1.37+.16*math.sin(q)))
            left=V((-.19,-.28,1.37-.16*math.sin(q)))
            arms(right,V((0,0,1)),left,True)
            leg('L',-.12,.15+.12*math.sin(q))
            leg('R',-.12,.15-.12*math.sin(q))
        elif clip=='death':
            # Turn the torso and hips together, descending to ground in rig space.
            p=min(1,t/.85);p=p*p*(3-2*p)
            h=rest['Hips'][0]+V((0,.19*p,-.85*p))
            orient('Hips',h,Euler((-math.pi*.48*p,0,.13*p)).to_matrix())
        update()
    layout={}
    for i,clip in enumerate(CLIPS):
        start=i*(N+1)+1;layout[clip]=[start-1,N]
        scene.timeline_markers.new(clip,frame=start)
        for j in range(N):
            frame=start+j
            scene.frame_set(frame)
            pose(clip,j/(N-1))
            for b in bones:
                basis=b.matrix_basis.copy()
                b.rotation_mode='QUATERNION'
                b.matrix_basis=basis
                for prop in ('location','rotation_quaternion','scale'):
                    b.keyframe_insert(data_path=prop,frame=frame,group=b.name)
    scene.frame_start=1;scene.frame_end=(len(CLIPS)-1)*(N+1)+N
    scene.render.fps=FPS
    scene.frame_set(1)
    rig['authoringStage']='model and packed gameplay clips'
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    # Keep the saved .blend fully editable. Only the ephemeral web export
    # joins the rigid plates into one weighted mesh, like the skeleton rigs.
    # This avoids hundreds of draw calls for every sampled enemy pose.
    rig.data.pose_position='REST'
    update()
    deps=bpy.context.evaluated_depsgraph_get()
    original=[o for o in scene.objects if o.type=='MESH' and o.parent==rig]
    export_parts=[]
    inv=rig.matrix_world.inverted()
    for o in original:
        evaluated=o.evaluated_get(deps)
        data=bpy.data.meshes.new_from_object(evaluated,preserve_all_data_layers=True,depsgraph=deps)
        data.transform(inv@evaluated.matrix_world)
        part=bpy.data.objects.new('Export '+o.name,data)
        scene.collection.objects.link(part)
        group=part.vertex_groups.new(name=o.parent_bone)
        group.add(list(range(len(data.vertices))),1.0,'REPLACE')
        export_parts.append(part)
    bpy.ops.object.select_all(action='DESELECT')
    for o in export_parts:o.select_set(True)
    bpy.context.view_layer.objects.active=export_parts[0]
    bpy.ops.object.join()
    skin=bpy.context.object
    skin.name='Ash Warden · weighted plate skin'
    skin.parent=rig
    skin.matrix_parent_inverse=Matrix.Identity(4)
    skin.matrix_basis=Matrix.Identity(4)
    modifier=skin.modifiers.new('Guardian rigid plate skin','ARMATURE')
    modifier.object=rig
    for o in original:
        o.hide_set(True);o.hide_render=True
    rig.data.pose_position='POSE'
    update()
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True);skin.select_set(True)
    bpy.context.view_layer.objects.active=rig
    with TemporaryDirectory() as tmp:
        target=Path(tmp)/'ash.glb'
        # Same skinned export contract as the Guardian-derived skeleton.
        bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
            export_apply=False,export_extras=True,export_animations=True,
            export_animation_mode='SCENE',export_optimize_animation_size=True,
            export_anim_slide_to_zero=True)
        data=target.read_bytes()
        assert data[:4]==b'glTF' and len(data)>10000
        (ROOT/f'ash-warden-{variant}-rig.glb.gz').write_bytes(gzip.compress(data,compresslevel=9,mtime=0))
    return {'clips':layout,'fps':FPS,'field':4.7,'targetHeight':1.32,'displaySize':200,'motionContract':2,
            'materialColorSpace':'srgb-to-linear','sourceBlendSha256':hashlib.sha256(path.read_bytes()).hexdigest()}

if __name__=='__main__':
    manifest={v:bake(v) for v in SPECS}
    (ROOT/'ash-warden-live.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n')
