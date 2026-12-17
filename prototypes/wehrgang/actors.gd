extends Node3D
# Ground at y = 0, forward is -Z. All moving parts share a single material.
const RED := Color("f44133")
const WINE := Color("992238")
const NAVY := Color("193855")
const TEAL := Color("108583")
const INK := Color("182039")
const MILK := Color("fff7dd")
const SKIN := Color("ffac75")
const BROWN := Color("502e33")
const TAN := Color("dc894b")
const GOLD := Color("ffbf16")
const SUN := Color("ffde54")
const SHORE := Color("63dcf0")
const GLASS := Color("286487")
const HIP := .467

var hiker := Node3D.new()
var van := Node3D.new()
var coat: MeshInstance3D
var face: MeshInstance3D
var wheels: Array[MeshInstance3D] = []
var arms: Array[MeshInstance3D] = []
var legs: Array = []
var paint := StandardMaterial3D.new()
var vertices := PackedVector3Array()
var normals := PackedVector3Array()
var colors := PackedColorArray()

func _ready() -> void:
	hiker.name = "Wanderer"
	van.name = "Inselpost"
	add_child(hiker)
	add_child(van)
	paint.vertex_color_use_as_albedo = true
	paint.vertex_color_is_srgb = true
	paint.roughness = .83
	_hiker()
	_van()
	pose(0,0,0,0,false)

func _piece(parent: Node3D) -> MeshInstance3D:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_COLOR] = colors
	var result := MeshInstance3D.new()
	var surface := ArrayMesh.new()
	surface.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	result.mesh = surface
	result.material_override = paint
	parent.add_child(result)
	vertices = PackedVector3Array()
	normals = PackedVector3Array()
	colors = PackedColorArray()
	return result

func _tri(a: Vector3,b: Vector3,c: Vector3,col: Color) -> void:
	var n := (c-a).cross(b-a).normalized()
	if n.is_zero_approx(): return
	vertices.append(a)
	vertices.append(b)
	vertices.append(c)
	for i in 3:
		normals.append(n)
		colors.append(col)

# Connect two parallel rings in clockwise order, with flat end caps.
func _shell(a: PackedVector3Array,b: PackedVector3Array,col: Color) -> void:
	for i in a.size():
		var j := (i+1)%a.size()
		_tri(a[i],a[j],b[j],col)
		_tri(b[j],b[i],a[i],col)
		if i>0 and j!=0:
			_tri(a[0],a[j],a[i],col)
			_tri(b[0],b[i],b[j],col)

func _circle(o: Vector3,u: Vector3,v: Vector3,r: float,m: int) -> PackedVector3Array:
	var pts := PackedVector3Array()
	for i in m:
		pts.append(o+r*(u*cos(TAU*i/m)+v*sin(TAU*i/m)))
	return pts

func _rod(a: Vector3,b: Vector3,r: float,t: float,c: Color,m := 8) -> void:
	var w := (b-a).normalized()
	var u := Vector3.RIGHT if absf(w.x)<.001 else Vector3.UP
	var v := u.cross(w).normalized()
	u = w.cross(v)
	_shell(_circle(a,u,v,r,m),_circle(b,u,v,t,m),c)

func _rim(p: Vector3, w: float, d: float, radius: float) -> PackedVector3Array:
	var r := minf(radius,minf(w,d)*.85)
	var pts := PackedVector3Array()
	for v in [Vector2(-w+r,-d),Vector2(w-r,-d),Vector2(w,-d+r),Vector2(w,d-r),
			Vector2(w-r,d),Vector2(-w+r,d),Vector2(-w,d-r),Vector2(-w,-d+r)]:
		pts.append(p+Vector3(v.x,0,v.y))
	return pts

func _box(p: Vector3,d: Vector3,c: Color,r := .0,taper := 1.,shift := .0) -> void:
	var h := Vector3.UP*(d.y*.5)
	_shell(_rim(p-h,d.x*.5,d.z*.5,r),_rim(p+h+Vector3.BACK*shift,d.x*.5*taper,d.z*.5*taper,r),c)

