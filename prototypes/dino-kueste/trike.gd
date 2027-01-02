extends Node3D
## Mira and her rider. Metres, facing -Z. Materials are shared by exposure band.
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
# Separate saddle, suspension and animal inputs keep the acting independent
# of the rider's lean and the tilt sensor.
var saddle_slide := 0.0
var tension := Vector4.ONE
var footholds:Array[Vector2] = []
var intent := ""
var wind := 0.0
var windup := 0.0
var expertise := 0.0
var suspension := Vector4.ZERO
var spring := 0.0
var care := 0.0
var tap_time := -1.0
var tap_gap := .35
var squish := 0.0
var _concern := 0.0
var _breath_check := 0.0
var _struts := Vector4.ZERO
var _foot_reach := 0.0
var _foot_lift := 0.0
var _ceremonial := false
var _pads := MultiMesh.new()
var _beads := MultiMesh.new()
var _bead_batch: MultiMeshInstance3D
var _released := PackedVector3Array([Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO])
var _fall_time := Vector4.ZERO
var _bead_age := Vector4.ZERO
const BEAD_PHASE := Vector4(.22,.96,-.44,-.92)
const PAW_REACH := Vector3(.88,0,-1.69)
var _rim_y:=0.
var _nose_goal := 0.0
var _eyes_goal := 0.0
var _lungs := 0.0
var _effort := 0.0
var _dry_clay := 0.0
var _last_crust := 0.0
var _activity := Vector4.ZERO
var _nerves := Vector3.ZERO
var _hop := 0.0
var _joy_time := 0.0
var _delighted := false
var _folds: MeshInstance3D
var _gather := 0.0
var _glint: MeshInstance3D
var _last_feet := Vector4.ZERO
var bank := 0.0
# Public controls for the coast simulation. All values are local to this animal.
var cargo := false
var egg_health := 100.0
var swing := 0.0
var traction := Vector4.ONE
var air := 0.0
var focus := 0.0
var emotion := "calm"
var fallen := false
var markings := 0
var _hatchling := false
var _dye_id := 0
var _dye_key := []
# Body, highlights, shadows, crest, trim and underbelly. The same pigments
# colour the little animal and the full-size mount it will become.
const COATS := [
	[JADE,MINT,DEEP,CORAL,GOLD,PALE],
	[Color("4174bf"),Color("78cede"),Color("313665"),Color("da548f"),Color("ffbb44"),Color("d9edf4")],
	[Color("c25b34"),Color("ffa54c"),Color("642748"),Color("237070"),Color("5ae1c2"),Color("ffe1ad")]]
var _skin_parts: Array[MeshInstance3D] = []
var _base_skin: Array[Mesh] = []
var _saddle: MeshInstance3D
var _bridle: MeshInstance3D
var _iris: MeshInstance3D
var _brows: Array[MeshInstance3D] = []
var _lid: MeshInstance3D
var _horns: MeshInstance3D
var _scar: MeshInstance3D
var _crest_variants: Array[MeshInstance3D] = []
var _straps: Array[MeshInstance3D] = []
var _basket: MeshInstance3D
var _shell: MeshInstance3D
var _cracks: Array[MeshInstance3D] = []
var _basket_angle := 0.0
var _basket_rate := 0.0
var _attention := 0.0
var _mood := Vector4.ZERO
var _intent := Vector2.ZERO
var _blink := 1.0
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

# Continuous signals from the shared 60 Hz locomotion model.
var wetness := 0.0
var dirt := 0.0
var fright := 0.0
var attend := 0.0
var shake := 0.0
var helmet := 0.0
var reaching := 0.0
var trust := .55
var rope := Vector2(.42,.42)
var gait_name := "idle"
var pitch_body := 0.0
var tail_force := 0.0
var strafe := 0.0
var backpedal := 0.0
var pressure := Vector4.ONE*80.0
var rig_angles := Vector4.ZERO
var stagger := Vector4(0,.5,.25,.75)
var cracks := Vector4.ZERO
var floor_query: Callable
var branch_grip := Vector3.ZERO
var fallen_grip := Vector3.ZERO
var fallen_hand := -1
var touchdown := [false,false,false,false]
var _anchored := [false,false,false,false]
var _prepared := [false,false,false,false]
var _support := PackedVector3Array([Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO])
var _target := PackedVector3Array([Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO])
var _last_target := PackedVector3Array([Vector3.ZERO,Vector3.ZERO,Vector3.ZERO,Vector3.ZERO])
var _swing_raise := Vector4.ZERO
var _paw_yaw := Vector4.ZERO
var _tail_velocity := Vector3.ZERO
var _tail_angle := Vector3.ZERO
var _silk_velocity := Vector3.ZERO
var _silk_yaw := Vector3.ZERO
var _halter := PackedVector3Array()
var _previous := PackedVector3Array()
var _line_primed := false
var _rest_time := 0.0
var _pet := 0.0
var _rest := 0.0
var _look_back := 0.0
var _visor: MeshInstance3D
var _nostrils: MeshInstance3D
var _fingers: Array[MeshInstance3D] = []
var _muscles: Array[MeshInstance3D] = []
var _spatter: Array[ShaderMaterial] = []
var _last_weather := Vector2(-1,-1)

func clear_motion() -> void:
	finale_reset()
	_concern=0
	_breath_check=0
	_struts=Vector4.ZERO
	_bead_age=BEAD_PHASE
	_fall_time=Vector4.ZERO
	_bead_batch.visible=false
	windup=0
	expertise=0
	suspension=Vector4.ZERO
	spring=0
	care=0
	tap_time=-1
	_lungs=0
	_effort=0
	_dry_clay=0
	_eyes_goal=0
	_nose_goal=0
	_activity=Vector4.ZERO
	_nerves=Vector3.ZERO
	_delighted=false
	_joy_time=0
	_hop=0
	_gather=0
	intent=""
	footholds=[]
	saddle_slide=0
	tension=Vector4.ONE
	_line_primed = false
	_prepared.fill(false)
	_anchored.fill(false)
	_last_target.fill(Vector3.ZERO)
	_paw_yaw=Vector4.ONE*rotation.y
	touchdown.fill(false)
	_gait = 0.0
	_weight = 0.0
	_turn = 0.0
	_lift = 0.0
	_rest_time = 0.0
	_pet = 0.0
	_rest = 0.0
	_look_back = 0.0
	_basket_rate = 0.0
	_basket_angle = 0.0
	_tail_velocity = Vector3.ZERO
	_tail_angle = Vector3.ZERO
	_silk_velocity = Vector3.ZERO
	_silk_yaw = Vector3.ZERO
	_swing_raise = Vector4.ZERO
	_shell.visible = true
	lean_servo=Vector3.ZERO
	lean_velocity=Vector3.ZERO
	_spring=0
	_spring_v=0
	_last_compression=0
	_reach_wood=0
	_step_height=0
	_cap_reach=0
	_body_glance=0
	_blink=1.0
	_attention=0
	_mood=Vector4.ZERO
	_intent=Vector2.ZERO
	fallen_hand = -1

var lean_servo := Vector3.ZERO
var lean_velocity := Vector3.ZERO
var _brace_hand := Vector2.ZERO
var _spring := 0.0
var _spring_v := 0.0
var _last_compression := 0.0
var _body_glance := 0.0
var _branch := Vector3.ZERO
var _reach_wood := 0.0
var _cap_reach := 0.0
var _step_height := 0.0

# Stable bone-local surface coordinates keep scales and dried clay from
# crawling with the gait. A common shader has one material per exposure band.
const HIDE := """
shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
uniform float water;
uniform float crust;
uniform float clay;
uniform float press;
uniform vec3 exposure;
varying vec2 tile;
varying float height;
void vertex() {
	// Only the muzzle has a nonzero press. Displace just the tissue in
	// front of the nostrils, with radial expansion around the point of touch.
	float give=press*smoothstep(.83,1.064,-VERTEX.z);
	VERTEX.z+=.028*give;
	VERTEX.xy+=(VERTEX.xy+vec2(0.,.218))*.11*give;
	vec3 n=abs(NORMAL);
	tile=n.y>max(n.x,n.z) ? VERTEX.xz : (n.z>n.x ? VERTEX.xy : VERTEX.zy);
	height=VERTEX.y;
	if (!OUTPUT_IS_SRGB) {COLOR.rgb=pow(COLOR.rgb,vec3(2.2));}
}
float pebble(vec2 p) {
	vec3 n=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
	n+=dot(n,n.yzx+33.33);
	return fract((n.x+n.y)*n.z);
}
void fragment() {
	// Arcs of pebbles follow the grain. Broader shields alternate with
	// rows of smaller pebbles. The shaded rim catches late sunlight.
	vec2 cell=tile*vec2(14.5,17.0);
	cell.y+=.21*sin(cell.x*.61);
	cell.x+=.12*sin(cell.y*.76);
	cell.x+=.5*mod(floor(cell.y),2.0);
	vec2 local=fract(cell)-.5;
	vec2 key=floor(cell);
	float seed=pebble(key);
	float size=.255+.215*seed;
	float dist=length(local*vec2(.96,1.12));
	float blur=max(.054,.69*fwidth(dist));
	float crest=1.0-smoothstep(size-blur,size+blur,dist);
	float weave=sin(tile.x*212.0+4.0*tile.y)*sin(tile.y*203.0-2.0*tile.x);
	float detail=1.0-smoothstep(.6,1.65,length(fwidth(cell)));
	float skin=exposure.z*detail;
	vec3 base=COLOR.rgb*(1.0+skin*(.12*crest-.083+.06*(seed-.5)+.029*weave));
	// Sparse spatters on the coat, deep clay at the bottom of the feet.
	float grime=clay*clamp(exposure.x+exposure.y*height,0.0,1.0);
	float stain=pebble(floor(tile*6.0+local*.07));
	float fleck=pebble(floor(tile*14.0))*.37+pebble(floor(tile*41.0))*.17+stain*.46;
	float cover=smoothstep(.82,.98,fleck+.87*grime)*smoothstep(.0,.11,grime);
	vec3 loam=vec3(.415,.213,.096)*(.8+.36*fleck);
	// A drying patch lightens and starts to split along cell edges.
	float flake=crust*smoothstep(.35,.52,max(abs(local.x),abs(local.y)));
	loam+=crust*vec3(.17,.14,.08);
	cover*=1.0-flake*(.48+.5*seed);
	float rim=1.0-clamp(dot(NORMAL,VIEW),0.0,1.0);
	base+=vec3(.069,.056,.031)*rim*rim*rim;
	base*=1.0+skin*(.12*crest*local.y-.07*local.x);
	if (!OUTPUT_IS_SRGB) {loam=pow(loam,vec3(2.2));}
	// A film breaks up first along raised scales. Sunlit beads stay cool
	// against the warm, powdery edges of drying clay.
	float wet=water*(.72+.28*seed);
	float film=wet*(1.-.33*crust*cover);
	float pin=skin*smoothstep(.82,.98,seed)*smoothstep(.76,.91,weave)*film;
	vec3 sky=vec3(.22,.54,.67);
	vec3 tint=mix(base,loam,cover*.95)*(1.-(.22+.12*cover)*wet);
	ALBEDO=tint+sky*(.18*rim*rim*film+.56*pin);
	ROUGHNESS=clamp(.81+.12*cover-.67*film-.15*crest*skin,.14,.95);
	SPECULAR=.26+.47*film;
}
"""

