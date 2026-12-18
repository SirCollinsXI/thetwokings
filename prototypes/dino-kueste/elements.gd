extends Node3D
## Air, water and contact effects. World coordinates are metres, forward = -Z.
## The water and vegetation shaders use the same clock as the ride. No screen
## copies, depth textures, compute shaders or GPU particle emitters are needed.
const Land = preload("res://world.gd")
const VENT := Land.SUMMIT
const MAX_BITS := 128

# The lagoon mesh includes distance bands. The shallow ford and deep channel
# have their own colours. A short specular lobe follows the moving eye.
const WATER := """
shader_type spatial;
render_mode unshaded, cull_disabled;
uniform float tick;
uniform float detail;
varying vec3 surface_pos;
void vertex() {
	vec2 p = (MODEL_MATRIX * vec4(VERTEX,1.0)).xz;
	VERTEX.y += 0.023*sin(dot(p,vec2(.52,.67))+1.68*tick)
	          + 0.012*cos(dot(p,vec2(.73,-.84))-1.22*tick);
	surface_pos = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz;
}
void fragment() {
	vec2 p = surface_pos.xz;
	float s = -p.y;
	float right_bank = p.x-3.8*sin(s*.045)-.48*sin(s*.087);
	float inlet = smoothstep(48.0,58.0,s)*(1.0-smoothstep(74.0,82.0,s));
	float bank = mix(13.45,6.65,inlet);
	float a = sin(dot(p,vec2(1.42,.51)) + tick*1.35);
	float b = sin(dot(p,vec2(-.65,2.24)) + tick*1.92 + a*.67);
	float c = sin(dot(p,vec2(.44,5.08))-tick*1.73+b);
	float wave = .42*a+.37*b+.21*c;
	float wet = (right_bank-bank)+wave*.27;
	float near_ford = inlet*(1.0-smoothstep(6.7,14.0,right_bank));
	vec3 water = mix(COLOR.rgb,vec3(.29,.83,.76),near_ford*.8);
	water = mix(water,vec3(.10,.52,.67),.36*smoothstep(18.0,56.0,abs(p.x)));
	float crest = smoothstep(.67,.89,wave);
	vec3 eye = normalize(CAMERA_POSITION_WORLD-surface_pos);
	vec3 n = normalize(vec3(a*.18+b*.1,1.0,b*.14+c*.17));
	float glint = max(0.0,dot(reflect(-eye,n), normalize(vec3(.58,.68,-.46))));
	float fresnel = 1.0-clamp(eye.y,0.0,1.0);
	water += vec3(.035,.035,.038)*wave;
	water = mix(water,vec3(.78,.93,.95),fresnel*fresnel*.23);
	if (detail>.5) {
		// Moving bands of refracted light over shallow sand.
		float line = abs(cos(p.x*3.1+tick*.82+b*.75)+sin(p.y*4.8+a+tick*.53));
		water += vec3(.14,.14,.08)*(1.0-smoothstep(.03,.16,line))*near_ford;
	}
	if (detail>1.5) {
		// Broken reflection of the sloop's ochre sail in the bay.
		float sail = max(0.0,1.0-abs(p.x-22.0+.48*b)*.39)
		             *max(0.0,1.0-abs(p.y+15.0-.65*a)*.28);
		water = mix(water,vec3(.91,.42,.26),.65*sail*(.65+.35*c));
	}
	float froth = (1.0-smoothstep(.06,.68,abs(wet-.47)))*(.66+.26*b);
	froth *= smoothstep(2.0,5.0,right_bank)*(1.0-smoothstep(119.0,122.0,s)*(1.0-smoothstep(148.0,151.0,s)));
	ALBEDO = mix(water,vec3(.93,1.0,.95),clamp(.24*crest+froth+pow(glint,68.0)*.82,0.0,.94));
	if (!OUTPUT_IS_SRGB) {ALBEDO = pow(ALBEDO,vec3(2.2));}
}
"""

