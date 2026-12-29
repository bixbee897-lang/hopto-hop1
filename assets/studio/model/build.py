import bpy as b, bmesh, math as m, json, itertools, time
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, radians
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.unit_settings.system='METRIC'
s.unit_settings.length_unit='MILLIMETERS'
b.context.preferences.filepaths.save_version=0
def mat(name,c,metal=.25,rough=.33,emit=0):
 a=b.data.materials.new(name);a.use_nodes=True
 p=a.node_tree.nodes.get("Principled BSDF")
 for k,v in [('Base Color',(*c,1)),('Metallic',metal),('Roughness',rough),('Emission Color',(*c,1)),('Emission Strength',emit)]:p.inputs[k].default_value=v
 a.diffuse_color=(*c,1);return a
shell=mat("Satin titanium",(.33,.36,.41),.74,.34)
trim=mat("Machined chamfer",(.26,.28,.33),.88,.23)
dark=mat("Graphite",(.027,.029,.034),.43,.38)
carbon=mat("Carbon braid",(.033,.037,.045),.58,.33)
rubber=mat("Elastomer",(.011,.012,.016),.03,.57)
vent=mat("Interior",(.003,.004,.007),.12,.62)
motor=mat("Anodised rotor",(.16,.17,.19),.86,.25)
black=mat("Black powdercoat",(.016,.017,.021),.38,.37)
foil=mat("Blade",(.059,.064,.078),.54,.29)
steel=mat("Polished steel",(.57,.59,.64),.92,.18)
cyan=mat("Mode light",(.35,.86,1),.1,.3,2.6)
copper=mat("Windings",(.31,.105,.045),.8,.43)
glass=mat("Optical coating",(.008,.021,.031),.65,.14)
blue=mat("Lens edge",(.064,.133,.169),.83,.19)
def group(name):
 ob=b.data.objects.new(name,None);s.collection.objects.link(ob);return ob
base=group('Chassis'); foot=group('Plunger');camera=group('ActionCam');rotors=[group('Fan'+str(i)) for i in range(4)]
pack=group('PowerPack');deck=group('LowerDeck');cage=group('GuardRing')
motors=[group('Motor'+str(i)) for i in range(4)]
spars=[group('Spar'+str(i)) for i in range(2)]
slide=group('Sleeve')
P=base
def finish(o,ma,bev=0,label=''):
 o.name=label or ma.name;o.parent=P;o.data.materials.append(ma)
 if o.type=='MESH':
  for f in o.data.polygons:f.use_smooth=True
  if bev:
   mo=o.modifiers.new('Rounded edges','BEVEL');mo.width=bev;mo.segments=3;mo.limit_method='ANGLE';mo.harden_normals=True
  mo=o.modifiers.new('Surface normals','WEIGHTED_NORMAL');mo.keep_sharp=True
 return o
def mesh(v,f,ma,bev=0,n=''):
 a=b.data.meshes.new(n or ma.name);a.from_pydata(v,[],f);a.update()
 bm=bmesh.new();bm.from_mesh(a);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(a);bm.free()
 o=b.data.objects.new('Part',a);s.collection.objects.link(o)
 return finish(o,ma,bev,n)
def loft(loops,ma,bev=0,n='',wrap=False):
 N=len(loops[0]);count=len(loops)
 f=[]
 for i in range(count if wrap else count-1):
  j=(i+1)%count
  for k in range(N):
   h=(k+1)%N;f.append([i*N+k,i*N+h,j*N+h,j*N+k])
 if not wrap:f.extend([list(reversed(range(N))),list(range(N*(count-1),N*count))])
 return mesh([pt for loop in loops for pt in loop],f,ma,bev,n)
def cyl(x,y,profile,ma,n=40,bev=0,wrap=False):
 return loft([[(x+r*cos(2*pi*j/n),y+r*sin(2*pi*j/n),z) for j in range(n)] for z,r in profile],ma,bev,wrap=wrap)
