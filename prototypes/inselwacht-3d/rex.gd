extends Node3D
# Island sentinel. All surfaces are built once. Each joint is a single mesh.
const SKIN := Color("ea5732")
const RUST := Color("be3527")
const CREST := Color("872339")
const STRIPE := Color("762538")
const SUN := Color("ff8c35")
const SAND := Color("ffca7c")
const BONE := Color("fffae4")
const HORN := Color("392740")
const GUM := Color("4a1a31")
const HIP := Vector3(-.12,1.08,0)
var body: MeshInstance3D
var tail: MeshInstance3D
var head: MeshInstance3D
var jaw: MeshInstance3D
var legs: Array = []
var mat := StandardMaterial3D.new()
var verts := PackedVector3Array()
var norms := PackedVector3Array()
var colors := PackedColorArray()

func _tri(a: Vector3,b: Vector3,c: Vector3,tint: Color) -> void:
	var normal := (c-a).cross(b-a).normalized()
	if normal.length_squared() < .1: return
	verts.append(a)
	verts.append(b)
	verts.append(c)
	for j in 3:
		norms.append(normal)
		colors.append(tint)

# Lobed tube along an arbitrary axis. Sections store distance, up offset,
# vertical and transverse radii, skin colour and optional ventral colour.
func _skin(o: Vector3, direction: Vector3, sections: Array, sides := 10, shape := .85) -> void:
	var along := direction.normalized()
	var across := Vector3.BACK
	if absf(along.z)>.94: across = Vector3.RIGHT
	var up := across.cross(along).normalized()
	across = along.cross(up)
	var old := PackedVector3Array()
	for s in sections:
		var ring := PackedVector3Array()
		for n in sides:
			var a := TAU*n/sides
			var h := signf(cos(a))*pow(absf(cos(a)),shape)
			var w := signf(sin(a))*pow(absf(sin(a)),shape)
			ring.append(o + along*s[0] + up*(s[1]+h*s[2]) + across*w*s[3])
		if not old.is_empty():
			for n in sides:
				var k := (n+1)%sides
				var top := cos(TAU*(n+.5)/sides)
				var tint: Color = s[4]
				if s.size()>5 and top<-.46: tint = s[5]
				if s.size()>6 and top>.38: tint = s[6]
				_tri(old[n],ring[n],ring[k],tint)
				_tri(old[n],ring[k],old[k],tint)
		old = ring

func _rod(a: Vector3,b: Vector3,r: float,t: float,c: Color, sides := 6) -> void:
	var l := a.distance_to(b)
	_skin(a,b-a,[[0,0,0,0,c],[0,0,r,r,c],[l,0,t,t,c],[l,0,0,0,c]],sides)

func _gem(p: Vector3,x: float,y: float,z: float,c: Color) -> void:
	_skin(p,Vector3.RIGHT,[[-x,0,0,0,c],[-x*.52,0,.91*y,.91*z,c],[.5*x,0,y,z,c],[x,0,0,0,c]],8)

func _part(parent: Node3D) -> MeshInstance3D:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = verts
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_NORMAL] = norms
	var piece := MeshInstance3D.new()
	var surface := ArrayMesh.new()
	surface.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	piece.mesh = surface
	piece.material_override = mat
	parent.add_child(piece)
	verts = PackedVector3Array()
	colors = PackedColorArray()
	norms = PackedVector3Array()
	return piece