# Only green vertices bend. Trunks, stone bases and the track's painted
# chevrons retain their world positions. UV.y is the rooted blade's flexibility.
const GROVE := """
shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_disabled;
uniform float tick;
uniform float detail;
uniform float sway;
uniform bool grasses;
uniform bool canopy;
uniform float foreground;
uniform vec3 rider;
uniform vec2 facing;
void vertex() {
	vec3 p = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz;
	float bendable = grasses ? UV.y : (canopy ? smoothstep(.016,.11,COLOR.g-max(COLOR.r,COLOR.b)) : 0.0);
	if (bendable>.001) {
		vec2 v = p.xz-rider.xz;
		float along = clamp(dot(v,facing), -1.35,1.55);
		vec2 delta = v-facing*along;
		float d = length(delta);
		float touch = (1.0-smoothstep(.36,1.71,d))*(1.0-smoothstep(1.35,3.54,abs(p.y-rider.y)));
		float wind = .073*sin(tick*2.35+p.z*.96+p.x*.72);
		wind += .046*sin(p.z*1.32+tick*3.55+p.y*.55);
		vec2 deflect = (delta/max(d,.01)+facing*.22)*touch*.55;
		VERTEX.xz += bendable*(deflect+vec2(wind,wind*.47)*sway);
		VERTEX.y -= bendable*touch*.23;
	}
	// Drift cloud shade across the road and through the canopy.
	float bank = sin(dot(p.xz,vec2(.099,.159))-tick*.18);
	bank += .50*sin(dot(p.xz,vec2(.301,-.371))+tick*.29);
	if (detail>.5) { bank += .32*sin(p.x*1.44+p.z*.70+tick*.48); }
	float shade = smoothstep(.25,1.20,bank)*.22;
	COLOR.rgb *= vec3(1.0)-vec3(1.0,.74,.43)*shade;
	if (!OUTPUT_IS_SRGB) {COLOR.rgb = pow(COLOR.rgb,vec3(2.2));}
}
void fragment() {
	// Discard fronds between the camera and Mira, including the side view.
	if (canopy && -VERTEX.z < foreground) { discard; }
	ALBEDO = COLOR.rgb;
	ROUGHNESS = 1.0;
}
"""

# Two soft edged wedges in a sun gap catch the mist. A near-camera fade keeps
# the whole screen from flashing even when the ride crosses a shaft.
const RAYS := """
shader_type spatial;
render_mode cull_disabled, unshaded, depth_draw_never, blend_add;
uniform float tick;
uniform float detail;
void vertex() {
	VERTEX.x += .37*UV.y*sin(tick*.59 + VERTEX.z*.089);
}
void fragment() {
	float inner = 1.0-smoothstep(.0,.5,abs(UV.x-.5));
	float falloff = sin(UV.y*3.14159265);
	float near_fade = smoothstep(2.8,5.8,-VERTEX.z);
	float far_fade = 1.0-smoothstep(24.0,56.0,-VERTEX.z);
	float light = .089 + .013*detail + .013*sin(tick*.73+VERTEX.x*.3);
	ALBEDO = vec3(1.0,.88,.57);
	ALPHA = near_fade*far_fade*inner*falloff*light;
}
"""

var heading := 0.0
var lift := 0.0
var reduced := false
var _grade := 0
var _clock := 0.0
var _residual := 0.0
var _breath := 1.65
var _breeze := .0
var _ash := .0
var _rand := RandomNumberGenerator.new()
var _materials: Array[ShaderMaterial] = []
var _water: ShaderMaterial
var _ground: ShaderMaterial
var _canopy: ShaderMaterial
var _grasses: ShaderMaterial
var _beams: ShaderMaterial
var _rays: Array[MeshInstance3D] = []
var _tufts: Array[MeshInstance3D] = []
var _sparks: MultiMesh
var _fog: MultiMesh
var _rings: MultiMesh

func _material(code: String) -> ShaderMaterial:
	var shader := Shader.new()
	shader.code = code
	var mat := ShaderMaterial.new()
	mat.shader = shader
	_materials.append(mat)
	return mat

func setup(world: Node3D,quality: int) -> void:
	_rand.seed=5739
	_water = _material(WATER)
	_ground = _material(GROVE)
	_canopy = _ground.duplicate() as ShaderMaterial
	_canopy.set_shader_parameter("canopy",true)
	_grasses = _ground.duplicate() as ShaderMaterial
	_grasses.set_shader_parameter("grasses",true)
	_materials.append(_canopy)
	_materials.append(_grasses)
	_beams = _material(RAYS)
	for child in world.get_children():
		if child is MeshInstance3D:
			var title := String(child.name)
			if title == "Lagoon":
				child.material_override = _water
			elif title.begins_with("Canopy ") or title.begins_with("Obstacle tree "):
				child.material_override = _canopy
			elif title.begins_with("Coast "):
				child.material_override = _ground
	_build_glades()
	_build_pool()
	reset()
	set_quality(quality)

func clear_view(depth:float) -> void:
	_canopy.set_shader_parameter("foreground",depth)