func _weather_materials() -> void:
	var shader := Shader.new()
	shader.code = HIDE
	# Local Y grows down a thigh/shin and upwards from a boot sole.
	for band in [Vector3(.34,-.57,1),Vector3(.27,.46,1),Vector3(.56,.81,1),
			Vector3(1.0,-.84,.85),Vector3(.255,-.12,0),Vector3(.53,.19,0),Vector3(.16,-.10,.60),
			Vector3(.18,-.16,.85)]:
		var mat := ShaderMaterial.new()
		mat.shader = shader
		mat.set_shader_parameter("exposure",band)
		_spatter.append(mat)
	for part in _skin_parts:
		var id := String(part.name)
		if id.begins_with("Thigh"): part.material_override = _spatter[1]
		elif id.begins_with("Shin"): part.material_override = _spatter[2]
		elif id.begins_with("Paw"): part.material_override = _spatter[3]
		elif id=="Sunburst": part.material_override = _spatter[7]
		elif id in ["Eyelids","Chin","Horns"] or id.begins_with("Brow"):
			part.material_override = _spatter[6]
		else:
			part.material_override = _spatter[0]
	for part in [_pilot,_helmet,_visor,_basket,_saddle]:
		part.material_override = _spatter[4]
	for part in _arms: part.material_override = _spatter[4]
	for part in _knees: part.material_override = _spatter[5]
	_coat()

func _coat() -> void:
	var film := Vector2(clampf(wetness,0,1),clampf(dirt,0,1))
	if absf(_last_crust-_dry_clay)<.014:
		if film.distance_squared_to(_last_weather)<.00009 and film!=Vector2.ZERO: return
		if film==_last_weather: return
	_last_crust=_dry_clay
	_last_weather = film
	for mat in _spatter:
		mat.set_shader_parameter("water",film.x)
		mat.set_shader_parameter("clay",film.y)
		mat.set_shader_parameter("crust",_last_crust)

# Five small contact patches share one draw call. They are separate from
# the broad torso shadow and remain visible when shadow maps are disabled.
func _surface_details()->void:
	var mesh:=PlaneMesh.new()
	mesh.size=Vector2(2,2)
	var shade:=ShaderMaterial.new()
	shade.shader=Shader.new()
	shade.shader.code="""
		shader_type spatial;
		render_mode unshaded, cull_disabled, depth_draw_never;
		void fragment(){
			vec2 p=2.*UV-1.;
			float edge=max(0.,1.-dot(p,p));
			ALBEDO=vec3(.025,.034,.057);
			ALPHA=COLOR.a*edge*edge;
		}"""
	mesh.material=shade
	_pads.transform_format=MultiMesh.TRANSFORM_3D
	_pads.use_colors=true
	_pads.mesh=mesh
	_pads.instance_count=5
	var shade_set:=MultiMeshInstance3D.new()
	shade_set.multimesh=_pads
	shade_set.name="SoftContact"
	shade_set.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(shade_set)
	# All four beads reuse a faceted pearl with a white reflection.
	_egg(Vector3.ZERO,.72,.90,.72,Color("65d9ee"),7)
	_egg(Vector3(.23,.44,-.40),.26,.24,.25,Color("efffff"),5)
	var source:=_piece(self,"Bead")
	_beads.transform_format=MultiMesh.TRANSFORM_3D
	_beads.mesh=source.mesh
	source.free()
	_beads.instance_count=4
	_bead_batch=MultiMeshInstance3D.new()
	_bead_batch.multimesh=_beads
	_bead_batch.name="BrowRain"
	_bead_batch.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var dew:=_material.duplicate() as StandardMaterial3D
	dew.roughness=.08
	dew.metallic_specular=.88
	dew.emission_enabled=true
	dew.emission=Color("205666")
	_bead_batch.material_override=dew
	add_child(_bead_batch)
	_bead_age=BEAD_PHASE

func _pad(i:int,p:Vector3,w:float,d:float,across:float,along:float,alpha:float)->void:
	var edge:=Basis(Vector3(w,w*across,0),Vector3.UP,Vector3(0,d*along,d))
	_pads.set_instance_transform(i,Transform3D(edge,p+Vector3.UP*.025))
	_pads.set_instance_color(i,Color(1,1,1,alpha))

func _contact_patches() -> void:
	var along:=clampf((_last_feet.z+_last_feet.w-_last_feet.x-_last_feet.y)*.34,-.32,.32)
	var across:=0.0
	for i in 4:
		var foot:=foot_position(i)
		var floor_y:=_last_feet[i]-air
		if i==1 and _foot_reach>0: floor_y=lerpf(_surface(foot.x,foot.z),_rim_y,_foot_reach)
		var height:=smoothstep(.0,.48,foot.y-floor_y)
		foot.y=floor_y
		foot.z-=.045
		if i%2==0:
			across=clampf((_last_feet[i+1]-_last_feet[i])*1.13,-.30,.30)
		_pad(i,foot,.35+.12*height,.43+.15*height,across,along,.53*(1.-height))
	var chin:=to_local(_jaw.to_global(Vector3(0,-.17,-.41)))
	var height:=_surface(chin.x,chin.z)
	var contact:=1.-smoothstep(.05,1.14,chin.y-height+air)
	chin.y=height
	_pad(4,chin,.67-.21*contact,.78-.17*contact,clampf((_last_feet.y-_last_feet.x)*1.13,-.30,.30),along,.33*contact)

# Interpolate the actual horn cross sections. Gravity draws rain from the
# raised tips towards the brow, where a bead lets go and keeps falling even
# as the animal turns its head. No per-frame mesh creation or particle nodes.
func _horn_bead(i:int,t:float)->Vector3:
	var side:float=-1. if i%2==0 else 1.
	var u:=clampf(t,0.,1.)
	var q:=lerpf(.995,.525,u*(.65+.35*u))
	var y:=.247+(q-.63)*.253
	if q>.926: y=.322+(q-.926)*.563
	if q<.63: y=.163+(q-.32)*.271
	var radius:=.014+(.042+(.926-q)*.145)
	var arc:=.29+1.11*u
	var p:=Vector3(side*(.30+cos(arc)*radius),y-sin(arc)*radius,-q)
	return _body.transform*_head.transform*_horns.transform*p

func _droplets(dt:float)->void:
	if wetness<.13 or _hatchling:
		if _bead_batch.visible:
			_bead_batch.visible=false
			_bead_age=BEAD_PHASE
			_fall_time=Vector4.ZERO
		return
	_bead_batch.visible=true
	var speed:=clampf(.78+.46*wetness+_head.rotation.x*.86+.94*shake,.46,2.1)
	var water:=smoothstep(.13,.5,wetness)
	for i in 4:
		_bead_age[i]+=dt*speed*(.87+.081*i)
		var t:=_bead_age[i]
		var p:=Vector3.ZERO
		var radius:=(.026+.004*(i%3))*water*smoothstep(-.06,.19,t)
		if t<1.:
			p=_horn_bead(i,t)
		else:
			if _fall_time[i]==0.:
				_released[i]=_horn_bead(i,1.)
			_fall_time[i]+=dt
			var h:=_fall_time[i]
			p=_released[i]+Vector3(wind*.26*h,-h*(.34+4.905*h),.27*h)
			radius*=1.-smoothstep(.24,.39,h)
			if h>=.39:
				_fall_time[i]=0
				_bead_age[i]=-.20-.11*i
		var size:=Vector3(1.,1.+.26*smoothstep(.71,1.,t),1.)*maxf(radius,.00001)
		_beads.set_instance_transform(i,Transform3D(Basis.from_scale(size),p))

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
	var first := _n.size()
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
	# Smooth the broad organic surfaces, preserving all faceted trims.
	# Each form has its own normals so toes and horns keep their silhouette.
	if count>=10 and rows.size()>=5:
		var normals:={}
		for i in range(first,_n.size()):
			var vertex:=_v[i]
			normals[vertex]=normals.get(vertex,Vector3.ZERO)+_n[i]
		for i in range(first,_n.size()):
			var average:Vector3=normals[_v[i]]
			_n[i]=_n[i].lerp(average.normalized(),.74).normalized()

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
	if label in ["Mira","Sunburst","Chin","Eyelids","Horns"] or label.begins_with("Thigh") or label.begins_with("Tail") or label.begins_with("Shin") or label.begins_with("Paw") or label.begins_with("Brow") or label.begins_with("Shoulder"):
		_skin_parts.append(part)
		_base_skin.append(mesh)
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
	_carry()
	_surface_details()
	_weather_materials()
	set_markings(markings)
	set_hatchling(_hatchling)
	pose(0,0,0,0,0,0,0,Vector4.ZERO)

