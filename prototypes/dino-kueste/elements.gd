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
uniform float squall;
uniform vec3 bow;
uniform vec2 facing;
uniform float sludge;
uniform vec4 drops[6];
varying vec3 surface_pos;
varying vec3 wake;

// Superpose damped capillary fronts on the inlet mesh. Each independently
// weighted foot launches a ring that travels with the tidal current.
void vertex() {
	vec2 p = (MODEL_MATRIX * vec4(VERTEX,1.0)).xz;
	float swell = .023*sin(dot(p,vec2(.52,.67))+1.68*tick)
	            + .012*cos(dot(p,vec2(.73,-.84))-1.22*tick);
	wake=vec3(0.0);
	if(p.y < -47.0 && p.y > -85.0 && p.x > -.5 && p.x < 16.0) {
		float ring_lift = .0;
		float foam = .0;
		float plume = .0;
		for(int i=0;i<6;i++) {
			vec4 q=drops[i];
			if(q.w<=0.0) {continue;}
			vec2 rel=p-q.xy-vec2(.27,.44)*q.z;
			float d=length(rel);
			float front=d-(.15+1.66*q.z);
			float power=q.w*(1.0-smoothstep(.04,1.73,q.z));
			float rim=1.0-smoothstep(.0,.44,abs(front));
			ring_lift += sin(front*7.85)*rim*power;
			foam += rim*rim*power;
			plume += power*(1.0-smoothstep(.06,.68+q.z*.6,d));
		}
		vec2 delta = p-bow.xy;
		float along=dot(delta,facing);
		float side=abs(dot(delta,vec2(-facing.y,facing.x)));
		float wedge = max(0.0,.48-(along-1.11)*.4);
		float crest = 1.0-smoothstep(.0,.41,abs(side-wedge));
		float tail = smoothstep(-4.4,.7,along)*(1.0-smoothstep(1.0,1.64,along));
		float wash = tail*crest*bow.z;
		ring_lift += 1.45*wash;
		wake = vec3(clamp(ring_lift,-1.0,1.8),foam*.63+wash,plume*sludge);
		// Taper along both long boundaries where the dense inlet joins the sea.
		float s=-p.y;
		float bank=p.x-3.8*sin(s*.045)-.48*sin(s*.087);
		float seam=smoothstep(50.,53.,s)*(1.0-smoothstep(77.,80.,s));
		seam*=1.0-smoothstep(10.3,11.8,bank);
		swell=seam*(swell+.096*wake.x);
	}
	VERTEX.y += swell*(1.0+.55*squall);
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
	float wave = .42*a+.37*b+.21*c+.27*wake.x;
	float wet = (right_bank-bank)+wave*.27;
	float near_ford = inlet*(1.0-smoothstep(6.7,14.0,right_bank));
	vec3 water = mix(COLOR.rgb,vec3(.29,.83,.76),near_ford*.8);
	water = mix(water,vec3(.10,.52,.67),.36*smoothstep(18.0,56.0,abs(p.x)));
	water = mix(water,vec3(.11,.40,.48),squall*.26);
	float silt = clamp(wake.z*(.68+.21*c+.12*b),.0,.72);
	water = mix(water,vec3(.61,.43,.28),silt);
	float crest = smoothstep(.67-.17*squall,.89,wave);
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
	froth += wake.y*(.69+.19*b+.09*c);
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
uniform float squall;
uniform sampler2D trampled : repeat_disable, filter_linear;
uniform sampler2D palms : repeat_disable, filter_linear_mipmap;
uniform sampler2D grain_map : repeat_enable, filter_linear_mipmap;
varying vec2 world_uv;
uniform vec3 rider;
uniform vec2 facing;
void vertex() {
	vec3 p = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz;
	world_uv = p.xz;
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
		if (grasses) {
			// Flatten only the blade above the struck patch. The heel stays fixed.
			float pressed=textureLod(trampled,vec2((p.x+12.0)/24.0,-p.z/210.0),0.0).r;
			VERTEX.y -= bendable*pressed*.31;
			VERTEX.xz += vec2(.15,-.14)*bendable*pressed;
			COLOR.rgb*=1.0-.12*pressed;
			wind*=1.0-pressed;
		}
		float gust=-squall*(.21+.07*sin(p.z*.71-tick*4.6));
		VERTEX.xz += bendable*(deflect+vec2(wind+gust,wind*.47+gust*.35)*sway);
		VERTEX.y -= bendable*touch*.23;
	}
	// Drift cloud shade across the road and through the canopy.
	float bank = sin(dot(p.xz,vec2(.099,.159))-tick*.18);
	bank += .50*sin(dot(p.xz,vec2(.301,-.371))+tick*.29);
	if (detail>.5) { bank += .32*sin(p.x*1.44+p.z*.70+tick*.48); }
	float shade = smoothstep(.25,1.20,bank)*(.19+.15*squall);
	COLOR.rgb *= vec3(1.0)-vec3(1.0,.74,.43)*shade;
	if (!OUTPUT_IS_SRGB) {COLOR.rgb = pow(COLOR.rgb,vec3(2.2));}
}
void fragment() {
	// Discard fronds between the camera and Mira, including the side view.
	if (canopy && -VERTEX.z < foreground) { discard; }
	vec3 tint=COLOR.rgb;
	float gloss=.0;
	if (!canopy && !grasses && -VERTEX.z<48.0) {
		vec2 p=world_uv;
		float s=-p.y;
		// Track-aligned gravel, limestone, slick clay and an optional ice shelf.
		float side=p.x-3.8*sin(s*.045)-.48*sin(s*.087);
		float track=1.0-smoothstep(3.9,5.2,abs(side));
		float distant=1.0-smoothstep(18.0,46.0,-VERTEX.z);
		vec3 bed=texture(grain_map,p*vec2(.39,.24)).rgb;
		float sand=.036*sin(dot(p,vec2(4.0,15.2))+sin(p.y*3.1)+p.x*.22);
		tint*=1.0+((bed.x-.50)*.135+sand)*distant;
		if (s>=37.0 && s<51.0) {
			tint*=1.0+(.32*(bed.y-.42)+.18*(bed.x-.51))*track*distant;
		} else if (s>=69.0 && s<84.0 && side<=6.6) {
			tint*=1.0-.25*bed.z*track*distant;
			gloss=.26*track;
		} else if (s>=85.0 && s<103.0 && side<1.8) {
			gloss=track*smoothstep(.14,.79,bed.y);
			tint*=1.0+.08*gloss;
		} else if (s>=157.0 && s<174.0 && side< -1.8) {
			tint=mix(tint,vec3(.86,.95,1.0),bed.z*.54*track*distant);
			gloss=.72*track;
		}
		tint*=1.0-.085*squall*track;
		if (detail<.5) {
			vec2 drift=vec2(.14*sin(2.4*tick+p.x),.097*cos(2.7*tick+p.y));
			vec2 uv=(vec2(p.x,-p.y)+drift+vec2(12.,0.))/vec2(24.,210.);
			tint*=1.0-texture(palms,uv).r*vec3(.28,.225,.129);
		}
		if(gloss>.01) {
			float view_fade=pow(1.0-clamp(abs(dot(NORMAL,VIEW)),0.0,1.0),2.0);
			tint=mix(tint,vec3(.73,.86,.93),gloss*view_fade*.45);
		}
	}
	ALBEDO=tint;
	ROUGHNESS=1.0-.64*gloss;
}
"""

# Two soft edged wedges in a sun gap catch the mist. A near-camera fade keeps
# the whole screen from flashing even when the ride crosses a shaft.
const RAYS := """
shader_type spatial;
render_mode cull_disabled, unshaded, depth_draw_never, blend_add;
uniform float tick;
uniform float detail;
uniform float squall;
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
	float streak = .71+.29*sin(UV.x*23.4+.4*tick);
	ALPHA = near_fade*far_fade*inner*falloff*light*streak*(1.0-squall*.84);
}
"""

# One draw per visible weather layer. Droplets move in a local cylinder
# around the rider, never relative to camera orientation. The front arrives
# from the sea and its lower scalloped edge catches the warmer light.
const RAIN := """
shader_type spatial;
render_mode cull_disabled, unshaded, blend_mix, depth_draw_never;
uniform float tick;
uniform float detail;
uniform float squall;
void vertex() {
	float t=fract(UV.x+tick*(1.61+.28*COLOR.r));
	VERTEX.y+=8.7*(1.0-t)-.67;
	VERTEX.x-=(2.0+1.38*squall)*t;
	VERTEX.z+=.77*t;
}
void fragment() {
	float edge=smoothstep(.9,2.4,-VERTEX.z)*(1.0-smoothstep(11.,17.,-VERTEX.z));
	ALBEDO=vec3(.68,.89,1.0);
	ALPHA=edge*squall*(.18+.16*UV.y);
}
"""
const CLOUD := """
shader_type spatial;
render_mode unshaded, cull_disabled;
uniform float tick;
uniform float detail;
uniform float squall;
void vertex() {
	VERTEX.y+=.49*sin(tick*.37+VERTEX.x*.14+VERTEX.z*.13);
	VERTEX.z+=.71*sin(tick*.28+VERTEX.x*.15);
}
void fragment() {
	ALBEDO=COLOR.rgb*mix(vec3(1.),vec3(.61,.73,.85),squall);
	if (!OUTPUT_IS_SRGB) {ALBEDO=pow(ALBEDO,vec3(2.2));}
}
"""

var storm := 0.0
var shake := 0.0
var dirt := 0.0
var shade := 0.0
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
var _drizzle: ShaderMaterial
var _front: MeshInstance3D
var _rain: Array[MeshInstance3D] = []
var _shadow_map: Image
var _trample_map: Image
var _trample_tex: ImageTexture
var _flattened := false
var _drops := PackedVector4Array()
var _next_drop := 0
var _plume := .0
var _squall := .0
var _last_shake := .0
var _haze := .0
var _rain_tick := .0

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
	_surface_maps(world.palm_crowns)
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
				_inlet(child)
				child.material_override = _water
			elif title.begins_with("Canopy ") or title.begins_with("Obstacle tree "):
				child.material_override = _canopy
			elif title.begins_with("Coast ") or title.begins_with("Wet road "):
				child.material_override = _ground
	_build_glades()
	_build_squall()
	_build_pool()
	reset()
	set_quality(quality)

func clear_view(depth:float) -> void:
	_canopy.set_shader_parameter("foreground",depth)

func set_quality(level: int) -> void:
	_grade = clampi(level,0,2)
	for mat in _materials:
		mat.set_shader_parameter("detail",float(_grade))
	for i in _rain.size(): _rain[i].visible=i<=_grade and not reduced and _squall>.025
	for i in _tufts.size():
		_tufts[i].visible = i<=_grade
	for i in _rays.size():
		_rays[i].visible = i<=_grade and not reduced

# Split only the five shallow-water panels under the playable ford. The
# distant ocean stays coarse. Indexed geometry keeps the wake in one draw.
func _inlet(ocean:MeshInstance3D) -> void:
	var data:=ocean.mesh.surface_get_arrays(0)
	var src:PackedVector3Array=data[Mesh.ARRAY_VERTEX]
	var tones:PackedColorArray=data[Mesh.ARRAY_COLOR]
	var v:=PackedVector3Array()
	var colors:=PackedColorArray()
	var faces:=PackedInt32Array()
	for i in range(0,src.size(),6):
		var a:=src[i]
		var b:=src[i+1]
		var c:=src[i+2]
		var d:=src[i+5]
		var base:=v.size()
		if a.z> -50 or a.z< -74 or absf(b.x-a.x-27.0)>.01:
			for k in 6:
				v.append(src[i+k])
				colors.append(tones[i+k])
				faces.append(base+k)
			continue
		for row in 25:
			var u:=float(row)/24
			var from:=a.lerp(d,u)
			var to:=b.lerp(c,u)
			for column in 34:
				var portion:=.0 if column==0 else .69+.31*(column-1)/32.
				v.append(from.lerp(to,portion))
				colors.append(tones[i])
				if column>=33 or row>=24: continue
				var j:=base+row*34+column
				faces.append_array(PackedInt32Array([j,j+1,j+35,j,j+35,j+34]))
	var normals:=PackedVector3Array()
	normals.resize(v.size())
	normals.fill(Vector3.UP)
	data.fill(null)
	data[Mesh.ARRAY_NORMAL]=normals
	data[Mesh.ARRAY_VERTEX]=v
	data[Mesh.ARRAY_INDEX]=faces
	data[Mesh.ARRAY_COLOR]=colors
	var patch:=ArrayMesh.new()
	patch.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
	ocean.mesh=patch

func _surface_maps(crowns:PackedVector3Array) -> void:
	# Local-space texel density 8/m for palm silhouettes, 4/m for hoofprints.
	_shadow_map=Image.create(192,1680,false,Image.FORMAT_R8)
	_shadow_map.fill(Color.BLACK)
	var stamp:=Image.create(72,72,false,Image.FORMAT_R8)
	for y in 72:
		for x in 72:
			var p:=Vector2(x-36,y-36)/36.
			var r:=p.length()
			var w:=p.angle()*9.+.5*sin(7.*r)
			var plume:=smoothstep(-.4,.4,cos(w)+.2*cos(62.*r))
			var tip:=1.-smoothstep(.72+.13*cos(w*.46),.98,r)
			var darkness:=maxf(1.-smoothstep(.09,.27,r),plume*tip)
			stamp.set_pixel(x,y,Color(darkness,0,0))
	for top in crowns:
		var s:float=-top.z
		if s<.0 or s>197.: continue
		var h:=top.y-Land.ground(s,top.x)
		# Right-hand crowns project into the trail. On the windward side
		# the lower canopy casts broken shadows along the left shoulder.
		var dir:= -1. if top.x>Land.center(s) else .56
		var corner:=Vector2i(roundi((top.x+12.+dir*h)*8)-36,roundi((s+h*.55)*8)-36)
		_shadow_map.blit_rect(stamp,Rect2i(0,0,72,72),corner)
	_shadow_map.generate_mipmaps()
	_ground.set_shader_parameter("palms",ImageTexture.create_from_image(_shadow_map))
	_trample_map=Image.create(96,840,false,Image.FORMAT_R8)
	_trample_map.fill(Color.BLACK)
	_trample_tex=ImageTexture.create_from_image(_trample_map)
	_ground.set_shader_parameter("trampled",_trample_tex)
	# Tileable material atlas. The three channels carry fine grains,
	# angular facets and pale mineral seams, respectively.
	var pattern:=Image.create(96,96,false,Image.FORMAT_RGB8)
	var gen:=RandomNumberGenerator.new()
	gen.seed=307419
	for y in 96:
		for x in 96:
			var px:=x*TAU/96
			var py:=y*TAU/96
			var ridge:=sin(2*px+sin(5.*py))+cos(3.*py+sin(3.*px))
			var rough:=fposmod(x/5.+sin(y/4.),1.)*fposmod(y/4.+sin(x*.5),1.)
			var stones:=clampf(rough*.62+ridge*.16+.32,0,1)
			var streak:=1.-smoothstep(.025,.17,absf(ridge))
			pattern.set_pixel(x,y,Color(gen.randf(),stones,streak))
	pattern.generate_mipmaps()
	_ground.set_shader_parameter("grain_map",ImageTexture.create_from_image(pattern))

func _press(at:Vector3) -> void:
	var x:=floori(4.*(at.x+12.))
	var y:=floori(-4.*at.z)
	if x<3 or x>92 or y<3 or y>836: return
	if _trample_map.get_pixel(x,y).r>.96: return
	for i in range(-2,3):
		for j in range(-2,3):
			var power:=1.-smoothstep(1.,7.,i*i+j*j)
			if power>_trample_map.get_pixel(x+i,y+j).r:
				_trample_map.set_pixel(x+i,y+j,Color(power,0,0))
	_flattened=true

func _build_squall() -> void:
	var gen:=RandomNumberGenerator.new()
	gen.seed=724918
	_drizzle=_material(RAIN)
	var v:=PackedVector3Array()
	var col:=PackedColorArray()
	var uv:=PackedVector2Array()
	for layer in 3:
		v.clear(); col.clear(); uv.clear()
		for i in 156:
			var anchor:=Vector3(gen.randf_range(-6.,9.),0,gen.randf_range(-11.,11.))
			var tail:=Vector3(.048,.15,.014)*gen.randf_range(.8,2.1)
			var across:=Vector3(.011,0,.009)
			var phase:=gen.randf()
			var tint:=Color(gen.randf(),0,0)
			v.append_array(PackedVector3Array([anchor+tail,anchor-across,anchor+across]))
			for k in 3:
				uv.append(Vector2(phase,1. if k else 0.))
				col.append(tint)
		var streaks:=_patch(v,uv,col,_drizzle)
		streaks.extra_cull_margin=10.
		streaks.visible=false
		_rain.append(streaks)
	v.clear(); col.clear(); uv.clear()
	# Three rows of faceted cloud lobes with coloured undersides.
	var top:=Color("d4e5e9")
	var under:=Color("71879c")
	for i in 28:
		var core:=Vector3(gen.randf_range(-32.,35.),gen.randf_range(14.,21.),gen.randf_range(-18.,21.))
		var radius:=gen.randf_range(5.1,10.2)
		for j in 8:
			var a:=j*TAU/8
			var b:float=a+TAU/8
			var r:=core+Vector3(cos(a),0,sin(a))*radius
			var t:=core+Vector3(cos(b),0,sin(b))*radius
			var low:=core+Vector3.DOWN*radius*.46
			var high:=core+Vector3.UP*radius*.69
			v.append_array(PackedVector3Array([low,r,t,r,high,t]))
			var rim:=top.darkened(.11+.035*cos(a+.3*i))
			col.append_array(PackedColorArray([under,rim,rim,rim,top,rim]))
	uv.resize(v.size())
	_front=_patch(v,uv,col,_material(CLOUD))
	_front.extra_cull_margin=1.6

func _tide(dt:float,rider:Vector3,forward:Vector3,speed:float) -> void:
	var s:float=-rider.z
	_squall=clampf(storm,.0,1.)
	if _flattened:
		_trample_tex.update(_trample_map)
		_flattened=false
	var map_x:=clampi(floori((rider.x+12.+.14*sin(2.4*_clock+rider.x))*8),0,191)
	var map_y:=clampi(floori((s+.097*cos(2.7*_clock+rider.z))*8),0,1679)
	var darkness:=_shadow_map.get_pixel(map_x,map_y).r if _grade==0 else .0
	shade=lerpf(shade,darkness,1.-exp(-dt*7.))
	var wet:=rider.y<.14 and absf(s-66)<13.0
	if wet:
		_plume=maxf(_plume,.16+.84*dirt)
	_plume=maxf(.0,_plume-dt*.42)
	var intensity:=clampf(speed*.21,.0,1.28) if wet and not reduced else .0
	var dirty:=false
	for i in 6:
		if _drops[i].w<=0: continue
		_drops[i].z+=dt
		if _drops[i].z>=1.75: _drops[i]=Vector4.ZERO
		dirty=true
	if dirty: _water.set_shader_parameter("drops",_drops)
	_water.set_shader_parameter("bow",Vector3(rider.x,rider.z,intensity))
	_water.set_shader_parameter("facing",Vector2(forward.x,forward.z))
	_water.set_shader_parameter("sludge",_plume)
	for i in _rain.size():
		var layer:=_rain[i]
		layer.visible=not reduced and i<=_grade and _squall>.025
		if layer.visible: layer.position=rider+forward*3.1
	_front.visible=s>2. and s<189.
	_front.position=Vector3(62.-70.*smoothstep(6.,112.,s)+2.*cos(_clock*.14),20.*(1.-smoothstep(2.,39.,s)),-122.+1.8*sin(_clock*.09))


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
	_drops.resize(6)
	_drops.fill(Vector4.ZERO)
	_next_drop = 0
	_last_shake = .0
	_haze = 0
	_plume = 0
	_squall = 0
	_rain_tick = 0
	shade = 0
	if _trample_map!=null:
		_trample_map.fill(Color.BLACK)
		_trample_tex.update(_trample_map)
		_flattened=false
		_water.set_shader_parameter("drops",_drops)
		_water.set_shader_parameter("bow",Vector3.ZERO)
		_water.set_shader_parameter("sludge",0.0)
		_front.visible=false
		for layer in _rain: layer.visible=false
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

func contact(at:Vector3,mud:float,speed:float,weight:float=1.) -> void:
	if speed<.6 or _pool.is_empty(): return
	if absf(at.x-Land.center(-at.z))>3.1: _press(at)
	if reduced: return
	var s := -at.z
	var power := clampf(speed/7.2,.25,1.3)*lerpf(.62,1.,clampf(weight,0,1.))
	var back := Vector3(-sin(heading),0,cos(heading))
	var water := at.y<.14 and absf(s-66)<13.0
	var jet := back*power
	if water:
		_drops[_next_drop]=Vector4(at.x,at.z,0,power)
		_next_drop=(_next_drop+1)%6
		_plume=maxf(_plume,.16+.84*dirt)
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
	var ground:=Land.material_at(s,at.x)
	if ground=="gravel" or ground=="rock" or ground=="ice":
		var tint:=Color("e1e3d2") if ground=="rock" else Color("aba08b")
		if ground=="ice": tint=Color("bef7ff")
		for i in (4 if ground=="gravel" else 2)+_grade:
			var v:=_spread(1.45*power)+jet+Vector3.UP*_rand.randf_range(.47,1.16+power)
			_emit(Kind.SPRAY,at+_spread(.09),v,tint.darkened(_rand.randf_range(.0,.44)),_rand.randf_range(.035,.087),.31)
		return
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
	if shake>.20 and _last_shake<=.20:
		for i in 9+_grade*4:
			var spray:=_spread(2.18)+Vector3.UP*_rand.randf_range(.8,2.24)
			var near:=rider+Vector3.UP*1.35+forward*_rand.randf_range(-.72,1.1)
			_emit(Kind.SPRAY,near+_spread(.48),spray,Color("d8f8ff"),.098,.74)
	_last_shake=shake
	_haze-=dt
	if eruption>.47 and _haze<=0:
		_haze=.91
		var point:=rider+Vector3(-3.5,1.26,0)+forward*_rand.randf_range(9.,17.)
		_emit(Kind.BREATH,point,Vector3(1.44,.37,.11),Color(.70,.56,.45,.12),2.57,2.25)
	_rain_tick-=dt
	if storm>.5 and _rain_tick<=0:
		_rain_tick=.14/(1+_grade*.7)
		var spot:=rider+forward*_rand.randf_range(1.2,6.)+_spread(3.12)
		spot.y=maxf(.0,Land.surface(-spot.z,spot.x))+.053
		_emit(Kind.RIPPLE,spot,Vector3.ZERO,Color(.87,.98,1.,.51),.21,.38)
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
	_tide(step,rider,direction,speed)
	for mat in _materials:
		mat.set_shader_parameter("tick",_clock)
		mat.set_shader_parameter("squall",_squall)
	for mat in [_grasses,_canopy]:
		mat.set_shader_parameter("rider",rider)
		mat.set_shader_parameter("facing",Vector2(direction.x,direction.z))
		mat.set_shader_parameter("sway",.14 if reduced else 1.0)
	if not reduced:
		var effort := clampf(energy-.17*mud,0,1)
		_weather(step,rider,direction,speed,effort,clampf(volcano,0.0,1.0))
	_animate(step)