func set_quality(level: int) -> void:
	_grade = clampi(level,0,2)
	for mat in _materials:
		mat.set_shader_parameter("detail",float(_grade))
	for i in _tufts.size():
		_tufts[i].visible = i<=_grade
	for i in _rays.size():
		_rays[i].visible = i<=_grade and not reduced

# Stream the tiers as one batch each. One curved shoot is a wide base, a
# folded blade and a narrow tip, all sharing a bend weight up its length.
func _patch(verts: PackedVector3Array,uv: PackedVector2Array,colors: PackedColorArray,mat: ShaderMaterial) -> MeshInstance3D:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = verts
	arrays[Mesh.ARRAY_TEX_UV] = uv
	arrays[Mesh.ARRAY_COLOR] = colors
	var normals := PackedVector3Array()
	normals.resize(verts.size())
	normals.fill(Vector3.UP)
	arrays[Mesh.ARRAY_NORMAL] = normals
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var item := MeshInstance3D.new()
	item.mesh = mesh
	item.material_override = mat
	item.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	item.extra_cull_margin = 1.0
	add_child(item)
	return item

func _build_glades() -> void:
	for layer in 3:
		var v := PackedVector3Array()
		var uv := PackedVector2Array()
		var col := PackedColorArray()
		for j in 128:
			var s := _rand.randf_range(3.0,196.0)
			if s>119.0 and s<151.0: continue
			var side := 1 if j%2==0 else -1
			var x := Land.center(s)+side*_rand.randf_range(3.57,5.7)
			var h := Land.surface(s,x)
			if h<=.17: continue
			var root := Vector3(x,h-.065,-s)
			for k in 6:
				var tall := _rand.randf_range(.18,.57)
				var tint := Color("58a948").lerp(Color("acc745"),_rand.randf())
				var dir := Vector3.RIGHT.rotated(Vector3.UP,float(k)*1.0472+root.z)
				var edge := dir.cross(Vector3.UP)*tall*.14
				var heel := root+dir*.045
				var mid := heel+(dir*.20+Vector3.UP*.56)*tall
				var tip := heel+(dir*.77+Vector3.UP*.84)*tall
				v.append_array(PackedVector3Array([heel,mid-edge,mid+edge,mid+edge,mid-edge,tip]))
				uv.append_array(PackedVector2Array([Vector2.ZERO,Vector2(0,.41),Vector2(1,.41),Vector2(1,.41),Vector2(0,.41),Vector2.ONE]))
				col.append_array(PackedColorArray([tint.darkened(.40),tint,tint,tint,tint,tint.lightened(.19)]))
		_tufts.append(_patch(v,uv,col,_grasses))
		v.clear(); uv.clear(); col.clear()
		for s in [23,38,53,71,99,113,154,168,181]:
			var offset := float(s)+layer*2.3
			var p := Vector3(Land.center(offset)+_rand.randf_range(-4.4,1.0),Land.ground(offset,0)-.5,-offset)
			var q := p+Vector3(4.5,10.5,2.75)
			var side := Vector3.RIGHT.rotated(Vector3.UP,layer*1.1-.4)
			var w := side*_rand.randf_range(.62,2.0)
			v.append_array(PackedVector3Array([p-w,p+w,q+w*.37,p-w,q+w*.37,q-w*.37]))
			uv.append_array(PackedVector2Array([Vector2.ZERO,Vector2.RIGHT,Vector2.ONE,Vector2.ZERO,Vector2.ONE,Vector2.DOWN]))
			for k in 6: col.append(Color.WHITE)
		_rays.append(_patch(v,uv,col,_beams))

# Bounded CPU particle pool with three draws regardless of impact count.
enum Kind { SPRAY, SAND, LEAF, BREATH, SWEAT, ASH, CINDER, RIPPLE }
class Grain:
	var pos := Vector3.ZERO
	var vel := Vector3.ZERO
	var radius := .0
	var age := .0
	var span := .0
	var kind := Kind.SPRAY
	var colour := Color.WHITE
	var spin := .0
var _pool: Array[Grain] = []
var _active := 0

func _instances(shape: Mesh,transparent: bool) -> MultiMesh:
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	if transparent: mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = shape
	mm.instance_count = MAX_BITS
	mm.visible_instance_count = 0
	var n := MultiMeshInstance3D.new()
	n.multimesh = mm
	n.material_override = mat
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(n)
	return mm