func _barrel() -> void:
	_form(Vector3.ZERO,Vector3.BACK,[
		[-1.42,0,0,.15,DEEP],[-1.15,.42,.42,.08,JADE,PALE],
		[-.88,.59,.56,.05,JADE,PALE,DEEP],[-.65,.63,.61,.03,JADE,PALE,MINT],
		[-.49,.62,.59,.01,JADE,PALE,DEEP],[-.28,.622,.589,0,JADE,PALE],
		[-.11,.628,.576,0,JADE,PALE],[.116,.62,.568,-.003,JADE,PALE],
		[.28,.62,.56,-.01,JADE,PALE],[.52,.62,.55,.01,JADE,PALE,MINT],
		[.69,.61,.54,.01,JADE,PALE,DEEP],[.91,.54,.49,-.02,JADE,PALE],
		[1.13,.37,.36,-.06,JADE,PALE,DEEP],[1.33,0,0,-.1,DEEP]],20)
	# Offset lines of raised scutes over the flank and rump.
	for side: int in [-1,1]:
		for i in 6:
			var z := .48 + i*.107
			var width := .62 - .35*maxf(0,z-.65) - .22*maxf(0,z-.93)
			for j in 3:
				var a := .37+.23*j+.12*(i%2)
				var tint := [MINT,JADE,DEEP][(i+j)%3] as Color
				var p := Vector3(side*width*cos(a),(.55-.18*(z-.48))*sin(a),z)
				_scale_plate(p,Vector3(side*cos(a),sin(a),maxf(0,z-.62)),.068,tint)
		for j in 3:
			var top := Vector3(.54*side,.33,-.74+.09*j)
			_rod(top,top+Vector3(.067*side,-.21,.04),.019,.008,DEEP,5)
		for j in 7:
			var t := j/6.0
			for i in 3:
				var z := lerpf(-.62,.39,t)
				var h := .048-.089*i+.037*(j%2)
				var w := .613*sqrt(1.0-h*h*2.9)
				_scale_plate(Vector3(w*side,h,z),Vector3(side,h*1.6,0),.044+.011*sin(i+j),JADE if (i+j)%3 else MINT)
	_body = _piece(self,"Mira")
	# Flexible collar between the moving skull and rib cage.
	_form(Vector3.ZERO,Vector3.BACK,[
		[-.42,0,0,0,MINT],[-.33,.354,.301,0,JADE,PALE],
		[-.224,.428,.369,-.042,JADE,PALE],[-.176,.410,.363,-.05,DEEP,PALE],
		[-.132,.456,.407,-.059,JADE,PALE],[-.055,.482,.431,-.047,JADE,PALE],
		[-.033,.471,.417,-.04,DEEP,PALE],[.014,.51,.47,-.035,JADE,PALE],
		[.163,.517,.496,-.023,JADE,PALE],[.32,.428,.414,0,DEEP],[.45,0,0,0,JADE]],16)
	_folds=_piece(_body,"ShoulderCollar")
	# A teardrop-shaped scapular pad slides beneath the skin as each
	# shoulder rotates. Its long and short axes contract in opposition.
	for i in 4:
		var flank := -1.0 if i%2==0 else 1.0
		_form(Vector3.ZERO,Vector3.UP,[[-.356,0,0,0,JADE],[-.23,.154,.226,.06,JADE],
			[-.06,.213,.31,.033,JADE],[.081,.213,.322,0,JADE],
			[.221,.151,.239,-.026,JADE],[.328,.07,.131,-.043,MINT],[.384,0,0,0,JADE]],12)
		for j in 3:
			var p := Vector3(flank*.187,.023*j,.115-.078*j)
			_scale_plate(p,Vector3(flank,0,p.z),.044,MINT)
		_muscles.append(_piece(_body,"Shoulder%d"%i))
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
	_egg(Vector3(0,.61,.01),.43,.105,.39,LEATHER,10)
	_egg(Vector3(0,.655,.30),.38,.114,.103,RUSSET)
	_saddle = _piece(_body,"Saddle")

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
		[.5,0,0,.03,JADE]],18)
	for s in [-1,1]:
		_egg(Vector3(s*.272,-.036,-.834),.032,.044,.069,DEEP)
		_egg(Vector3(s*.459,-.038,-.271),.052,.085,.127,MINT)
		for j in 3:
			_egg(Vector3(s*.508,-.017-j%2*.028,-.339+.071*j),.012,.021,.022,PALE,6)
		for j in 3:
			var p := Vector3(s*(.265-.031*j),.142+.02*j,-.615-.039*j)
			_scale_plate(p,Vector3(.65*s,.77,-.27),.052-j*.006,MINT)
	_rod(Vector3(0,.046,-.81),Vector3(0,.355,-1.03),.134,.009,HORN,9)
	_egg(Vector3(0,-.31,-.672),.314,.066,.361,INK,10)
	_head = _piece(_body,"Sunburst")
	for s in [-1,1]:
		_egg(Vector3(s*.295,0,.0),.024,.029,.047,INK,7)
		_rod(Vector3(s*.31,.023,-.026),Vector3(s*.307,.029,.022),.005,.008,MINT,5)
	_nostrils = _piece(_head,"Breath")
	_nostrils.position = Vector3(0,-.037,-.824)
	for s in [-1,1]:
		# Swept, tapered brow horns, growing paler towards each tip.
		_form(Vector3(s*.30,0,0),Vector3.FORWARD,[
			[-.08,0,0,0,DEEP],[0,.163,.16,0,DEEP],[.094,.157,.157,-.057,PALE],
			[.32,.120,.123,-.163,HORN],[.63,.085,.084,-.247,HORN],
			[.926,.042,.044,-.322,PALE],[1.10,0,0,-.42,HORN]],9)
	_horns = _piece(_head,"Horns")
	_horns.position = Vector3(0,.272,-.267)
	# Distinct motifs also identify the bloodline without relying on colour.
	for kind in 2:
		for rear in [false,true]:
			var normal := Vector3.BACK if rear else Vector3.FORWARD
			for i in [3,8,13]:
				if kind==0:
					# A broken pearl arc across the blue crest.
					for j in [-1,0,1]:
						var p := _frill_point(i+j,.745,rear)
						_scale_plate(p,normal,.066 if j==0 else .036,Color("d9edf4"))
				else:
					# A pair of mint chevrons on the amber crest.
					for s in [-1,1]:
						var a := _frill_point(i+s,.655,rear)
						var b := _frill_point(i,.786,rear)
						_rod(a,b,.012,.026,Color("85f8d3"),5)
		var pattern := _piece(_head,"Crest%d"%kind)
		pattern.visible = false
		_crest_variants.append(pattern)
	for s in [-1,1]:
		# A leather guide runs around the outer rim of the frill.
		_rod(Vector3(s*.84,.145,-.057),Vector3(s*.84,.171,.128),.029,.033,LEATHER)
		_egg(Vector3(.844*s,.145,-.057),.046,.048,.042,GOLD)
		_egg(Vector3(.84*s,.171,.128),.046,.048,.042,GOLD)
		_rod(Vector3(s*.34,.124,-.586),Vector3(s*.312,-.31,-.636),.035,.029,LEATHER)
		_egg(Vector3(s*.343,-.212,-.632),.039,.066,.062,GOLD)
	_bridle = _piece(_head,"Bridle")
	for s in [-1,1]:
		_egg(Vector3(s*.41,-.016,-.459),.096,.146,.147,DEEP,10)
		_egg(Vector3(s*.437,-.024,-.471),.093,.125,.129,WHITE,10)
	_eyes = _piece(_head,"Amber")
	_eyes.position.y = .123
	for s in [-1,1]:
		_egg(Vector3(s*.468,-.022,-.516),.079,.106,.102,INK,10)
		_egg(Vector3(s*.48,-.043,-.533),.068,.076,.073,Color("d77722"))
		_egg(Vector3(s*.497,-.019,-.528),.058,.084,.071,INK)

	_iris = _piece(_eyes,"Iris")
	var cornea:=_material.duplicate() as StandardMaterial3D
	cornea.roughness=.14
	cornea.metallic_specular=.71
	_iris.material_override=cornea
	for s in [-1,1]:
		_egg(Vector3(s*.542,.016,-.555),.022,.032,.031,WHITE)
		_egg(Vector3(s*.548,-.046,-.497),.013,.014,.013,Color("d9faff"),6)
		_rod(Vector3(s*.5,-.106,-.459),Vector3(s*.487,-.087,-.561),.009,.004,Color("c7e9fc"),6)
	_glint=_piece(_iris,"Catchlight")
	# Upper lids descend as the opening narrows. Keep the brows independent.
	for s in [-1,1]:
		_egg(Vector3(.439*s,0,-.469),.094,.083,.131,JADE,10)
		_rod(Vector3(.487*s,-.026,-.356),Vector3(.532*s,-.051,-.471),.018,.021,DEEP)
		_rod(Vector3(.532*s,-.051,-.471),Vector3(.49*s,-.026,-.595),.021,.014,DEEP)
	_lid = _piece(_head,"Eyelids")
	for s in [-1,1]:
		_rod(Vector3(.023*s,0,.116),Vector3(-.036*s,.032,-.122),.043,.051,DEEP)
		_rod(Vector3(.026*s,.026,.116),Vector3(-.035*s,.054,-.122),.033,.042,MINT)
		_brows.append(_piece(_head,"BrowL" if s<0 else "BrowR"))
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
			[.69,.13,.117,0,DEEP],[.72,0,0,0,DEEP]],14)
		for j in 3:
			_egg(Vector3(s*.23,.002+j*.052,.097-j*.075),.027,.049,.043,MINT)
		for j in 3:
			_rod(Vector3(s*.168,.23+j*.041,-.174), Vector3(s*.218,.23+j*.041,-.027),.016,.005,DEEP,5)
		_legs.append(_piece(self,"Thigh%d"%i))
		_form(Vector3.ZERO,Vector3.UP,[[-.16,0,0,0,DEEP],[-.077,.156,.157,0,DEEP],
			[.083,.192,.182,0,JADE],[.306,.175,.164,0,JADE],[.44,.156,.149,0,MINT],
			[.52,.149,.153,0,DEEP],[.60,.159,.162,0,JADE],[.679,0,0,0,DEEP]],12)
		_legs.append(_piece(self,"Shin%d"%i))
		_form(Vector3.ZERO,Vector3.UP,[[0,0,0,.033,DEEP],[0,.178,.204,.033,DEEP],
			[.060,.196,.222,.037,DEEP],[.142,.177,.211,.024,JADE],
			[.20,.142,.149,0,JADE],[.257,0,0,0,MINT]],10)
		for j in [-1,0,1]:
			_egg(Vector3(j*.118,.073,-.23+.053*absf(j)),.060,.059,.078,PALE,6)
		_legs.append(_piece(self,"Paw%d"%i))
	# A healed slash follows the left haunch as the thigh flexes.
	_rod(Vector3(-.183,-.10,-.194),Vector3(-.232,-.014,-.085),.008,.021,PALE,5)
	_rod(Vector3(-.232,-.014,-.085),Vector3(-.246,.068,-.022),.021,.014,HORN,5)
	_rod(Vector3(-.246,.068,-.022),Vector3(-.221,.136,.125),.014,.006,PALE,5)
	_rod(Vector3(-.222,-.064,-.127),Vector3(-.247,-.012,-.021),.004,.012,PALE,5)
	_scar = _piece(_legs[6],"OldScar")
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
		if j<2:
			for s: int in [-1,1]:
				for k in 6:
					var f := float(k)/6
					var r := lerpf(a,b,f)
					var ang := .12+.4*(k%2)
					_scale_plate(Vector3(s*cos(ang)*r,sin(ang)*r,.662*f),Vector3(s*cos(ang),sin(ang),.25),r*.235,DEEP if k%3==0 else MINT)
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
	for s in [-1,1]:
		_egg(Vector3(.077*s,.142,-.18),.022,.031,.018,INK)
		_egg(Vector3(.082*s,.153,-.195),.008,.009,.007,WHITE)
	_helmet = _piece(_pilot,"Aviator")
	_helmet.position = Vector3(0,.437,-.019)
	_form(Vector3.ZERO,Vector3.UP,[[.15,0,0,0,INK],[.151,.214,.23,0,INK],
		[.191,.226,.237,0,RUSSET],[.232,.220,.232,0,INK],
		[.309,.193,.201,0,Color("22435c")],[.37,.121,.137,0,INK],
		[.393,0,0,0,INK]],12)
	for s in [-1,1]:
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
	_visor = _piece(_helmet,"FlyingCap")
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
		var s := -1.0 if i==0 else 1.0
		_egg(Vector3.ZERO,.051,.056,.055,LEATHER)
		_rod(Vector3(-.03*s,.024,.015),Vector3(-.063*s,.036,-.038),.019,.015,RUSSET,6)
		_arms.append(_piece(self,"Glove%d"%i))
		for j in 4:
			var knuckle := Vector3(0,.019*(j-1.5),-.014)
			_rod(knuckle+Vector3(0,0,.021),knuckle+Vector3(-.013*s,0,-.032),.012,.011,RUSSET,6)
			_rod(knuckle+Vector3(-.013*s,0,-.032),knuckle+Vector3(-.049*s,0,-.04),.011,.010,LEATHER,6)
		var fist := _piece(_arms[3*i+2],"Fingers")
		fist.position = Vector3(.026*s,0,-.041)
		_fingers.append(fist)
		for k in 6:
			_rod(Vector3.ZERO,Vector3.UP,.016,.016,LEATHER,5)
			if k in [1,5]: _rod(Vector3.UP*.28,Vector3.UP*.52,.018,.018,GOLD,5)
			_rein.append(_piece(self,"Rein%d%d"%[i,k]))
			_halter.append(Vector3.ZERO)
			_previous.append(Vector3.ZERO)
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

# Check the next foothold ahead of the downstroke. At a steep lip use
# whichever side has a smaller step. A flat patch needs only two probes.
func _foothold(i:int,pos:Vector3) -> Vector3:
	if not floor_query.is_valid(): return pos
	var ideal := to_global(pos)
	var side := global_basis.x
	var dx := .23*(-1.0 if i%2==0 else 1.0)
	var floor_y:float = floor_query.call(-ideal.z,ideal.x)
	var probe := ideal-global_basis.z*.21
	var ledge := absf(floor_y-float(floor_query.call(-probe.z,probe.x)))
	var height := absf(floor_y-global_position.y)
	var score := height+ledge*1.1
	if score<.09: return pos
	var best := pos
	for delta in [dx,-dx*.61]:
		var alternate:Vector3 = ideal+side*delta
		var other:float = floor_query.call(-alternate.z,alternate.x)
		var ahead := alternate-global_basis.z*.21
		var cost := absf(other-global_position.y)+absf(other-float(floor_query.call(-ahead.z,ahead.x)))+.033
		if cost<score and (footholds.size()!=4 or footholds[i].length_squared()<.0001):
			score = cost
			best.x = pos.x+delta
	_swing_raise[i] = clampf(ledge+.48*height,.0,.22)
	return best