def rounded(x,y,z,w,d,r):
 return [(x+sx*(w*.5-r)+r*cos(pi/2*(i+k/8)),y+sy*(d*.5-r)+r*sin(pi/2*(i+k/8)),z) for i,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for k in range(9)]
def case(x,y,levels,ma,bev=0):
 return loft([rounded(x,y,*f) for f in levels],ma,bev)
def box(loc,dim,ma,bev=0):
 x,y,z=loc;a,c,h=[i/2 for i in dim]
 return loft([[(x+a*i,y+c*j,z+h*k) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]] for k in [-1,1]],ma,bev)
def rod(a,z,r,ma,r2=None,bev=0,n=20):
 a=Vector(a);v=Vector(z)-a
 M=v.to_track_quat('Z','Y').to_matrix()
 return loft([[a+t*v+M@Vector((R*cos(2*pi*i/n),R*sin(2*pi*i/n),0)) for i in range(n)] for t,R in [(0,r),(1,r if r2==None else r2)]],ma,bev)
def bar(a,z,w,h,ma,bev=.22):
 a=Vector(a);v=Vector(z)-a;M=v.to_track_quat('Z','Y').to_matrix()
 return loft([[a+t*v+M@Vector((w*i*.5,h*j*.5,0)) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]] for t in [0,1]],ma,bev)
def tube(pts,r,ma):
 d=b.data.curves.new('Spline','CURVE');d.dimensions='3D';d.resolution_u=5;d.bevel_depth=r;d.bevel_resolution=2;d.use_fill_caps=True
 c=d.splines.new('BEZIER');c.bezier_points.add(len(pts)-1)
 for k,pt in zip(c.bezier_points,pts):k.co=pt;k.handle_left_type=k.handle_right_type='AUTO'
 o=b.data.objects.new('Arch',d);s.collection.objects.link(o);return finish(o,ma)
def screw(x,y,z,r=1.25):
 cyl(x,y,[(z,r),(z+.32,r),(z+.51,.81*r)],trim,16)
 cyl(x,y,[(z+.505,r*.48),(z+.54,r*.48)],vent,6)
# Curved chassis, side scoops, separate upper cartridge and carbon catch
case(0,0,[(-29,36,42,6),(-23,44,48,7),(-19,50,54,7),(-5,54,57,8),(0,55,57,8)],black,.5)
case(0,0,[(-6,53,57.5,8),(-4.5,58,59,9),(-1,59,59.4,9),(4,55,57,9),(11.5,49,53,8),(17.8,47,51,7),(19.2,46,50,7)],shell,.65)
case(0,0,[(19,45,49.2,6.5),(19.65,45,49.2,6.5)],vent,.18)
P=pack
case(0,0,[(19.6,43,47,6),(20.7,43,47,6),(21.6,41.7,45.7,5.8)],dark,.24)
case(0,6,[(21.6,10.5,5.4,1.8),(21.86,10.5,5.4,1.8)],black,.08)
for i in range(4):
 box((-4.2+i*2.8,12,21.65),(1.35,.79,.22),cyan,.1)
font=b.data.curves.new('HOPTO','FONT')
font.body='HOPTO';font.align_x='CENTER';font.align_y='CENTER';font.size=3.2;font.space_character=1.25;font.extrude=.035
text=b.data.objects.new('Casing wordmark',font);s.collection.objects.link(text);text.location=(0,-15,21.61)
finish(text,trim)
P=base
for side in [-1,1]:
 # cooling slots with separate fins
 box((0,side*28.92,-11.2),(27.5,1.9,11.1),dark,.9)
 box((0,side*29.91,-11.2),(26.1,.2,9.7),vent,.095)
 for j in range(9):
  box(((j-4)*2.99,side*30,-11.2),(.7,.93,9.7),dark,.3)
 for x in [-14,14]:rod((x,side*26.6,-18),(x,side*27.45,-18),.85,trim,bev=.15,n=12)
 box((side*24.4,0,13.3),(1.5,15.6,2.6),trim,.72)
 box((side*25.15,0,13.3),(.64,14.6,1.28),cyan,.3)
 box((0,side*25.65,17.55),(16.8,2.8,5.5),rubber,1.3)
 for j in range(-7,8):box((j,side*27.08,17.45),(.55,.32,3.15),carbon,.14)
