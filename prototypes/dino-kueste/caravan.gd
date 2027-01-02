extends Node3D
## The companions are visual trail runners. They sample the same ground as the
## rider, but never activate its obstacles, job triggers or the bridge collapse.
const Island = preload("res://world.gd")
const CAP := 6
const INK := Color("17233b")
const BONE := Color("fff0ca")
const GOLD := Color("ffbe43")
var _time := 0.0
var _members:Array[Node3D] = []
var _phase := PackedFloat32Array()
var _speed := PackedFloat32Array()
var _side := PackedFloat32Array()
var _placed := false
var _frame:=0

func configure(list:Array) -> void:
	for animal in _members:
		animal.free()
	_members.clear()
	_time=0.0
	_placed=false
	_phase.clear()
	_speed.clear()
	_side.clear()
	var known:Dictionary={}
	for row in list:
		if _members.size()>=CAP: break
		if not row is Dictionary or not row.has("id"): continue
		var id:=int(row.id)
		if known.has(id): continue
		known[id]=true
		var animal:=make_member(row)
		_side.append(-1.0 if _members.size()%2==0 else 1.0)
		_phase.append(fposmod(id*1.72,TAU))
		_speed.append(0.0)
		_members.append(animal)
		add_child(animal)

# Yaw follows the actual path. Mirrored lanes retain a clear view of the
# approaching track. The pair nearest the rider yields as they cross its line.
func _lane(world,s:float,hand:float,target:float) -> float:
	var lane:=target*hand
	var center:=Island.center(s)
	if hand>0:
		# Stay on the dry lip of the ford and clear the delivery crate.
		lane=minf(lane,3.21-1.42*Island._waterline(s))
		lane=minf(lane,3.21-1.25*(1.0-smoothstep(1.0,4.0,absf(s-97))))
	elif world.route==1:
		lane=minf(lane,3.21-1.27*(1.0-smoothstep(1.0,4.0,absf(s-68))))
	lane=clampf(lane,1.31,3.21)
	for e in world.dangers:
		if e.get("spent",false) or e.kind=="branch": continue
		var distance:=absf(float(e.s)-s)
		if distance>4.25: continue
		var d:float=(float(e.x)-center)*hand
		var gap:float=float(e.radius)+.75
		if absf(lane-d)>gap: continue
		var outer:=d+gap
		var inner:=d-gap
		# Choose the same side from approach to exit, even when the
		# tangent changes direction or a juvenile comes alongside.
		var reference:float=(float(e.x)-Island.center(e.s))*hand
		var pass_inside:=reference>2.065
		var other:=clampf(inner if pass_inside else outer,.91,3.32)
		lane=lerpf(lane,other,1.0-smoothstep(1.20,4.25,distance))
	return hand*lane

func tick(dt:float, world, ride, tier:int) -> void:
	if _members.is_empty(): return
	_time+=dt
	_frame+=1
	var forward:float=ride.travel
	var cam:=get_viewport().get_camera_3d() if is_inside_tree() else null
	var stride:=smoothstep(.15,3.5,float(ride.speed))
	var lead:=1.91+.42*stride+3.01*smoothstep(.35,1.66,absf(ride.offset))
	var decay:=1.0-exp(-dt*6.8)
	for i in _members.size():
		var m:=_members[i] as HerdMate
		var hand:=_side[i]
		var row:=floori(i*.5)
		var pulse:=_time*1.41+m.clock
		var offset:=lead+row*3.79+.41*hand+.24*stride*sin(pulse)
		var next:=forward+offset
		# Each pair keeps a different longitudinal slot. Smoothing the
		# *relative* distance avoids snapping when the rider changes sides.
		if _placed:
			var diff:=clampf(next+m.position.z,-dt*12.2,dt*12.2)
			next=-m.position.z+diff
		var shoulder:=hand*(2.04+row*.29+.17*stride*cos(pulse*.76))
		shoulder+=clampf(float(ride.offset)*.56,-.88,.88)
		var x:=Island.center(next)+_lane(world,next,hand,shoulder)
		var yaw:=-atan(Island.center(next+.5)-Island.center(next-.5))
		if _placed:
			x=move_toward(m.position.x,x,dt*6.7)
			var dx:=x-m.position.x
			var ds:=next+m.position.z
			var step:=sqrt(dx*dx+ds*ds)
			if step>.0001:
				yaw=atan2(-dx,ds)
			else:
				yaw=m.rotation.y
			_speed[i]=lerpf(_speed[i],step/maxf(.001,dt),decay)
			_phase[i]=fposmod(_phase[i]+step*TAU/(1.59*m.scale.x+.28*stride),TAU)
			yaw=lerp_angle(m.rotation.y,yaw,decay)
		var floor_y:float=world.floor_at(next,x)
		var slope:float=world.floor_at(next+.42,x)-world.floor_at(next-.42,x)
		m.position=Vector3(x,floor_y,-next)
		m.rotation=Vector3(clampf(atan(slope/.84),-.35,.35)*cos(yaw),yaw,0)
		# A flank shot or orbit is allowed to pass through the formation.
		m.visible=cam==null or cam.global_position.distance_squared_to(m.global_position+Vector3.UP*.9)>3.4
		if not m.visible: continue
		# Only the distant pairs use a reduced pose rate on mobile. Their
		# path, suspension and stride continue to use full time resolution.
		if tier==0 and row>0 and _placed and (_frame+i)%2==0: continue
		var glance:=-hand*(.06+.34*smoothstep(.43,1.0,sin(pulse*.71)))
		pose_member(m,_time,_phase[i],_speed[i],glance)
	_placed=true