# Positions are calculated once for both the terrain query and IK. Each
# loaded foot has a world-space anchor, even when the body yaws above it.
func foot_probe(i:int,dt:float,travel:float,speed:float) -> Vector3:
	var p := fposmod(travel/STRIDE+stagger[i],1.0)
	var gait := _next_gait(dt,absf(speed))
	var pos := _curve(i,p,gait)
	var contact := p<.39 and air<.012 and gait>.18 and absf(speed)>.1
	touchdown[i] = contact and not _anchored[i]
	if contact:
		if touchdown[i]:
			pos = _foothold(i,pos)
			_support[i] = to_global(pos)
			_paw_yaw[i] = rotation.y
		var held := to_local(_support[i])
		# A misplaced foot releases when a sudden turn exceeds leg reach.
		var gap := Vector2(held.x-pos.x,held.z-pos.z)
		var skid := 1.0-clampf(traction[i],0,1)
		var drift := clampf(dt*skid*9+.18*smoothstep(.22,.51,gap.length()),0,1)
		var keep := gap.limit_length(.37)*(1.0-drift)
		pos.x += keep.x
		pos.z += keep.y
		_support[i] = to_global(pos)
	elif _anchored[i]:
		# Keep the trajectory continuous over the last point of support.
		_last_target[i] = _target[i]-pos
	elif p>.70 and p<.89 and gait>.4 and air<.01 and _swing_raise[i]<=.0:
		_foothold(i,_curve(i,.0,gait)+Vector3.FORWARD*(1-p)*STRIDE)
	if not contact:
		var remain := (1-smoothstep(.39,.57,p))*gait
		if air>.0 or p<.39: remain=0
		pos.x+=_last_target[i].x*remain
		pos.z+=_last_target[i].z*remain
		if p<.65: _swing_raise[i]=.0
		_paw_yaw[i]=lerp_angle(_paw_yaw[i],rotation.y,1.0-exp(-dt*11))
	_target[i]=pos
	_anchored[i]=contact
	_prepared[i]=true
	return Vector3(pos.x,0,pos.z)

func _curve(i: int,p: float,gait: float) -> Vector3:
	var side := -1.0 if i%2==0 else 1.0
	var base_z := -.75 if i<2 else .73
	var flight := clampf((p-.39)/.61,0.0,1.0)
	var arc := sin(PI*flight)
	var dz := STRIDE*(p-.195-smoothstep(0.0,1.0,flight))
	var slide := 1.0-clampf(traction[i],0.0,1.0)
	var slip := slide*sin(PI*clampf(p/.77,0.0,1.0))*gait
	var tuck := smoothstep(.0,.57,air)
	var x := side*(.44+.046*arc*gait+.155*slip-.04*tuck)-strafe*dz*.53*gait
	var z := base_z+dz*gait*(1-.82*tuck)*(1-2*backpedal)*(1-absf(strafe))+.18*slip+.19*tuck
	var lift := .245
	match gait_name:
		"creep": lift=.105
		"walk": lift=.175
		"trot": lift=.221
		"run": lift=.264
		"sprint": lift=.31
		"stumble":
			lift=.15 if pressure[i]>55 else .345
			x+=side*.091*slide
		"lunge":
			lift=.302
			z-=.09*arc
		"side": lift=.173
		"reverse": lift=.147
		"tired": lift=.115
		"air": lift=.109
	var y := (lift+_swing_raise[i])*arc*arc*gait+.235*tuck-.023*slip*arc
	if footholds.size()==4:
		x+=footholds[i].x
		z+=footholds[i].y
	var startle:=fright*arc*gait
	x+=side*.115*startle
	y+=.12*startle
	if i==1 and gait<.1: y+=.15*_nerves.y*(.5+.5*sin(_time*9.0))
	return Vector3(x,y,z)

func _step(i: int,phase: float,ground: float) -> void:
	var side := -1.0 if i%2==0 else 1.0
	var front := i<2
	var base_z := -.75 if front else .73
	var p := fposmod(phase+stagger[i],1.0)
	var flight := clampf((p-.39)/.61,0.0,1.0)
	var foot := _legs[i*3+2]
	var tuck := smoothstep(.0,.57,air)
	var pos := _target[i] if _prepared[i] else _curve(i,p,_gait)
	if i==1:
		if _foot_reach>0:
			pos=pos.lerp(PAW_REACH,_foot_reach)
			ground=lerpf(_surface(pos.x,pos.z),_rim_y,_foot_reach)
		pos.y+=_foot_lift
	var yaw := clampf(angle_difference(rotation.y,_paw_yaw[i]),-.38,.38) if _prepared[i] else 0.0
	_prepared[i]=false
	foot.position = pos+Vector3.UP*(ground*(1-tuck)+_hop*(1+.11*side))
	foot.rotation = Vector3(sin(TAU*flight)*.19*_gait*(1-2*backpedal)-.55*tuck,yaw-side*.074,0.0)
	var hip := _body.transform*Vector3(.425*side,.0 if front else -.035,base_z)
	# Each shoulder retracts independently as load compresses its strut.
	# Keep the world-space ankle constraint even on opposing slopes.
	var give:=_struts[i]
	hip.y-=.53*give
	var ankle := foot.transform*(Vector3.UP*.172)
	var lower := ankle-hip
	var hinge := Vector3.RIGHT.cross(lower).normalized()*(-1.0 if front else 1.0)
	var bend := sqrt(maxf(.008,.312-.25*lower.length_squared()))
	var knee := hip.lerp(ankle,.5)+hinge*bend
	_bone(_legs[3*i],hip,knee,.596)
	_bone(_legs[3*i+1],knee,ankle,.596)
	# Preserve muscle volume during flexion without scaling along the ankle axis.
	var volume := clampf(.596/maxf(.16,hip.distance_to(knee)),.84,1.13)
	var loaded := (1.0-sin(PI*flight))*_gait*(1.0-tuck)
	var force := clampf(pressure[i]/175.0,0,1.3)*(1-tuck)
	var radius := sqrt(volume)*(1.0+.045*loaded+.044*force+.037*absf(_weight))
	var shoulder := _muscles[i]
	var drive := (pos.z-base_z)*_gait
	var bulge := .83+.17*force+.14*maxf(0,-drive)
	var offset := rig_angles.z if front else rig_angles.w
	shoulder.position = Vector3(side*(.452+.014*force),.048+.073*force+.048*absf(drive)-.53*give,base_z+.115*drive)
	shoulder.rotation.x = .27*drive+offset*.55+give*(1.15 if front else -1.15)
	shoulder.scale = Vector3(bulge,1.0-.12*force,1.0+.12*force)

	_legs[3*i].scale_object_local(Vector3(radius,1.0,radius))
	_legs[3*i+1].scale_object_local(Vector3(1+.033*loaded,1.0,1+.033*loaded))

# Each side has five free rope spans and a bridle loop. The reins can go
# slack but cannot push; endpoints follow a hand, the saddle, or a rescue.
func _reins(i:int,face:Transform3D,hand:Vector3,t:float,hold:float,dt:float) -> void:
	var j := i*6
	var s := -1.0 if i==0 else 1.0
	var bridle := face*Vector3(.35*s,-.202,-.632)
	_bone(_rein[j],bridle,face*Vector3(.84*s,.145,-.057))
	var origin := face*Vector3(.84*s,.171,.128)
	var end := (_body.transform*Vector3(.249*s,.67,-.239)).lerp(hand,t*hold)
	if fallen and fallen_hand==i: end=to_local(fallen_grip)
	var pull := clampf(rope[i],0,1)*hold*t
	var span := (origin.distance_to(end)+.184*(1-pull)+.009)*.2
	var step := minf(.05,dt)
	var first := not _line_primed or origin.distance_squared_to(_halter[j])>.54
	_halter[j]=origin
	_halter[j+5]=end
	for k in range(j+1,j+5):
		var blend := float(k-j)*.2
		var point := _halter[k]
		var guide := origin.lerp(end,blend)
		if first:
			point=guide
			_previous[k]=point
		var stiffness := 24.0+68*pull
		var force := Vector3(s*.87+bank*4+wind*1.35,-12.5+.7*sin(_time*7.8),.64)
		force += (guide-point)*stiffness
		_halter[k]=point+(point-_previous[k])*exp(-step*6.0)+force*step*step
		_previous[k]=point
	for iteration in 4:
		for k in range(j,j+5):
			var line := _halter[k+1]-_halter[k]
			var length := line.length()
			if length<=span: continue
			var stretch := line*(1-span/length)
			if k>j: _halter[k]+=stretch*(1.0 if k==j+4 else .5)
			if k<j+4: _halter[k+1]-=stretch*(1.0 if k==j else .5)
	for k in range(j,j+5):
		_bone(_rein[k+1],_halter[k],_halter[k+1])

# A bend plane keeps the elbow behind the wrist and the knee in front.
func _joint(a:Vector3,b:Vector3,pole:Vector3,length:float) -> Vector3:
	var d := b-a
	var dir := d.normalized()
	var bend := (pole-dir*dir.dot(pole)).normalized()
	return a.lerp(b,.5)+bend*sqrt(maxf(.0004,length*length-.25*d.length_squared()))

func _limbs(i:int,t:float,swing_pose:float,dt:float) -> void:
	var s := -1.0 if i==0 else 1.0
	var hip := _pilot.transform*Vector3(.133*s,.012,0)
	var planted := Vector3(_pilot.position.x+s*.065,.115+_step_height,_pilot.position.z+s*.139)
	var stirrup := (_body.transform*_saddle.transform)*Vector3(.705*s,.193+.052*_lift,-.043)
	var shoe := planted.lerp(stirrup,t)
	shoe.y += swing_pose*(1.55 if i==1 else .66)
	shoe.z += swing_pose*(.46 if i==1 else -.14)
	if i==1: shoe.x -= .32*swing_pose
	var loose := smoothstep(.52,.97,-s*_weight)*t
	shoe += Vector3(.136*s,.12,.17)*loose
	var knee := _joint(hip,shoe,Vector3(.6*s-.76*(1-t),.07,-1.0),.416)
	_bone(_knees[3*i],hip,knee)
	_bone(_knees[3*i+1],knee,shoe)
	_knees[3*i+2].position = shoe
	_knees[3*i+2].rotation = Vector3(.2*_lift-.41*loose,-s*(.07+.21*t)-1.17*(1-t),-.21*s*loose)
	var shoulder := _pilot.transform*Vector3(.163*s,.353,0)
	var hang := _pilot.transform*Vector3(.239*s,-.073,-.049)
	var grip := _body.transform*Vector3(.239*s,1.021+.075*_lift,-.414+.132*rope[i])
	var hand := hang.lerp(grip,t)
	hand.y += .14*swing_pose
	hand.x += (shoulder.x-grip.x)*.45*t
	hand.z += (-.065*forward_lean-.042*_lift)*t
	var brace := maxf(_mood.w,absf(_weight)*.62)*t
	hand.y += brace*.074
	var face := _body.transform*_head.transform
	var release := 0.0
	if i==1:
		# Release one rein to check the precious cargo, or push a helmet
		# that has slid down over the goggles back into place.
		var check := _body.transform*(_basket.transform*Vector3(.248,.38,-.226))
		hand=hand.lerp(check,_look_back*t)
		hand=hand.lerp(_pilot.transform*(_helmet.transform*Vector3(.151,.169,-.18)),_cap_reach*t)
		release=maxf(_look_back,_cap_reach)*t
	else:
		var low := _body.transform*Vector3(-.29,.743,-.243)
		var hug := smoothstep(.36,1.0,absf(_weight)+.56*fright)*t
		hand=hand.lerp(low,hug)
		# Rub the nose from the ground, or brace on the neck when mounting.
		var pat := face*Vector3(-.18,.023+.03*sin(_time*6.1),-.917)
		hand=hand.lerp(pat,_pet)
		hand=hand.lerp(_body.transform*Vector3(-.45,.49,-.40),swing_pose)
	if _reach_wood>.0 and _branch.x*s>0:
		hand=hand.lerp(_branch,_reach_wood)
		release=maxf(release,_reach_wood)
	hand=shoulder+(hand-shoulder).limit_length(.584)
	var elbow := _joint(shoulder,hand,Vector3(s*.55,-1+.45*brace,.46),.281)
	_bone(_arms[3*i],shoulder,elbow)
	_bone(_arms[3*i+1],elbow,hand)
	_arms[3*i+2].position = hand
	_arms[3*i+2].rotation = Vector3((1-t)*-.88+.24*swing_pose,.54*s*(1-t)-release*1.14,-s*.19*t)
	var squeeze := smoothstep(.18,.95,t)+.25*brace-.57*release+_reach_wood
	_brace_hand[i] = lerpf(_brace_hand[i],clampf(squeeze,0,1),1.0-exp(-dt*22))
	_fingers[i].rotation.y=s*lerpf(-.51,.55,_brace_hand[i])
	_reins(i,face,hand,t,0.0 if fallen else 1-release,dt)