func _build_pool() -> void:
	for i in MAX_BITS: _pool.append(Grain.new())
	var fragment := PrismMesh.new()
	fragment.size = Vector3(1,1.3,1)
	var puff := SphereMesh.new()
	puff.radius = .5
	puff.height = 1.0
	puff.radial_segments = 6
	puff.rings = 2
	var wave := TorusMesh.new()
	wave.inner_radius = .94
	wave.outer_radius = 1.0
	wave.rings = 21
	wave.ring_segments = 3
	_sparks = _instances(fragment,false)
	_fog = _instances(puff,true)
	_rings = _instances(wave,true)

func reset() -> void:
	_active = 0
	_clock = 0
	_breeze = 0
	_residual = 0
	_ash = 0
	_breath = 1.65
	_rand.seed=128
	if _sparks != null:
		_sparks.visible_instance_count = 0
		_fog.visible_instance_count = 0
		_rings.visible_instance_count = 0

func _emit(kind:Kind,pos:Vector3,velocity:Vector3,tint:Color,diameter:float,span:float) -> void:
	if _active >= (44+42*_grade): return
	var bit := _pool[_active]
	_active += 1
	bit.age = 0
	bit.kind = kind
	bit.pos = pos
	bit.vel = velocity
	bit.colour = tint
	bit.radius = diameter
	bit.span = span
	bit.spin = _rand.randf()*TAU

func _spread(r:float) -> Vector3:
	return Vector3.RIGHT.rotated(Vector3.UP,_rand.randf()*TAU)*r*_rand.randf_range(.27,1.0)

func contact(at:Vector3,mud:float,speed:float) -> void:
	if reduced or speed<.6 or _pool.is_empty(): return
	var s := -at.z
	var power := clampf(speed/7.2,.25,1.3)
	var back := Vector3(-sin(heading),0,cos(heading))
	var water := at.y<.14 and absf(s-66)<13.0
	var jet := back*power
	if water:
		at.y = .071
		_emit(Kind.RIPPLE,at,Vector3.ZERO,Color("d9fff2"),.55+.45*power,1.04)
		for j in 6+_grade*3:
			var v := _spread(2.33*power)+jet+Vector3.UP*_rand.randf_range(1.0,2.4+power)
			_emit(Kind.SPRAY,at+_spread(.16),v,Color("71ebfa").lerp(Color.WHITE,_rand.randf()),_rand.randf_range(.065,.14),.68)
		return
	if mud>.12:
		for j in 4+_grade*2:
			var v := _spread(1.9*power)+jet+Vector3.UP*_rand.randf_range(.75,2.3+power)
			_emit(Kind.SPRAY,at+_spread(.13),v,Color("713a2a").lightened(_rand.randf_range(.0,.21)),_rand.randf_range(.069,.17),.61)
		return
	if s>122 and s<148: return
	if absf(at.x-Land.center(s))>3.32:
		var spring := _spread(.91)+jet+Vector3.UP*_rand.randf_range(1.4,2.8)
		_emit(Kind.LEAF,at+Vector3.UP*.1,spring,Color("98bf3d"),.17,.73)
	for j in 1+_grade:
		var v := _spread(.83)+jet+Vector3.UP*_rand.randf_range(.28,.65)
		_emit(Kind.SAND,at+_spread(.10)+Vector3.UP*.06,v,Color(.99,.81,.56,.45),.23+.40*power,.48)
	if speed > 5.5:
		for j in 2:
			_emit(Kind.SPRAY,at,_spread(1.3)+jet+Vector3.UP*_rand.randf_range(.4,1.4),Color("ffdc86"),.064,.29)