func _hiker() -> void:
	# Red raincoat, zip, rucksack and rolled blanket.
	_box(Vector3(0,.15,0),Vector3(.32,.33,.269),RED,.056,.93)
	_box(Vector3(0,.003,0),Vector3(.324,.06,.275),WINE,.056)
	_box(Vector3(0,.152,-.134),Vector3(.019,.303,.017),MILK)
	_box(Vector3(0,.298,0),Vector3(.277,.091,.245),GOLD,.058,.97)
	_box(Vector3(0,.151,.171),Vector3(.29,.335,.167),TEAL,.028,.97)
	_box(Vector3(0,.08,.251),Vector3(.235,.134,.061),NAVY,.02,.97)
	_box(Vector3(0,.149,.257),Vector3(.219,.044,.055),Color("40c5ac"),.014)
	_box(Vector3(0,.116,.284),Vector3(.044,.045,.009),GOLD)
	_rod(Vector3(-.183,.318,.206),Vector3(.183,.318,.206),.061,.061,SUN)
	for s in [-1,1]:
		_box(Vector3(s*.089,.192,-.12),Vector3(.036,.235,.034),NAVY)
		_box(Vector3(s*.089,.141,-.141),Vector3(.04,.04,.016),GOLD)
		_rod(Vector3(s*.085,.318,.206),Vector3(s*.119,.318,.206),.065,.065,BROWN)
	_rod(Vector3(0,.334,0),Vector3(0,.452,0),.089,.09,SKIN)
	coat = _piece(hiker)

	# Cheeks, hair, sun hat with navy band and enamel badge.
	_box(Vector3(0,.119,0),Vector3(.354,.298,.333),SKIN,.064,1.08)
	_box(Vector3(0,.187,.091),Vector3(.389,.237,.212),BROWN,.045,.965)
	_box(Vector3(0,.253,-.048),Vector3(.395,.08,.283),BROWN,.046)
	_box(Vector3(0,.093,-.178),Vector3(.056,.05,.06),Color("f28051"),.009)
	for s in [-1,1]:
		_box(Vector3(s*.192,.115,-.018),Vector3(.053,.102,.069),SKIN,.009)
		_box(Vector3(s*.082,.138,-.175),Vector3(.046,.071,.025),INK,.006)
		_box(Vector3(s*.082-.006,.157,-.189),Vector3(.016,.017,.007),MILK)
		_box(Vector3(s*.085,.203,-.179),Vector3(.069,.018,.024),BROWN)
		_rod(Vector3(0,.043,-.171),Vector3(.044*s,.054,-.171),.008,.009,BROWN)
	_rod(Vector3(0,.28,0),Vector3(0,.306,0),.273,.274,TAN,14)
	_rod(Vector3(0,.306,0),Vector3(0,.327,0),.274,.261,SUN,14)
	_rod(Vector3(0,.326,0),Vector3(0,.445,0),.211,.162,GOLD,12)
	_rod(Vector3(0,.445,0),Vector3(0,.469,0),.162,.125,SUN,12)
	_rod(Vector3(0,.327,0),Vector3(0,.367,0),.217,.202,NAVY,12)
	_box(Vector3(0,.354,-.211),Vector3(.06,.054,.025),RED,.008)
	face = _piece(coat)
	face.position = Vector3(0,.431,-.019)
	face.scale.y = 1.1129
	for s in [-1,1]:
		_rod(Vector3.ZERO,Vector3(.018*s,-.147,0),.073,.063,RED)
		_rod(Vector3(.018*s,-.147,0),Vector3(.013*s,-.256,-.064),.063,.059,RED)
		_rod(Vector3(.013*s,-.244,-.057),Vector3(.013*s,-.281,-.08),.065,.06,WINE)
		_rod(Vector3(.013*s,-.274,-.077),Vector3(.013*s,-.348,-.119),.053,.045,SKIN)
		var arm := _piece(coat)
		arm.position = Vector3(.169*s,.26,0)
		arms.append(arm)
		_rod(Vector3.ZERO,Vector3(0,-.209,0),.079,.062,NAVY)
		_rod(Vector3(0,-.146,0),Vector3(0,-.191,0),.071,.066,Color("427796"))
		var thigh := _piece(hiker)
		_rod(Vector3(0,.013,0),Vector3(0,-.205,0),.056,.05,MILK)
		_rod(Vector3(0,-.095,0),Vector3(0,-.18,0),.064,.06,BROWN)
		var shin := _piece(hiker)
		_box(Vector3(0,.021,-.039),Vector3(.136,.042,.224),INK,.027)
		_box(Vector3(0,.074,-.039),Vector3(.134,.075,.22),BROWN,.026,.87,.018)
		_box(Vector3(0,.11,-.065),Vector3(.103,.018,.037),TAN)
		legs.append([thigh,shin,_piece(hiker)])