static func make_member(data:Dictionary) -> Node3D:
	var m:=HerdMate.new()
	var id:=int(data.get("id",0))
	m.name="Herd_%d"%id
	m.clock=fposmod(id*2.39,7.0)
	m.growth=clampf(float(data.get("growth",1.0)),0,1)
	m.scale=Vector3.ONE*lerpf(.63,1.0,m.growth)
	var genes:=clampi(int(data.get("genes",0)),0,2)
	var skin:Color=[Color("1da796"),Color("4174bf"),Color("c25b34")][genes]
	var trim:Color=[Color("56ccaa"),Color("78cede"),Color("ffa54c")][genes]
	var base:=Color.from_string(str(data.get("color","")),skin)
	var accent:=Color.from_string(str(data.get("accent","")),trim)
	var mark:=clampi(int(data.get("mark",0)),0,3)
	var f:=Facets.new()
	f.egg(Vector3(0,-.077,.018),Vector3(.398,.36,.723),BONE.lerp(accent,.2),10,5)
	f.egg(Vector3.ZERO,Vector3(.448,.434,.791),base,12,7)
	_hide_pattern(f,mark,accent)
	if bool(data.get("award",false)): _rosette(f)
	m.spine=f.part(m,"Spine")
	_portrait(f,m,base,accent,mark)
	_feet(f,m,base,accent)
	var joint:=Vector3(0,-.116,.467)
	f.taper(Vector3.ZERO,joint,.224,.104,base,8)
	f.taper(joint,Vector3(0,-.083,1.018),.105,.007,accent,8)
	for i in 3:
		f.taper(Vector3(0,.134-.089*i,.159+i*.166),Vector3(0,.218-.088*i,.244+i*.166),.055,0,GOLD,5)
	m.tail=f.part(m.spine,"Tail")
	m.tail.position=Vector3(0,.047,.573)
	_shade(f,m)
	pose_member(m,0,m.clock,0)
	return m

