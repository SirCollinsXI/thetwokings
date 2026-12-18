extends Node3D
## Mira and her rider. Metres, facing -Z. Rigid sections share one material.
## The gait is driven by actual distance travelled. The four support heights
## supplied by the trail enter the two-bone solutions independently.
const INK := Color("16243a")
const DEEP := Color("115364")
const JADE := Color("1da796")
const MINT := Color("56ccaa")
const PALE := Color("ffdb91")
const HORN := Color("fff2ca")
const CORAL := Color("e64b30")
const GOLD := Color("ffb32b")
const LEATHER := Color("673539")
const RUSSET := Color("aa5336")
const COAT := Color("2766ac")
const FACE := Color("c97543")
const WHITE := Color("fffdf1")
const STRIDE := 2.85
var bank := 0.0
const STAGGER := [0.0,.5,.25,.75]
const TAIL_PITCH := [.26,.085,-.196]

var forward_lean := 0.0
var mount := 1.0
var _material := StandardMaterial3D.new()
var _v := PackedVector3Array()
var _c := PackedColorArray()
var _n := PackedVector3Array()
var _body: MeshInstance3D
var _head: MeshInstance3D
var _eyes: MeshInstance3D
var _jaw: MeshInstance3D
var _tail: Array[MeshInstance3D] = []
var _legs: Array[MeshInstance3D] = []
var _pilot: MeshInstance3D
var _helmet: MeshInstance3D
var _silk: Array[MeshInstance3D] = []
var _arms: Array[MeshInstance3D] = []
var _rein: Array[MeshInstance3D] = []
var _knees: Array[MeshInstance3D] = []
var _time := 0.0
var _weight := 0.0
var _turn := 0.0
var _gait := 0.0
var _lift := 0.0

func _tri(a: Vector3, b: Vector3, c: Vector3, tint: Color) -> void:
	var normal := (c-a).cross(b-a).normalized()
	if normal.length_squared() < .5:
		return
	_v.append(a)
	_v.append(b)
	_v.append(c)
	for i in 3:
		_c.append(tint)
		_n.append(normal)

# A profile in a local orthonormal frame. Each row has an axial coordinate,
# two radii, vertical offset and a colour for the preceding band. The last
# two optional colours mark its belly and the stripe across its back.
func _form(at: Vector3, axis: Vector3, rows: Array, count := 10) -> void:
	var w := axis.normalized()
	var u := Vector3.RIGHT if absf(w.x) < .96 else Vector3.UP
	var v := w.cross(u).normalized()
	u = v.cross(w)
	var prev := PackedVector3Array()
	for row in rows:
		var ring := PackedVector3Array()
		for j in count:
			var a := TAU*j/count
			ring.append(at+w*row[0]+u*(cos(a)*row[1])+v*(row[3]+sin(a)*row[2]))
		if not prev.is_empty():
			for j in count:
				var k := (j+1)%count
				var tint: Color = row[4]
				var q := sin(TAU*(j+.5)/count)
				if row.size()>5 and q<-.47:
					tint = row[5]
				if row.size()>6 and q>.49:
					tint = row[6]
				_tri(prev[j],ring[j],ring[k],tint)
				_tri(prev[j],ring[k],prev[k],tint)
		prev = ring

func _egg(p: Vector3, x: float, y: float, z: float, tint: Color, sides := 8) -> void:
	_form(p,Vector3.UP,[[-y,0,0,0,tint],[-y*.62,x*.81,z*.81,0,tint],
		[0,x,z,0,tint],[y*.62,x*.81,z*.81,0,tint],[y,0,0,0,tint]],sides)

func _rod(a: Vector3,b: Vector3,r: float,t: float,tint: Color,sides := 7) -> void:
	var d := a.distance_to(b)
	_form(a,b-a,[[0,0,0,0,tint],[0,r,r,0,tint],[d,t,t,0,tint],[d,0,0,0,tint]],sides)

func _piece(parent: Node3D, label: String) -> MeshInstance3D:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = _v
	arrays[Mesh.ARRAY_COLOR] = _c
	arrays[Mesh.ARRAY_NORMAL] = _n
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var part := MeshInstance3D.new()
	part.name = label
	part.mesh = mesh
	part.material_override = _material
	parent.add_child(part)
	_v = PackedVector3Array()
	_n = PackedVector3Array()
	_c = PackedColorArray()
	return part