func _seat(dt:float,target:Vector3,compression:float,rise:float) -> void:
	# Active spine. Limit corrective torque to let the rider overshoot a
	# sharp hit. The knees take a separate damped impulse on hard impacts.
	var push := clampf(compression-_last_compression,-.28,.28)
	_last_compression=compression
	var calm:=clampf(expertise,0,1)*mount
	lean_velocity += Vector3(1.37*push,0,-push*bank*.8)*(1.-.53*calm)
	_spring_v += push*(2.3-1.6*rise)*(1.-.41*calm)
	var left := minf(.1,dt)
	while left>.00001:
		var h := minf(left,.012)
		var torque := ((target-lean_servo)*158.0-lean_velocity*(19.0+5.8*calm)).limit_length(76.0)
		lean_velocity += torque*h
		lean_servo += lean_velocity*h
		_spring_v += (-138.0*_spring-14.9*_spring_v)*h
		_spring = clampf(_spring+h*_spring_v,-.079,.115)
		left-=h
	if dt==0.0:
		lean_servo=target
		lean_velocity=Vector3.ZERO
	_pilot.rotation=lean_servo
	_pilot.position.y+=_spring*mount

func _stand_beside(dt:float,mounted:float) -> void:
	if mount<.03: _rest_time+=dt
	else: _rest_time=0
	var ground := 1.0-mounted
	var cuddle := smoothstep(.5,1.52,_rest_time)*(1-smoothstep(3.21,4.41,_rest_time))
	var lie_down := smoothstep(4.42,6.35,_rest_time)*smoothstep(.54,.91,trust)
	_rest = move_toward(_rest,lie_down,dt*2.35)
	_pet = move_toward(_pet,cuddle*smoothstep(.04,.48,trust),dt*2.84)
	var kneel := _rest*.469+.175*sin(PI*mounted)
	_body.position.y-=kneel
	_body.rotation.x-=.10*sin(PI*mounted)
	_head.rotation.y=lerp_angle(_head.rotation.y,.98+.11*sin(_time*2.43),_pet)
	_head.rotation.x+=.22*_pet+.064*_pet*sin(_time*5.25)-.12*ground
	_head.position.x-=.118*_pet
	_head.position.z+=.144*_pet
	_head.rotation.z-=.16*_pet
	_head.position.y-=.086*_rest
	_head.rotation.x-=.14*_rest

func _counterweight(dt:float,beat:float) -> void:
	var lift := smoothstep(.0,.55,air)
	var follow := clampf(tail_force,-.64,.64)
	for i in 3:
		var lag := float(i)*.83
		var sway := .118*sin(beat-lag)*_gait+.073*sin(_time*2.35-lag)
		var parent_angle := _tail_angle[i-1] if i>0 else 0.0
		var goal := sway+.14*sin(_time*7.5-lag)*_mood.x
		goal += follow*(.68-.15*i)+.18*parent_angle-.062*_turn
		goal += shake*.275*sin(_time*14.5-i*.84)
		goal += _activity.z*.57*sin(_time*11.4-lag)+wind*.065
		var left := minf(dt,.10)
		while left>.00001:
			var step := minf(.0167,left)
			_tail_velocity[i] += ((goal-_tail_angle[i])*(138.0-19*i)-_tail_velocity[i]*(13.0-1.6*i))*step
			_tail_angle[i] = clampf(_tail_angle[i]+_tail_velocity[i]*step,-.67,.67)
			left-=step
		var angle:float = TAIL_PITCH[i]+.053*sin(beat-lag)*_gait
		angle+=.07*_mood.y-.096*_mood.w-.074*lift-pitch_body*lift*.37
		angle+=.19*rig_angles.w-.053*_rest
		_tail[i].rotation=Vector3(angle,_tail_angle[i],0)

func _clothing(dt:float,beat:float,sprint:float) -> void:
	var impact := clampf(helmet,0,1)
	_visor.position = Vector3(0,-.071*impact,-.041*impact)
	_visor.rotation = Vector3(-.278*impact,.048*impact,-.155*impact)
	var right := _turn+.72*_weight
	for i in 3:
		var lag := float(i)*.69
		var goal := -.137+.166*sin(_time*4.7-lag)-.225*right+.41*wind-(.9 if cargo and i==0 else .0)
		if i>0: goal+=_silk_yaw[i-1]*.162
		var left := minf(dt,.10)
		while left>.00001:
			var h:=minf(left,.0167)
			_silk_velocity[i] += ((goal-_silk_yaw[i])*92.0-_silk_velocity[i]*11.0)*h
			_silk_yaw[i] += _silk_velocity[i]*h
			left-=h
		var drop := (.733-.79*sprint if i==0 else .19-.23*sprint)+.102*sin(_time*9-lag)
		drop += .129*wetness+.057*sin(beat-lag)*_gait-.14*fright
		_silk[i].rotation=Vector3(drop,_silk_yaw[i],.253*sin(_time*6.4-lag))

func pose(dt: float,travel: float,speed: float,balance: float,stand: float,compression: float,steer: float,feet: Vector4) -> void:
	if not is_node_ready() and _body==null: return
	_time += dt
	_last_feet=feet
	_behavior(dt,speed)
	_foot_reach=0
	_foot_lift=0
	if tap_time>=0 and air<.012 and not _ceremonial:
		var tap:=maxf(_tap(tap_time),_tap(tap_time-tap_gap))
		_foot_lift=.175*tap
	_struts=suspension.clamp(-Vector4.ONE*.14,Vector4.ONE*.14)
	var crouch:=clampf(windup,.0,1.)
	var rebound:=sin(PI*smoothstep(.35,.8,spring))
	_dry_clay=move_toward(_dry_clay,dirt*(1-smoothstep(.15,.83,wetness)),dt*(.24 if wetness<.38 else 1.15))
	_coat()
	var follow := 1.0-exp(-dt*12.0)
	_gait = _next_gait(dt,absf(speed))
	_weight = lerpf(_weight,balance,follow)
	_turn = lerpf(_turn,steer,follow)
	_lift = lerpf(_lift,stand,follow)
	var phase := travel/STRIDE
	var beat := TAU*phase
	var sprint := clampf(absf(speed)/8,0.0,1.0)
	var breath := sin(_lungs)*(1+.59*_effort)
	var bob := _hop-_gather+.017*breath + (.023+.024*sprint)*sin(2*beat)*_gait
	var pitch := .175*(feet.x+feet.y-feet.z-feet.w)
	bob+=.075*rebound-.225*crouch-.14*_struts.dot(Vector4.ONE)
	pitch-=.117*crouch+.18*(_struts.x+_struts.y-_struts.z-_struts.w)
	match gait_name:
		"walk": bob+=.011*sin(beat)
		"creep": bob-=.074
		"run","sprint": bob+=.042*sprint*sin(beat+.35)
		"stumble": pitch-=.126
		"lunge": pitch+=.115
		"side": bob-=.041
		"tired": bob-=.065
	var shiver := shake*sin(_time*18.6)
	var jerk := fright*(.82+.18*cos(_time*13.0))
	_body.position = Vector3(.057*sin(beat)*_gait+.044*_weight+.052*shiver,1.117+bob-.127*compression+.071*jerk,0)
	var thorax := pitch_body+.34*(rig_angles.z+rig_angles.w)*.5
	var yaw := .044*cos(beat)*_gait-.074*shiver
	_body.rotation = Vector3(.029*sin(beat+.71)*_gait+pitch+thorax+.068*jerk,yaw,
		-.051*sin(beat)*_gait-.045*_weight-.14*bank-.109*shiver-.052*strafe)
	_body.rotation.z+=.24*(_struts.x+_struts.z-_struts.y-_struts.w)+.030*_foot_lift
	_body.scale = Vector3(1+.025*breath+.022*compression,1+.018*breath-.021*compression,1)
	_body.position.x+=.072*_activity.y*sin(_time*6.44)+.12*_nerves.x
	_body.rotation.z-=.067*_activity.y*sin(_time*6.44)+.066*_nerves.x
	_saddle.rotation.z=-saddle_slide*.152
	_saddle.position=Vector3(.019*saddle_slide,-.011*absf(saddle_slide),.022*bank)
	_body.rotation.x-=.056*fright+.085*_nerves.x
	_head.position = Vector3(0,.14+.019*breath+.055*rig_angles.y,-1.114)
	var glance := sin(_time*1.77)*.115*(1-_gait)
	_head.rotation = Vector3(.053+.034*cos(2*beat)*_gait-.06*compression+.021*breath+.46*(rig_angles.x-rig_angles.z),
		-.23*_turn+glance-.038*sin(beat)*_gait+.23*(rope.x-rope.y),-.036*_weight-.034*sin(beat)*_gait)
	_jaw.rotation.x = -.029-.022*breath-.085*sprint
	_expression(dt,beat,breath)
	_respond(breath)
	var t := smoothstep(0.0,1.0,mount)
	if not _hatchling: _stand_beside(dt,t)
	_collar(breath)
	_counterweight(dt,beat)
	for i in 4: _step(i,phase,feet[i])
	if not _ceremonial:
		_contact_patches()
		_droplets(dt)
	_rider_visibility()
	if _hatchling: return
	_nest_motion(dt,beat,sprint,compression)
	var swing_pose := sin(PI*t)
	var seat := (_body.transform*_saddle.transform)*Vector3(.14*_weight,.761+.188*_lift-.03*compression,-.077*_lift)
	var standing := Vector3(-1.32,.855,-.64-.68*_pet)
	if t<1 and floor_query.is_valid():
		var base := to_global(standing)
		_step_height=clampf(float(floor_query.call(-base.z,base.x))-global_position.y,-.71,.71)
	else: _step_height=0.0
	standing.y += _step_height
	_pilot.position = standing.lerp(seat,t)+Vector3(-.15,.508,.0)*swing_pose
	var glance_back := smoothstep(.16,.42,absf(_basket_angle))*signf(_basket_angle)
	_look_back = lerpf(_look_back,clampf(reaching,0,1) if cargo else 0.0,follow)
	_body_glance = lerpf(_body_glance,maxf(attend*.65,_look_back),follow)
	_cap_reach = lerpf(_cap_reach,smoothstep(.03,.46,helmet),1.0-exp(-dt*9.0))
	var desired := Vector3((-.055-.18*_lift-.113*sprint-.384*forward_lean+.161*compression)*t-.32*swing_pose,
		-1.17*(1-t)-.113*_turn,(-.573*_weight-(.064-.043*expertise)*sin(beat-.4)*_gait)*t-.16*swing_pose)
	desired.x-=.19*crouch*t
	desired.y-=.68*_concern*t
	desired.x -= (.131*_mood.w+.082*smoothstep(0,.4,air)+.19*helmet-.188*jerk)*t
	desired.z += (.14*shiver-.31*jerk-.15*_look_back)*t
	desired.y -= _body_glance*.94*t
	_seat(dt,desired,compression,_lift)
	_helmet.rotation = Vector3(-_pilot.rotation.x*.52+.043*sin(beat)*_gait-.128*absf(glance_back)-.18*_body_glance,
		-.311*_turn+.163*sin(_time*1.61)*(1-_gait)-.36*_attention-.82*glance_back-.83*_body_glance*t,
		.129*_weight-.116*glance_back+.17*_cap_reach)
	_clothing(dt,beat,sprint)
	if branch_grip!=Vector3.ZERO: _branch=to_local(branch_grip)
	var can_reach := branch_grip!=Vector3.ZERO and _branch.distance_to(_pilot.position+Vector3.UP*.35)<.75
	_reach_wood=move_toward(_reach_wood,1.0 if can_reach else .0,dt*12)
	for i in 2: _limbs(i,t,swing_pose,dt)
	_line_primed=true