static func pose_member(animal:Node3D, age:float, phase:float, speed:float, look:float=0.0) -> void:
	var m:=animal as HerdMate
	if m==null: return
	var t:=age+m.clock
	var gait:=smoothstep(.0,1.15,absf(speed))
	var gallop:=smoothstep(3.2,6.65,absf(speed))
	var pulse:=sin(t*2.34)
	var bounce:=gait*(.027*cos(phase*2)+.023*gallop*sin(phase))
	m.spine.position.y=.775+bounce+.012*pulse
	m.spine.rotation=Vector3(.024*gait*sin(phase),.043*gait*cos(phase),-.057*gait*sin(phase))
	m.head.position=Vector3(0,.13+.013*pulse,-.527)
	m.head.rotation=Vector3(.041*sin(2.42*t)-.085*gait*cos(phase*2),clampf(look,-.62,.62)+.059*sin(1.54*t),.057*cos(t*2.04))
	m.eyes.scale.y=.043+.957*smoothstep(.011,.097,absf(fposmod(t,3.83)-2.94))
	m.tail.rotation=Vector3(-.052*sin(t*3.0)-.12*gait*cos(phase),.19*sin(t*2.18)-.184*gait*cos(phase),0)
	# Opposing diagonals at trot, rear pair tucked before each forefoot
	# lands at gallop. Solve knee angles in the sagittal plane, using each
	# toe's stance/swing target rather than rotating rigid pillars.
	for i in 4:
		var hand:= -1.0 if i%2==0 else 1.0
		var fore:= -1.0 if i<2 else 1.0
		var lag:float=lerpf(Vector4(0,.5,.5,0)[i],Vector4(0,.21,.49,.69)[i],gallop)
		var a:=phase-lag*TAU
		var hip:=Vector3(.273*hand,.648+bounce,fore*.395)
		var lift:=maxf(0.0,-sin(a))*gait*(.151+.062*gallop)
		var reach:=-cos(a)*gait*(.226+.056*gallop)
		var drop:=hip.y-.018-lift
		var span:=sqrt(drop*drop+reach*reach)
		var axis:=atan2(-reach,drop)
		const UPPER:=.383
		const LOWER:=.353
		var hinge:=acos(clampf((span*span+UPPER*UPPER-LOWER*LOWER)/(2*span*UPPER),-1,1))
		var thigh:=Basis(Vector3.RIGHT,axis+fore*hinge)
		var knee:=hip-thigh.y*UPPER
		var foot:=Vector3(hip.x,.018+lift,hip.z+reach)-knee
		m.thigh.set_instance_transform(i,Transform3D(thigh,hip))
		m.hoof.set_instance_transform(i,Transform3D(Basis(Vector3.RIGHT,atan2(-foot.z,-foot.y)),knee))

# Each rigid assembly is a single vertex-coloured mesh. The four upper legs
# and four shins are two MultiMeshes. No per-frame mesh allocation is needed.
class Facets:
	var v:=PackedVector3Array()
	var n:=PackedVector3Array()
	var c:=PackedColorArray()
	var clay:=StandardMaterial3D.new()

	func _init():
		clay.vertex_color_use_as_albedo=true
		clay.vertex_color_is_srgb=true
		clay.roughness=.88
		clay.specular_mode=BaseMaterial3D.SPECULAR_DISABLED

	func triangle(a:Vector3,b:Vector3,d:Vector3,col:Color):
		var face:=(d-a).cross(b-a)
		if face.length_squared()<.000000000001: return
		face=face.normalized()
		v.append(a); v.append(b); v.append(d)
		n.append(face); n.append(face); n.append(face)
		c.append(col); c.append(col); c.append(col)

	func loop(o:Vector3,u:Vector3,w:Vector3,count:int) -> PackedVector3Array:
		var ring:=PackedVector3Array()
		for i in count:
			var angle:=TAU*i/count
			ring.append(o+cos(angle)*u+sin(angle)*w)
		return ring

	func sleeve(lo:PackedVector3Array,hi:PackedVector3Array,col:Color):
		for i in lo.size():
			var j:=(i+1)%lo.size()
			triangle(lo[i],lo[j],hi[j],col)
			triangle(lo[i],hi[j],hi[i],col)

	func egg(o:Vector3,r:Vector3,col:Color,count:=8,rows:=4,tilt:=0.0):
		var up:=Vector3.UP.rotated(Vector3.RIGHT,tilt)*r.y
		var deep:=Vector3.BACK.rotated(Vector3.RIGHT,tilt)*r.z
		var right:=Vector3.RIGHT*r.x
		var lo:=loop(o-up,Vector3.ZERO,Vector3.ZERO,count)
		for p in range(1,rows+1):
			var angle:=PI*(float(p)/rows-.5)
			var hi:=loop(o+sin(angle)*up,right*cos(angle),deep*cos(angle),count)
			sleeve(lo,hi,col.darkened(.10*(1.0-float(p)/rows)))
			lo=hi

	func taper(a:Vector3,b:Vector3,r0:float,r1:float,col:Color,count:=7):
		var axis:=(b-a).normalized()
		var u:=(Vector3.RIGHT if absf(axis.x)<.8 else Vector3.BACK).cross(axis).normalized()
		var w:=u.cross(axis)
		var lo:=loop(a,u*r0,w*r0,count)
		var hi:=loop(b,u*r1,w*r1,count)
		sleeve(lo,hi,col)
		for i in count:
			var j:=(i+1)%count
			triangle(a,lo[j],lo[i],col)
			triangle(b,hi[i],hi[j],col)

	func finish() -> ArrayMesh:
		var arrays:=[]
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX]=v
		arrays[Mesh.ARRAY_NORMAL]=n
		arrays[Mesh.ARRAY_COLOR]=c
		var mesh:=ArrayMesh.new()
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
		mesh.surface_set_material(0,clay)
		v=PackedVector3Array()
		n=PackedVector3Array()
		c=PackedColorArray()
		return mesh

	func part(parent:Node3D,title:String) -> MeshInstance3D:
		var result:=MeshInstance3D.new()
		result.name=title
		result.mesh=finish()
		result.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		parent.add_child(result)
		return result

	func limbs(parent:Node3D,title:String) -> MultiMesh:
		var m:=MultiMesh.new()
		m.transform_format=MultiMesh.TRANSFORM_3D
		m.mesh=finish()
		m.instance_count=4
		var group:=MultiMeshInstance3D.new()
		group.name=title
		group.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		group.multimesh=m
		group.custom_aabb=AABB(Vector3(-.75,-.38,-1.05),Vector3(1.5,1.8,2.1))
		parent.add_child(group)
		return m