func _ready() -> void:
	_material.vertex_color_use_as_albedo = true
	_material.vertex_color_is_srgb = true
	_material.roughness = .88
	_barrel()
	_skull()
	_legs_and_tail()
	_rider()
	pose(0,0,0,0,0,0,0,Vector4.ZERO)

func _barrel() -> void:
	_form(Vector3.ZERO,Vector3.BACK,[
		[-1.42,0,0,.15,DEEP],[-1.15,.42,.42,.08,JADE,PALE],
		[-.88,.59,.56,.05,JADE,PALE,DEEP],[-.65,.63,.61,.03,JADE,PALE,MINT],
		[-.49,.62,.59,.01,JADE,PALE,DEEP],[-.28,.61,.58,0,JADE,PALE],
		[.28,.62,.56,-.01,JADE,PALE],[.52,.62,.55,.01,JADE,PALE,MINT],
		[.69,.61,.54,.01,JADE,PALE,DEEP],[.91,.54,.49,-.02,JADE,PALE],
		[1.13,.37,.36,-.06,JADE,PALE,DEEP],[1.33,0,0,-.1,DEEP]],14)
	# Fitted blanket, girth, leather seat and raised cantle.
	_form(Vector3.ZERO,Vector3.BACK,[[-.38,0,0,.31,CORAL],
		[-.38,.58,.34,.31,CORAL],[-.32,.594,.35,.31,GOLD],
		[.37,.59,.34,.31,CORAL],[.43,.57,.33,.31,GOLD],[.43,0,0,.31,CORAL]],12)
	for s in [-1,1]:
		_rod(Vector3(s*.54,.34,-.16),Vector3(s*.625,-.16,-.16),.064,.06,LEATHER)
		_rod(Vector3(s*.625,-.16,-.16),Vector3(s*.39,-.47,-.16),.06,.044,LEATHER)
		_egg(Vector3(s*.618,-.02,-.16),.04,.082,.084,GOLD)
		_rod(Vector3(s*.48,.46,.39),Vector3(s*.59,.1,.4),.065,.077,RUSSET)
		_egg(Vector3(s*.567,.26,.38),.059,.054,.044,GOLD)
		for j in 3:
			_egg(Vector3(s*(.533-.051*j),.274+j*.044,.66+.117*j),.062,.054,.072,PALE)
	_egg(Vector3(0,.61,.01),.43,.105,.39,LEATHER,10)
	_egg(Vector3(0,.655,.30),.38,.114,.103,RUSSET)
	_body = _piece(self,"Mira")

func _frill_point(i: int,r: float,rear: bool) -> Vector3:
	var a := TAU*i/32.0
	var h := sin(a)
	var edge := 1.0 if i%2==0 else .927
	var t := r*lerpf(1.0,edge,r)
	var y := .31+.71*h*t
	return Vector3(.84*cos(a)*t*(1+.07*h),y,.065+y*.28-.17*r*r+(.078 if rear else 0.0))

func _frill() -> void:
	var rings := [0.0,.48,.67,.82,.9,1.0]
	var paints := [JADE,DEEP,CORAL,GOLD,DEEP]
	for i in 32:
		for rear in [false,true]:
			for j in 5:
				var a := _frill_point(i,rings[j],rear)
				var b := _frill_point(i+1,rings[j],rear)
				var c := _frill_point(i+1,rings[j+1],rear)
				var d := _frill_point(i,rings[j+1],rear)
				var tint: Color = paints[j]
				if j==2 and i%4 in [0,3]:
					tint = RUSSET
				if j==1 and i%4 in [1,2]:
					tint = JADE
				if rear:
					_tri(a,b,c,tint)
					_tri(a,c,d,tint)
				else:
					_tri(a,d,c,tint)
					_tri(a,c,b,tint)
		var x := _frill_point(i,1,false)
		var y := _frill_point(i+1,1,false)
		var z := _frill_point(i+1,1,true)
		var w := _frill_point(i,1,true)
		_tri(x,w,z,DEEP)
		_tri(x,z,y,DEEP)
		if i%2==0 and x.y>-.11:
			var out := (x-Vector3(0,.31,0)).normalized()
			_rod(x+Vector3.BACK*.034-out*.078,x+out*.095,.082,.008,HORN)
		if i%4==2 and x.y>.14:
			for rear in [false,true]:
				var p := _frill_point(i,.56,rear)
				_egg(p,.071,.074,.036,GOLD)
				_egg(p+Vector3.BACK*(.025 if rear else -.025),.045,.046,.023,INK)

