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
uniform float breeze;
uniform float flash;
uniform vec3 bow;
uniform vec2 facing;
uniform float sludge;
uniform float night;
uniform vec4 drops[6];
varying vec3 surface_pos;
varying vec3 wake;

// Superpose damped capillary fronts on the inlet mesh. Each independently
// weighted foot launches a ring that travels with the tidal current.
void vertex() {
	vec2 p = (MODEL_MATRIX * vec4(VERTEX,1.0)).xz;
	float swell = (.023+.024*abs(breeze))*sin(dot(p,vec2(.52,.67))+1.68*tick)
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
	float a = sin(dot(p,vec2(1.42,.51)) + tick*1.35 + breeze*.52);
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
	water += vec3(.035,.035,.038)*wave+vec3(.09,.12,.17)*flash;
	water = mix(water,vec3(.78,.93,.95),fresnel*fresnel*.23);
	// Linked shifting caustics on the submerged shelf and around the falls.
	float light_zone=max(near_ford,1.0-smoothstep(12.0,23.0,abs(right_bank)));
	if (light_zone>.01 && -VERTEX.z<47.0) {
		float ridge=abs(sin(a+.76*c+p.x*2.7)+sin(p.y*3.1+.73*b+tick));
		float shine=(1.0-smoothstep(.012,.139,ridge))*light_zone;
		water+=vec3(.135,.138,.093)*shine*(1.0-.67*squall);
	}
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
	// Agitation excites a luminous film. Both each foot's damped ripple and
	// the weighted bow crest contribute. Restrict sparkling cells to near water.
	float light_froth=clamp(.24*crest+froth+pow(glint,68.0)*.82,0.0,.94);
	ALBEDO = mix(water,vec3(.93,1.0,.95),light_froth);
	if(night>.01) {
		float response=clamp(.54*light_froth+wake.y+.19*abs(wake.x),.0,1.0);
		float points=.0;
		if(-VERTEX.z<32.0) {
			vec2 cells=fract(p*vec2(4.3,5.1)+vec2(.21*b,.25*c))-.5;
			points=(1.0-smoothstep(.001,.036,dot(cells,cells)))*
				smoothstep(.2,.8,sin(a*4.7+c*5.2+tick*2.7))*(1.0-smoothstep(14.,32.,-VERTEX.z));
		}
		vec3 blue=water*vec3(.12,.20,.39)+vec3(.015,.002,.058);
		blue+=vec3(.03,.92,.95)*response+vec3(.38,1.,.92)*points*(.23+response);
		ALBEDO=mix(ALBEDO,blue,night);
	}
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
uniform vec3 dye = vec3(1.);
uniform vec4 family[4];
uniform bool grasses;
uniform bool canopy;
uniform float foreground;
uniform float squall;
uniform float breeze;
uniform float flash;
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
	if (canopy && UV.y>.001) {bendable=UV.y;}
	if (bendable>.001) {
		vec2 v = p.xz-rider.xz;
		float along = clamp(dot(v,facing), -1.35,1.55);
		vec2 delta = v-facing*along;
		float d = length(delta);
		float touch = (1.0-smoothstep(.36,1.71,d))*(1.0-smoothstep(1.35,3.54,abs(p.y-rider.y)));
		float wind = breeze*(.28+.07*sin(p.z*.58+tick*2.7)) + .073*sin(tick*2.35+p.z*.96+p.x*.72);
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
		float gust=breeze*squall*(.15+.07*sin(p.z*.71-tick*4.6));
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
	vec3 tint=COLOR.rgb*dye;
	float gloss=.0;
	if (!canopy && !grasses && -VERTEX.z<48.0) {
		vec2 p=world_uv;
		float s=-p.y;
		// Track-aligned gravel, limestone, slick clay and an optional ice shelf.
		float side=p.x-3.8*sin(s*.045)-.48*sin(s*.087);
		// Lightweight contact shadows beneath the procession in the lower bay.
		if (s>108.0 && s<119.0) {
			float contact=.0;
			for(int i=0;i<4;i++) {
				vec4 q=family[i];
				vec2 d=(p-q.xy)*q.zw;
				contact=max(contact,1.0-smoothstep(.03,1.,dot(d,d)));
			}
			tint*=1.-.33*contact;
		}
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
		tint*=1.0-.135*squall*track;
		gloss+=.21*squall*track*(.4+.6*bed.y);
		if(s>=85.0 && s<103.0 && side<1.8) {
			float film=smoothstep(.15,.83,bed.y)*track*squall;
			tint*=1.0-.21*film;
			gloss=max(gloss,.89*film);
		}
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
	// Cool ambient fill at ground level, sunlit amber along leaf rims.
	float edge=1.0-clamp(abs(dot(NORMAL,VIEW)),0.0,1.0);
	if(canopy || grasses) {
		tint+=vec3(.138,.097,.016)*edge*edge*(1.0-.76*squall);
	}
	tint*=mix(vec3(1.038,1.012,.98),vec3(.91,.995,1.095),squall);
	ALBEDO=tint;
	EMISSION=vec3(.035,.062,.105)*tint.b+.13*vec3(.62,.85,1.0)*flash;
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
uniform float breeze;
uniform float flash;
uniform vec3 shaft = vec3(1.,.88,.57);
void vertex() {
	// Sunlit gaps follow the same gusts as the overhanging palm fronds.
	VERTEX.x += (.28+.44*UV.y)*sin(tick*.59 + VERTEX.z*.089)+.51*breeze*UV.y;
}
void fragment() {
	float inner = 1.0-smoothstep(.0,.5,abs(UV.x-.5));
	float falloff = sin(UV.y*3.14159265);
	float near_fade = smoothstep(2.8,5.8,-VERTEX.z);
	float far_fade = 1.0-smoothstep(24.0,56.0,-VERTEX.z);
	float light = .137 + .016*detail + .013*sin(tick*.73+VERTEX.x*.3);
	ALBEDO = shaft;
	float streak = .69+.31*sin(UV.x*23.4+.4*tick+1.4*breeze);
	streak *= .74+.26*sin(UV.x*64.0-.82*tick+2.7*breeze);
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
uniform float breeze;
uniform float flash;
void vertex() {
	float t=fract(UV.x+tick*(1.61+.28*COLOR.r));
	VERTEX.y+=8.7*(1.0-t)-.67;
	VERTEX.x+=(3.35*breeze-.42)*t;
	if (UV.y<.5) { VERTEX.x-=.081*breeze; }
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
uniform float breeze;
uniform float flash;
uniform vec3 sky_dye=vec3(1.);
void vertex() {
	VERTEX.y+=.49*sin(tick*.37+VERTEX.x*.14+VERTEX.z*.13);
	VERTEX.z+=.71*sin(tick*.28+VERTEX.x*.15);
	VERTEX.x+=1.38*breeze;
}
void fragment() {
	ALBEDO=sky_dye*COLOR.rgb*mix(vec3(1.),vec3(.61,.73,.85),squall)+vec3(.16,.19,.24)*flash;
	if (!OUTPUT_IS_SRGB) {ALBEDO=pow(ALBEDO,vec3(2.2));}
}
"""

# One extra shader for merged waterfall geometry, both volcanic materials
# and the butterfly. No scene-colour readback, even during heat shimmer.
const VISTA := """
shader_type spatial;
render_mode unshaded, cull_disabled;
uniform float tick;
uniform float detail;
uniform float squall;
uniform float flash;
uniform float breeze;
uniform int effect;
uniform vec3 sky_dye=vec3(1.);
varying vec3 loc;
void vertex() {
	loc=VERTEX;
	if(effect==1 || effect==2) {
		float weight=smoothstep(4.0,17.4,VERTEX.y);
		float plume=sin(4.0*VERTEX.y-4.1*tick+VERTEX.x*.53);
		VERTEX.x+=weight*(.062*plume+.041*sin(2.18*VERTEX.y-5.3*tick));
		VERTEX.z+=weight*.067*cos(3.12*VERTEX.y-4.95*tick);
	} else if(effect==3) {
		float flight=UV.y;
		VERTEX.x+=flight*(.32*breeze+.038*sin(6.7*tick+15.0*flight+UV.x));
		VERTEX.z+=.055*flight*cos(UV.x*3.8+flight*23.0+4.0*tick);
	} else if(effect==4) {
		VERTEX.y+=.047*sin(tick*5.5+UV.x*5.5+UV.y*4.6);
	} else if(effect==5) {
		float flap=.59+.84*sin(tick*29.0);
		VERTEX.y+=sin(flap)*abs(loc.x);
		VERTEX.x*=cos(flap);
	}
}
void fragment() {
	vec3 tint=COLOR.rgb;
	if(effect==1 || effect==2) {
		float seam=sin(1.65*loc.y+2.01*tick+sin(loc.x*2.8+loc.z*3.04));
		float hot=.5+.5*seam;
		float glow=.5+.5*sin(loc.y*4.8+tick*3.8+cos(loc.z*4.2+loc.x));
		if(effect==1) {
			// Falling molten bands and dark surface crust in the same grooves.
			tint=mix(tint,vec3(1.0,.95,.43),hot*glow*.84);
			tint*=.81+.27*hot;
			tint+=vec3(.21,.10,.018);
		} else {
			vec2 delta=loc.xz-vec2(-23.0,-68.0);
			float line=abs(sin(4.0*atan(delta.y,delta.x)+.31*seam+.2*loc.y));
			float fissure=(1.0-smoothstep(.016,.054,line))*smoothstep(7.0,13.2,loc.y);
			tint+=vec3(.31,.084,.013)*smoothstep(8.0,17.0,loc.y)*(.74+.26*glow);
			tint=mix(tint,vec3(1.0,.39,.07),fissure*(.67+.29*glow));
		}
	} else if(effect==3) {
		float phase=UV.x*1.73+UV.y*8.15-tick*5.3;
		float beam=sin(23.0*UV.x+.72*sin(phase)+sin(UV.y*6.2));
		float surf=smoothstep(.75,.99,beam)*(.61+.39*cos(phase*1.85));
		float splash=smoothstep(.81,.99,UV.y+.057*sin(phase));
		float chute=1.0-smoothstep(.0,.11,UV.y);
		tint=mix(tint,vec3(.93,1.0,.985),clamp(surf+splash+chute,0.0,.97));
	} else if(effect==4) {
		tint=mix(tint,vec3(1.0),.55+.41*cos(UV.x*7.0-6.2*tick+UV.y));
	} else if(effect==6) {
		tint=mix(vec3(.48,.60,.82),tint,flash);
	}
	if(effect==0 || effect==3 || effect==4) {
		tint*=sky_dye*(vec3(1.0)-squall*vec3(.24,.18,.12));
		tint+=vec3(.09,.15,.22)*flash;
	}
	ALBEDO=tint;
	if(!OUTPUT_IS_SRGB) {ALBEDO=pow(ALBEDO,vec3(2.2));}
}
"""

var _sea:MeshInstance3D
var _foam:MeshInstance3D
var _cloud:ShaderMaterial
var _regrowth:Dictionary={}
var _next_growth:=0.0
var wind := 0.0
var thunder := 0.0
var butterfly := Vector3.ZERO
var puff := 0.0
var puff_at := Vector3.ZERO
var puff_toward := Vector3.ZERO
var _prev_puff := .0
var _puff_tick := .0
var _fronds: MeshInstance3D
var _insect: MeshInstance3D
var _bolt: MeshInstance3D
var _vista: Array[ShaderMaterial] = []
var _mist_time := .0
var _pools := PackedVector3Array()
var _last_dirt := .0
var _dry_tick := .0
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
	var base:=_material(VISTA)
	_vista.append(base)
	for i in range(1,7):
		var mat:=base.duplicate() as ShaderMaterial
		mat.set_shader_parameter("effect",i)
		_vista.append(mat)
		_materials.append(mat)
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
				_sea=child
				_inlet(child)
				child.material_override = _water
			elif title=="Outer islands and trade winds":
				child.material_override=_vista[0]
			elif title=="Sun glitter":
				_foam=child
			elif title=="Lava":
				child.material_override=_vista[1]
			elif title=="Caldera":
				child.material_override=_vista[2]
			elif title.begins_with("Canopy ") or title.begins_with("Obstacle tree "):
				child.material_override = _canopy
			elif title.begins_with("Coast ") or title.begins_with("Wet road "):
				child.material_override = _ground
	_build_glades()
	_crowns(world.palm_crowns)
	_build_squall()
	_build_pool()
	_build_insect()
	_build_lightning()
	_build_wildlife()
	configure(0,0,0)
	# Each fall faces the bend from which it first becomes visible.
	_falls(Vector3(-10.2,0,-141.),Vector3(.56,0,.83),8.65,3.8)
	_falls(Vector3(15.7,0,-78.),Vector3(-.72,0,.69),7.4,3.55)
	_falls(Vector3(-35.6,0,9.3),Vector3(.84,0,-.54),6.6,2.4)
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
	_regrowth[Vector2i(x,y)]=_clock
	if _trample_map.get_pixel(x,y).r>.96: return
	for i in range(-2,3):
		for j in range(-2,3):
			var power:=1.-smoothstep(1.,7.,i*i+j*j)
			if power>_trample_map.get_pixel(x+i,y+j).r:
				_trample_map.set_pixel(x+i,y+j,Color(power,0,0))
	_flattened=true

# Only disturbed clumps are revisited. A second foot delays recovery.
func _regrow() -> void:
	if _regrowth.is_empty() or _clock<_next_growth: return
	_next_growth=_clock+.15
	for spot:Vector2i in _regrowth.keys():
		var age:float=_clock-_regrowth[spot]
		if age<1.4: continue
		var strength:=1.-smoothstep(1.4,5.7,age)
		for j in range(-2,3):
			for i in range(-2,3):
				var point:=spot+Vector2i(i,j)
				_trample_map.set_pixelv(point,Color(0,0,0))
		_flattened=true
		if strength<=0: _regrowth.erase(spot)
	# Rebuild overlapping stamps by taking the highest active pressure.
	if not _flattened: return
	for spot:Vector2i in _regrowth:
		var strength:=1.-smoothstep(1.4,5.7,_clock-_regrowth[spot])
		for j in range(-2,3):
			for i in range(-2,3):
				var point:=spot+Vector2i(i,j)
				var amount:=strength*(1.-smoothstep(1.,7.,i*i+j*j))
				if amount>_trample_map.get_pixelv(point).r:
					_trample_map.set_pixelv(point,Color(amount,0,0))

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
	_cloud=_material(CLOUD)
	_front=_patch(v,uv,col,_cloud)
	_front.extra_cull_margin=1.6

func _tide(dt:float,rider:Vector3,forward:Vector3,speed:float) -> void:
	var s:float=-rider.z
	_squall=clampf(storm,.0,1.)
	_regrow()
	if _flattened:
		_trample_tex.update(_trample_map)
		_flattened=false
	var map_x:=clampi(floori((rider.x+12.+.14*sin(2.4*_clock+rider.x))*8),0,191)
	var map_y:=clampi(floori((s+.097*cos(2.7*_clock+rider.z))*8),0,1679)
	var darkness:=_shadow_map.get_pixel(map_x,map_y).r if _grade==0 else .0
	shade=lerpf(shade,darkness,1.-exp(-dt*7.))
	var wet:=rider.y<_sea.position.y+.14 and absf(s-66)<13.0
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
func _shape(verts:PackedVector3Array,uv:PackedVector2Array,colors:PackedColorArray) -> ArrayMesh:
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
	return mesh

func _patch(verts: PackedVector3Array,uv: PackedVector2Array,colors: PackedColorArray,mat: ShaderMaterial) -> MeshInstance3D:
	var item := MeshInstance3D.new()
	item.mesh = _shape(verts,uv,colors)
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
		_garden(v,uv,col,layer)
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
enum Kind { SPRAY, SAND, LEAF, BREATH, SWEAT, ASH, CINDER, RIPPLE, MUD }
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
	var cloud_bit := SphereMesh.new()
	cloud_bit.radius = .5
	cloud_bit.height = 1.0
	cloud_bit.radial_segments = 6
	cloud_bit.rings = 2
	var wave := TorusMesh.new()
	wave.inner_radius = .94
	wave.outer_radius = 1.0
	wave.rings = 21
	wave.ring_segments = 3
	_sparks = _instances(fragment,false)
	_fog = _instances(cloud_bit,true)
	_rings = _instances(wave,true)

func reset() -> void:
	_reset_wildlife()
	_next_growth=0
	_regrowth.clear()
	_active = 0
	_prev_puff=.0
	_puff_tick=.0
	puff=.0
	wind=.0
	thunder=.0
	butterfly=Vector3.ZERO
	_mist_time=.0
	_last_dirt=.0
	_dry_tick=.0
	if _insect!=null: _insect.visible=false
	if _bolt!=null: _bolt.visible=false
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
	var water := at.y<_sea.position.y+.14 and absf(s-66)<13.0
	var jet := back*power
	if water:
		_drops[_next_drop]=Vector4(at.x,at.z,0,power)
		_next_drop=(_next_drop+1)%6
		_plume=maxf(_plume,.16+.84*dirt)
		at.y = _sea.position.y+.071
		_emit(Kind.RIPPLE,at,Vector3.ZERO,Color("d9fff2").lerp(Color("20ffef"),_night),.55+.45*power,1.04)
		for j in 6+_grade*3:
			var v := _spread(2.33*power)+jet+Vector3.UP*_rand.randf_range(1.0,2.4+power)
			_emit(Kind.SPRAY,at+_spread(.16),v,Color("71ebfa").lerp(Color("1dffe8"),_night).lerp(Color.WHITE,_rand.randf()*.79),_rand.randf_range(.065,.14),.68)
		return
	if mud>.12:
		for j in 4+_grade*2:
			var v := _spread(1.9*power)+jet+Vector3.UP*_rand.randf_range(.75,2.3+power)
			_emit(Kind.MUD,at+_spread(.13),v,Color("713a2a").lightened(_rand.randf_range(.0,.21)),_rand.randf_range(.069,.17),.61)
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
				bit.vel.x += dt*(1.9*sin(t)+wind*2.55)
				bit.vel.y += dt*(2.15*cos(t)-1.48 if bit.span<1 else .27*cos(t))
				pose = Basis(Vector3.UP,t*.61).rotated(Vector3.RIGHT,t*.76)*Basis.from_scale(Vector3(.55,.21,1.19)*d)
				bright += 1
			Kind.MUD:
				bit.vel.y-=9.81*dt
				c.a*=1.0-smoothstep(.32,.98,k)
				pose=Basis(Vector3.UP,t).scaled(Vector3(.73,.88,.68)*d)
				batch=_fog
				idx=vapor
				vapor+=1
			Kind.SAND, Kind.BREATH:
				d = bit.radius*(.45+.86*k)
				pose = pose.scaled(Vector3(1.0,.73,1.12)*d)
				bit.vel.x+=1.8*dt*wind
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
	_encounters(step,rider,direction,speed)
	_wildlife(step,rider,speed)
	for mat in _materials:
		mat.set_shader_parameter("tick",_clock)
		mat.set_shader_parameter("squall",_squall)
		mat.set_shader_parameter("breeze",wind if not reduced else .0)
		mat.set_shader_parameter("flash",clampf(thunder,0,1) if not reduced else .0)
	for mat in [_grasses,_canopy]:
		mat.set_shader_parameter("rider",rider)
		mat.set_shader_parameter("facing",Vector2(direction.x,direction.z))
		mat.set_shader_parameter("sway",.14 if reduced else 1.0)
	if not reduced:
		var effort := clampf(energy-.17*mud,0,1)
		_weather(step,rider,direction,speed,effort,clampf(volcano,0.0,1.0))
	_animate(step)

# Triangles are static. Only wing, water, flower and leaf tips move in the
# vertex shader. One shared mesh per material per headland permits culling.
class Ribbon:
	var v:=PackedVector3Array()
	var uv:=PackedVector2Array()
	var col:=PackedColorArray()

	func leaf(a:Vector3,b:Vector3,c:Vector3,low:Color,high:Color,root:=.0,tip:=1.0) -> void:
		v.append_array(PackedVector3Array([a,b,c]))
		col.append_array(PackedColorArray([low,high,high]))
		uv.append_array(PackedVector2Array([Vector2(.5,root),Vector2(.0,tip),Vector2(1.,tip)]))

	func quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,tint:Color,gradient:Color,
			x0:=.0,x1:=1.0,y0:=.0,y1:=1.0) -> void:
		v.append_array(PackedVector3Array([a,b,c,a,c,d]))
		col.append_array(PackedColorArray([tint,tint,gradient,tint,gradient,gradient]))
		uv.append_array(PackedVector2Array([
			Vector2(x0,y0),Vector2(x1,y0),Vector2(x1,y1),
			Vector2(x0,y0),Vector2(x1,y1),Vector2(x0,y1)]))

func _piece(r:Ribbon,style:int,title:String) -> MeshInstance3D:
	var piece:=_patch(r.v,r.uv,r.col,_vista[style])
	piece.name=title
	return piece

func _garden(v:PackedVector3Array,uv:PackedVector2Array,col:PackedColorArray,layer:int) -> void:
	# Saffron heliconias, hibiscus and broad philodendron. The distance
	# between flower clumps follows the bends instead of lining the road.
	var bed:=Ribbon.new()
	var scarlet:=Color("ec3d4c")
	var gold:=Color("ffbb32")
	var ivory:=Color("fff1d2")
	var leaf_green:=Color("14815b")
	var gen:=RandomNumberGenerator.new()
	gen.seed=63928+layer*11
	for j in 55:
		var s:=2.7+j*3.64+gen.randf_range(-1.,1.)+layer*.78
		if s>119. and s<152.: continue
		var side:=1 if (j+layer)%2==1 else -1
		var x:=Land.center(s)+side*gen.randf_range(3.69,5.63)
		var y:=Land.surface(s,x)
		if y<.25: continue
		var o:=Vector3(x,y-.063,-s)
		var size:=gen.randf_range(.66,1.28)
		var fern:=j%4==0
		for k in 5:
			var dir:=Vector3.RIGHT.rotated(Vector3.UP,k*2.39+s)
			var width:=dir.cross(Vector3.UP)
			var bend:=o+size*(dir*.31+Vector3.UP*(.40+.21*cos(k*4.3)))
			var tip:=bend+size*(dir*.46+Vector3.UP*(.18*cos(k*6.86)-.09))
			var tint:=leaf_green.lerp(Color("95ce45"),gen.randf_range(.0,.68))
			var heel:=o+dir*.03
			if fern:
				# Serrated fern fronds with paired spurs along a curved stem.
				bed.leaf(tip,heel+.031*width,heel-.031*width,tint,tint.darkened(.22),.8,.0)
				for index in 4:
					var f:=index*.17+.21
					var joint:=heel.lerp(tip,f)
					var left:=(.38-.2*f)*width*size
					var next:=joint+dir*.175*size
					bed.leaf(joint,next,next+left,tint,tint.lightened(.13),f,f+.16)
					bed.leaf(joint,next,next-left,tint.darkened(.12),tint,f,f+.16)
			else:
				var edge:=width*size*.14
				var crease:=bend+Vector3.UP*.062
				bed.leaf(heel,crease,bend+edge,tint.darkened(.4),tint,.0,.35)
				bed.leaf(heel,crease,bend-edge,tint.darkened(.38),tint.lightened(.14),.0,.35)
				bed.leaf(tip,crease,bend+edge,tint.lightened(.14),tint,.79,.35)
				bed.leaf(tip,crease,bend-edge,tint.lightened(.21),tint.lightened(.14),.79,.35)
		if fern: continue
		var flower:=o+Vector3(.14*side,.94,.06)*size
		var stem:=Vector3.RIGHT*.023
		bed.quad(o-stem,o+stem,flower+stem,flower-stem,leaf_green,Color("d4d74d"),0,1,0,.60)
		if j%3==0:
			# Bird-of-paradise bracts, staggered as they open.
			for n in 5:
				var joint:=flower-Vector3.UP*(.13*n)*size
				var reach:=Vector3(.29 if n%2 else -.29,.14,.08*cos(n*4.5))*size
				var tint:=gold.lerp(scarlet,n*.22)
				bed.leaf(joint+reach,joint-Vector3.UP*.062,joint+Vector3.UP*.102,ivory,tint,.86,.54)
				bed.leaf(joint+reach*.78+Vector3.UP*.105,joint,joint+reach*.72,gold,tint,.86,.54)
		else:
			var red:=Color("ff6692") if j%5==1 else (scarlet if j%2 else ivory)
			var normal:=Vector3(-.45*side,.43,.83).normalized()
			var tangent:=normal.cross(Vector3.UP).normalized()
			var radial:=normal.cross(tangent)
			for k in 5:
				var a:=k*TAU/5.0+s
				var dir:=tangent*cos(a)+radial*sin(a)
				var arc:=dir.cross(normal)
				var soft:=flower+(dir*.17+normal*.037)*size
				var wing:=arc*.112*size
				var crown:=flower+(dir*.225+normal*.092)*size
				bed.leaf(flower,soft-wing,soft+wing,Color("d72d52"),red,.60,.8)
				bed.leaf(crown,soft-wing,soft+wing,red.lightened(.45),red,.91,.8)
			bed.leaf(flower+normal*.13,flower+tangent*.086,flower-tangent*.086,ivory,gold,.82,.6)
	v.append_array(bed.v)
	col.append_array(bed.col)
	uv.append_array(bed.uv)

# Low-poly basalt cliffs surround ribbons falling from a grassy divide.
# The parabolic drop is parameterised by age. Equal ticks then accelerate
# the white striations toward the lagoon under the same gravity as spray.
func _falls(origin:Vector3,normal:Vector3,height:float,width:float) -> void:
	var flank:=Ribbon.new()
	var stream:=Ribbon.new()
	var foam:=Ribbon.new()
	var n:=normal.normalized()
	var across:=Vector3.UP.cross(n)
	var ledge:=origin+Vector3.UP*height
	var crown:=Color("99ce4e")
	var dark:=Color("385575")
	for j in range(-4,5):
		var center:=origin+across*(j*width*.305)-n*width*(.72-.049*absf(j))
		var h:=height*(1.0-.084*absf(j)+.23*sin(j*4.54))
		if abs(j)<=1: h=height-.11
		if abs(j)==2: h=height*1.13
		var radius:=width*(.52-.021*absf(j))
		var tint:=dark.lerp(Color("907c91"),.34+.23*cos(j*2.43))
		for k in 6:
			var a:=TAU*k/6+.19
			var b:=TAU*(k+1)/6+.19
			var p:=n*cos(a)+across*sin(a)
			var q:=n*cos(b)+across*sin(b)
			var rim:=center+Vector3.UP*h
			var lip_a:=rim+p*radius
			var lip_b:=rim+q*radius
			var lower_a:=center+p*radius*1.23-Vector3.UP
			var lower_b:=center+q*radius*1.23-Vector3.UP
			var face:=tint.lightened(.012+.076*cos(a+.63))
			var belt_a:=lower_a.lerp(lip_a,.49)+p*.11
			var belt_b:=lower_b.lerp(lip_b,.49)+q*.11
			flank.quad(lower_a,lower_b,belt_b,belt_a,dark.darkened(.31),face.darkened(.13))
			flank.quad(belt_a,belt_b,lip_b,lip_a,face.darkened(.21),face)
			var moss:=crown.lerp(Color("15705e"),.53+.31*cos(j+k*3.8))
			flank.leaf(rim+Vector3.UP*.45,lip_a,lip_b,crown,moss)
			flank.leaf(lip_a.lerp(lip_b,.47)+p*.078-Vector3.UP*(.76+.41*cos(j+k)),lip_a,lip_b,
					moss.darkened(.12),moss)
		for k in 6:
			var stem:=center+Vector3.UP*(h+.17)
			var reach:=Vector3.RIGHT.rotated(Vector3.UP,k*1.047+.73*j)
			var offset:=reach.cross(Vector3.UP)*.20
			var tip:=stem+reach*.52+Vector3.UP*(.45+.30*sin(k*2.12))
			flank.leaf(tip,stem+offset,stem-offset,crown,Color("288862"))
	# Three slightly staggered streams touch down at the same foam-ring.
	var impact:=origin+n*1.66
	_pools.append(impact)
	for i in 12:
		var u:float=i/12.0-.5
		var w:float=(i+1)/12.0-.5
		var tone:=Color("30bdd0").lerp(Color("b2ffef"),.34+.26*sin(i*2.44))
		var launch:=width*(.49+.04*cos(i*.53))
		for k in 9:
			var f:float=k/9.0
			var g:float=(k+1)/9.0
			var top:=ledge+n*(f*(1.66+launch)-launch)+Vector3.UP*(.045-(height+.045)*f*f)
			var base:=ledge+n*(g*(1.66+launch)-launch)+Vector3.UP*(.045-(height+.045)*g*g)
			var pad:=across*(.94+.23*f*f)*width
			var foot:=across*(.94+.23*g*g)*width
			stream.quad(top+u*pad,top+w*pad,base+w*foot,base+u*foot,tone,tone.lightened(.05),u*2,w*2,f,g)
		var lower:=impact+across*(1.18*width*u)
		var top:=lower+Vector3.UP*(.49+.18*sin(5.1*i))
		var wide:=across*(.145*width)
		foam.leaf(top,lower-wide-n*.33,lower+wide+n*.29,Color("e1fbff"),Color("53d7ea"))
		foam.leaf(top+n*.09,lower+wide-n*.25,lower-wide+n*.75,Color.WHITE,Color("5ae7e4"))
	for i in 18:
		var a:=TAU*i/18.
		var b:=TAU*(i+1)/18.
		var p:=across*cos(a)*width*.91+n*sin(a)*1.78
		var q:=across*cos(b)*width*.91+n*sin(b)*1.78
		var core:=impact+Vector3.UP*.087
		foam.quad(core+.51*p,core+.51*q,core+q,core+p,Color("b1fff9"),Color("36bbc3"),a,b)
	_piece(flank,0,"BasaltDivide")
	_piece(stream,3,"FallingWater")
	_piece(foam,4,"Breaker")

func _build_insect() -> void:
	# Both wing hinges meet along local Z. Raised spot markings stay on
	# their respective forewing as the vertex shader opens it.
	var body:=Ribbon.new()
	for side in [-1,1]:
		var root:=Vector3(.004*side,.0,.016)
		var low:=Vector3(.025*side,.0,-.041)
		var tip:=Vector3(.158*side,.0,.063)
		var arch:=Vector3(.129*side,.0,.094)
		var foot:=Vector3(.088*side,.0,-.076)
		var dark:=Color("142443")
		body.leaf(root,tip,arch,dark,dark)
		body.leaf(low,root,tip,dark,dark)
		body.leaf(low,foot,tip,dark,dark)
		body.leaf(root,foot,low,dark,dark)
		var lift:=Vector3.UP*.002
		var bright:=Color("58fff4")
		body.leaf(root+lift,tip*.88+lift,arch*.82+lift,Color("085bb9"),bright)
		body.leaf(root+lift,foot*.85+lift,tip*.80+lift,Color("ed6961"),Color("ffcb2b"))
		body.leaf(low+lift,foot*.79+lift,root+lift,Color("2484b9"),bright)
		body.leaf(low+lift,root+lift,Vector3(.029*side,.004,.094),dark,dark)
		body.leaf(arch*.84+lift*2,arch*.74+lift*2,tip*.74+lift*2,Color.WHITE,Color("fff5d5"))
	body.leaf(Vector3.FORWARD*.083,Vector3(.012,.006,.062),Vector3(-.012,.006,.062),Color("0d1246"),Color("132634"))
	_insect=_piece(body,5,"Glasswing")
	_insect.visible=false

func _build_lightning() -> void:
	var fork:=Ribbon.new()
	var col:=Color("d4f7ff")
	var white:=Color("fffbe4")
	for branch in 2:
		var prev:=Vector3.ZERO if branch==0 else Vector3(.3,-4.4,0)
		for j in (10 if branch==0 else 6):
			var dest:=prev+Vector3(1.43*sin(j*3.77)-branch*.82,-1.47+.63*cos(4.2*j),.34)
			var wide:=Vector3.RIGHT*(.086-.005*j)*(.47 if branch else 1.)
			fork.quad(prev-wide,prev+wide,dest+wide,dest-wide,col,white)
			prev=dest
	_bolt=_piece(fork,6,"CloudBolt")
	_bolt.visible=false

func _encounters(dt:float,rider:Vector3,forward:Vector3,speed:float) -> void:
	_bolt.visible=not reduced and thunder>.12
	if _bolt.visible: _bolt.position=Vector3(7.5,17.4,-130.2)
	_insect.visible=butterfly!=Vector3.ZERO
	if _insect.visible:
		_insect.position=butterfly
		_insect.rotation=Vector3(-.56+sin(_clock*4.)*.18,heading+.45*sin(_clock*3.8),.41*sin(_clock*4.9))
	if reduced: return
	_mist_time-=dt
	if _mist_time<=0.0:
		_mist_time=.21/(1+_grade)
		for pool in _pools:
			if pool.distance_squared_to(rider)>42.0*42.0: continue
			var p:=pool+Vector3.UP*.21+_spread(1.36)
			_emit(Kind.BREATH,p,Vector3(.35+wind,.95,.1),Color(.89,.99,1.,.52),1.43,1.14)
			_emit(Kind.SPRAY,p,_spread(1.8)+Vector3.UP*3.4,Color("e3fdff"),.23,.59)
	# Dry flakes and fine mud leave in two distinct particle sizes.
	_dry_tick-=dt
	if _dry_tick<=0. and dirt>.11 and (shake>.11 or speed>2.8) and rider.y>.15:
		_dry_tick=.38/(1+_grade*.42+shake)
		var hip:=rider+Vector3.UP*(.58+shake)+_spread(.48)
		var drift:=-forward*(.15*speed)+_spread(.64+shake)+Vector3.UP*.35
		var flake:=Color("926245").lightened(.20*(1.0-dirt))
		_emit(Kind.MUD,hip,drift,flake,.056+.059*dirt,.55)
		if _last_dirt>dirt:
			_emit(Kind.SAND,hip,drift*.72,Color(.71,.55,.41,.19),.17,.54)
	_last_dirt=dirt
	# The sneeze follows the moving nose and travels toward the baby.
	_puff_tick-=dt
	if puff>.04 and (_prev_puff<=.04 or _puff_tick<=0.):
		_puff_tick=.083
		var d:=puff_toward-puff_at
		if d.length_squared()<.001: d=forward*.73
		var v:=d.normalized()*clampf(d.length()*5.,1.95,6.8)
		for i in 4+_grade*2:
			var velocity:=v+_spread(.75)+Vector3.UP*_rand.randf_range(-.24,.57)
			var start:=puff_at+_spread(.082)
			if i%2==0:
				_emit(Kind.BREATH,start,velocity,Color(.89,.98,1.,.24+.19*puff),.31+.32*puff,.48)
			else:
				_emit(Kind.SWEAT,start,velocity+Vector3.UP*.85,Color("bcefff"),.045+.041*puff,.36)
	_prev_puff=puff

# Crown tips get their own flexibility weights. Flat, wide pinnae subdivide
# the silhouette along each curved spine. The coconut palm has its own rig.
func _crowns(tops:PackedVector3Array) -> void:
	var frond:=Ribbon.new()
	for i in tops.size():
		var top:=tops[i]
		var distance:=-top.z
		if distance<0 or distance>186 or absf(distance-31.)<.1: continue
		var h:=clampf(top.y-Land.ground(distance,top.x),.9,8.)
		if h<3.0: continue
		for branch in 5:
			var dir:=Vector3.RIGHT.rotated(Vector3.UP,branch*TAU/5.0+top.z)
			var width:=dir.cross(Vector3.UP)
			var tip:=top+h*(dir*(.47+.042*sin(branch+top.x))-Vector3.UP*.12)
			var hump:=top+h*(dir*.26+Vector3.UP*.32)
			var tone:=Color("278858").lerp(Color("b1cd33"),.45+.28*sin(branch*1.72+i))
			var prev:=top
			for j in 5:
				var f:float=(j+1)*.2
				var next:=top.lerp(hump,f).lerp(hump.lerp(tip,f),f)
				var end:=next+dir*h*.048-Vector3.UP*h*.034
				var wing:=width*h*(.027+.044*sin(f*PI))
				frond.leaf(prev,next,end-wing,tone.darkened(.13),tone,.021+f*.42,f*.92)
				frond.leaf(prev,next,end+wing,tone,tone.lightened(.11),.021+f*.42,f*.92)
				prev=next
	if not frond.v.is_empty(): _fronds=_patch(frond.v,frond.uv,frond.col,_canopy)

# Shared atmosphere, updated on the slow lighting clock. Palettes refer to
# the whole ride (golden hour, dawn, day, moonlight), not the system clock.
var _route:=0
var _period:=0
var _variant:=0
var _night:=0.
var _stars:MeshInstance3D
var flock:=0.
var herd:=0.
var _migration:MultiMesh
var _birds:MultiMesh
var _lift_at:=0.
var _flight:=-1.
var _march:=0.
var _crossing:=113.
var _wave:=0
var _herd_count:=3
var _pace:=1.
var _on_shore:=false
var _family:=PackedVector4Array()
var _wild:ShaderMaterial

func configure(route:int,period:int,seed_id:int) -> void:
	_route=clampi(route,0,2)
	_period=clampi(period,0,3)
	_variant=posmod(seed_id,997)
	_night=1. if _period==3 else 0.
	_water.set_shader_parameter("night",_night)
	_wild.set_shader_parameter("rest",_night)
	_stars.visible=_night>.0
	if _foam: _foam.visible=_night==0.
	var ground_tint:Vector3=[Vector3.ONE,Vector3(.68,.85,.66),Vector3(.78,.62,.62)][_route]
	var leaf_tint:Vector3=[Vector3.ONE,Vector3(.79,1.04,1.16),Vector3(1.13,.77,.71)][_route]
	_ground.set_shader_parameter("dye",ground_tint)
	_grasses.set_shader_parameter("dye",leaf_tint)
	_canopy.set_shader_parameter("dye",leaf_tint)
	_reset_wildlife()

func light(env:Environment,day:ProceduralSkyMaterial,sun:DirectionalLight3D,rim:DirectionalLight3D,s:float,eruption:float) -> void:
	var phase:=smoothstep(.0,200.,s)
	var arrival:=smoothstep(165.,200.,s)
	var rain:=_squall
	var ash:=eruption*(1.0 if _route==2 else .26)
	var mist:=1.0 if _route==1 else 0.
	var zenith:Color
	var horizon:Color
	var beam:Color
	var pitch:float
	var yaw:float
	var ambient:=Color("e2f0ff")
	var energy:=.86
	var haze:=.0026
	var cloud:=Vector3.ONE
	match _period:
		1:
			zenith=Color("726aac").lerp(Color("249edb"),phase)
			horizon=Color("ffc29a").lerp(Color("fff4df"),phase)
			pitch=lerpf(21.,43.,phase)
			yaw=lerpf(118.,77.,phase)
			beam=Color("ffc17b").lerp(Color("fff1d2"),phase)
			cloud=Vector3(1.,.75,.65).lerp(Vector3.ONE,phase)
			haze+=.0075*(1.-phase)
			energy=.68+.20*phase
		2:
			zenith=Color("187cca").lerp(Color("0b92d0"),phase)
			horizon=Color("e1fdff").lerp(Color("b2eafa"),phase)
			pitch=65.+9.*sin(phase*PI)
			yaw=40.+45.*phase
			beam=Color("fff9ed")
			energy=.92
		3:
			zenith=Color("06112b").lerp(Color("20183c"),phase)
			horizon=Color("2a4669").lerp(Color("694d7d"),phase)
			pitch=33.+9.*phase
			yaw=124.-26.*phase
			beam=Color("a7dbff")
			ambient=Color("a2b9f1")
			cloud=Vector3(.24,.32,.54)
			energy=.52
		_:
			zenith=Color("2885be").lerp(Color("766396"),phase)
			horizon=Color("ffe2b7").lerp(Color("ff946c"),phase)
			pitch=42.-22.*phase
			yaw=55.+66.*phase
			beam=Color("fff0d3").lerp(Color("ffbb84"),phase)
			ambient=Color("dfedfa").lerp(Color("ffebf6"),phase)
			cloud=Vector3.ONE.lerp(Vector3(1.,.72,.60),phase)
			energy=.85-.16*phase
	var damp:=rain*(1.-.76*_night)
	zenith=zenith.lerp(Color("526b91"),damp*.81)
	horizon=horizon.lerp(Color("bdcbd3"),damp*.78)
	horizon=horizon.lerp(Color("fc8b51"),ash*.29).lerp(Color("99fae1"),mist*.12*(1.-_night))
	day.sky_top_color=zenith
	day.sky_horizon_color=horizon
	day.ground_horizon_color=horizon
	day.ground_bottom_color=zenith.darkened(.44)
	day.sun_angle_max=3.0 if _night>0 else 8.0
	env.fog_light_color=horizon
	env.fog_density=haze+ash*.004+.0038*rain+.0021*mist
	env.ambient_light_color=ambient.lerp(Color("aac1dc"),damp*.83).lerp(Color("ffedce"),arrival*.27)
	env.ambient_light_energy=.48+.08*arrival+.045*rain
	rim.visible=_grade>0 or s>=199.
	rim.light_color=Color("ffbb81").lerp(Color("ffc27a"),_night)
	rim.light_energy=(.22+.16*arrival+.06*_night)*(1.0-.65*rain)
	sun.rotation_degrees=Vector3(-pitch,yaw+.42*sin(_clock*.49),0)
	sun.light_color=beam.lerp(Color("c3d6ed"),rain*.61)
	sun.light_energy=(energy*(1.0-.29*rain)+.16*thunder)*(1.0-.19*shade if _grade==0 else 1.0)
	_cloud.set_shader_parameter("sky_dye",cloud)
	_wild.set_shader_parameter("sky_dye",cloud.lerp(Vector3.ONE,.31))
	for i in [0,3,4]: _vista[i].set_shader_parameter("sky_dye",cloud)
	_beams.set_shader_parameter("shaft",Vector3(beam.r,beam.g,beam.b)*(.36 if _night>0 else 1.0))

# Three migration families share a single draw. The leg coordinate encodes
# diagonal pairs, so a calf can match an adult with a quicker cadence.
const WILD:="""
shader_type spatial;
render_mode unshaded, cull_disabled;
uniform float tick;
uniform float detail;
uniform float breeze;
uniform float squall;
uniform float flash;
uniform vec3 sky_dye=vec3(1.);
uniform float rest;
void vertex(){
	float phase=INSTANCE_CUSTOM.x*6.283185;
	float moving=INSTANCE_CUSTOM.y;
	float tempo=INSTANCE_CUSTOM.z*16.;
	float group=INSTANCE_CUSTOM.w;
	if(group>.5){
		// Wings fold down at rest and beat faster during takeoff.
		float beat=sin(phase+tick*tempo);
		float a=mix(-.27,beat*.97+.13,moving);
		float reach=abs(VERTEX.x);
		float wing=UV.x;
		VERTEX.y+=wing*reach*sin(a);
		VERTEX.x*=mix(1.,cos(a)*(.27+.73*moving),wing);
		VERTEX.z+=wing*(1.-moving)*reach*.78;
	} else {
		float beat=phase;
		float feed=UV.y;
		// Neck pivots down to graze once the family reaches safety.
		float inclination=mix(.5+.5*sin(tick*.97+tempo),.85+.08*cos(tick*.61+tempo),rest);
		float bend=feed*(.10*sin(tick*2.7+tempo)+1.08*(1.-moving)*inclination);
		vec2 offset=VERTEX.xy-vec2(-.64,1.26);
		VERTEX.xy=vec2(-.64,1.26)+mat2(vec2(cos(bend),sin(bend)),vec2(-sin(bend),cos(bend)))*offset;
		float leg=UV.x;
		float foot=abs(leg);
		VERTEX.x+=leg*moving*.49*cos(beat);
		VERTEX.y+=foot*moving*.20*max(.0,sign(leg)*sin(beat));
		VERTEX.y+=(1.-foot)*moving*.055*cos(2.*beat);
		VERTEX.z+=smoothstep(.85,2.7,VERTEX.x)*.34*sin(tick*2.5+tempo+VERTEX.x);
		COLOR.rgb*=mix(vec3(1.),vec3(.85,1.05,1.22),.5+.5*cos(tempo));
	}
}
void fragment(){
	ALBEDO=COLOR.rgb*sky_dye*(1.-.21*squall)+vec3(.14,.16,.18)*flash;
	if(!OUTPUT_IS_SRGB){ALBEDO=pow(ALBEDO,vec3(2.2));}
}
"""

# Low-poly tubes with a dorsal stripe; the same profiles describe the calf
# and adult, and UV weights allow bending without separate skeletons.
func _section(r:Ribbon,a:Vector3,b:Vector3,ra:float,rb:float,colour:Color,ua:=Vector2.ZERO,ub:=Vector2.ZERO) -> void:
	var axis:=(b-a).normalized()
	var side:=Vector3.BACK if absf(axis.z)<.92 else Vector3.RIGHT
	var up:=axis.cross(side).normalized()
	side=up.cross(axis).normalized()
	if up.y<0: up=-up
	for i in 7:
		var t:=TAU*i/7.
		var q:=t+TAU/7.
		var edge:=up*cos(t)+side*sin(t)
		var tip:=up*cos(q)+side*sin(q)
		var ink:=colour.darkened(.19-.17*cos(t+.28))
		var left:=a+ra*edge
		var right:=b+rb*tip
		r.v.append_array(PackedVector3Array([left,a+ra*tip,right,left,right,b+rb*edge]))
		r.col.append_array(PackedColorArray([ink,ink,ink,ink,ink,ink]))
		r.uv.append_array(PackedVector2Array([ua,ua,ub,ua,ub,ub]))

func _wild_batch(r:Ribbon,count:int,title:String) -> MultiMesh:
	var mm:=MultiMesh.new()
	mm.transform_format=MultiMesh.TRANSFORM_3D
	mm.use_custom_data=true
	mm.mesh=_shape(r.v,r.uv,r.col)
	mm.instance_count=count
	mm.visible_instance_count=0
	var node:=MultiMeshInstance3D.new()
	node.name=title
	node.multimesh=mm
	node.material_override=_wild
	node.extra_cull_margin=2.
	node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
	return mm

func _build_wildlife() -> void:
	_wild=_material(WILD)
	var r:=Ribbon.new()
	var teal:=Color("41b599")
	var ochre:=Color("ffbd51")
	var neck:=Vector2(0,1)
	var hip:=Vector3(.65,1.13,0)
	var back:=Vector3(.0,1.17,0)
	var chest:=Vector3(-.69,1.26,0)
	var throat:=Vector3(-1.01,1.66,0)
	var head:=Vector3(-1.36,2.75,0)
	var cheek:=Vector3(-1.62,2.76,0)
	_section(r,hip,back,.45,.57,teal)
	_section(r,back,chest,.57,.44,teal)
	_section(r,hip,Vector3(1.5,1.01,0),.45,.19,teal)
	_section(r,Vector3(1.5,1.01,0),Vector3(2.9,.81,0),.19,.01,ochre)
	_section(r,chest,throat,.44,.28,teal,Vector2.ZERO,neck)
	_section(r,throat,head,.28,.19,teal,neck,neck)
	_section(r,head+Vector3(.16,.02,0),head,.0,.23,teal,neck,neck)
	_section(r,head,cheek,.23,.22,teal,neck,neck)
	_section(r,cheek,cheek+Vector3(-.26,-.04,0),.22,.12,ochre,neck,neck)
	_section(r,cheek+Vector3(-.26,-.04,0),cheek+Vector3(-.28,-.04,0),.12,.0,ochre,neck,neck)
	for sign_z in [-1,1]:
		var eye:=head+Vector3(-.19,.032,.205*sign_z)
		_section(r,eye-Vector3(.035,0,0),eye+Vector3(.055,0,0),.075,.064,Color("162b40"),neck,neck)
		for sign_x in [-1,1]:
			var knee:=Vector3(sign_x*.63,.53,sign_z*.31)
			var foot:=knee+Vector3(-.05,-.56,0)
			var limb:=Vector2(sign_x*sign_z,0)
			_section(r,knee+Vector3(.0,.63,0),knee,.24,.14,teal,Vector2.ZERO,.47*limb)
			_section(r,knee,foot,.14,.17,teal.darkened(.18),.47*limb,limb)
	for i in 8:
		var x:=-.7+.23*i
		var point:=Vector3(x,1.7-.41*x*x,0)
		_section(r,point-Vector3.UP*.13,point+Vector3(.082,.20,0),.14,.005,ochre)
	_migration=_wild_batch(r,10,"Tidewatch herd")
	r=Ribbon.new()
	_section(r,Vector3(0,0,-.21),Vector3(0,0,.25),.11,.03,Color("f0ede0"))
	for side in [-1,1]:
		var a:=Vector3(.04*side,.02,-.14)
		var b:=Vector3(.04*side,.0,.14)
		var c:=Vector3(.38*side,.055,.094)
		var d:=Vector3(.36*side,.055,-.17)
		r.quad(a,b,c,d,Color("ffede0"),Color("fcab48"),1.,1.)
		r.quad(d,c,Vector3(.78*side,0,.19),Vector3(.68*side,0,.018),Color("2f506e"),Color("19294c"),1.,1.)
	r.leaf(Vector3(0,0,-.35),Vector3(-.078,.07,-.19),Vector3(.078,.07,-.19),ochre,ochre)
	_birds=_wild_batch(r,16,"Shore birds")
	var stars:=Ribbon.new()
	var rng:=RandomNumberGenerator.new()
	rng.seed=7391
	for i in 450:
		var yaw:=rng.randf()*TAU
		var p:=Vector3(sin(yaw),rng.randf_range(.04,1.08),cos(yaw)).normalized()*104.
		var right:=Vector3(cos(yaw),0,-sin(yaw))*rng.randf_range(.069,.20)
		var up:=right.cross(p).normalized()*right.length()
		stars.quad(p-right,p+up,p+right,p-up,Color("a4cafd"),Color("fff7ef"))
	_stars=_patch(stars.v,stars.uv,stars.col,_material(STARS))
	_stars.name="Night sky"

const STARS:="""
shader_type spatial;
render_mode unshaded,cull_disabled,fog_disabled;
uniform float tick;
uniform float detail;
uniform float breeze;
uniform float flash;
uniform float squall;
void fragment() {
	ALBEDO=COLOR.rgb*(.85+.14*sin(tick*1.9+VERTEX.x))*(1.-.94*squall);
}
"""

func _hide_crossing() -> void:
	_on_shore=false
	_family.resize(4)
	_family.fill(Vector4(200.,200.,1.,1.))
	if _ground: _ground.set_shader_parameter("family",_family)

func _reset_wildlife() -> void:
	_hide_crossing()
	_lift_at=20.+float(_variant%8)
	_wave=0
	_flight=-1.
	flock=0
	herd=0
	_march=0.
	_crossing=111.6+float(_variant%4)*.69
	_herd_count=3+_variant%2
	_pace=[.78,1.0,.62,.18][_period]
	if _birds: _birds.visible_instance_count=0
	if _migration: _migration.visible_instance_count=0

func _wildlife(dt:float,rider:Vector3,speed:float) -> void:
	var s:=-rider.z
	_stars.position=rider
	if reduced:
		if _on_shore: _hide_crossing()
		_birds.visible_instance_count=0
		_migration.visible_instance_count=0
		flock=0
		herd=0
		return
	if _flight<0. and s>_lift_at-6.2-clampf(speed,0.,8.)*.89: _flight=.0
	flock=clampf(1.-_flight*.68,0,1) if _flight>=0 else .0
	if _flight>=0: _flight+=dt
	var birds:=0
	if _wave<2 and absf(_lift_at-s)<29.:
		var side:=1. if (_variant+_wave)%2==0 else -1.
		for i in 8+4*_grade:
			var t:=maxf(.0,_flight-.06*(i%7))
			var station:=_lift_at+sin(i*4.6)*1.17
			var x:=Land.center(station)+side*(1.3+(i%6)*.47)
			var p:=Vector3(x,Land.surface(station,x)+.16,-station)
			var direction:=Vector3(-side*(2.5+sin(i)*2.1),1.7+sin(i*2.7)*.77,-3.3-cos(i))
			p+=direction*t+Vector3(.45*wind,1.15,0)*minf(1.,t*1.7)
			var b:=Basis(Vector3.UP,atan2(-direction.x,-direction.z))
			b=b.rotated(Vector3.FORWARD,.24*sin(t*3.+i)*smoothstep(0,.35,t))
			b=b.scaled(Vector3.ONE*(.53+.13*sin(i*3.1)))
			_birds.set_instance_transform(i,Transform3D(b,p))
			_birds.set_instance_custom_data(i,Color(fposmod(i*.487,1.),smoothstep(.0,.16,t),.81+sin(i)*.175,1.))
			birds+=1
	_birds.visible_instance_count=birds
	if _flight>6. or s>_lift_at+28.:
		_wave+=1
		_lift_at=158.+float(_variant%5)
		_flight=-1.
		if _wave>=2: _lift_at=999.
	# Grazing on the west ridge before and after the crossing.
	var n:=0
	for ridge:float in [40.,171.]:
		if s<ridge-52. or s>ridge+11.: continue
		for i in 3:
			var station:=ridge+i*5.6
			var offset:=-14.4-.54*i+sin(_clock*.20*_pace+i)*1.32
			var scale:=1.96 if i!=1 else 1.12
			_dino(n,station,offset,scale,.17*_pace,(_clock*.39*_pace+i*.31),.42*sin(i+_clock*.14*_pace))
			n+=1
	# The second family cools off beyond the ford where there are no palms.
	# Angling the faces offshore leaves the widest possible rider line free.
	if s>=12. and s<76.:
		for i in 3:
			var station:=56.+i*5.8
			var offset:=14.8+.48*sin(.16*_clock*_pace+2.7*i)
			_dino(n,station,offset,1.56 if i!=1 else 1.03,.075*_pace,.15*_clock*_pace+.53*i,2.77+.22*sin(.31*_clock*_pace+i))
			n+=1
	if s>=_crossing-33.:
		# With a fast rider the last calf still clears the entire playable lane.
		_march=clampf(maxf(_march+dt*.153,1.-(_crossing-7.5-s)/25.5),0,1)
	herd=maxf(0.,sin(_march*PI))
	if s>=_crossing-52. and s<_crossing+9.:
		for i in _herd_count:
			var scale:=.71 if i==_herd_count-1 else 1.18
			var offset:=lerpf(10.+i*1.84,-18.+i*1.42,_march)
			var station:=_crossing+sin(i*4.7)*1.56+i*.18
			var moving:=smoothstep(.0,.035,_march)*(1.-smoothstep(.92,1.,_march))
			_dino(n,station,offset,scale,moving,-offset/(2.42*scale),.06*cos(i))
			_family[i]=Vector4(Land.center(station)+offset,-station,.69/scale,1.34/scale)
			n+=1
		_on_shore=true
		_ground.set_shader_parameter("family",_family)
	elif _on_shore: _hide_crossing()
	_migration.visible_instance_count=n

func _dino(n:int,station:float,offset:float,size:float,moving:float,phase:float,yaw:float) -> void:
	var x:=Land.center(station)+offset
	var h:=Land._side_height(station,offset)
	var slope:=atan2(Land._side_height(station,offset+.77)-Land._side_height(station,offset-.77),1.54)
	var b:=Basis(Vector3.BACK,slope)*Basis(Vector3.UP,yaw)
	_migration.set_instance_transform(n,Transform3D(b.scaled(Vector3.ONE*size),Vector3(x,h,-station)))
	_migration.set_instance_custom_data(n,Color(fposmod(phase,1.),moving,.084*n,.0))