class HerdMate extends Node3D:
	var spine:MeshInstance3D
	var head:MeshInstance3D
	var eyes:MeshInstance3D
	var tail:MeshInstance3D
	var hoof:MultiMesh
	var thigh:MultiMesh
	var shadow:MeshInstance3D
	var clock:=0.0
	var growth:=0.0

# Bake the awards into the spine mesh, so each follows the shoulder
# through the breathing cycle without two more draw calls on mobile.
static func _rosette(f:Facets):
	for side:int in [-1,1]:
		var normal:=Vector3.RIGHT*side
		var root:=Vector3(side*.428,.056,-.118)
		for flap:int in [-1,1]:
			var end:=root+Vector3(side*.019,-.263,.084*flap)
			f.taper(root,end,.062,.047,Color("d74429"),5)
			f.taper(end,end+Vector3(0,-.038,.014*flap),.047,.042,GOLD,5)
		f.taper(root,root+normal*.037,.168,.158,Color("ff7429"),12)
		f.taper(root+normal*.038,root+normal*.056,.15,.13,GOLD,12)
		f.taper(root+normal*.056,root+normal*.063,.108,.103,Color("ad6022"),10)
		var center:=root+normal*.065
		for i in 5:
			var dir:=Vector3(0,cos(TAU*i/5),sin(TAU*i/5))
			f.taper(center,center+dir*.096,.046,.006,Color("fff1a7"),5)

static func _hide_pattern(f:Facets,mark:int,accent:Color):
	var count:=[6,3,4,3][mark] as int
	for k in count:
		var t:=float(k)/float(count-1)
		var z:=lerpf(-.49,.49,t)
		var deep:=sqrt(1.0-.85*z*z)
		for side:int in [-1,1]:
			var p:=Vector3(side*.343*deep,.177,z)
			match mark:
				0:
					p.y+=.043 if k%2 else -.04
					f.egg(p,Vector3(.069,.052,.054),accent,5,3)
				1:
					f.egg(p,Vector3(.081,.109,.115),accent,7,4)
				2:
					f.taper(p+Vector3(-side*.087,.116,-.081),p+Vector3(side*.093,-.159,.062),.074,.042,accent,5)
				3:
					f.egg(p,Vector3(.093,.155,.132),accent,4,2)
					f.egg(p+Vector3(side*.059,0,0),Vector3(.044,.075,.077),GOLD,4,2)
	for k in 6:
		var z:=-.42+.18*k
		var a:=Vector3(0,.387-.21*z*z,z)
		f.taper(a,a+Vector3(0,.13-.007*k,.061),.079,0,accent if k%3 else GOLD,5)