func _skull() -> void:
	_frill()
	_form(Vector3.ZERO,Vector3.BACK,[
		[-1.064,0,0,-.218,PALE],[-1.0,.16,.128,-.203,HORN],
		[-.87,.267,.208,-.139,PALE],[-.69,.325,.267,-.066,JADE,MINT],
		[-.51,.413,.355,.006,JADE,MINT],[-.26,.497,.412,.04,JADE,PALE],
		[-.04,.463,.394,.071,JADE,PALE],[.29,.34,.32,.034,JADE],
		[.5,0,0,.03,JADE]],12)
	for s in [-1,1]:
		# Swept, tapered brow horns, growing paler towards each tip.
		_form(Vector3(s*.30,.272,-.267),Vector3.FORWARD,[
			[-.08,0,0,0,DEEP],[0,.163,.16,0,DEEP],[.094,.157,.157,-.057,PALE],
			[.32,.120,.123,-.163,HORN],[.63,.085,.084,-.247,HORN],
			[.926,.042,.044,-.322,PALE],[1.10,0,0,-.42,HORN]],9)
		_egg(Vector3(s*.272,-.036,-.834),.032,.044,.069,DEEP)
		_egg(Vector3(s*.295,-.037,-.824),.018,.027,.039,INK)
		_egg(Vector3(s*.459,-.038,-.271),.052,.085,.127,MINT)
		for j in 3:
			_egg(Vector3(s*.508,-.017-j%2*.028,-.339+.071*j),.012,.021,.022,PALE,6)
		_rod(Vector3(s*.34,.124,-.586),Vector3(s*.312,-.31,-.636),.035,.029,LEATHER)
		_egg(Vector3(s*.343,-.212,-.632),.039,.066,.062,GOLD)
	_rod(Vector3(0,.046,-.81),Vector3(0,.355,-1.03),.134,.009,HORN,9)
	_egg(Vector3(0,-.31,-.672),.314,.066,.361,INK,10)
	_head = _piece(_body,"Sunburst")
	for s in [-1,1]:
		_egg(Vector3(s*.41,-.016,-.459),.096,.146,.147,DEEP,10)
		_egg(Vector3(s*.437,-.024,-.471),.093,.125,.129,WHITE,10)
		_egg(Vector3(s*.468,-.022,-.516),.079,.106,.102,INK,10)
		_egg(Vector3(s*.48,-.043,-.533),.068,.076,.073,Color("d77722"))
		_egg(Vector3(s*.497,-.019,-.528),.058,.084,.071,INK)
		_egg(Vector3(s*.542,.016,-.555),.022,.032,.031,WHITE)
	_eyes = _piece(_head,"Amber")
	_eyes.position.y = .123
	_form(Vector3.ZERO,Vector3.BACK,[
		[-.719,0,0,-.098,HORN],[-.636,.174,.059,-.089,HORN],
		[-.43,.292,.082,-.081,PALE],[-.288,.326,.095,-.066,PALE],
		[-.101,.34,.12,-.012,MINT],[.14,0,0,0,JADE]])
	_jaw = _piece(_head,"Chin")
	_jaw.position = Vector3(0,-.306,-.302)