func _weather(dt:float,rider:Vector3,forward:Vector3,speed:float,energy:float,eruption:float) -> void:
	var tired := clampf(1.0-energy,0.0,1.0)
	var effort := maxf(tired,clampf(speed/8.0,0.0,1.0))
	_breath -= dt
	if _breath<=0.0:
		_breath = 2.67-1.6*effort
		var lateral := forward.cross(Vector3.UP)
		for sign_value: int in [-1,1]:
			var across := lateral*sign_value
			var nose := rider+Vector3.UP*1.17+forward*1.96+across*.25
			_emit(Kind.BREATH,nose,forward*.48+across*.61+Vector3.UP*.37,Color(.91,1,.97,.18+.07*effort),.45+.32*effort,.62)
			if speed>6.0 or tired>.54:
				for i in _grade+1:
					var v := -forward*(.65+i*.23)+across*1.22+Vector3.UP*.56
					_emit(Kind.SWEAT,nose-forward*.61+Vector3.UP*(.33+.14*i)+across*.23,v,Color("a7f6ff"),.073,.32)
	_breeze -= dt
	if _breeze<=0.0:
		_breeze = _rand.randf_range(.57,1.34)/(1+_grade)
		var s := -rider.z
		if (s>25 and s<78) or (s>159 and s<182):
			var start := rider+forward*_rand.randf_range(5.5,15.0)+Vector3(-3.8,_rand.randf_range(2.8,5.6),.0)
			_emit(Kind.LEAF,start,Vector3(1.87,-1.23,.54),Color("7ca446").lerp(Color("ffd768"),_rand.randf()),.22,3.8)
	_ash -= dt
	# Save room for the next pair of footfalls, even in heavy ash.
	if eruption>.03 and _ash<=0.0 and _active<30+34*_grade:
		_ash = .49/(.49+eruption*1.6+_grade*.5)
		var red := Color("fb5423").lerp(Color("ffcb36"),_rand.randf())
		if absf(-rider.z-68)<90:
			_emit(Kind.CINDER,VENT+_spread(1.6),_spread(4.5)+Vector3.UP*(4.4+eruption*7),red,_rand.randf_range(.26,.65),2.6)
		for j in _grade+1:
			var start := rider+Vector3.UP*_rand.randf_range(5,9)+forward*_rand.randf_range(5.0,22.0)+_spread(7.5)
			var tint := red if _rand.randf()<.27 else Color("715e61")
			_emit(Kind.ASH,start,Vector3(1.62,-1.85,.61),tint,_rand.randf_range(.032,.096),3.7)

func _animate(dt:float) -> void:
	var bright := 0
	var vapor := 0
	var rings := 0
	var i := 0
	while i<_active:
		var bit := _pool[i]
		bit.age += dt
		if bit.age>=bit.span:
			_active -= 1
			_pool[i] = _pool[_active]
			_pool[_active] = bit
			continue
		i += 1
		var k := bit.age/bit.span
		var t := bit.spin+bit.age*7.9
		var pose := Basis.IDENTITY
		var d := bit.radius*(1.0-k*k)
		var c := bit.colour
		var batch := _sparks
		var idx := bright
		match bit.kind:
			Kind.SPRAY, Kind.SWEAT, Kind.CINDER:
				bit.vel.y -= 9.81*dt
				pose = Basis(Vector3.UP,t).scaled(Vector3(.78,1.21,.75)*d)
				bright += 1
			Kind.ASH, Kind.LEAF:
				bit.vel.x += dt*1.9*sin(t)
				bit.vel.y += dt*(2.15*cos(t)-1.48 if bit.span<1 else .27*cos(t))
				pose = Basis(Vector3.UP,t*.61).rotated(Vector3.RIGHT,t*.76)*Basis.from_scale(Vector3(.55,.21,1.19)*d)
				bright += 1
			Kind.SAND, Kind.BREATH:
				d = bit.radius*(.45+.86*k)
				pose = pose.scaled(Vector3(1.0,.73,1.12)*d)
				bit.vel *= exp(-dt*1.25)
				c.a *= (1-k)*(1-k)
				batch = _fog
				idx = vapor
				vapor += 1
			Kind.RIPPLE:
				d = bit.radius*(.18+.82*k)
				pose = pose.scaled(Vector3(d,.03,d))
				c.a *= .78*(1-k)
				batch = _rings
				idx = rings
				rings += 1
		bit.pos += bit.vel*dt
		batch.set_instance_transform(idx,Transform3D(pose,bit.pos))
		batch.set_instance_color(idx,c)
	_sparks.visible_instance_count = bright
	_fog.visible_instance_count = vapor
	_rings.visible_instance_count = rings

func update(dt:float,s:float,x:float,speed:float,mud:float,energy:float,volcano:float) -> void:
	if dt<=0 or _materials.is_empty(): return
	_residual += dt
	var interval := .032 if _grade==0 else .015
	if _residual<interval: return
	var step := minf(_residual,.10)
	_residual = 0.0
	_clock += step*(.12 if reduced else 1.0)
	var rider := Vector3(x,Land.surface(s,x)+lift,-s)
	var direction := Vector3(sin(heading),0,-cos(heading))
	for mat in _materials:
		mat.set_shader_parameter("tick",_clock)
	for mat in [_grasses,_canopy]:
		mat.set_shader_parameter("rider",rider)
		mat.set_shader_parameter("facing",Vector2(direction.x,direction.z))
		mat.set_shader_parameter("sway",.14 if reduced else 1.0)
	if not reduced:
		var effort := clampf(energy-.17*mud,0,1)
		_weather(step,rider,direction,speed,effort,clampf(volcano,0.0,1.0))
	_animate(step)