func coat_palette(data:Dictionary,gene:int) -> Array:
	var base:Array=COATS[gene]
	var body:=Color.from_string(str(data.get("color","")),base[0])
	var accent:=Color.from_string(str(data.get("accent","")),base[1])
	if body.is_equal_approx(base[0]) and accent.is_equal_approx(base[1]):
		return base
	return [body,accent,body.lerp(INK,.64),body.lerp(accent,.48),
		accent.lightened(.18),Color("fff0d6").lerp(accent,.23)]

func coat_pigments(before:Array,after:Array) -> Dictionary:
	var pigment:={}
	for j in before.size():
		var base:Color=before[j]
		var tone:Color=after[j]
		pigment[base.to_rgba32()]=tone
		if j<3:
			pigment[base.darkened(.115).to_rgba32()]=tone.darkened(.115)
	return pigment

# Raised spots, slashes or lozenges. Merge them into the existing bone's
# mesh so wearing a different coat never costs an extra draw call.
func coat_motif(p:Vector3,out:Vector3,r:float,mark:int,tint:Color) -> void:
	var n:=out.normalized()
	var h:=Vector3.UP.cross(n).normalized()*r
	var v:=n.cross(h)
	var sides:=8 if mark==1 else 4
	var edge:=PackedVector3Array()
	for i in sides:
		var theta:=i*TAU/sides
		var point:=h*cos(theta)+v*sin(theta)
		if mark==2:
			var y:=1.0 if i<2 else -1.0
			point=h*((.36 if i in [0,3] else -.36)+.42*y)+v*y
		elif mark==3:
			point=h*cos(theta)*.77+v*sin(theta)*1.24
		edge.append(p+point)
	for i in sides:
		var a:=edge[i]
		var b:=edge[(i+1)%sides]
		_tri(p+n*r*.34,b,a,tint)
		_tri(p-n*r*.4,a,b,tint.darkened(.21))

# Read only the original per-joint geometry, never a previous animal's
# recoloured mesh. All three vertices of a triangle share a tint in _tri.
func coat_mesh(source:Mesh,pigment:Dictionary) -> Mesh:
	var arrays:=source.surface_get_arrays(0)
	var tones:PackedColorArray=arrays[Mesh.ARRAY_COLOR]
	for k in range(0,tones.size(),3):
		var tone:Color=pigment.get(tones[k].to_rgba32(),tones[k])
		tones[k]=tone
		tones[k+1]=tone
		tones[k+2]=tone
	if not _v.is_empty():
		var points:PackedVector3Array=arrays[Mesh.ARRAY_VERTEX]
		var normals:PackedVector3Array=arrays[Mesh.ARRAY_NORMAL]
		points.append_array(_v)
		normals.append_array(_n)
		tones.append_array(_c)
		arrays[Mesh.ARRAY_VERTEX]=points
		arrays[Mesh.ARRAY_NORMAL]=normals
		# Let Godot regenerate the tangent channel to match the expanded mesh.
		arrays[Mesh.ARRAY_TANGENT]=null
		_v.clear()
		_n.clear()
		_c.clear()
	arrays[Mesh.ARRAY_COLOR]=tones
	var painted:=ArrayMesh.new()
	painted.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	return painted

func _coat_spots(part:MeshInstance3D,mark:int,accent:Color) -> void:
	if part==_head:
		for rear in [false,true]:
			var normal:=Vector3.BACK if rear else Vector3.FORWARD
			for i in [2,5,8,11,14]:
				coat_motif(_frill_point(i,.745,rear)+normal*.018,normal,.069,mark,accent)
	elif part==_body:
		# A second arc sits above the hip joints, in sight of the chase camera.
		# Follow the taper of the last three rings in _barrel.
		var rump:=[Vector3(.446,.257,.91),Vector3(.293,.27,1.035),Vector3(.148,.279,1.12)]
		for side in [-1,1]:
			for j in 3:
				var p:=Vector3(side*(.618-.012*j-.014*j*j),.034-.058*j,.56+.165*j)
				coat_motif(p,Vector3(side,0,.29),.076,mark,accent)
				var q:Vector3=rump[j]
				q.x*=side
				var n:=Vector3(q.x,q.y+.065,.37).normalized()
				coat_motif(q,n,.098,mark,INK)
				coat_motif(q+n*.017,n,.077,mark,accent)
	elif part in _tail:
		var segment:=_tail.find(part)
		var width:float=[.305,.182,.073][segment]
		coat_motif(Vector3(0,width,.302),Vector3(.05,1,.20),width*.42,mark,accent)

func set_markings(value:int) -> void:
	# The expedition reset also calls this for the base movement class.
	# Keep the already-selected individual's colouring in the same class.
	if not _dye_key.is_empty() and _dye_id==value:
		markings=value
		return
	apply_coat({"genes":value})

func apply_coat(data:Dictionary) -> void:
	markings=clampi(int(data.get("genes",0)),0,2)
	var mark:=clampi(int(data.get("mark",0)),0,3)
	var colors:=coat_palette(data,markings)
	var key:=[markings,mark,colors]
	if _skin_parts.is_empty() or key==_dye_key:return
	_dye_key=key
	_dye_id=markings
	for i in _crest_variants.size():
		_crest_variants[i].visible=mark==0 and markings==i+1
	var pigment:=coat_pigments(COATS[0],colors)
	for i in _skin_parts.size():
		var part:=_skin_parts[i]
		if mark==0 and colors==COATS[0]:
			part.mesh=_base_skin[i]
			continue
		if mark:_coat_spots(part,mark,colors[1])
		part.mesh=coat_mesh(_base_skin[i],pigment)

func set_hatchling(value: bool) -> void:
	_hatchling = value
	if _body:
		_head.scale = Vector3.ONE*1.085 if _hatchling else Vector3.ONE
		_horns.scale = Vector3(.94,.53,.38) if _hatchling else Vector3.ONE
		_scar.visible = not _hatchling
		_rider_visibility()

func _rider_visibility() -> void:
	var visible_rider := not (fallen or _hatchling)
	if visible_rider != _pilot.visible:
		_pilot.visible = visible_rider
		for limb in _arms:
			limb.visible = visible_rider
		for limb in _knees:
			limb.visible = visible_rider
	if _saddle.visible == _hatchling:
		_saddle.visible = not _hatchling
		_bridle.visible = not _hatchling
		for line in _rein:
			line.visible = not _hatchling
	_basket.visible = visible_rider and cargo
	# Stunt renders an empty copy of the basket while the shell is airborne.
	if _straps[0].visible != (cargo and not _hatchling):
		for strap in _straps:
			strap.visible = cargo and not _hatchling
	if _dye_id!=markings:
		set_markings(markings)

# Six-sided individual plates lie against the neck, flanks and tail.
func _scale_plate(p: Vector3,out: Vector3,r: float,tint: Color) -> void:
	var n := out.normalized()
	var h := Vector3.UP.cross(n).normalized()
	var v := n.cross(h)
	var apex := p+n*(r*.54)
	for k in 6:
		var a := TAU*k/6.0
		var b := TAU*(k+1)/6.0
		var x := p+r*(h*cos(a)+v*sin(a)*.92)-n*.011
		var y := p+r*(h*cos(b)+v*sin(b)*.92)-n*.011
		_tri(apex,y,x,tint if k<3 else tint.darkened(.115))

const PROFILE := [[-.365,0.0],[-.317,.144],[-.20,.238],[-.07,.277],[.055,.258],[.185,.207],[.292,.132],[.347,.071],[.365,0.0]]

func _shell_point(a:float, y:float, delta:=.0) -> Vector3:
	var rad := 0.0
	for k in range(1,PROFILE.size()):
		if y<=PROFILE[k][0]:
			var lo:Array = PROFILE[k-1]
			var hi:Array = PROFILE[k]
			rad = lerpf(lo[1],hi[1],inverse_lerp(lo[0],hi[0],y))
			break
	return Vector3(sin(a)*(rad+delta),y,cos(a)*(rad+delta))

func _carry() -> void:
	# Oval willow wicker cradle, crossed lashings and a soft turquoise rim.
	var weave := Color("bd6523")
	var honey := Color("ea9839")
	var cord := Color("ffcb69")
	var pad := Color("138282")
	_form(Vector3.ZERO,Vector3.UP,[
		[-.072,0,0,0,LEATHER],[-.072,.255,.215,0,LEATHER],
		[.014,.343,.285,0,LEATHER],[.075,.37,.31,0,honey],
		[.122,.389,.326,0,weave],[.185,.405,.345,0,honey],
		[.24,.427,.364,0,weave],[.272,.43,.364,0,LEATHER],
		[.295,.408,.344,0,cord],[.305,0,0,0,pad]],18)
	for i in 16:
		var a := TAU*i/16
		var b := TAU*(i+1)/16
		var ca := cos(a)
		var sa := sin(a)
		var rim := Vector3(.394*ca,.313,.32*sa)
		_rod(rim,Vector3(.394*cos(b),.313,.32*sin(b)),.063,.063,pad if i%2==0 else Color("28ada3"),7)
		_rod(Vector3(.345*ca,.019,.286*sa), Vector3(.431*ca,.25,.367*sa),.014,.012,LEATHER,5)
		_rod(Vector3(.374*ca,.088,.317*sa),Vector3(.374*cos(b),.088,.317*sin(b)),.012,.012,cord,5)
		if i%2==0:
			_egg(Vector3(.31*ca,.33,.278*sa),.073,.046,.065,PALE,6)
	for s in [-1,1]:
		_rod(Vector3(.225*s,-.013,.228),Vector3(.245*s,.286,.309),.039,.037,LEATHER)
		_rod(Vector3(.245*s,.286,.309),Vector3(.344*s,.481,.095),.028,.023,RUSSET)
		_rod(Vector3(.344*s,.481,.095),Vector3(.247*s,.25,-.262),.024,.029,RUSSET)
		_egg(Vector3(.245*s,.175,.294),.05,.043,.029,GOLD)
	# A crown clasp, always visible over the rump.
	_egg(Vector3(0,.136,.343),.105,.078,.031,INK)
	for i in [-1,0,1]:
		_rod(Vector3(i*.033,.109,.376),Vector3(i*.057,.164+.023*(1-absf(i)),.376),.018,.012,GOLD,5)
	_rod(Vector3(-.052,.101,.376),Vector3(.052,.101,.376),.012,.012,GOLD,5)
	_basket = _piece(_body,"Nest")
	# Four straps and their quick releases.
	for i in 4:
		_rod(Vector3.ZERO,Vector3.UP,.04,.031,LEATHER,7)
		_rod(Vector3.UP*.59,Vector3.UP*.7,.044,.043,GOLD,7)
		_straps.append(_piece(_body,"Strap%d"%i))
	var shell_colors := [Color("af5034"),Color("dc691a"),Color("ef8522"),Color("f8a11e"),Color("ffbd39"),Color("ffd359"),Color("ffe599"),Color("ffeeb2"),Color("fff2cb")]
	var rows := []
	for i in PROFILE.size():
		var pair:Array = PROFILE[i]
		rows.append([pair[0],pair[1],pair[1],0,shell_colors[i]])
	_form(Vector3.ZERO,Vector3.UP,rows,18)
	# Irregular, deliberately placed spots with a dark oxide edge.
	for i in 7:
		var a := TAU*i/7+.13
		var h := .033+.065*sin(a*3.0)
		var p := _shell_point(a,h,-.007)
		var size := .049+.018*cos(a*2)
		_egg(p,size,size*1.14,size,DEEP,7)
		_egg(p+Vector3(sin(a),.25,cos(a))*.013,size*.93,size*.91,size*.93,Color("108484"),7)
		_egg(_shell_point(a+.29,h+.071),.021,.025,.021,Color("d6512e"),6)
		_egg(_shell_point(a+.46,.197+.043*cos(a*4.0)),.028,.036,.028,DEEP,6)
	_shell = _piece(_basket,"GoldenEgg")
	_shell.position = Vector3(0,.422,0)
	# Four separate impact areas can split. A new fissure opens at the
	# contact site; repeated hits propagate branches around the shell.
	for zone in 4:
		var angle:float=[-1.14,1.14,PI,.03][zone]
		var sign_x:=1.0 if zone%2==0 else -1.0
		for branch in 3:
			var path:Array=[
				[[.11,.345],[.00,.253],[.22,.192],[-.21,.113],[-.12,.025]],
				[[-.21,.113],[-.71,.078],[-.82,.095],[-1.03,-.065]],
				[[.22,.192],[.72,.133],[.52,.11],[.76,-.063]]
			][branch]
			for j in range(1,path.size()):
				var r0:Array = path[j-1]
				var r1:Array = path[j]
				var p := _shell_point(angle+sign_x*r0[0],r0[1],.005)
				for k in 3:
					var f := (k+1)/3.0
					var q := _shell_point(angle+sign_x*lerpf(r0[0],r1[0],f),lerpf(r0[1],r1[1],f),.005)
					_rod(p,q,.009,.009,LEATHER,4)
					p = q
			_cracks.append(_piece(_shell,"Crack%d_%d"%[zone,branch]))