func _legs_and_tail() -> void:
	# Two-segment legs. Local +Y points down the bone. Each ankle carries
	# a separate foot so the toes need not rotate with the lower leg.
	for i in 4:
		var s := -1.0 if i%2==0 else 1.0
		var thick := 1.08 if i<2 else 1.18
		_form(Vector3.ZERO,Vector3.UP,[[-.32,0,0,0,MINT],[-.21,.19,.228,0,MINT],
			[-.07,.24,.286*thick,0,JADE],[.10,.248,.292*thick,0,JADE],
			[.34,.204,.234,0,JADE],[.57,.156,.174,0,JADE],
			[.69,.13,.117,0,DEEP],[.72,0,0,0,DEEP]],10)
		for j in 3:
			_egg(Vector3(s*.23,.002+j*.052,.097-j*.075),.027,.049,.043,MINT)
		_legs.append(_piece(self,"Thigh%d"%i))
		_form(Vector3.ZERO,Vector3.UP,[[-.16,0,0,0,DEEP],[-.077,.156,.157,0,DEEP],
			[.083,.192,.182,0,JADE],[.306,.175,.164,0,JADE],[.44,.156,.149,0,MINT],
			[.52,.149,.153,0,DEEP],[.60,.159,.162,0,JADE],[.679,0,0,0,DEEP]],9)
		_legs.append(_piece(self,"Shin%d"%i))
		_form(Vector3.ZERO,Vector3.UP,[[0,0,0,.033,DEEP],[0,.178,.204,.033,DEEP],
			[.060,.196,.222,.037,DEEP],[.142,.177,.211,.024,JADE],
			[.20,.142,.149,0,JADE],[.257,0,0,0,MINT]],10)
		for j in [-1,0,1]:
			_egg(Vector3(j*.118,.073,-.23+.053*absf(j)),.060,.059,.078,PALE,6)
		_legs.append(_piece(self,"Paw%d"%i))
	var parent := _body
	var widths := [.373,.236,.123,.007]
	for j in 3:
		var a: float = widths[j]
		var b: float = widths[j+1]
		var c := lerpf(a,b,.44)
		var d := lerpf(a,b,.70)
		_form(Vector3.ZERO,Vector3.BACK,[[-.21*a,0,0,0,JADE],[-.16*a,a,a,0,JADE],
			[.317,c,c,0,JADE,PALE,MINT],[.459,d,d,0,DEEP,PALE],
			[.673,b,b,0,JADE if j<2 else GOLD,PALE],[.70,0,0,0,JADE]],9)
		for k in 2:
			var size := (a if k==0 else c)
			_rod(Vector3(0,size*.74,.08+.27*k),Vector3(0,size*1.35,.20+.27*k),size*.30,.003,GOLD)
		var tip := _piece(parent,"Tail%d"%j)
		_tail.append(tip)
		tip.position = Vector3(0,-.071,.91) if j==0 else Vector3(0,0,.658)
		parent = tip