func _letter(p: Vector3,u: Vector3,v: Vector3,r: float) -> void:
	# White envelope with triangular lapel, outlined against a deep blue field.
	var a := p-u*r+v*r*.64
	var b := p+u*r+v*r*.64
	var d := p-u*r-v*r*.64
	var e := p+u*r-v*r*.64
	var c := p-v*.21*r
	_tri(a,b,c,MILK)
	_tri(a-v*.18*r,c-v*.18*r,d,MILK)
	_tri(b-v*.18*r,e,c-v*.18*r,MILK)
	_tri(c-v*.18*r,e,d,MILK)

func _van() -> void:
	# Post van with a short sloped windscreen and a flat, walkable roof.
	_box(Vector3(0,.313,0),Vector3(.763,.218,1.49),INK,.059)
	_box(Vector3(0,.511,0),Vector3(.811,.404,1.56),GOLD,.054)
	_box(Vector3(0,.683,0),Vector3(.823,.119,1.574),NAVY,.048)
	_box(Vector3(0,.747,0),Vector3(.825,.031,1.578),MILK,.04)
	_box(Vector3(0,1.069,.287),Vector3(.82,.754,.965),GOLD,.057)
	# Cabin glass. Shape the front of the cabin separately from the cargo box.
	_box(Vector3(0,.811,-.451),Vector3(.796,.159,.64),GOLD,.029)
	_box(Vector3(0,1.071,-.444),Vector3(.772,.408,.63),NAVY,.041,.86,.072)
	_box(Vector3(0,1.071,-.493),Vector3(.685,.326,.55),GLASS,.024,.925,.096)
	_box(Vector3(0,1.182,-.46),Vector3(.611,.055,.54),SHORE,.016,.969,.015)
	_box(Vector3(0,1.275,-.374),Vector3(.799,.116,.592),GOLD,.046,.967)
	_box(Vector3(0,1.39,-.341),Vector3(.793,.199,.533),SUN,.048)
	for s in [-1,1]:
		_box(Vector3(s*.387,1.048,-.425),Vector3(.034,.32,.341),GLASS,.013,.93,.039)
		_box(Vector3(s*.407,1.162,-.421),Vector3(.007,.044,.284),SHORE)
		_box(Vector3(s*.417,.844,-.311),Vector3(.018,.04,.115),NAVY)
		_box(Vector3(s*.422,.948,-.634),Vector3(.053,.157,.081),NAVY,.013)
		_box(Vector3(s*.423,1.093,.285),Vector3(.032,.488,.729),NAVY,.012)
		_letter(Vector3(s*.441,1.093,.285),Vector3.FORWARD*s,Vector3.UP,.267)
		for j in [-1,1]:
			_box(Vector3(s*.275,.478,j*.783),Vector3(.165,.16,.054),NAVY,.022)
			_box(Vector3(s*.275,.49,j*.808),Vector3(.129,.096,.026),MILK if j<0 else RED,.008)
			_box(Vector3(s*.275,.414,j*.808),Vector3(.129,.038,.026),TAN)
		_box(Vector3(s*.185,1.096,.775),Vector3(.332,.516,.024),TAN)
		_box(Vector3(s*.185,1.096,.788),Vector3(.305,.487,.018),SUN)
		_box(Vector3(s*.063,.99,.801),Vector3(.036,.131,.028),NAVY)
		_box(Vector3(0,.309,.785*s),Vector3(.835,.116,.08),NAVY,.025)
	_box(Vector3(0,.524,-.784),Vector3(.301,.159,.061),INK,.023)
	for j in [-1,0,1]:
		_box(Vector3(0,.524+j*.046,-.815),Vector3(.246,.013,.012),GLASS)
	_box(Vector3(0,.323,-.818),Vector3(.222,.074,.013),MILK)
	_box(Vector3(0,1.48,.079),Vector3(.858,.084,1.426),NAVY,.085)
	_box(Vector3(0,1.525,.079),Vector3(.856,.03,1.424),GOLD,.087,.966)
	# A recessed emblem on the roof is visible even from directly overhead.
	_box(Vector3(0,1.543,.095),Vector3(.676,.008,.492),NAVY,.051)
	_letter(Vector3(0,1.55,.095),Vector3.RIGHT,Vector3.FORWARD,.251)
	_piece(van)
	for z in [-.499,.499]:
		for s in [-1,1]:
			var x: Vector3 = Vector3.RIGHT*s
			_rod(x*.274,x*.419,.221,.221,INK,12)
			_rod(x*.419,x*.438,.221,.195,Color("323449"),12)
			_rod(x*.438,x*.442,.124,.113,MILK,10)
			_rod(x*.442,x*.447,.074,.074,NAVY,8)
			_rod(x*.447,x*.45,.042,.042,GOLD)
			for j in 3:
				var p := Vector3(0,.091*cos(j*TAU/3),.091*sin(j*TAU/3))
				_rod(x*.442+p,x*.445+p,.018,.018,NAVY,5)
		var axle := _piece(van)
		axle.position = Vector3(0,.221,z)
		wheels.append(axle)