P=deck
case(0,0,[(-41.5,32,35,5),(-40,37,39,6),(-32,37,39,6),(-28,36,38,6)],dark,.45)
case(0,0,[(-32,36,38,6),(-30.4,36,38,6)],trim,.18)
case(0,0,[(-30.4,35,37,5),(-24,35,37,5)],rubber,.6)
P=base
# Four rotor modules. The propeller hubs have their own pivots.
for j in range(4):
 a=pi/4+j*pi/2;u,v=cos(a),sin(a);x,y=round(51*u*2**.5),round(51*v*2**.5)
 loops=[]
 for R,W,H,Z in [(22,15,8,0),(30,13.2,7,0.5),(36,10.4,5.3,1.2),(44,8.3,4.3,2.5),(57,7.3,3.9,3.8),(71.5,7.5,3.4,4.8)]:
  loops.append([(u*R-v*W*cos(i*pi/12),v*R+u*W*cos(i*pi/12),Z+H*sin(i*pi/12)) for i in range(24)])
 loft(loops,shell)
 P=cage
 cyl(x,y,[(-17.8,40),(-15.4,40),(-15.4,37.4),(-17.8,37.4)],carbon,96,.23,True)
 cyl(x,y,[(-15.8,39.97),(-14.9,39.97),(-14.9,38.5),(-15.8,38.5)],dark,96,.14,True)
 bar((28*u,28*v,-16.8),(36*u,36*v,-16.8),7,2.2,carbon)
 P=motors[j]
 cyl(x,y,[(-8.55,5.8),(-8.05,6.22),(-2.1,6.22),(-1.6,5.9)],motor,36,.16)
 for z in [-8.1,-2.6]:cyl(x,y,[(z,6.31),(z+.37,6.31)],steel,36,.09)
 cyl(x,y,[(-1.8,5.6),(-.48,5.6)],copper,28)
 for k in range(10):
  an=pi*k/5;rx=x+5.75*cos(an);ry=y+5.75*sin(an)
  rod((rx,ry,-2),(rx,ry,0),.62,black,n=8)
 cyl(x,y,[(-.72,6.65),(4,7.5),(7.4,7.5),(8.2,7.15),(8.4,6.3),(9.5,4.65),(12,3.36),(25.8,2.13),(27,1.65)],dark,44,.21)
 P=cage
 for q in range(5):
  ang=a+(q-2)*pi/4;U,V=cos(ang),sin(ang)
  tube([(x+U*r,y+V*r,z) for r,z in [(5,5),(16,3.95),(29,1),(36,-3),(37.68,-8.8),(37.68,-16.3)]],1.52 if q%2 else 1.92,dark)
  cyl(x+U*37.68,y+V*37.68,[(-17.8,2.25),(-15,2.25)],black,14,.24)
 P=motors[j]
 # bearing and drive
 cyl(x,y,[(-11.4,2.4),(-8.54,2.4)],steel,22)
 P=rotors[j];P.location=(x,y,-12.2)
 cyl(0,0,[(-2.16,3),(-1.2,4),(.72,4)],black,24,.22)
 cyl(0,0,[(-2.7,1.5),(-2.15,1.5)],steel,6,.15)
 for k in range(3):
  A=k*2*pi/3;U,V=cos(A),sin(A);loops=[]
  for R,shift,W,ang in [(2.4,0,1.6,19),(6,0,2.4,16),(13,.45,3.68,13),(23,2,4.25,9),(29,4,3.75,6),(32,5.5,2.72,5),(33.5,7,.86,3)]:
   cross=[]
   for i in range(12):
    wing=W*cos(2*pi*i/12);z=.42*sin(2*pi*i/12)+wing*sin(radians(ang))+.23*(1-(wing/W)**2)
    B=(shift+wing)*(-1 if j%2 else 1)
    cross.append((U*R-V*B,V*R+U*B,z-.13))
   loops.append(cross)
  loft(loops,foil)
 P=base