func _rider() -> void:
	_form(Vector3.ZERO,Vector3.UP,[[-.097,0,0,0,INK],[-.016,.181,.14,0,INK],
		[.078,.177,.139,0,INK],[.123,.164,.135,0,LEATHER],
		[.162,.172,.143,0,GOLD],[.34,.197,.139,0,COAT],
		[.419,.172,.127,0,COAT],[.473,0,0,0,INK]],10)
	# Roll top daypack with two shoulder straps, brass buckle and rolled mat.
	for s in [-1,1]:
		_rod(Vector3(.121*s,.418,.104),Vector3(.116*s,.396,-.112),.028,.028,LEATHER)
		_rod(Vector3(.116*s,.396,-.112),Vector3(.096*s,.159,-.118),.025,.022,LEATHER)
		_rod(Vector3(.117*s,.195,.122),Vector3(.117*s,.355,.141),.044,.043,RUSSET)
	_egg(Vector3(0,.224,.165),.157,.143,.10,LEATHER)
	_egg(Vector3(0,.274,.189),.164,.084,.093,RUSSET)
	_rod(Vector3(0,.322,.265),Vector3(0,.188,.261),.029,.026,LEATHER)
	_egg(Vector3(0,.215,.286),.027,.022,.008,GOLD)
	_rod(Vector3(-.194,.335,.167),Vector3(.194,.335,.167),.064,.064,PALE,8)
	for s in [-1,1]:
		_rod(Vector3(.078*s,.335,.167),Vector3(.109*s,.335,.167),.068,.068,RUSSET,8)
	_rod(Vector3(0,.365,0),Vector3(0,.525,0),.108,.087,FACE)
	_egg(Vector3(0,.425,0),.212,.077,.178,CORAL,10)
	_egg(Vector3(0,.464,.008),.178,.061,.16,GOLD,10)
	_egg(Vector3(-.116,.439,.158),.067,.057,.079,GOLD)
	_pilot = _piece(self,"Rider")
	# Amber goggles sit high on the helmet so the eyes stay visible.
	_egg(Vector3(0,.151,-.016),.186,.204,.185,FACE,12)
	_egg(Vector3(0,.115,-.185),.036,.030,.026,FACE)
	_egg(Vector3(0,.074,-.173),.043,.011,.012,LEATHER)
	_form(Vector3.ZERO,Vector3.UP,[[.15,0,0,0,INK],[.151,.214,.23,0,INK],
		[.191,.226,.237,0,RUSSET],[.232,.220,.232,0,INK],
		[.309,.193,.201,0,Color("22435c")],[.37,.121,.137,0,INK],
		[.393,0,0,0,INK]],12)
	for s in [-1,1]:
		_egg(Vector3(.077*s,.142,-.18),.022,.031,.018,INK)
		_egg(Vector3(.082*s,.153,-.195),.008,.009,.007,WHITE)
		_egg(Vector3(.095*s,.243,-.185),.107,.077,.063,GOLD)
		_egg(Vector3(.095*s,.243,-.198),.092,.064,.061,INK)
		_egg(Vector3(.095*s,.25,-.218),.076,.046,.048,Color("51c3e1"))
		_egg(Vector3(.126*s,.267,-.257),.021,.009,.007,WHITE)
		_egg(Vector3(s*.179,.118,.008),.056,.098,.094,INK)
		_egg(Vector3(s*.223,.117,.008),.024,.059,.052,GOLD)
	_egg(Vector3(0,.101,.121),.169,.087,.089,LEATHER)
	_rod(Vector3(0,.15,.224),Vector3(0,.272,.219),.021,.024,GOLD)
	_rod(Vector3(0,.271,.216),Vector3(0,.375,.12),.026,.028,GOLD)
	_rod(Vector3(0,.373,.122),Vector3(0,.378,-.126),.028,.027,GOLD)
	_rod(Vector3(0,.374,-.12),Vector3(0,.282,-.205),.024,.028,GOLD)
	_helmet = _piece(_pilot,"Aviator")
	_helmet.position = Vector3(0,.437,-.019)
	var parent := _pilot
	for i in 3:
		_form(Vector3.ZERO,Vector3.BACK,[[0,0,0,0,GOLD],[0,.067,.021,0,GOLD],
			[.147,.086,.013,0,GOLD],[.18,.08,.011,0,CORAL if i==2 else GOLD],
			[.216,.056,.010,0,GOLD],[.224,0,0,0,GOLD]],6)
		var piece := _piece(parent,"Scarf%d"%i)
		piece.position = Vector3(-.124,.446,.173) if i==0 else Vector3(0,0,.19)
		_silk.append(piece)
		parent = piece
	for i in 2:
		_egg(Vector3.ZERO,.088,.085,.081,COAT)
		_rod(Vector3.ZERO,Vector3.UP,.086,.06,COAT)
		_arms.append(_piece(self,"Sleeve%d"%i))
		_rod(Vector3.ZERO,Vector3.UP,.061,.046,COAT)
		_rod(Vector3.UP*.44,Vector3.UP*.64,.059,.055,GOLD)
		_rod(Vector3.UP*.61,Vector3.UP*.93,.058,.053,RUSSET)
		_arms.append(_piece(self,"Cuff%d"%i))
		_egg(Vector3.ZERO,.061,.062,.063,LEATHER)
		_arms.append(_piece(self,"Glove%d"%i))
		for k in 2:
			_rod(Vector3.ZERO,Vector3.UP,.016,.016,LEATHER,5)
			_rein.append(_piece(self,"Rein%d%d"%[i,k]))
		_rod(Vector3.ZERO,Vector3.UP,.104,.081,INK,8)
		_knees.append(_piece(self,"Seat%d"%i))
		_rod(Vector3.ZERO,Vector3.UP,.079,.063,INK)
		_rod(Vector3.UP*.267,Vector3.UP*.31,.094,.094,GOLD)
		_rod(Vector3.UP*.31,Vector3.UP,.094,.072,LEATHER)
		_knees.append(_piece(self,"Boot%d"%i))
		_egg(Vector3(0,-.022,-.043),.097,.077,.145,RUSSET)
		_egg(Vector3(0,-.070,-.039),.099,.044,.154,INK)
		_knees.append(_piece(self,"Sole%d"%i))