func _nest_motion(dt: float,beat: float,sprint: float,compression: float) -> void:
	if not cargo:
		_basket_angle = 0.0
		_basket_rate = 0.0
		return
	# A damped mounting strap lags behind the body. The shell can rattle
	# independently inside the lining but stays within the woven rim.
	var rest := .46*clampf(swing,-1,1)-.10*bank-.04*_weight
	var left := minf(dt,.10)
	while left>.00001:
		var step := minf(.0167,left)
		_basket_rate += (66.0*(rest-_basket_angle)-8.8*_basket_rate)*step
		_basket_angle = clampf(_basket_angle+_basket_rate*step,-.67,.67)
		left -= step
	var hop := smoothstep(.0,.58,air)
	var lateral:=clampf(tension.y+tension.w-tension.x-tension.z,-2,2)
	var longitudinal:=clampf(tension.x+tension.y-tension.z-tension.w,-2,2)
	var heave:=clampf(tension.dot(Vector4.ONE)*.25-1,-1,1)
	_basket.position = Vector3(.081*_basket_angle+.057*saddle_slide,.602+.018*sin(beat*2.0)*sprint+.062*hop-.043*compression-.033*heave,.779)
	_basket.rotation = Vector3(-.048+.073*compression+.047*hop-.039*longitudinal,-.056*_turn,-_basket_angle-.084*saddle_slide-.038*lateral)
	_suspend(0.0)
	_shell.position = Vector3(.041*_basket_angle,.428+.095*hop-.023*compression,.0)
	_shell.rotation = Vector3(.038*sin(beat*2)*sprint,.025*sin(_time*2.2),_basket_angle*.13)
	_shell.visible=not fallen
	for zone in 4:
		var legacy := zone==0 and cracks==Vector4.ZERO
		for branch in 3:
			_cracks[zone*3+branch].visible=egg_health<100.0-branch*32.0 if legacy else cracks[zone]>.27*branch

func _expression(dt: float,beat: float,breath: float) -> void:
	var t := 1.0-exp(-dt*6.7)
	_attention = lerpf(_attention,_nose_goal,t)
	var mood := Vector4(1 if emotion=="happy" else 0,1 if emotion=="tired" else 0,
		1 if emotion=="curious" else 0,1 if emotion=="afraid" else 0)
	_mood = _mood.lerp(mood,t)
	_intent = _intent.lerp(Vector2(1 if emotion=="defiant" else 0,1 if emotion=="rescue" else 0),t)
	var joy := _mood.x
	var fatigue := _mood.y
	var wonder := _mood.z
	var fear := _mood.w
	var stubborn := _intent.x
	var rescue := _intent.y
	var lift := smoothstep(.0,.55,air)
	var puff := sin(_lungs+.9)
	var sag := -.219*fatigue-.12*stubborn+.143*rescue+.052*fear+.064*lift
	if _hatchling:
		_head.rotation.x += .048*sin(_time*7.9)
		_head.rotation.z += .07*sin(_time*2.7)
	_head.position.y += sag+.032*joy*sin(_time*7.0)
	_head.rotation.x += -.197*fatigue-.137*stubborn+.075*puff*joy+.128*lift+.121*fear+.355*rescue
	_head.rotation.y += -_attention*(.37+.20*rescue+.07*wonder)+.18*stubborn*sin(_time*10.0)+.032*fear*puff
	_head.rotation.z += -.123*wonder*_attention+.091*joy*sin(_time*3.84)-.16*rescue*_attention
	_jaw.rotation.x -= .132*joy+.138*fatigue*(.83+.41*puff)+.097*fear+.074*rescue
	var blink_time := 3.92-.72*fatigue+1.15*fear
	var close := smoothstep(.018,.111,absf(fposmod(_time,blink_time)-2.01))
	var aperture := (1.0-.39*fatigue+.12*fear+.046*wonder-.21*stubborn)*close
	# Relax the eyelids into a nose rub and finally close them for a nap.
	aperture *= (1.0-.65*_pet)*(1.0-.97*_rest)*(1-.65*_activity.y)
	aperture *= 1-.95*_nerves.z
	_blink = lerpf(_blink,aperture,1.0-exp(-dt*52.0))
	_eyes.scale.y = maxf(.041,_blink)
	_lid.scale.y = maxf(.08,1.0-_blink*.96)
	_lid.position.y = .169+.052*_blink
	_iris.position = Vector3(.025*_eyes_goal,.012*wonder-.021*fatigue+.023*rescue-.018*_activity.w,.008*breath)
	_glint.position=Vector3(-.008*_eyes_goal,.005*breath,-.008*_head.rotation.x)
	for i in 2:
		var sign_x := -1.0 if i==0 else 1.0
		var brow := _brows[i]
		brow.position = Vector3(sign_x*.456,.084+.125*_blink+.022*fear+.052*wonder,-.453)
		brow.rotation.x = .55*stubborn-.35*fear-.43*wonder*sign_x*_attention
	# Dilate pupils, flare nostrils, then gather the neck into a recoil.
	var tense := maxf(fear,fright)
	var whoosh := shake*sin(_time*19.4)
	_iris.scale = Vector3(1.0+.026*tense,1.0+.198*tense-.13*fatigue,1.0+.037*tense)
	_nostrils.scale=Vector3(1.0,.95+.16*puff+.55*tense+.34*fatigue,1.0+.26*tense)
	_head.rotation.x+=.194*fright+.061*whoosh+.12*attend
	_head.rotation.y-=.28*whoosh+.41*attend
	_head.rotation.z-=.21*whoosh+.11*attend+.173*fright
	_head.position.y+=.13*fright
	_jaw.rotation.x-=.211*fright+.066*shake

func _swell(t:float,a:float,b:float,c:float,d:float)->float:
	return smoothstep(a,b,t)*(1-smoothstep(c,d,t))

func _tap(t:float)->float:
	return _swell(t,.0,.072,.077,.13)

func _suspend(release:float) -> void:
	for i in 4:
		var s:float=-1.0 if i%2==0 else 1.0
		var rear:bool=i>=2
		var start:=_saddle.transform*Vector3(.56*s,.264,.41 if rear else .24)
		var buckle:=_basket.transform*Vector3(.356*s,.19,.175 if rear else -.183)
		var loose:=smoothstep(.0 if rear else .32,.68 if rear else 1.0,release)
		var end:=buckle.lerp(start+Vector3(s*.056,-.46,.136+.077*sin(_time*7.0+i)),loose)
		_bone(_straps[i],start,end)
		var width:=clampf(1.0-.12*(tension[i]-1.0),.78,1.18)
		_straps[i].scale_object_local(Vector3(width,1,width))

# Gaze precedes the skull, which drags the collar and then the shoulders.
# Integrating the respiratory phase avoids jumps on acceleration and keeps
# the lungs working for several seconds after a sprint.
func _behavior(dt:float,speed:float)->void:
	var effort:=clampf(absf(speed)/8.0+.21*fright,0,1)
	_effort=move_toward(_effort,effort,dt*(1.15 if effort>_effort else .13))
	_lungs=fposmod(_lungs+dt*(2.45+3.69*_effort+.55*_mood.y),TAU)
	var watch:=float(intent=="watch")
	var sniff:=float(intent=="sniff")
	var rub:=float(intent=="rub")
	var danger:=float(intent=="protect")
	var k:=1.0-exp(-dt*5.2)
	_activity=_activity.lerp(Vector4(watch,rub,float(intent=="flies"),sniff),k)
	_nerves.x=lerpf(_nerves.x,danger,k)
	_nerves.y=lerpf(_nerves.y,sniff,k)
	var alarm:=clampf(care,0.,1.) if cargo and not fallen else .0
	_concern=lerpf(_concern,alarm,1.-exp(-dt*(9.1 if alarm>0 else 4.8)))
	_breath_check=_breath_check+dt if alarm>0 else 0.
	var target:=clampf(focus+.86*watch+.39*danger+.41*attend+alarm,-1,1)
	var flick:=absf(target-_eyes_goal)
	_eyes_goal=lerpf(_eyes_goal,target,1.0-exp(-dt*29.0))
	_nose_goal=lerpf(_nose_goal,_eyes_goal,1.0-exp(-dt*11.0))
	_nerves.z=lerpf(_nerves.z,smoothstep(.72,1.28,flick),1.0-exp(-dt*15.0))
	var excited:=intent=="joy"
	if excited and not _delighted and air<.015:
		_joy_time=.72
	_delighted=excited
	_joy_time=maxf(.0,_joy_time-dt)
	var u:=clampf((.54-_joy_time)/.36,0,1)
	_hop=.115*(4*u*(1-u))*(1-smoothstep(.0,.1,air))
	_gather=.072*(_swell(_joy_time,.0,.08,.08,.18)+_swell(_joy_time,.54,.60,.60,.72))

func _respond(breath:float)->void:
	var curiosity:=_activity.w
	var brush:=_activity.y*sin(6.44*_time)
	var scoff:=_activity.z*sin(12.1*_time)
	var check:=maxf(_activity.x,attend)
	var peek:=.46*check+.24*_nerves.x
	var pant:=_effort*(.5+.5*breath)
	_head.rotation.y-=peek+.23*brush+.079*scoff
	_head.position.x+=.165*check+.083*brush+.122*_nerves.x
	_head.position.z+=.128*check
	_head.rotation.x+=.157*brush-.44*curiosity+.068*curiosity*sin(11.9*_time)
	_head.position.y-=.14*curiosity+.088*_nerves.x
	_head.rotation.z+=.103*brush-.048*scoff-.18*_nerves.x
	_nostrils.scale.y+=.173*curiosity*sin(_time*11.9)+.09*pant
	_jaw.rotation.x-=.081*pant+.19*_hop
	if _concern>.001:
		# Two short nasal checks over the right shoulder and a soft exhale.
		var sniff:=_swell(_breath_check,.17,.27,.31,.41)+_swell(_breath_check,.39,.50,.53,.67)
		_head.rotation.y=lerp_angle(_head.rotation.y,-1.62+.1*sniff,_concern)
		_head.rotation.x=lerp_angle(_head.rotation.x,.26+.085*sniff,_concern)
		_head.position.x=lerpf(_head.position.x,.36,_concern)
		_head.position.z=lerpf(_head.position.z,-.887+.05*sniff,_concern)
		_iris.position.y+=.043*_concern
		_nostrils.scale.y+=.61*_concern*sniff
		_jaw.rotation.x-=.069*_concern*(1.-sniff)
	if intent=="rest" and mount>.98:
		_head.rotation.x-=.19
		_head.position.y-=.09

func _collar(breath:float) -> void:
	var cradle:=_head.transform*Vector3(0,-.055,.16)
	_folds.position=Vector3(0,.01,-.74).lerp(cradle,.53)
	_folds.rotation=_head.rotation*.48
	_folds.scale=Vector3(1+.036*breath+.058*absf(_head.rotation.y),1+.024*breath,1-.10*absf(_head.rotation.y))