func _link(mesh: MeshInstance3D, a: Vector3,b: Vector3) -> void:
	var y := (a-b).normalized()
	var x := y.cross(Vector3.BACK).normalized()
	mesh.transform = Transform3D(Basis(x,(a-b)/.202,x.cross(y)),a)

func pose(time: float,walk: float,roll: float,climb: float,won: bool) -> void:
	if not coat: return
	var t := time*2.7
	var phase := time*15.
	var sway := sin(phase)*walk
	var cheer := .5+.5*sin(time*9) if won else 0.
	var bob := .021*walk*(1.-cos(phase*2.))-.029*climb+.012*cheer
	coat.position = Vector3(.013*sway,HIP+bob,0)
	coat.rotation = Vector3(-.105*walk-.166*climb,.133*sway,.026*sway)
	face.rotation = Vector3(.048*sin(t)+.21*climb,.19*sin(time*1.41)*(1.-walk)-.104*sway,.021*cos(t))
	for i in 2:
		var s := 2*i-1
		var cycle := phase+PI*i
		var wave := sin(cycle)
		var swing := -.618*wave*walk
		var reach := 1.83+.47*cos(cycle)
		arms[i].rotation = Vector3(lerpf(swing,reach,climb),0,.068*s)
		if won:
			arms[i].rotation = Vector3(.2,.0,(2.21+.53*cheer)*s)
		# Two-segment legs with planted soles and forward-bending knees.
		var step_z := -.15*wave*walk
		var lift := maxf(0,cos(cycle))*(.089*walk+.13*climb)
		var hip := coat.position+Vector3(.078*s,0,0)
		var sole := Vector3(.082*s,lift,step_z)
		var ankle := sole+Vector3(0,.097,0)
		var middle := (hip+ankle)*.5
		var bend := Vector3(.045*s,ankle.z-hip.z,hip.y-ankle.y).normalized()
		var knee := middle-bend*sqrt(maxf(.0003,.202*.202-hip.distance_squared_to(middle)))
		_link(legs[i][0],hip,knee)
		_link(legs[i][1],knee,ankle)
		legs[i][2].position = sole
		wheels[i].rotation.x = -roll/.221