func foot_position(i: int) -> Vector3:
	return _legs[3*i+2].position

func _bone(node: MeshInstance3D,a: Vector3,b: Vector3,rest := 1.0) -> void:
	var y := b-a
	if y.length_squared()<.000001:
		return
	var z := Vector3.RIGHT.cross(y)
	if z.length_squared()<.000001:
		z = Vector3.FORWARD.cross(y)
	z = z.normalized()
	node.transform = Transform3D(Basis(y.cross(z).normalized(),y/rest,z),a)

func _next_gait(dt: float,speed: float) -> float:
	return move_toward(_gait,clampf(speed*.72,0.0,1.0),dt*4.5)

# Sample exactly where each toe will land, before passing heights to pose.
func foot_probe(i: int,dt: float,travel: float,speed: float) -> Vector3:
	var p := fposmod(travel/STRIDE+STAGGER[i],1.0)
	var pos := _curve(i,p,_next_gait(dt,speed))
	return Vector3(pos.x,0,pos.z)

# While a foot is planted, its local Z displacement exactly cancels -Z travel.
# The return path uses a cubic ease and peaks halfway through the swing.
func _curve(i: int,p: float,gait: float) -> Vector3:
	var side := -1.0 if i%2==0 else 1.0
	var base_z := -.75 if i<2 else .73
	var contact := .39
	var flight := clampf((p-contact)/(1.0-contact),0.0,1.0)
	var arc := sin(PI*flight)
	var dz := STRIDE*(p-.5*contact-smoothstep(0.0,1.0,flight))
	return Vector3(side*(.44+.046*arc*gait),.253*arc*arc*gait,base_z+dz*gait)

func _step(i: int,phase: float,ground: float) -> void:
	var side := -1.0 if i%2==0 else 1.0
	var front := i<2
	var base_z := -.75 if front else .73
	var p := fposmod(phase+STAGGER[i],1.0)
	var flight := clampf((p-.39)/.61,0.0,1.0)
	var foot := _legs[i*3+2]
	foot.position = _curve(i,p,_gait)+Vector3.UP*ground
	foot.rotation = Vector3(sin(TAU*flight)*.19*_gait,-side*.074,0.0)
	var hip := _body.transform*Vector3(.425*side,.0 if front else -.035,base_z)
	var ankle := foot.transform*(Vector3.UP*.172)
	var lower := ankle-hip
	var hinge := Vector3.RIGHT.cross(lower).normalized()*(-1.0 if front else 1.0)
	var bend := sqrt(maxf(.008,.312-.25*lower.length_squared()))
	var knee := hip.lerp(ankle,.5)+hinge*bend
	_bone(_legs[3*i],hip,knee,.596)
	_bone(_legs[3*i+1],knee,ankle,.596)

func _limbs(i: int,t: float,swing: float) -> void:
	var s := -1.0 if i==0 else 1.0
	var hip := _pilot.transform*Vector3(.133*s,.012,0)
	var planted := Vector3(-1.09+s*.129,.115,-.047)
	var stirrup := _body.transform*Vector3(.705*s,.193,-.043)
	var shoe := planted.lerp(stirrup,t)
	shoe.y += swing*(1.55 if i==1 else .66)
	shoe.z += swing*(.46 if i==1 else -.14)
	if i==1:
		shoe.x -= .32*swing
	var knee := hip.lerp(shoe,.5)+Vector3(s*.105*t,.046*t,-.067-.17*t)
	_bone(_knees[3*i],hip,knee)
	_bone(_knees[3*i+1],knee,shoe)
	_knees[3*i+2].position = shoe
	_knees[3*i+2].rotation.y = -s*(.07+.21*t)
	var shoulder := _pilot.transform*Vector3(.163*s,.353,0)
	var hang := _pilot.transform*Vector3(.239*s,-.073,-.049)
	var grip := _body.transform*Vector3(.239*s,1.021+.075*_lift,-.414)
	var hand := hang.lerp(grip,t)
	hand.y += .14*swing
	hand.x += (shoulder.x-grip.x)*.45*t
	hand.z += (-.065*forward_lean-.042*_lift)*t
	var elbow := shoulder.lerp(hand,.43)+Vector3(.065*s,-.114*t,-.071+.132*t)
	_bone(_arms[3*i],shoulder,elbow)
	_bone(_arms[3*i+1],elbow,hand)
	_arms[3*i+2].position = hand
	var bridle := _body.transform*(_head.transform*Vector3(.35*s,-.202,-.632))
	var end := (_body.transform*Vector3(.249*s,.67,-.239)).lerp(hand,t)
	var loop := bridle.lerp(end,.51)+Vector3(.397*s,-.13-.037*sin(4*_time),0)
	_bone(_rein[2*i],bridle,loop)
	_bone(_rein[2*i+1],loop,end)

