"""Model interchangeable Guardian equipment in Blender, without rebuilding the rig.
blender -b beta/art/player-study/guardian.blend --python-exit-code 1 -P tools/build-guardian-equipment.py
"""
import bpy
import importlib.util
import math
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'beta/art/player-study'
spec = importlib.util.spec_from_file_location('guardian_model', ROOT / 'tools/build-player-sprite-study.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
m.rig = bpy.data.objects['Guardian rig']
m.design = m.model_joints()
m.rig.data.pose_position = 'REST'
m.rig.rotation_euler = (0,0,0)
bpy.context.view_layer.update()
m.body = bpy.data.collections.new('Modular equipment')
bpy.context.scene.collection.children.link(m.body)
m.weapon_collections = {'sword': m.body}

# Existing catalog IDs. Each piece is a separate set of bone-bound meshes.
SETS = {
 'wanderer': ('657789','3e4555','d0a276','hide'),
 'scholar': ('655580','3d3153','d0b8df','cloth'),
 'hunter': ('56715b','34453e','dec080','hide'),
 'knight': ('69788e','3d4658','e1ddd1','plate'),
 'shadow': ('534360','342943','aa98b5','plate'),
 'pathfinder': ('496b76','2f4450','b7cec0','hide'),
 'bastion': ('827052','554337','e3cda0','plate'),
 'emberheart': ('914a48','57303b','e8a274','plate'),
 'windstep': ('50788c','324c61','c1e5df','cloth'),
 'plain': ('51483e','2c2828','8e795e','cloth'),
}
slots = ('helmet','chest','legs','boots')
def mark(obj, ident, bone):
    obj['guardian_equipment'] = ident
    obj['guardian_bone'] = bone.replace('.','')
    return obj

for name,(color,shade,trim,kind) in SETS.items():
    metal = kind == 'plate'
    cloth = kind == 'cloth'
    base = m.material(name+' shell',color,.34 if metal else .78,.58 if metal else .02)
    dark = m.material(name+' padding',shade,.82,.04)
    edge = m.material(name+' trim',trim,.42,.48 if metal else .08)
    skin = m.material(name+' face','b68465',.82)
    hair = m.material(name+' hair','392b4e',.9)
    belt = m.material(name+' leather','42302a',.82)
    black = m.material(name+' visor','151721',.72)
    def profile(slot,label,levels,bone,surfaces=None,sides=12):
        return mark(m.profile(name+' '+label,levels,surfaces or [dark,base,edge],bone,sides),name+'-'+slot,bone)
    def plate(slot,label,points,bone,surface=None,thickness=.015):
        return mark(m.plate(name+' '+label,points,thickness,surface or edge,bone),name+'-'+slot,bone)
    def limb(slot,label,a,b,widths,bone,surfaces=None):
        return mark(m.limb(name+' '+label,a,b,widths,surfaces or [dark,base],bone,10),name+'-'+slot,bone)

    # Helmet: forged enclosed shell, leather cap, or an open cloth hood.
    if metal:
        crown = 1.98 if name=='bastion' else 1.93
        profile('helmet','forged helm',[(1.52,0,.005,.105,.105),(1.60,0,0,.147,.142),(1.77,0,.01,.155,.145),(1.89,0,.025,.115,.104),(crown,0,.025,.035,.04)],'Head')
        plate('helmet','black eye slit',[(-.12,-.143,1.745),(0,-.165,1.755),(.12,-.143,1.745),(.105,-.151,1.712),(0,-.173,1.718),(-.105,-.151,1.712)],'Head',black)
        plate('helmet','nasal ridge',[(-.014,-.178,1.75),(.014,-.178,1.75),(.023,-.18,1.58),(0,-.19,1.55),(-.023,-.18,1.58)],'Head')
        if name=='emberheart':
            plate('helmet','flame crest',[(-.025,-.10,1.89),(0,-.11,2.035),(.028,-.10,1.89)],'Head')
    else:
        profile('helmet','head',[(1.51,0,0,.066,.079),(1.60,0,-.008,.111,.108),(1.73,0,-.01,.128,.116),(1.84,0,.01,.105,.095),(1.89,0,.02,.055,.05)],'Head',[skin,skin],16)
        profile('helmet','hair cap',[(1.765,0,.026,.117,.099),(1.83,0,.02,.119,.108),(1.889,0,.02,.061,.061),(1.902,0,.024,.022,.025)],'Head',[hair,hair],16)
        if name!='plain':
            # Rear and side hood panels leave the face opening clear.
            rings=[(1.54,.122,.115),(1.69,.154,.144),(1.82,.15,.13),(1.92 if cloth else 1.88,.085,.085)]
            angles=[-.40+i*(math.pi+0.80)/12 for i in range(13)]
            verts=[(rx*math.cos(t),ry*math.sin(t)+.018,z) for z,rx,ry in rings for t in angles]
            faces=[(i*13+j,i*13+j+1,(i+1)*13+j+1,(i+1)*13+j) for i in range(3) for j in range(12)]
            faces.append(tuple(range(39,52)))
            mark(m.mesh(name+' open hood',verts,faces,[base], 'Head'),name+'-helmet','Head')
            profile('helmet','cap crown',[(1.79,0,.01,.14,.12),(1.87,0,.02,.12,.105),(1.95 if cloth else 1.89,0,.035,.03,.04)],'Head',[base,dark])
        for x in (-.045,.045):
            plate('helmet','eye',[(x-.012,-.122,1.72),(x+.012,-.122,1.72),(x+.010,-.124,1.705),(x-.010,-.124,1.705)],'Head',black,.005)
    # Torso, shoulder protection and belt are all owned by chest, not legs.
    shoulder = .276 if metal else .238 if cloth else .25
    profile('chest','torso',[(1.03,0,.005,.177,.127),(1.17,0,0,.206,.142),(1.35,0,0,.239,.151),(1.44,0,.008,shoulder,.128),(1.49,0,.014,.15,.10)],'Chest',[dark,base,base,edge])
    if metal:
        plate('chest','sculpted breastplate',[(-.19,-.141,1.38),(0,-.181,1.42),(.19,-.141,1.38),(.146,-.165,1.20),(0,-.184,1.15),(-.146,-.165,1.20)],'Chest',base,.035)
        for z in (1.07,1.13,1.19):
            profile('chest','overlapping abdominal plate',[(z,0,0,.205,.152),(z+.06,0,0,.195,.145)],'Hips',[dark,base,edge])
    else:
        plate('chest','crossed harness',[(-.18,-.147,1.42),(-.135,-.156,1.44),(.14,-.16,1.08),(.092,-.16,1.07)],'Chest',belt,.017)
        if cloth and name!='plain':
            plate('chest','split tunic front',[(-.15,-.15,1.07),(.15,-.15,1.07),(.13,-.17,.77),(.03,-.17,.81),(0,-.17,.94),(-.03,-.17,.81),(-.13,-.17,.77)],'Hips',base)
    profile('chest','waist belt',[(1.025,0,0,.204,.149),(1.084,0,0,.20,.146)],'Hips',[belt,edge])
    plate('chest','belt buckle',[(-.036,-.159,1.075),(.036,-.159,1.075),(.036,-.159,1.033),(-.036,-.159,1.033)],'Hips')
    for side,sign in m.SIDES:
        arm='Arm.'+side; fore='Forearm.'+side; pauldron='Pauldron.'+side
        a,b,_=m.design[arm]; wrist=m.design['Glove.'+side][0]
        limb('chest','sleeve '+side,a,b,[(0,.089,.091),(.55,.082,.08),(1,.06,.061)],arm,[dark,base])
        limb('chest','forearm guard '+side,b,wrist,[(0,.067,.067),(.3,.084 if metal else .065,.075 if metal else .06),(1,.045,.045)],fore)
        if name!='plain':
            width=.15 if name=='bastion' else .125 if metal else .093
            profile('chest','shoulder '+side,[(1.33,sign*.31,0,width*.65,width*.7),(1.42,sign*.30,0,width,width*.92),(1.49,sign*.27,0,width*.75,width*.65)],pauldron)
        thigh='Thigh.'+side; shin='Shin.'+side; boot='Boot.'+side
        hip,knee,_=m.design[thigh]; ankle=m.design[boot][0]
        limb('legs','trouser thigh '+side,hip,knee,[(0,.108,.11),(.4,.10,.10),(1,.074,.076)],thigh)
        limb('legs','lower trouser '+side,knee,ankle,[(0,.084,.085),(.3,.095 if metal else .078,.086),(1,.052,.055)],shin)
        if metal:
            x=sign*.153
            plate('legs','knee plate '+side,[(x-.075,-.135,.61),(x+.075,-.135,.61),(x+.09,-.145,.55),(x,-.165,.49),(x-.09,-.145,.55)],shin)
        x=sign*.164
        profile('boots','shaped boot '+side,[(.014,x,-.07,.086,.157),(.054,x,-.071,.088,.159),(.10,x,-.043,.08,.13),(.175,x,-.016,.063,.087)],boot,[belt,base,dark,edge])
        if name!='plain':
            profile('boots','ankle cuff '+side,[(.137,x,-.012,.067,.086),(.178,x,-.012,.069,.086)],boot,[dark,edge])
# Select only generated equipment and the real skeleton, not the existing armor.
bpy.ops.object.select_all(action='DESELECT')
for obj in m.body.objects:
    obj.select_set(True)
m.rig.select_set(True)
bpy.context.view_layer.objects.active=m.rig
bpy.ops.export_scene.gltf(filepath=str(OUT/'guardian-equipment.glb'),export_format='GLB',use_selection=True,
    export_animations=False,export_extras=True,export_apply=True,export_texcoords=False)
print('Exported', len(m.body.objects), 'bone-bound equipment meshes')