func snout_world()->Vector3:
	return _head.to_global(Vector3(0,-.218,-1.064+.028*squish))

func finale_reset()->void:
	_ceremonial=false
	squish=0
	_foot_reach=0
	_foot_lift=0
	if _spatter.size()>7: _spatter[7].set_shader_parameter("press",0.)
	if _shell!=null: _shell.visible=true

func _surface(x:float,z:float)->float:
	if not floor_query.is_valid(): return 0
	var point:=to_global(Vector3(x,0,z))
	return clampf(float(floor_query.call(-point.z,point.x))-global_position.y,-.68,.68)

func _ceremony_limb(i:int,t:float,egg:Vector3,sit:float,reach:float,carry:float,stride:float,release:float,dt:float)->void:
	var s:float=-1 if i==0 else 1
	var hip:=_pilot.transform*Vector3(.133*s,.012,0)
	var planted:=_pilot.position+_pilot.basis.x*(s*.136)
	var phase:=stride*TAU*1.78+PI*i+TAU*smoothstep(4.29,5.25,t)
	var walk:=_swell(t,2.13,2.55,3.54,3.84)+_swell(t,4.29,4.5,4.94,5.25)
	planted.z+=sin(phase)*walk*.195
	planted.y=.115+_surface(planted.x,planted.z)+maxf(0,cos(phase))*walk*.113
	var rail:=_swell(t,1.69,2.13,2.41,2.8)
	if i==1:
		planted=planted.lerp(_body.transform*Vector3(.612,-.285,.358),rail)
	else:
		planted.y+=rail*.127
	var stirrup:=_body.transform*Vector3(.705*s,.193,-.043)
	# Swing the far boot over the withers before lowering it toward the sand.
	var shoe:=planted.lerp(stirrup,sit)
	var out:=sin(PI*sit)
	if i==0:
		shoe.y+=out*1.36
		shoe.z-=out*.18
		shoe.x+=out*.265
	else:
		shoe.y+=out*.44
		shoe.x+=out*.27
	var pole:=_pilot.basis*Vector3(.58*s,.13,-1)
	var knee:=_joint(hip,shoe,pole,.403)
	_bone(_knees[3*i],hip,knee)
	_bone(_knees[3*i+1],knee,shoe)
	_knees[3*i+2].position=shoe
	_knees[3*i+2].rotation=Vector3(-out*.42,_pilot.rotation.y-s*.14,s*out*.15)
	var shoulder:=_pilot.transform*Vector3(.163*s,.353,0)
	var free:=_pilot.transform*Vector3(.24*s,-.067,-.095)
	var hand:=free.lerp(_body.transform*Vector3(.25*s,1.02,-.35),sit)
	hand=hand.lerp(_body.transform*Vector3(.477,.57,.29+.155*s),out*.98)
	# The two quick releases sit beside the near edge of the wicker.
	var buckle:=_body.transform*(_basket.transform*Vector3(.325,.21,.164*s))
	hand=hand.lerp(buckle,reach)
	var palm:=egg+_pilot.basis.x*(.215*s)+Vector3.DOWN*.108
	hand=hand.lerp(palm,carry)
	# Plant a hand on one knee. Offer the other palm to the young one
	# and briefly shield the goggles when Mira sneezes back.
	var support:=smoothstep(4.31,5.08,t)
	if i==0:
		hand=hand.lerp(knee+Vector3.UP*.109,support)
	else:
		var offer:=_swell(t,4.42,5.29,6.12,7.15)
		var shield:=_swell(t,9.81,10.17,10.33,10.96)
		var cheer:=_swell(t,10.86,11.23,11.49,12.12)
		var target:=_pilot.transform*Vector3(.229,.238,-.224)
		target+=_pilot.basis.z*(-.221*offer)+Vector3.UP*(.442*cheer-.155*offer)
		hand=hand.lerp(target,support)
		hand=hand.lerp(_pilot.transform*Vector3(.136,.609,-.231),shield)

	hand=shoulder+(hand-shoulder).limit_length(.665)
	var elbow:=_joint(shoulder,hand,_pilot.basis*Vector3(s*.57,-1,.52),.294)
	_bone(_arms[3*i],shoulder,elbow)
	_bone(_arms[3*i+1],elbow,hand)
	_arms[3*i+2].position=hand
	_arms[3*i+2].rotation=Vector3(-1.22*carry-.88*(1.0-sit)*(1-carry),_pilot.rotation.y,-s*.33*carry)
	_fingers[i].rotation.y=s*(.25+.42*carry-.56*release)
	_reins(i,_body.transform*_head.transform,hand,sit,sit,dt)

# Called after pose(). No cloned rider, no second egg. Timing is in seconds
# and all contacts use the placement of the real shell in world space.
func finale(time:float,egg_world:Vector3,nest:Vector3,dt:float)->void:
	_ceremonial=true
	var t:=time
	var foot:=to_local(nest)
	var down:=smoothstep(.0,1.19,t)
	var settle:=smoothstep(4.21,5.75,t)
	var sniff:=_swell(t,5.13,5.78,5.87,6.41)
	var nudge:=_swell(t,5.84,6.17,6.25,6.8)
	var surprised:=_swell(t,8.98,9.12,9.23,9.58)
	var breathe:=_swell(t,9.44,9.96,9.98,10.12)
	var sneeze:=_swell(t,10.00,10.13,10.21,10.63)
	var smile:=smoothstep(10.49,11.38,t)
	var shudder:=surprised*sin((t-9.0)*24.0)
	var contact:=_swell(t,7.2,7.69,8.18,8.67)
	var squeeze:=_swell(t,7.60,7.88,8.03,8.35)
	if squish!=squeeze:
		squish=squeeze
		_spatter[7].set_shader_parameter("press",squish)
	var breath:=sin(_lungs)
	_body.position.y-=down*.446-.015*smile*breath
	_body.rotation.x-=down*.081+.032*sneeze
	_body.rotation.z-=.054*settle
	_body.position.x+=.061*settle
	var glance:=_swell(t,.34,1.61,2.21,3.54)
	var pause:=_swell(t,6.21,7.48,11.56,12.44)
	var orient:=smoothstep(.18,1.28,t)
	var h:=clampf(foot.y,-.25,.25)
	_head.position.x+=.182*orient+.092*settle-.384*pause
	_head.position.y+=down*(.079-.108*sniff+.115*nudge+.11*surprised+.17*breathe-.082*sneeze+.055*smile+.101*pause+h*.42)
	_head.rotation.y=lerp_angle(_head.rotation.y,-.84-.5*glance+.19*pause-.018*contact+.06*shudder,orient)
	_head.rotation.x=lerp_angle(_head.rotation.x,-.012+.139*glance-.116*sniff+.14*nudge+.114*surprised+.288*breathe-.147*sneeze+.044*breath*smile+h*.45,orient)
	_head.rotation.z=lerp_angle(_head.rotation.z,.089*settle-.135*nudge+.127*shudder-.11*sneeze-.077*smile,orient)
	_jaw.rotation.x-=.21*breathe+.28*sneeze+.094*smile
	_nostrils.scale.y+=.44*breathe+.24*sniff
	_nostrils.scale.x=1.+.041*squish
	var study:=smoothstep(11.60,12.44,t)
	var blink:=maxf(surprised,maxf(sneeze,(.48-.42*study)*smile))
	_eyes.scale.y=maxf(.038,_eyes.scale.y*(1-blink))
	_lid.scale.y=maxf(_lid.scale.y,blink)
	_lid.position.y-=.048*blink
	_iris.position=Vector3(.017,-.027*settle-.015*contact,.012*breath)
	# After the double sneeze, Mira notices the little one's shadow.
	# Follow the child's gaze, make room for a clear view over the nose,
	# then deliberately stamp on the shadow and lift the foot again.
	var glance_down:=_swell(t,12.75,13.55,15.75,16.33)
	if t>11.60:
		var look_up:=smoothstep(15.79,16.47,t)
		var stamp:=_swell(t,15.35,15.49,15.53,15.83)
		_rim_y=foot.y+.21
		_foot_reach=_swell(t,15.06,15.40,15.84,16.18)
		_foot_lift=.31*_swell(t,15.01,15.23,15.27,15.45)+.23*_swell(t,15.83,15.96,16.03,16.25)
		_body.position.y+=.112*study+.38*_foot_lift-.056*stamp
		_body.rotation.z+=.24*_foot_lift-.049*stamp
		_body.position.z-=.18*_foot_reach
		_head.position+=Vector3(-.36,.17,.19)*study
		_head.rotation.y=lerp_angle(_head.rotation.y,-.89-.11*glance_down,study)
		_head.rotation.x=lerp_angle(_head.rotation.x,-.23-.225*glance_down-.067*stamp+.13*look_up+.035*breath,study)
		_head.rotation.z+=.153*glance_down-.099*look_up
		_iris.position+=Vector3(-.012,-.037,.005)*glance_down
		_jaw.rotation.x-=.067*look_up
	_collar(breath)
	# Feet remain on their individual support planes as Mira kneels.
	for i in 4:
		_step(i,0,_last_feet[i])
	_contact_patches()
	_droplets(dt)
	_suspend(smoothstep(1.41,1.80,t))
	_shell.visible=false
	var egg:=to_local(egg_world) if t>=1.9 else to_local(_shell.global_position)
	var sit:=1-smoothstep(.51,1.44,t)
	var reach:=_swell(t,1.1,1.46,1.68,1.89)
	var carry:=_swell(t,1.56,1.9,4.04,4.47)
	var stride:=smoothstep(2.15,3.86,t)
	var lift:=_swell(t,1.68,1.87,2.43,2.91)
	var crouch:=smoothstep(3.50,4.01,t)
	var walk:float=sin(stride*TAU*3.56)
	var by:=Vector3(.74,.866,.78)
	var back:=smoothstep(4.29,5.25,t)
	var to_nest:=Vector3(foot.x+.43,.86,foot.z+.91)
	var step:=by.lerp(to_nest,stride)
	step.x+=.37*sin(PI*stride)-.15*lift+.022*walk+.36*back
	step.z+=.095*lift+.48*back
	step.y+=_surface(step.x,step.z)+.119*lift-.372*crouch+.035*walk
	# Lift, turn to face the direction of travel, bend to cradle height.
	# On the lift, place one boot on the step rail. During the turn
	# keep a clear gap between the shell and the rider's chest.
	var guided:=_swell(t,1.75,1.91,4.0,4.31)
	var flight:=_swell(t,2.13,2.32,2.38,2.85)
	var horizontal:=Vector2(step.x-egg.x,step.z-egg.z)
	var radius:=clampf(horizontal.length(),.46,.63)
	horizontal=horizontal.normalized()*radius
	step.x=lerpf(step.x,egg.x+horizontal.x,guided)
	step.z=lerpf(step.z,egg.z+horizontal.y,guided)
	var rail:=maxf(0,egg.y-.853-step.y)
	step.y+=minf(.30,rail)*guided+.019*flight
	var direction:=Vector3(egg.x-step.x,0,egg.z-step.z)
	var bearing:=atan2(-direction.x,-direction.z)
	var yaw:=lerp_angle(1.54,bearing,smoothstep(1.70,2.18,t))
	yaw=lerp_angle(yaw,.86-.24*back,smoothstep(4.1,4.79,t))
	var lean:=-.15-.31*lift-.65*crouch+.33*smoothstep(4.4,5.15,t)
	_pilot.position=step.lerp(_body.transform*Vector3(0,.76,0),sit)+Vector3(.21,.305,0)*sin(PI*sit)
	_pilot.rotation=Vector3(lean*(1-sit),yaw*(1-sit),.12*sin(PI*sit)+.03*walk)
	_helmet.rotation=Vector3(.28*lift-.12*carry+.19*crouch-.22*glance_down,.1*sin(t*3),-.126*nudge+.14*surprised)
	for i in 2:
		_ceremony_limb(i,t,egg,sit,reach,carry,stride,smoothstep(4.03,4.38,t),dt)