func pose(dt: float,travel: float,speed: float,balance: float,stand: float,compression: float,steer: float,feet: Vector4) -> void:
	if not is_node_ready() and _body==null:
		return
	_time += dt
	var follow := 1.0-exp(-dt*12.0)
	_gait = _next_gait(dt,speed)
	_weight = lerpf(_weight,balance,follow)
	_turn = lerpf(_turn,steer,follow)
	_lift = lerpf(_lift,stand,follow)
	var phase := travel/STRIDE
	var beat := TAU*phase
	var sprint := clampf(speed/8,0.0,1.0)
	var breath := sin(2.61*_time)
	var bob := .017*breath + (.023+.024*sprint)*sin(2*beat)*_gait
	var pitch := .175*(feet.x+feet.y-feet.z-feet.w)
	_body.position = Vector3(.057*sin(beat)*_gait+.044*_weight,1.117+bob-.127*compression,0)
	_body.rotation = Vector3(.029*sin(beat+.71)*_gait+pitch,.044*cos(beat)*_gait,-.051*sin(beat)*_gait-.045*_weight-.14*bank)
	_body.scale = Vector3(1+.012*breath,1+.009*breath,1)
	_head.position = Vector3(0,.14+.019*breath,-1.114)
	var glance := sin(_time*1.77)*.115*(1-_gait)
	_head.rotation = Vector3(.053+.034*cos(2*beat)*_gait-.06*compression+.021*breath,
		-.23*_turn+glance-.038*sin(beat)*_gait,-.036*_weight-.034*sin(beat)*_gait)
	_eyes.scale.y = maxf(.047,smoothstep(.018,.103,absf(fposmod(_time,4.27)-2.01)))
	_jaw.rotation.x = -.029-.022*breath-.085*sprint
	for i in 3:
		var lag := float(i)*.83
		var sway := .145*sin(beat-lag)*_gait+.109*sin(_time*2.35-lag)
		_tail[i].rotation = Vector3(TAIL_PITCH[i]+.053*sin(beat-lag)*_gait,sway-.193*_turn,0)
	for i in 4:
		_step(i,phase,feet[i])
	var t := smoothstep(0.0,1.0,mount)
	var swing := sin(PI*t)
	var seat := _body.transform*Vector3(.14*_weight,.761+.188*_lift-.03*compression,-.077*_lift)
	_pilot.position = Vector3(-1.09,.857,-.02).lerp(seat,t)+Vector3(-.165,.549,.0)*swing
	_pilot.rotation = Vector3((-.055-.18*_lift-.113*sprint-.384*forward_lean+.161*compression)*t-.32*swing,
		-1.10*(1-t)-.113*_turn,(-.573*_weight-.064*sin(beat-.4)*_gait)*t-.16*swing)
	_helmet.rotation = Vector3(-_pilot.rotation.x*.52+.043*sin(beat)*_gait,
		-.311*_turn+.163*sin(_time*1.61)*(1-_gait),.129*_weight)
	for i in 3:
		var lag := float(i)*.69
		_silk[i].rotation = Vector3((.733-.79*sprint if i==0 else .19-.23*sprint)+.102*sin(_time*9-lag),
			-.137+.166*sin(_time*4.7-lag)-.225*_turn,.253*sin(_time*6.4-lag))
	for i in 2:
		_limbs(i,t,swing)