static func _portrait(f:Facets,m:HerdMate,base:Color,accent:Color,mark:int):
	var dark:=base.darkened(.47)
	var light:=BONE.lerp(accent,.24)
	# Shield, scalloped edge and a double crescent of contrasting markings.
	f.egg(Vector3(0,.215,-.04),Vector3(.588,.492,.139),dark,12,6,.29)
	f.egg(Vector3(0,.22,-.094),Vector3(.561,.455,.153),base,12,6,.29)
	for index in range(-4,5):
		var angle:=index*.415
		var rim:=Vector3(.551*sin(angle),.22+.444*cos(angle),-.034+.127*cos(angle))
		var tip:=Vector3(.109*sin(angle),.135*cos(angle),.044)
		f.taper(rim-tip*.35,rim+tip,.076,.001,BONE,5)
		for face:int in [-1,1]:
			var spot:=rim-Vector3(.064*sin(angle),.06*cos(angle),.02)+Vector3.BACK*face*.079
			f.egg(spot,Vector3(.079,.067,.053),accent if (index+mark)%3 else GOLD,5,3)
	# A separate beak and lower jaw give the juveniles the same smile as Mira.
	f.egg(Vector3(0,.079,-.299),Vector3(.392,.366,.382),base,10,6)
	f.egg(Vector3(0,-.116,-.515),Vector3(.268,.142,.242),light,8,4)
	f.egg(Vector3(0,-.073,-.571),Vector3(.262,.073,.242),INK,8,4)
	f.egg(Vector3(0,.023,-.586),Vector3(.294,.169,.252),light,10,4)
	for side:int in [-1,1]:
		f.egg(Vector3(side*.142,.082,-.777),Vector3(.04,.04,.027),dark,5,3)
		f.egg(Vector3(side*.313,.039,-.448),Vector3(.07,.068,.084),accent,6,3)
		var root:=Vector3(side*.21,.303,-.393)
		var bend:=root+Vector3(side*.035,.124,-.109)
		f.taper(root,bend,.093,.051,GOLD,7)
		f.taper(bend,bend+Vector3(side*.027,.111,-.133),.052,.001,BONE,7)
	f.taper(Vector3(0,.114,-.66),Vector3(0,.31,-.758),.081,.002,BONE,7)
	m.head=f.part(m.spine,"Frill")
	m.head.scale=Vector3.ONE*(1.0+.135*(1.0-m.growth))
	for side:int in [-1,1]:
		var orb:=Vector3(side*.302,0,-.49)
		f.egg(orb,Vector3(.109,.13,.099),BONE,8,4)
		f.egg(orb+Vector3(side*.023,0,-.042),Vector3(.092,.114,.092),INK,8,5)
		f.egg(orb+Vector3(side*.046,.051,-.108),Vector3.ONE*.033,Color.WHITE,6,3)
	m.eyes=f.part(m.head,"Eyes")
	m.eyes.position.y=.177

static func _feet(f:Facets,m:HerdMate,base:Color,accent:Color):
	f.egg(Vector3(0,-.113,0),Vector3(.175,.255,.179),base,7,4)
	f.taper(Vector3(0,-.175,0),Vector3(0,-.39,0),.154,.114,base.darkened(.055))
	m.thigh=f.limbs(m,"Haunches")
	f.taper(Vector3.ZERO,Vector3(0,-.238,0),.114,.131,base.darkened(.13))
	f.egg(Vector3.ZERO,Vector3(.119,.111,.113),base,6,3)
	f.taper(Vector3(0,-.21,0),Vector3(0,-.27,0),.135,.145,accent)
	f.egg(Vector3(0,-.289,-.025),Vector3(.158,.085,.18),base.darkened(.31),7,4)
	for i in range(-1,2):
		f.egg(Vector3(.083*i,-.308,-.17+.032*abs(i)),Vector3(.045,.044,.058),BONE,5,3)
	m.hoof=f.limbs(m,"Claws")

static func _shade(f:Facets,m:HerdMate):
	# A feathered silhouette follows the local tangent under the feet.
	var center:=Vector3(0,.017,-.09)
	var ring:=f.loop(center,Vector3.RIGHT*.76,Vector3.BACK*1.206,14)
	for i in ring.size():
		f.triangle(center,ring[i],ring[(i+1)%ring.size()],Color("101b2e"))
		f.c[f.c.size()-3]=Color(.025,.034,.078,.52)
		for j in [1,2]:
			f.c[f.c.size()-j]=Color(.025,.034,.078,0)
	m.shadow=f.part(m,"Shadow")
	var shade:=StandardMaterial3D.new()
	shade.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	shade.vertex_color_use_as_albedo=true
	shade.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shadow.material_override=shade