P=cage
# Cross bridges on the carbon perimeter
for side in [-1,1]:
 for z in [-16.6]:
  for pos in [45,53]:
   box((side*pos,0,z),(4.3,25,2.1),carbon,.48)
   box((0,side*pos,z),(25,4.3,2.1),carbon,.48)
# Lateral carbon cheek plates, small spacers and slider
def rad(z):return 16.2-(z-23)*.047
for i in [-1,1]:
 P=spars[(i+1)//2]
 for j in [-1,1]:
  bar((i*rad(20),j*rad(20),-20),(i*rad(234),j*rad(234),-234),4.4,2.3,carbon,.26)
 for k in range(6):
  z=43+k*30
  bar((i*rad(z),-rad(z),-z),(i*rad(z+29),rad(z+29),-z-29),2.5,1.9,carbon,.26)
 for z in [29,145,221,232]:
  box((i*rad(z),0,-z),(2.7,rad(z)*2,3.4),carbon,.26)
  for sign in [-1,1]:
   rod((i*rad(z),sign*(rad(z)-.8),-z),(i*rad(z),sign*(rad(z)+1.7),-z),1.6,trim,bev=.2,n=14)
   rod((i*rad(z),sign*(rad(z)+1.7),-z),(i*rad(z),sign*(rad(z)+1.85),-z),.84,vent,n=6)
 P=slide
 for z in [118,155,198,226]:box((0,i*rad(z),-z),(2*rad(z),2,2.6),carbon,.32)
 for y in [-10,10]:screw(16*i,y,-23)
P=slide
rod((0,0,-234),(0,0,-159),4.5,black)
for z in [-237,-224,-173,-159]:
 cyl(0,0,[(z,5.4),(z+4,5.4)],trim,28,.32)
for x in [-3.6,3.6]:
 rod((x,0,-214),(x,0,-141),.9,steel)
for y in [-1,1]:
 tube([(x,y*4,z) for x,z in [(-3.5,-150),(-5.5,-157),(-4,-204),(0,-208),(4,-204),(5.5,-157),(3.5,-150)]],.82,rubber)
P=foot
cyl(0,0,[(-340,2),(-217,2)],carbon)
cyl(0,0,[(-348,7.9),(-347,8.12),(-344,7.4),(-336,4.3),(-331,3.5),(-330,3.1)],shell,42,.28)
cyl(0,0,[(-350,6.3),(-349.5,7.45),(-348,7.9)],rubber,36,.19)
cyl(0,0,[(-332,3.6),(-331,3.6)],steel,34,.13)
# Independent camera assembly and threaded mount
P=camera;camera.location=(0,0,59.65)
cyl(0,0,[(-38,10),(-37,11),(-35,11)],black,52,.3)
cyl(0,0,[(-35,10.4),(-34,10.4)],trim,48,.14)
cyl(0,0,[(-34,9.75),(-31,9.75)],rubber,40,.24)
for x in [-7.4,-3.7,0,3.7,7.4]:
 box((x,0,-26.4),(3.15,11,12.3),dark,.8)
 rod((x-1.6,0,-26),(x+1.6,0,-26),5.54,black,n=28)
rod((-11,0,-26),(11.5,0,-26),2.1,motor,bev=.25)
rod((-13,0,-26),(-9,0,-26),4.4,trim,bev=.42)
rod((9,0,-26),(14,0,-26),4.6,dark,bev=.6)
rod((13.98,0,-26),(14.22,0,-26),2.7,trim,n=28)
rod((14.2,0,-26),(14.26,0,-26),1.35,vent,n=6)
rod((-13,0,-26),(-13.22,0,-26),2.6,motor,n=28)
rod((-13.2,0,-26),(-13.26,0,-26),1.35,vent,n=6)
box((12,0,-26),(3.2,3.4,15),black,1)
box((0,0,-19.7),(23,14,3.4),black,.87)
def housing(at,width,depth,height,radius,ma):
 # Y-axis extruded rounded rectangles, including a soft front lip
 x,y,z=at
 return loft([[(u,y+dy,v) for u,v,_ in rounded(x,z,0,width-2*ch,height-2*ch,radius-ch)] for dy,ch in [(-depth/2,.75),(-depth/2+.25,.32),(-depth/2+.75,0),(depth/2-.75,0),(depth/2-.25,.32),(depth/2,.75)]],ma)
housing((0,0,0),57,24,38,5,dark)
housing((0,-12.73,0),56.4,1.58,37.5,4.85,black)
housing((0,12.4,0),55,1.8,36,4.3,rubber)
housing((-14.4,-13.8,-1.5),21,1.66,22,2,rubber)
housing((-14.4,-14.35,-1.5),19,1.67,20,1.7,glass)
housing((0,13.25,0),51,1.57,32,3,glass)
for i in range(5):
 rod((-23+1.65*i,-13.5,12.5),(-23+1.65*i,-13.9,12.5),.48,vent,n=14)
rod((-7,-13.5,12.5),(-7,-13.85,12.5),.61,cyan,n=16)
box((-13,0,19.32),(13,10,1.85),black,.9)
cyl(-13,0,[(20,3.7),(20.38,3.7)],trim,36,.1)
cyl(-13,0,[(20.37,3),(20.58,3)],rubber,40)
box((28.37,1,0),(1.3,10,21),rubber,.55)
box((29,1,-6.7),(.68,7.3,3),black,.3)
def glassRing(profile,ma,closed=False):
 return loft([[(11+r*cos(2*pi*i/96),-depth,r*sin(2*pi*i/96)) for i in range(96)] for depth,r in profile],ma,.07,wrap=closed)
glassRing([(13.45,15.68),(14,15.95),(15.5,15.95),(16.25,15.28),(20.4,15.28),(20.5,14.95)],dark)
glassRing([(20.5,14.9),(21.24,14.9)],trim)
glassRing([(21.24,14.9),(21.6,15.2),(25.35,15.2),(25.75,14.9),(25.75,13.52),(22,13.52)],black,True)
for i in range(144):
 a=pi*i/54
 x,z=11+15.21*cos(a),15.21*sin(a)
 rod((x,-21.84,z),(x,-25.16,z),.16,dark,n=6)
for a1,a2,r1,r2,ma in [(25.6,26.1,14.87,14.48,trim),(26.08,26.7,14.46,13.65,black),(26.6,26.83,13.65,13.28,blue),(26.81,27,13.26,12.2,dark),(26.98,27.39,12.2,11.72,trim),(27.37,27.58,11.75,11.2,rubber),(27.55,27.63,11.19,10.8,blue)]:
 glassRing([(a1,r1),(a2,r1-.03),(a2,r2),(a1,r2)],ma,True)
glassRing([(21.18,13.6),(27.53,10.84),(27.73,10.38),(28,8.4),(28.17,4.3)],glass)
# Bake the modifiers, consolidate geometry into rigid units, preserve true local pivots.
b.context.view_layer.update()
from collections import defaultdict
assemblies=defaultdict(list)
for o in list(s.objects):
 if o.type not in ('MESH','CURVE','FONT'):continue
 assemblies[o.parent].append(o)
b.ops.object.select_all(action='DESELECT')
deps=b.context.evaluated_depsgraph_get()
for parent,children in assemblies.items():
 combines=defaultdict(list)
 for o in children:
  ob=o.evaluated_get(deps)
  source=b.data.meshes.new_from_object(ob,depsgraph=deps)
  source.transform(o.matrix_local)
  inst=b.data.objects.new('bake',source);s.collection.objects.link(inst);inst.parent=parent
  combines[source.materials[0].name].append(inst)
 for name,meshes in combines.items():
  for obj in meshes:obj.select_set(True)
  b.context.view_layer.objects.active=meshes[0]
  if len(meshes)>1:b.ops.object.join()
  if name=="Satin titanium" and parent==base:
   # Merge arm roots into the cast shell. The aluminium ferrule is part of Plunger.
   casing=meshes[0]
   casing.data.remesh_voxel_size=.38
   casing.data.remesh_voxel_adaptivity=0
   b.ops.object.voxel_remesh()
   modifier=casing.modifiers.new("Fillet arm roots","SMOOTH")
   modifier.iterations=16;modifier.factor=.77
   b.ops.object.modifier_apply(modifier=modifier.name)
   modifier=casing.modifiers.new("Cast radii","DECIMATE")
   modifier.ratio=.095
   b.ops.object.modifier_apply(modifier=modifier.name)
   casing.data.materials.clear();casing.data.materials.append(shell)
   for f in casing.data.polygons:f.use_smooth=True
  meshes[0].name=parent.name+'_'+name
  b.ops.object.select_all(action='DESELECT')
 for o in children:b.data.objects.remove(o,do_unlink=True)
b.context.view_layer.update()
# Convert mm to metres before exporting.
for o in s.objects:
 if o.type=='MESH':o.data.transform(Matrix.Scale(.001,4))
 else:o.location*=.001
b.context.view_layer.update()
from mathutils import Quaternion
def validate():
 geom=[o for o in s.objects if o.type=='MESH']
 def bounds(items):
  co=[o.matrix_world@v.co for o in items for v in o.data.vertices]
  return [round((max(p[k] for p in co)-min(p[k] for p in co))*1000,3) for k in range(3)]
 def bvh(items,rot=None):
  verts=[];polys=[]
  for o in items:
   start=len(verts);mat=o.matrix_world
   if rot is not None:mat=mat@Matrix.Rotation(rot,4,'Z')
   verts.extend([mat@v.co for v in o.data.vertices])
   polys.extend([[start+i for i in f.vertices] for f in o.data.polygons])
  return BVHTree.FromPolygons(verts,polys)
 def groupof(o):
  while o.parent:o=o.parent
  return o.name
 buckets=defaultdict(list)
 for ob in geom:buckets[groupof(ob)].append(ob)
 fixed=bvh([o for key,items in buckets.items() if not key.startswith('Fan') and key!='ActionCam' for o in items])
 hits={}
 for name,bundle in buckets.items():
  if name.startswith('Fan'):
   hits[name]=[len(fixed.overlap(bvh(bundle,radians(i)))) for i in range(0,120,5)]
 return dict(bounds_mm=bounds([o for o in geom if groupof(o)!='ActionCam']),assembly_bounds_mm=bounds(geom),rotor_contacts=hits,groups=list(buckets),triangles=sum(len(f.vertices)-2 for o in geom for f in o.data.polygons))
d=Path.cwd()/'model'
b.ops.wm.save_as_mainfile(filepath=str(d/'Hop-1.blend'),compress=True)
b.ops.export_scene.gltf(filepath=str(d/'Hop-1.glb'),export_format='GLB',export_yup=True,export_texcoords=False,export_normals=True,export_cameras=False,export_lights=False)
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=str(d/'Hop-1.glb'))
s=b.context.scene;b.context.view_layer.update()
info=validate()
(d/'audit.json').write_text(json.dumps(info,indent=2))
print('GLB verified',info['bounds_mm'],info['triangles'],{k:max(v) for k,v in info['rotor_contacts'].items()})