func _ready() -> void:
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	mat.roughness = .86
	_skin(Vector3.ZERO,Vector3.RIGHT,[
		[-.76,.04,0,0,RUST],[-.54,.06,.36,.33,RUST,SAND],
		[-.36,.06,.435,.405,SKIN,SAND,STRIPE],[-.18,.075,.46,.44,SKIN,SAND],
		[-.05,.08,.485,.44,SKIN,SAND,STRIPE],[.13,.09,.5,.434,SKIN,SAND],
		[.25,.115,.49,.415,SKIN,SAND,STRIPE],[.46,.17,.44,.39,SKIN,SAND],
		[.57,.255,.41,.35,SKIN,SAND,STRIPE],[.74,.44,.37,.31,SKIN,SAND],[.94,.72,0,0,SKIN]
	],12)
	for side in [-1,1]:
		var elbow := Vector3(.43,-.02,.424*side)
		var wrist := Vector3(.64,.02,.47*side)
		_rod(Vector3(.45,.19,.3*side),elbow,.11,.08,RUST)
		_rod(elbow,wrist,.081,.055,SKIN)
		for f in [-1,1]:
			var knuckle := wrist+Vector3(.09,.01,f*.047)
			_rod(wrist,knuckle,.045,.032,SKIN)
			_rod(knuckle,knuckle+Vector3(.036,-.10,.01*f),.034,0,HORN)
	body = _part(self)
	_skin(Vector3.ZERO,Vector3.RIGHT,[
		[-1.79,-.08,0,0,CREST],[-1.54,-.22,.075,.06,CREST],
		[-1.35,-.28,.108,.085,SKIN,SAND],[-1.25,-.30,.12,.10,STRIPE,SAND],
		[-1.03,-.31,.155,.145,SKIN,SAND],[-.9,-.3,.17,.16,STRIPE,SAND],
		[-.67,-.24,.21,.19,SKIN,SAND],[-.53,-.19,.233,.22,RUST,SAND,STRIPE],
		[-.29,-.10,.30,.28,SKIN,SAND],[-.16,-.052,.32,.307,RUST,SAND,STRIPE],
		[.07,.01,.35,.33,SKIN,SAND],[.25,.04,0,0,SKIN]
	])
	tail = _part(body)
	tail.position = Vector3(-.45,.055,0)
	_skull()
	for side in [-1,1]:
		_skin(Vector3.ZERO,Vector3.RIGHT,[
			[-.32,0,0,0,RUST],[-.19,0,.226,.173,RUST],[.05,0,.305,.237,SKIN],
			[.25,0,.25,.205,SKIN],[.48,0,.165,.147,RUST],[.61,0,0,0,RUST]])
		var thigh := _part(self)
		_skin(Vector3.ZERO,Vector3.RIGHT,[
			[-.10,0,0,0,RUST],[.08,0,.16,.154,RUST],[.25,0,.177,.155,SKIN],
			[.44,0,.096,.1,RUST],[.53,0,0,0,RUST]])
		var shin := _part(self)
		_rod(Vector3(-.15,.29,0),Vector3(0,.071,0),.108,.099,RUST)
		for toe in [-1,0,1]:
			var tip := Vector3(.286-absf(toe)*.047,.07,toe*.155)
			_rod(Vector3(-.085,.106,0),tip,.099,.063,SKIN,8)
			_rod(tip,tip+Vector3(.137,-.06,toe*.049),.066,0,HORN)
		legs.append([thigh,shin,_part(self)])
	_shadow()
	pose(0,0,0,0)

func _skull() -> void:
	_skin(Vector3.ZERO,Vector3.RIGHT,[
		[-.325,.08,0,0,CREST],[-.212,.076,.294,.306,RUST],
		[-.09,.092,.35,.398,SKIN,GUM,STRIPE],[.156,.09,.362,.394,SKIN,GUM],
		[.362,.045,.271,.313,SKIN,GUM],[.699,.044,.251,.341,SKIN,GUM],
		[.848,.045,.205,.285,SKIN,GUM],[.858,.05,0,0,RUST]
	],12,.56)
	for s in [-1,1]:
		_gem(Vector3(.155,.146,.383*s),.173,.167,.062,CREST)
		_gem(Vector3(.168,.14,.42*s),.127,.122,.058,Color("ffcf36"))
		_gem(Vector3(.209,.148,.468*s),.065,.104,.025,HORN)
		_gem(Vector3(.227,.18,.49*s),.029,.03,.008,BONE)
		_rod(Vector3(-.08,.389,.39*s),Vector3(.342,.202,.394*s),.115,.067,RUST)
		_rod(Vector3(-.12,.425,.354*s),Vector3(.33,.255,.392*s),.089,.045,SUN)
		_gem(Vector3(.68,.155,.329*s),.071,.049,.022,GUM)
		for i in 5:
			var p := Vector3(.279+.116*i,-.133,.289*s)
			_rod(p,p+Vector3(-.02,-.209 if i%3==1 else -.161,.003*s),.065,0,BONE)
	for t in [-1,0,1]:
		_rod(Vector3(.79,-.118,.155*t),Vector3(.78,-.27,.155*t),.063,0,BONE)
	head = _part(body)
	head.position = Vector3(.92,.762,0)
	_skin(Vector3.ZERO,Vector3.RIGHT,[
		[-.207,.065,0,0,RUST],[-.078,.04,.176,.345,RUST,SAND],
		[.139,-.043,.133,.326,SAND],[.687,-.056,.116,.308,SAND],
		[.768,-.047,.092,.233,SAND],[.776,-.044,0,0,SAND]
	],10,.59)
	_gem(Vector3(.353,.053,0),.446,.042,.282,GUM)
	_gem(Vector3(.3,.078,0),.32,.061,.16,Color("e8595a"))
	for s in [-1,1]:
		for i in 4:
			var p := Vector3(.215+.14*i,.031,.25*s)
			_rod(p,p+Vector3(-.013,.111,0),.052,0,BONE)
	jaw = _part(head)
	jaw.position = Vector3(.013,-.27,0)

func _shadow() -> void:
	for i in 20:
		var a := TAU*i/20
		var b := TAU*(i+1)/20
		var o := Vector3(0,.016,0)
		_tri(o,o+Vector3(1.46*cos(a),0,.695*sin(a)),o+Vector3(1.46*cos(b),0,.695*sin(b)),Color.WHITE)
		colors[colors.size()-1] = Color(1,1,1,0)
		colors[colors.size()-2] = Color(1,1,1,0)
	var shadow := _part(self)
	shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var ink := StandardMaterial3D.new()
	ink.vertex_color_use_as_albedo = true
	ink.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	ink.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ink.albedo_color = Color(.075,.023,.04,.58)
	shadow.material_override = ink

# Feet move backwards at ground velocity during stance. Two-bone leg IK
# keeps the hock above each planted foot, even as the pelvis bounces.
func pose(stride: float, run: float, roar: float, hit: float) -> void:
	if not body: return
	var wave := sin(stride)
	body.position = HIP + Vector3(-.13*hit, .057*run*cos(stride*2.)-.08*run-.13*hit,.046*wave)
	body.rotation = Vector3(.035*wave,-.07*wave,.104*roar-.13*run+.12*hit)
	tail.rotation = Vector3(0,.19*sin(stride-.47),.064*run*cos(2*stride)-.09*roar)
	head.rotation = Vector3(-.048*wave+.2*hit,.035*wave,.27*roar-.075*run-.22*hit)
	jaw.rotation.z = -.056-.48*roar-.052*run+.023*hit
	for i in 2:
		var side := 2*i-1
		var phase := fposmod(stride/TAU+.5*i,1.)
		var step_x := .6625-phase*2.65 if phase<.5 else -.6625*cos((phase-.5)*TAU)
		var lift := maxf(0,-sin(phase*TAU))
		var hip := body.position + Vector3(0,0,.331*side)
		var foot := Vector3(HIP.x+lerpf(.127*side,step_x,run),lift*.285*run,.346*side)
		var hock := foot+Vector3(-.15,.29,0)
		var mid := (hip+hock)*.5
		var knee := mid+Vector3(hip.y-hock.y,hock.x-hip.x,0).normalized()*sqrt(maxf(.003,.242-hip.distance_squared_to(mid)))
		knee.z += .036*side
		_link(legs[i][0],hip,knee,.49)
		_link(legs[i][1],knee,hock,.45)
		legs[i][2].position = foot

func _link(mesh: MeshInstance3D, a: Vector3,b: Vector3,l: float) -> void:
	var x := (b-a).normalized()
	var y := Vector3.BACK.cross(x).normalized()
	mesh.transform = Transform3D(Basis((b-a)/l,y,x.cross(y)),a)
