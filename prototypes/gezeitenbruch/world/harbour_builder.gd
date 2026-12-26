extends RefCounted
## Original procedural harbour kit. All dimensions in metres; deck surface y=1.5.
## The builder owns STATIC scenery only. Movement, water and the camera live elsewhere.

static var _box_meshes: Dictionary = {}

static func build(parent: Node3D) -> Dictionary:
	var root := Node3D.new()
	root.name = "HarbourArchitecture"
	parent.add_child(root)
	var rng := RandomNumberGenerator.new()
	rng.seed = 713042
	var m := _materials()
	var lights: Array[OmniLight3D] = []
	_build_quay(root, m, rng)
	_build_workshop(root, m)
	_build_pier(root, m)
	_build_crane(root, m)
	_build_background(root, m, rng)
	_build_waterline_weathering(root, m, rng)
	_build_workshop_details(root, m)
	# Lighting is attached to physical lanterns, not arbitrary floating points.
	for position in [Vector3(-8.4, 1.5, -3.4), Vector3(8.7, 1.5, 1.7), Vector3(8.7, 1.5, -10.6), Vector3(5.5, 1.5, 10.8)]:
		lights.append(_lantern(root, position, m, 3.25))
	lights.append(_wall_lantern(root, Vector3(-2.87, 4.55, 3.6), m))
	# Small cargo dressing stays outside the interaction test lane.
	_crate(root, Vector3(-7.3, 1.5, 1.35), Vector3(1.05, 1.0, .85), m, .14)
	_crate(root, Vector3(-8.2, 1.5, 1.2), Vector3(.72, .68, .68), m, -.09)
	_crate(root, Vector3(-7.25, 2.5, 1.3), Vector3(.8, .64, .64), m, -.04, false)
	_barrel(root, Vector3(6.6, 1.5, 9.75), m, true)
	_barrel(root, Vector3(7.7, 1.5, 10.0), m, true)
	_barrel(root, Vector3(-3.7, 1.5, 10.4), m, true)
	_crate(root, Vector3(-5.2, 1.5, 10.6), Vector3(1.35, 1.0, .95), m, .04)
	_coil(root, Vector3(6.45, 1.62, -3.1), .36, m.rope)
	_coil(root, Vector3(8.9, 1.62, -8.0), .28, m.rope)
	return {"root": root, "lights": lights, "deck_y": 1.5,
		"bounds": Rect2(Vector2(-9.0, -4.0), Vector2(18.0, 16.0)),
		"materials": m, "static_only": true}

static func _materials() -> Dictionary:
	var materials := {}
	# Grain runs along the boards. Close-valued colours avoid a random parquet pattern.
	materials.wood = _pbr("Salt-weathered oak", Color("51483c"), Color("79694f"), .77, false, 68, Vector3(3.2, 2.2, .19))
	materials.wood_dark = _pbr("Damp oak", Color("4b4339"), Color("716048"), .66, false, 68, Vector3(3.2, 2.2, .19))
	materials.wood_light = _pbr("Worn timber edges", Color("594d3e"), Color("817056"), .8, false, 72, Vector3(3.2, 2.2, .19))
	materials.wood_cross = materials.wood.duplicate()
	materials.wood_cross.uv1_scale = Vector3(.19, 2.2, 3.2)
	materials.stone = _pbr("Salt limestone", Color("53605b"), Color("7e867a"), .86, false, 25, Vector3(1.3, 1.3, 1.3))
	materials.stone_dark = _pbr("Damp quay stones", Color("34413e"), Color("55605a"), .66, false, 37, Vector3(1.1, 1.1, 1.1))
	materials.brick = _pbr("Old workshop brick", Color("654535"), Color("89654c"), .9, false, 120, Vector3(1.4, 1.4, 1.4))
	materials.mortar = _solid(Color("454745"), .91)
	materials.iron = _pbr("Weathered painted iron", Color("293e42"), Color("485d5d"), .52, true, 250, Vector3(2.4, 2.4, 2.4))
	# Rust and slate are dielectric surfaces, not polished metal.
	materials.rust = _pbr("Iron oxide", Color("573d2f"), Color("8d583b"), .92, false, 11, Vector3(1.6, 1.6, 1.6))
	materials.roof = _pbr("Blue-grey slate", Color("293c45"), Color("465762"), .86, false, 195, Vector3(1.5, 1.5, 1.5))
	materials.rope = _pbr("Tarred natural rope", Color("776b50"), Color("a4926c"), .94, false, 84, Vector3(5.0, 5.0, 5.0))
	materials.white = _pbr("Lighthouse limewash", Color("a0aaa1"), Color("bfc4b6"), .88, false, 325, Vector3(.9, .9, .9))
	materials.red = _pbr("Faded red paint", Color("633d32"), Color("91583f"), .72, false, 128, Vector3(1.4, 1.4, 1.4))
	materials.glass = _solid(Color("c69a62"), .25, false)
	materials.glass.emission_enabled = true
	materials.glass.emission = Color("d99143")
	materials.glass.emission_energy_multiplier = .7
	materials.dark_glass = _solid(Color("263b40"), .23)
	materials.dark_glass.metallic_specular = .45
	materials.sign = _solid(Color("b8aa87"), .86)
	materials.algae = _pbr("Tidal algae", Color("263c2d"), Color("52634a"), .7, false, 429, Vector3(2.2, 2.2, 2.2))
	materials.tidal_stain = _tidal_stain_material()
	materials.puddle = _puddle_material()
	materials.canvas = _pbr("Oiled canvas",Color("596257"),Color("798375"),.94,false,82,Vector3(2.6,2.6,2.6))
	return materials

static func _pbr(label: String, dark: Color, light: Color, roughness: float, metallic: bool, seed_value: int, scale_value: Vector3) -> StandardMaterial3D:
	var noise := FastNoiseLite.new()
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.seed = seed_value
	noise.frequency = .018
	noise.fractal_octaves = 3
	noise.fractal_gain = .52
	var gradient := Gradient.new()
	gradient.colors = PackedColorArray([dark, dark.lerp(light, .36), light])
	gradient.offsets = PackedFloat32Array([0.0, .51, 1.0])
	var texture := NoiseTexture2D.new()
	texture.width = 256
	texture.height = 256
	texture.noise = noise
	texture.seamless = true
	texture.color_ramp = gradient
	var normal := NoiseTexture2D.new()
	normal.width = 256
	normal.height = 256
	var micro_noise := FastNoiseLite.new()
	micro_noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	micro_noise.seed = seed_value + 481
	micro_noise.frequency = .075
	micro_noise.fractal_octaves = 2
	normal.noise = micro_noise
	normal.seamless = true
	normal.as_normal_map = true
	normal.bump_strength = .65
	var rough_noise := NoiseTexture2D.new()
	rough_noise.width = 128
	rough_noise.height = 128
	rough_noise.noise = noise
	rough_noise.seamless = true
	var rough_ramp := Gradient.new()
	rough_ramp.colors = PackedColorArray([Color(.84,.84,.84), Color(1,1,1)])
	rough_noise.color_ramp = rough_ramp
	var material := StandardMaterial3D.new()
	material.resource_name = label
	material.albedo_texture = texture
	material.roughness = roughness
	material.roughness_texture = rough_noise
	material.normal_enabled = true
	material.normal_texture = normal
	material.normal_scale = .25
	material.metallic = .45 if metallic else 0.0
	material.metallic_specular = .36
	material.uv1_triplanar = true
	material.uv1_world_triplanar = true
	material.uv1_scale = scale_value
	material.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	return material

static func _solid(color: Color, roughness: float, metallic: bool = false) -> StandardMaterial3D:
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = roughness
	material.metallic = .8 if metallic else 0.0
	return material

static func _tidal_stain_material() -> ShaderMaterial:
	var shader:=Shader.new()
	shader.code="""shader_type spatial;
render_mode cull_disabled;
varying vec3 world_position;
float hash2(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float grain(vec2 p) {
    vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(hash2(i),hash2(i+vec2(1.0,0.0)),f.x),mix(hash2(i+vec2(0.0,1.0)),hash2(i+vec2(1.0)),f.x),f.y);
}
void vertex() { world_position=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; }
void fragment() {
    float coarse=grain(world_position.xz*4.4+vec2(world_position.y*1.7));
    float fine=grain(world_position.xz*31.0+vec2(world_position.y*43.0));
    float upper_edge=0.1+coarse*0.43;
    if (world_position.y>upper_edge || fine<0.12) { discard; }
    ALBEDO=mix(vec3(0.052,0.09,0.066),vec3(0.19,0.23,0.12),coarse*0.6+fine*0.4);
    ROUGHNESS=0.72+fine*0.18;
    METALLIC=0.0;
    SPECULAR=0.3;
}
"""
	var material:=ShaderMaterial.new()
	material.shader=shader
	return material

static func _puddle_material() -> ShaderMaterial:
	var shader:=Shader.new()
	shader.code="""shader_type spatial;
varying vec3 world_position;
void vertex() { world_position=(MODEL_MATRIX*vec4(VERTEX,1.0)).xyz; }
void fragment() {
    float variation=sin(world_position.x*2.7+sin(world_position.z*3.1))*0.5+0.5;
    ALBEDO=mix(vec3(0.035,0.045,0.038),vec3(0.055,0.064,0.048),variation);
    METALLIC=0.0;
    ROUGHNESS=0.18+variation*0.12;
    SPECULAR=0.52;
}
"""
	var material:=ShaderMaterial.new()
	material.shader=shader
	return material

static func _build_waterline_weathering(parent:Node3D,m:Dictionary,rng:RandomNumberGenerator)->void:
	# Ragged, height-limited algae at the tidal line. This is static weathering,
	# not a second animated ocean surface or a claim of biological simulation.
	_box(parent,"TidalGrowthFront",Vector3(0,.05,-4.142),Vector3(17.9,.95,.012),m.tidal_stain,.001)
	for side in [-1,1]:
		_box(parent,"TidalGrowthSide",Vector3(side*9.142,.05,4),Vector3(.012,.95,15.95),m.tidal_stain,.001)
	for x in [-8.4,-5.6,-2.8,0.0,2.8,5.6,8.4]:
		_cylinder(parent,"WetPilingTidalBand",Vector3(x,.05,-4.3),.181,.194,.48,m.algae)
	for z in [-4.3,-7.2,-10.0,-12.7]:
		for x in [7.05,9.95]:
			_cylinder(parent,"PierTidalBand",Vector3(x,.06,z),.199,.21,.53,m.algae)
	# Small irregular films lie in low spots near the edge; most timber stays rough.
	for entry in [Vector4(-2.52,7.15,.42,1.25),Vector4(6.6,2.6,.57,1.35),Vector4(-4.4,.15,.65,.82),Vector4(7.9,-11.7,.35,.7)]:
		var tool:=SurfaceTool.new()
		tool.begin(Mesh.PRIMITIVE_TRIANGLES)
		var outline:Array[Vector3]=[]
		for index in range(18):
			var angle:=TAU*index/18.0
			var radius:=rng.randf_range(.77,1.0)
			outline.append(Vector3(cos(angle)*entry.z*radius,0,sin(angle)*entry.w*radius))
		for index in range(outline.size()):
			_tri(tool,Vector3.ZERO,outline[index],outline[(index+1)%outline.size()],Vector3.UP)
		var film:=MeshInstance3D.new()
		film.name="LocalWetFilm"
		film.mesh=tool.commit()
		film.material_override=m.puddle
		film.position=Vector3(entry.x,1.504,entry.y)
		film.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		parent.add_child(film)
	# Scale reference: a physically placed tide staff, visible from the west side.
	_box(parent,"TideStaff",Vector3(7.0,.62,-6.1),Vector3(.12,2.8,.24),m.white,.012)
	for mark in range(18):
		var width:=.19 if mark%5==0 else .11
		_box(parent,"TideGraduation",Vector3(6.932,-.62+mark*.15,-6.1),Vector3(.014,.025,width),m.iron,.002)
	for value in range(3):
		var number:=Label3D.new()
		number.text=str(value)
		number.position=Vector3(6.917,-.54+value*.75,-6.1)
		number.rotation.y=-PI/2
		number.pixel_size=.002
		number.font_size=42
		number.modulate=Color("243b36")
		number.outline_size=0
		parent.add_child(number)

static func _build_workshop_details(parent:Node3D,m:Dictionary)->void:
	# Details follow the real facade and leave the centre/right walking lanes free.
	_segment(parent,Vector3(-2.76,1.66,8.75),Vector3(-2.76,5.5,8.75),.057,m.iron)
	_segment(parent,Vector3(-2.76,5.5,8.75),Vector3(-2.98,5.63,8.75),.057,m.iron)
	for height in [2.05,3.35,4.7]:
		_torus(parent,Vector3(-2.76,height,8.75),.058,.075,m.rust)
	_box(parent,"EavesGutter",Vector3(-2.72,5.52,6),Vector3(.15,.16,6.4),m.iron,.03)
	_box(parent,"ServiceFuseBox",Vector3(-2.75,2.63,8.05),Vector3(.19,.42,.3),m.iron,.025)
	_segment(parent,Vector3(-2.78,1.58,8.05),Vector3(-2.78,2.43,8.05),.022,m.iron)
	_segment(parent,Vector3(-2.78,2.83,8.05),Vector3(-2.78,4.8,8.05),.022,m.iron)
	# A small canvas awning, with actual supports and a rolled outer edge.
	var awning:=_box(parent,"WorkshopCanvasAwning",Vector3(-2.5,4.58,6.0),Vector3(.95,.035,3.55),m.canvas,.008)
	awning.rotation.z=-.16
	for z in [4.25,7.75]:
		_segment(parent,Vector3(-2.89,4.05,z),Vector3(-2.0,4.5,z),.027,m.iron)
		_segment(parent,Vector3(-2.9,4.66,z),Vector3(-2.0,4.5,z),.027,m.iron)
	_segment(parent,Vector3(-2.03,4.51,4.22),Vector3(-2.03,4.51,7.78),.045,m.canvas)
	for radius in [.31,.265,.22]:
		_torus(parent,Vector3(-2.74,2.6,3.65),radius-.025,radius,m.rope,Vector3(0,0,PI/2))
	_rope(parent,[Vector3(-2.74,2.5,3.78),Vector3(-2.72,1.95,3.87),Vector3(-2.68,1.57,3.71)],.023,m.rope)
	_segment(parent,Vector3(-2.64,1.66,7.8),Vector3(-2.79,3.07,7.9),.022,m.wood_light)
	_box(parent,"WorkshopBroom",Vector3(-2.64,1.64,7.8),Vector3(.28,.2,.1),m.rope,.02)
	# Sparse overhead working cable gives depth without covering the camera or path.
	_rope(parent,[Vector3(-2.8,5.3,1.65),Vector3(2.8,4.85,1.65),Vector3(8.7,4.78,1.65)],.013,m.iron)

static func _weathered_rock(seed_value:int)->ArrayMesh:
	var sphere:=SphereMesh.new()
	sphere.radius=1.0
	sphere.height=2.0
	sphere.radial_segments=32
	sphere.rings=18
	var arrays:=sphere.surface_get_arrays(0)
	var vertices:PackedVector3Array=arrays[Mesh.ARRAY_VERTEX]
	var noise:=FastNoiseLite.new()
	noise.seed=seed_value
	noise.noise_type=FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.frequency=2.5
	noise.fractal_octaves=3
	for index in range(vertices.size()):
		var original:=vertices[index]
		var broad:=noise.get_noise_3dv(original)
		var fine:=noise.get_noise_3dv(original*3.3)
		vertices[index]=original*(1.0+broad*.25+fine*.065)
	arrays[Mesh.ARRAY_VERTEX]=vertices
	var raw:=ArrayMesh.new()
	raw.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	var tool:=SurfaceTool.new()
	tool.create_from(raw,0)
	tool.generate_normals()
	tool.generate_tangents()
	return tool.commit()

static func _build_quay(parent: Node3D, m: Dictionary, rng: RandomNumberGenerator) -> void:
	_box(parent, "QuayFoundation", Vector3(0, -.02, 4), Vector3(18, 2.8, 16), m.stone_dark, .035)
	_static_box(parent, "MainDeckCollision", Vector3(0, 1.0, 4), Vector3(18, 1.0, 16))
	var transforms: Array = [[],[],[]]
	var nail_transforms: Array[Transform3D] = []
	for column in range(40):
		var z_start := -3.99
		var first := true
		while z_start < 11.96:
			var board_length := rng.randf_range(2.4,4.2)
			if first:
				board_length = rng.randf_range(.8,3.8)
				first = false
			board_length = minf(board_length,11.98-z_start)
			if board_length < .03: break
			var pos := Vector3(-8.77+column*.45,1.44,z_start+board_length*.5)
			var selection := 0
			var tone := rng.randf()
			if tone < .17: selection = 1
			elif tone > .85: selection = 2
			transforms[selection].append(Transform3D(Basis.from_scale(Vector3(1,1,board_length-.018)),pos))
			for offset in [-board_length*.5+.09,board_length*.5-.09]:
				for side in [-.12,.12]:
					nail_transforms.append(Transform3D(Basis.IDENTITY,pos+Vector3(side,.068,offset)))
			z_start += board_length
	for index in range(3):
		_batch(parent, "DeckPlanks" + str(index), _beveled_box(Vector3(.428,.12,1.0), .009), transforms[index], [m.wood,m.wood_dark,m.wood_light][index])
	var nail_mesh := CylinderMesh.new()
	nail_mesh.top_radius = .014
	nail_mesh.bottom_radius = .014
	nail_mesh.height = .008
	nail_mesh.radial_segments = 8
	_batch(parent, "DeckFasteners", nail_mesh, nail_transforms, m.iron)
	# The masonry is volumetric and staggered. A continuous collider keeps walking stable.
	var stone_transforms: Array[Transform3D] = []
	for row in range(4):
		for column in range(16):
			stone_transforms.append(Transform3D(Basis.IDENTITY, Vector3(-8.5 + column * 1.13 + (row % 2) * .32, -.66 + row * .54, -4.015)))
	_batch(parent, "FrontMasonry", _beveled_box(Vector3(1.08,.51,.22), .04), stone_transforms, m.stone)
	for side in [-1,1]:
		var side_blocks: Array[Transform3D] = []
		for row in range(4):
			for column in range(14):
				side_blocks.append(Transform3D(Basis.IDENTITY, Vector3(side * 9.015, -.66 + row * .54, -3.44 + column * 1.13 + (row % 2) * .22)))
		_batch(parent, "SideMasonry", _beveled_box(Vector3(.22,.51,1.08), .04), side_blocks, m.stone)
	_box(parent, "QuayFrontFascia", Vector3(0,1.35,-4.12), Vector3(18.2,.3,.22), m.wood_dark, .018)
	for x in [-8.4,-5.6,-2.8,0.0,2.8,5.6,8.4]:
		_cylinder(parent, "QuayPiling", Vector3(x,.0,-4.3), .16, .19, 3.4, m.wood_dark)
		_cylinder(parent, "PilingCap", Vector3(x,1.72,-4.3), .2, .2, .08, m.iron)
		_torus(parent, Vector3(x,1.31,-4.3), .185, .229, m.rope)
	for x in [-8.4,-4.2,0.0,4.2,8.4]:
		_box(parent, "RearRailingPost", Vector3(x,2.04,11.93), Vector3(.15,1.1,.15), m.wood, .015)
	for y in [1.86,2.48]:
		_box(parent, "RearRailing", Vector3(0,y,11.93), Vector3(17,.1,.11), m.wood, .01)
	_static_box(parent, "RearRailCollision", Vector3(0,2.0,12.05), Vector3(18,1.2,.25))
	_rope(parent, [Vector3(-8.4,1.95,-4.3),Vector3(-7,1.6,-4.3),Vector3(-5.6,1.95,-4.3)], .035, m.rope)
	_rope(parent, [Vector3(5.6,1.95,-4.3),Vector3(6.4,1.62,-4.3),Vector3(7.25,1.95,-4.3)], .035, m.rope)

static func _build_pier(parent: Node3D, m: Dictionary) -> void:
	_static_box(parent, "EastPierCollision", Vector3(8.5,1.2,-8.5), Vector3(3,.6,9))
	_box(parent, "PierFrame", Vector3(8.5,1.23,-8.5), Vector3(3.08,.44,9.15), m.wood_dark, .02)
	var rows: Array[Transform3D] = []
	for index in range(24):
		rows.append(Transform3D(Basis.IDENTITY, Vector3(8.5,1.44,-4.2-index*.37)))
	_batch(parent, "PierPlanks", _beveled_box(Vector3(2.99,.12,.348), .012), rows, m.wood_cross)
	for z in [-4.3,-7.2,-10.0,-12.7]:
		for x in [7.05,9.95]:
			_cylinder(parent, "PierPiling", Vector3(x,-.25,z), .18, .22, 3.7, m.wood_dark)
			_cylinder(parent, "PierPileCap", Vector3(x,1.65,z), .22, .22, .1, m.iron)
			_torus(parent, Vector3(x,1.33,z), .21, .25, m.rope)
	for z in [-5.0,-11.8]:
		_bollard(parent, Vector3(7.35,1.55,z), m)
		_bollard(parent, Vector3(9.65,1.55,z), m)
	# The outward edge is protected; the basin edge stays accessible for boarding.
	for z in [-5.0,-7.4,-9.8,-12.2]:
		_box(parent, "PierRailPost", Vector3(9.8,2.02,z), Vector3(.12,.95,.12), m.iron, .015)
	for y in [1.8,2.43]:
		_box(parent, "PierHandrail", Vector3(9.8,y,-8.6), Vector3(.1,.09,7.3), m.iron, .012)
	_static_box(parent, "PierOuterRailCollision", Vector3(9.9,2.0,-8.5), Vector3(.2,1.0,9))

static func _build_workshop(parent: Node3D, m: Dictionary) -> void:
	var workshop := Node3D.new()
	workshop.name = "EastWorkshop"
	workshop.position = Vector3(-6,1.5,6)
	parent.add_child(workshop)
	# Main hull is split around the real door opening.
	_box(workshop, "WestWall", Vector3(-2.95,1.95,0), Vector3(.26,3.9,6.1), m.brick, .025, true)
	_box(workshop, "EastWall", Vector3(2.95,1.95,0), Vector3(.26,3.9,6.1), m.brick, .025, true)
	_box(workshop, "RearWall", Vector3(0,1.95,2.95), Vector3(5.9,3.9,.26), m.brick, .025, true)
	_box(workshop, "FrontLeft", Vector3(-1.95,1.95,-2.95), Vector3(2.05,3.9,.26), m.brick, .025, true)
	_box(workshop, "FrontRight", Vector3(1.95,1.95,-2.95), Vector3(2.05,3.9,.26), m.brick, .025, true)
	_box(workshop, "DoorLintelWall", Vector3(0,3.35,-2.95), Vector3(1.85,1.2,.26), m.brick, .025, true)
	_box(workshop, "WorkshopFloor", Vector3(0,-.02,0), Vector3(5.9,.1,5.9), m.wood_dark, .01)
	# Low relief mortar courses give the wall a physical scale without thousands of bricks.
	var courses: Array[Transform3D] = []
	for row in range(12):
		courses.append(Transform3D(Basis.IDENTITY,Vector3(3.087,.2+row*.3,0)))
	_batch(workshop,"EastMortarCourses",_beveled_box(Vector3(.012,.018,6.04),.003),courses,m.mortar)
	var verticals: Array[Transform3D] = []
	for row in range(12):
		for col in range(9):
			verticals.append(Transform3D(Basis.IDENTITY,Vector3(3.09,.34+row*.3,-2.8+col*.66+(row%2)*.22)))
	_batch(workshop,"EastBrickJoints",_beveled_box(Vector3(.014,.27,.018),.003),verticals,m.mortar)
	for x in [-3.1,3.1]:
		for z in [-3.1,3.1]:
			_box(workshop,"StructuralTimber",Vector3(x,2.0,z),Vector3(.22,4.0,.22),m.wood_dark,.018)
	for y in [.18,3.8]:
		_box(workshop,"EastTimberBelt",Vector3(3.11,y,0),Vector3(.18,.18,6.3),m.wood_dark,.014)
		_box(workshop,"FrontTimberBelt",Vector3(0,y,-3.11),Vector3(6.3,.18,.18),m.wood_dark,.014)
	for side in [-1.0,1.0]:
		var roof := _box(workshop,"SlateRoof",Vector3(side*1.53,4.57,0),Vector3(3.5,.15,6.65),m.roof,.02)
		roof.rotation.z = -side * .42
		var roof_basis := Basis(Vector3(0,0,1),-side*.42)
		var slates: Array[Transform3D] = []
		for row in range(7):
			for column in range(17):
				var local := Vector3(-1.45+row*.48,.105,-3.12+column*.39)
				if row%2==1 and column>0 and column<16: local.z+=.13
				slates.append(Transform3D(roof_basis,Vector3(side*1.53,4.57,0)+roof_basis*local))
		_batch(workshop,"OverlappingSlateTiles",_beveled_box(Vector3(.5,.035,.385),.008),slates,m.roof)
	_gable(workshop,-3.04,m.wood)
	_gable(workshop,3.04,m.wood)
	_box(workshop,"RidgeCap",Vector3(0,5.33,0),Vector3(.22,.16,6.8),m.roof,.035)
	for x in [-1.0,1.0]:
		_box(workshop,"DoorFrame",Vector3(x,1.35,-3.17),Vector3(.18,2.7,.22),m.wood_light,.015)
	_box(workshop,"DoorHeader",Vector3(0,2.7,-3.17),Vector3(2.2,.2,.22),m.wood_light,.015)
	# A partially open actual door leaves a usable entry, with handle and cross-brace.
	var door := Node3D.new()
	door.position=Vector3(-.92,0,-3.19)
	door.rotation.y=-1.24
	workshop.add_child(door)
	_box(door,"OpenDoor",Vector3(.45,1.28,0),Vector3(.92,2.5,.1),m.wood_dark,.014)
	for y in [.34,2.1]:
		_box(door,"DoorBrace",Vector3(.45,y,-.09),Vector3(.86,.12,.08),m.iron,.009)
	_cylinder(door,"DoorHandle",Vector3(.74,1.3,-.13),.04,.04,.23,m.iron)
	_window(workshop,Vector3(-2.0,2.1,-3.11),0.0,m)
	_window(workshop,Vector3(2.0,2.1,-3.11),0.0,m)
	_window(workshop,Vector3(3.12,2.05,-1.7),-PI/2,m)
	_window(workshop,Vector3(3.12,2.05,.75),-PI/2,m)
	_box(workshop,"Chimney",Vector3(-1.7,5.1,1.9),Vector3(.68,2.0,.68),m.brick,.04)
	_box(workshop,"ChimneyCrown",Vector3(-1.7,6.12,1.9),Vector3(.85,.18,.85),m.stone,.025)
	_box(workshop,"EastSignBacking",Vector3(3.115,3.22,.0),Vector3(.1,.52,3.25),m.sign,.03)
	var sign:=Label3D.new()
	sign.name="WorkshopSign"
	sign.text="OSTWERFT 03"
	sign.position=Vector3(3.18,3.22,0)
	sign.rotation.y=PI/2
	sign.font_size=56
	sign.pixel_size=.004
	sign.modulate=Color("243b40")
	sign.outline_size=0
	sign.no_depth_test=false
	workshop.add_child(sign)
	# Interior structures are genuinely present behind the entrance.
	_box(workshop,"Workbench",Vector3(-1.7,.92,1.5),Vector3(1.7,.16,.75),m.wood,.015)
	for x in [-2.4,-1.0]:
		_box(workshop,"BenchLeg",Vector3(x,.43,1.5),Vector3(.12,.86,.6),m.wood_dark,.01)
	var inside:=OmniLight3D.new()
	inside.position=Vector3(0,2.8,0)
	inside.light_color=Color("ffc283")
	inside.light_energy=1.2
	inside.omni_range=3.6
	inside.shadow_enabled=true
	inside.add_to_group("harbour_local_lights")
	inside.set_meta("shadow_required",true)
	workshop.add_child(inside)

static func _window(parent:Node3D,position:Vector3,yaw:float,m:Dictionary)->void:
	var root:=Node3D.new()
	root.position=position
	root.rotation.y=yaw
	parent.add_child(root)
	_box(root,"WindowRecess",Vector3.ZERO,Vector3(1.2,1.45,.08),m.iron,.02)
	_box(root,"WindowPane",Vector3(0,0,-.06),Vector3(1.04,1.26,.025),m.glass,.005)
	for x in [-.61,0,.61]:
		_box(root,"WindowMullion",Vector3(x,0,-.1),Vector3(.065,1.54,.08),m.wood_dark,.008)
	for y in [-.74,0,.74]:
		_box(root,"WindowTransom",Vector3(0,y,-.1),Vector3(1.29,.065,.08),m.wood_dark,.008)
	_box(root,"WindowSill",Vector3(0,-.81,-.15),Vector3(1.45,.12,.35),m.stone,.025)

static func _gable(parent:Node3D,z:float,material:Material)->void:
	var tool:=SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	_tri(tool,Vector3(-3.1,3.88,z),Vector3(3.1,3.88,z),Vector3(0,5.25,z),Vector3(0,0,signf(z)))
	tool.generate_tangents()
	var mesh:=MeshInstance3D.new()
	mesh.name="TimberGable"
	mesh.mesh=tool.commit()
	mesh.material_override=material
	parent.add_child(mesh)

static func _build_crane(parent:Node3D,m:Dictionary)->void:
	var base:=Vector3(-6,1.5,-1.4)
	_box(parent,"CraneFoundation",base+Vector3(0,.15,0),Vector3(2.25,.3,2.25),m.stone,.04,true)
	_cylinder(parent,"CraneTurntable",base+Vector3(0,.43,0),.85,.94,.35,m.iron)
	for side in [-1,1]:
		_segment(parent,base+Vector3(side*.58,.6,.4),base+Vector3(side*.24,3.7,.0),.11,m.iron)
		_segment(parent,base+Vector3(side*.58,.6,-.4),base+Vector3(side*.24,3.7,.0),.11,m.iron)
	var start:=base+Vector3(0,3.0,0)
	var end:=base+Vector3(2.0,5.45,-4.6)
	_segment(parent,start,end,.13,m.iron)
	_segment(parent,start+Vector3(0,.65,0),end+Vector3(0,.08,0),.1,m.iron)
	for t in [.18,.4,.62,.84]:
		_segment(parent,start.lerp(end,t),start.lerp(end,t+.09)+Vector3(0,.4,0),.05,m.rust)
	_rope(parent,[base+Vector3(0,3.7,0),base+Vector3(.5,4.3,-1.5),end+Vector3(0,.25,0)],.029,m.rope)
	var load_point:=end+Vector3(0,-2.7,0)
	_rope(parent,[end,load_point],.025,m.rope)
	_torus(parent,load_point+Vector3(0,-.07,0),.09,.13,m.iron,Vector3(PI/2,0,0))
	# The hanging crate is static dressing, clearly separate from the movable test cart.
	_crate(parent,load_point+Vector3(0,-1.3,0),Vector3(1.1,1.05,1.1),m,.04,false)
	for x in [-.46,.46]:
		_rope(parent,[load_point,load_point+Vector3(x,-.31,-.42)],.024,m.rope)
		_rope(parent,[load_point,load_point+Vector3(x,-.31,.42)],.024,m.rope)
	_cylinder(parent,"WinchSpindle",base+Vector3(.76,1.35,.2),.24,.24,.55,m.rust,Vector3(0,0,PI/2))
	_torus(parent,base+Vector3(1.08,1.35,.2),.24,.31,m.iron,Vector3(0,0,PI/2))

static func _build_background(parent:Node3D,m:Dictionary,rng:RandomNumberGenerator)->void:
	var island:=Node3D.new()
	island.position=Vector3(-15,-.7,-29)
	island.name="LighthouseIsland"
	parent.add_child(island)
	for index in range(9):
		var rock:=MeshInstance3D.new()
		rock.mesh=_weathered_rock(610+index%4)
		rock.position=Vector3(rng.randf_range(-6,6),rng.randf_range(-.8,.4),rng.randf_range(-4,4))
		rock.scale=Vector3(rng.randf_range(3.5,5.5),rng.randf_range(2.4,3.8),rng.randf_range(3.4,5.2))
		rock.rotation.y=rng.randf()*TAU
		rock.material_override=m.stone_dark
		island.add_child(rock)
	var tower:=Node3D.new()
	tower.position=Vector3(0,2.5,0)
	island.add_child(tower)
	_cylinder(tower,"LighthousePlinth",Vector3(0,.22,0),1.7,1.9,.45,m.stone)
	_cylinder(tower,"LighthouseShaft",Vector3(0,4.25,0),.91,1.4,8.2,m.white)
	_cylinder(tower,"RedBand",Vector3(0,4.6,0),1.12,1.24,2.0,m.red)
	_cylinder(tower,"LanternBalcony",Vector3(0,8.4,0),1.4,1.25,.24,m.iron)
	_cylinder(tower,"LanternGlazing",Vector3(0,9.1,0),.83,.83,1.25,m.glass)
	_cylinder(tower,"LanternRoof",Vector3(0,10.0,0),0.0,1.35,.9,m.roof)
	_cylinder(tower,"RoofFinial",Vector3(0,10.62,0),.045,.07,.45,m.iron)
	for index in range(10):
		var angle:=index*TAU/10.0
		_segment(tower,Vector3(cos(angle)*.88,8.47,sin(angle)*.88),Vector3(cos(angle)*.88,9.75,sin(angle)*.88),.035,m.iron)
		_segment(tower,Vector3(cos(angle)*1.3,8.5,sin(angle)*1.3),Vector3(cos(angle)*1.3,9.05,sin(angle)*1.3),.028,m.iron)
	_torus(tower,Vector3(0,9.05,0),1.28,1.32,m.iron)
	var beacon:=OmniLight3D.new()
	beacon.position=Vector3(0,9.15,0)
	beacon.light_color=Color("ffd49a")
	beacon.light_energy=4
	beacon.omni_range=15
	beacon.shadow_enabled=false
	beacon.add_to_group("harbour_local_lights")
	tower.add_child(beacon)
	# A broken silhouette: working wharves, taller houses and pitched warehouse roofs.
	var building_widths := [4.1,3.6,5.8,4.4,5.2,3.4]
	var building_heights := [3.1,4.5,2.8,5.2,3.6,4.0]
	var waterfront_x := 11.6
	for index in range(6):
		var width:float=building_widths[index]
		var height:float=building_heights[index]
		var depth:=4.4+float(index%3)*.65
		var root:=Node3D.new()
		root.name="DistantHarbourBuilding"
		root.position=Vector3(waterfront_x+width*.5,1.0,-29.2-float(index%3)*1.3)
		root.rotation.y=-.035+float(index%3)*.035
		parent.add_child(root)
		var wall_material:Material=[m.brick,m.white,m.stone][index%3]
		_box(root,"WarehouseWalls",Vector3(0,height*.5,0),Vector3(width,height,depth),wall_material,.055)
		var rise:=width*.26
		var slope:=atan2(rise,width*.5)
		var roof_width:=sqrt(pow(width*.5,2)+rise*rise)+.22
		for side in [-1.0,1.0]:
			var roof:=_box(root,"PitchedWarehouseRoof",Vector3(side*width*.25,height+rise*.5,0),Vector3(roof_width,.14,depth+.45),m.roof,.035)
			roof.rotation.z=-side*slope
		for z_side in [-1.0,1.0]:
			var tool:=SurfaceTool.new()
			tool.begin(Mesh.PRIMITIVE_TRIANGLES)
			_tri(tool,Vector3(-width*.5,height,z_side*depth*.5),Vector3(width*.5,height,z_side*depth*.5),Vector3(0,height+rise,z_side*depth*.5),Vector3(0,0,z_side))
			tool.generate_tangents()
			var gable:=MeshInstance3D.new()
			gable.mesh=tool.commit()
			gable.material_override=wall_material
			root.add_child(gable)
		var storeys:=2 if height>3.5 else 1
		for storey in range(storeys):
			for window in range(3):
				var position:=Vector3(-width*.3+window*width*.3,.9+storey*1.65,depth*.5+.035)
				_box(root,"WindowSurround",position,Vector3(.63,1.02,.08),m.wood_dark,.016)
				var pane:Material=m.glass if (window+storey+index)%3==0 else m.dark_glass
				_box(root,"WindowGlass",position+Vector3(0,0,.048),Vector3(.49,.85,.025),pane,.005)
				_box(root,"WindowCrossbar",position+Vector3(0,0,.065),Vector3(.52,.05,.04),m.wood_dark,.007)
		_box(root,"WharfWalkway",Vector3(0,-.08,depth*.5+1.05),Vector3(width+.5,.25,1.8),m.wood_dark,.035)
		for x_side in [-1.0,1.0]:
			_cylinder(root,"HarbourTimberPile",Vector3(x_side*width*.4,-.7,depth*.5+1.6),.14,.18,2.6,m.wood_dark)
		if index%2==1:
			_box(root,"BrickChimney",Vector3(-width*.25,height+rise*.5+.55,-.6),Vector3(.45,1.45,.5),m.brick,.035)
		if index==2:
			_box(root,"LoadingDoor",Vector3(0,.95,depth*.5+.04),Vector3(1.35,1.9,.1),m.wood_dark,.02)
		waterfront_x+=width+.45

static func _crate(parent:Node3D,position:Vector3,size:Vector3,m:Dictionary,yaw:float=0.0,collision:bool=true)->void:
	var root:=Node3D.new()
	root.name="StaticCrate"
	root.position=position
	root.rotation.y=yaw
	parent.add_child(root)
	_box(root,"CrateBody",Vector3(0,size.y*.5,0),size,m.wood,.018,collision)
	for x in [-size.x*.44,size.x*.44]:
		for z in [-size.z*.51,size.z*.51]:
			_box(root,"CrateBatten",Vector3(x,size.y*.5,z),Vector3(.09,size.y+.03,.07),m.wood_light,.009)
	for y in [.07,size.y-.07]:
		for z in [-size.z*.52,size.z*.52]:
			_box(root,"CrateBand",Vector3(0,y,z),Vector3(size.x+.05,.09,.07),m.wood_light,.008)
	for x in [-size.x*.505,size.x*.505]:
		_box(root,"CrateSideBand",Vector3(x,size.y*.5,0),Vector3(.045,.07,size.z+.04),m.iron,.006)

static func _barrel(parent:Node3D,position:Vector3,m:Dictionary,collision:bool)->void:
	var root:=Node3D.new()
	root.name="StaticBarrel"
	root.position=position
	parent.add_child(root)
	# Multiple tapered rings create a rounded coopered silhouette.
	var radii:=[.35,.4,.43,.43,.4,.35]
	for index in range(5):
		_cylinder(root,"BarrelStaves",Vector3(0,.13+index*.23,0),radii[index+1],radii[index],.25,m.wood)
	for y in [.13,.38,.84,1.08]:
		_torus(root,Vector3(0,y,0),.397 if y>.2 and y<1.0 else .355,.423 if y>.2 and y<1.0 else .38,m.iron)
	_cylinder(root,"BarrelLid",Vector3(0,1.16,0),.35,.35,.035,m.wood_light)
	if collision:
		var body:=StaticBody3D.new()
		body.collision_layer=1
		var shape:=CollisionShape3D.new()
		var cylinder:=CylinderShape3D.new()
		cylinder.radius=.43
		cylinder.height=1.18
		shape.shape=cylinder
		shape.position.y=.59
		body.add_child(shape)
		root.add_child(body)

static func _lantern(parent:Node3D,position:Vector3,m:Dictionary,height:float)->OmniLight3D:
	var root:=Node3D.new()
	root.name="HarbourLantern"
	root.position=position
	parent.add_child(root)
	_cylinder(root,"LampFoot",Vector3(0,.08,0),.24,.3,.16,m.iron)
	_cylinder(root,"LampPost",Vector3(0,height*.5,0),.045,.075,height,m.iron)
	_static_box(root,"LampPostCollision",Vector3(0,height*.5,0),Vector3(.16,height,.16))
	var head:=Vector3(0,height,0)
	_cylinder(root,"LampGlass",head,.18,.16,.48,m.glass)
	_cylinder(root,"LampHood",head+Vector3(0,.32,0),.02,.29,.2,m.iron)
	_cylinder(root,"LampBase",head+Vector3(0,-.29,0),.22,.22,.07,m.iron)
	for index in range(4):
		var a:=TAU*index/4.0+.785
		_segment(root,head+Vector3(cos(a)*.17,-.25,sin(a)*.17),head+Vector3(cos(a)*.17,.25,sin(a)*.17),.018,m.iron)
	var lamp:=OmniLight3D.new()
	lamp.name="PracticalWarmLight"
	lamp.position=head
	lamp.light_color=Color("ffc17a")
	lamp.light_energy=1.7
	lamp.omni_range=7.5
	lamp.omni_attenuation=1.35
	lamp.shadow_enabled=true
	lamp.shadow_bias=.06
	lamp.add_to_group("harbour_local_lights")
	root.add_child(lamp)
	return lamp

static func _wall_lantern(parent:Node3D,position:Vector3,m:Dictionary)->OmniLight3D:
	_segment(parent,position+Vector3(-.15,.22,0),position+Vector3(.46,.22,0),.035,m.iron)
	_cylinder(parent,"WorkshopLampGlass",position+Vector3(.42,-.1,0),.19,.15,.45,m.glass)
	_cylinder(parent,"WorkshopLampHood",position+Vector3(.42,.22,0),.02,.26,.2,m.iron)
	var light:=OmniLight3D.new()
	light.position=position+Vector3(.45,-.08,0)
	light.light_color=Color("ffd09a")
	light.light_energy=1.6
	light.omni_range=6.5
	light.shadow_enabled=true
	light.add_to_group("harbour_local_lights")
	parent.add_child(light)
	return light

static func _bollard(parent:Node3D,position:Vector3,m:Dictionary)->void:
	_box(parent,"BollardFoot",position+Vector3(0,.04,0),Vector3(.48,.08,.42),m.iron,.025)
	_cylinder(parent,"Bollard",position+Vector3(0,.27,0),.1,.13,.46,m.iron)
	_cylinder(parent,"BollardCross",position+Vector3(0,.43,0),.09,.09,.5,m.iron,Vector3(0,0,PI/2))

static func _coil(parent:Node3D,position:Vector3,radius:float,material:Material)->void:
	for index in range(4):
		_torus(parent,position+Vector3(0,index*.017,0),radius-index*.041,radius-index*.041+.038,material)

static func _box(parent:Node3D,label:String,position:Vector3,size:Vector3,material:Material,bevel:float=.01,collision:bool=false)->MeshInstance3D:
	var instance:=MeshInstance3D.new()
	instance.name=label
	instance.mesh=_beveled_box(size,bevel)
	instance.material_override=material
	instance.position=position
	instance.layers=1
	parent.add_child(instance)
	if collision:
		_static_box(parent,label+"Collision",position,size)
	return instance

static func _static_box(parent:Node3D,label:String,position:Vector3,size:Vector3)->StaticBody3D:
	var body:=StaticBody3D.new()
	body.name=label
	body.position=position
	body.collision_layer=1
	body.collision_mask=0
	var shape:=CollisionShape3D.new()
	var box:=BoxShape3D.new()
	box.size=size
	shape.shape=box
	body.add_child(shape)
	parent.add_child(body)
	return body

static func _batch(parent:Node3D,label:String,mesh:Mesh,transforms:Array,material:Material)->void:
	if transforms.is_empty(): return
	var multi:=MultiMesh.new()
	multi.transform_format=MultiMesh.TRANSFORM_3D
	multi.mesh=mesh
	multi.instance_count=transforms.size()
	for index in range(transforms.size()):
		multi.set_instance_transform(index,transforms[index])
	var instance:=MultiMeshInstance3D.new()
	instance.name=label
	instance.multimesh=multi
	instance.material_override=material
	instance.layers=1
	parent.add_child(instance)

static func _cylinder(parent:Node3D,label:String,position:Vector3,top:float,bottom:float,height:float,material:Material,rotation:Vector3=Vector3.ZERO)->MeshInstance3D:
	var mesh:=CylinderMesh.new()
	mesh.top_radius=top
	mesh.bottom_radius=bottom
	mesh.height=height
	mesh.radial_segments=24
	var instance:=MeshInstance3D.new()
	instance.name=label
	instance.mesh=mesh
	instance.material_override=material
	instance.position=position
	instance.rotation=rotation
	instance.layers=1
	parent.add_child(instance)
	return instance

static func _segment(parent:Node3D,start:Vector3,end:Vector3,radius:float,material:Material)->void:
	var axis:=(end-start).normalized()
	var sideways:=axis.cross(Vector3.FORWARD).normalized()
	if sideways.length_squared()<.01:
		sideways=axis.cross(Vector3.RIGHT).normalized()
	var forward:=sideways.cross(axis).normalized()
	var instance:=_cylinder(parent,"StructuralSegment",(start+end)*.5,radius,radius,start.distance_to(end),material)
	instance.basis=Basis(sideways,axis,forward)

static func _torus(parent:Node3D,position:Vector3,inner:float,outer:float,material:Material,rotation:Vector3=Vector3.ZERO)->void:
	var mesh:=TorusMesh.new()
	mesh.inner_radius=inner
	mesh.outer_radius=outer
	mesh.rings=20
	mesh.ring_segments=8
	var instance:=MeshInstance3D.new()
	instance.name="RopeOrIronRing"
	instance.mesh=mesh
	instance.material_override=material
	instance.position=position
	instance.rotation=rotation
	parent.add_child(instance)

static func _rope(parent:Node3D,points:Array,radius:float,material:Material)->void:
	var curve:=Curve3D.new()
	for index in range(points.size()):
		var point:Vector3=points[index]
		if points.size()==3:
			var tangent:Vector3=(points[mini(index+1,points.size()-1)]-points[maxi(index-1,0)])*.16
			curve.add_point(point,-tangent,tangent)
		else:
			curve.add_point(point)
	curve.bake_interval=.15
	var samples:=curve.get_baked_points()
	if samples.size()<2: return
	var tool:=SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(samples.size()-1):
		var direction:=(samples[i+1]-samples[i]).normalized()
		var across:=direction.cross(Vector3.UP).normalized()
		if across.length_squared()<.01: across=Vector3.RIGHT
		var up:=across.cross(direction).normalized()
		for j in range(8):
			var a:=TAU*j/8.0
			var b:=TAU*(j+1)/8.0
			var offset_a:=(across*cos(a)+up*sin(a))*radius
			var offset_b:=(across*cos(b)+up*sin(b))*radius
			_quad(tool,samples[i]+offset_a,samples[i]+offset_b,samples[i+1]+offset_b,samples[i+1]+offset_a,(offset_a+offset_b).normalized())
	var instance:=MeshInstance3D.new()
	instance.name="MooredRope"
	tool.generate_tangents()
	instance.mesh=tool.commit()
	instance.material_override=material
	parent.add_child(instance)

static func _beveled_box(size:Vector3,requested:float)->ArrayMesh:
	var key:=str(size)+":"+str(requested)
	if _box_meshes.has(key): return _box_meshes[key]
	var h:=size*.5
	var b:=minf(requested,minf(h.x,minf(h.y,h.z))*.45)
	var tool:=SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for sign_value in [-1.0,1.0]:
		_quad(tool,Vector3(sign_value*h.x,-h.y+b,-h.z+b),Vector3(sign_value*h.x,h.y-b,-h.z+b),Vector3(sign_value*h.x,h.y-b,h.z-b),Vector3(sign_value*h.x,-h.y+b,h.z-b),Vector3(sign_value,0,0))
		_quad(tool,Vector3(-h.x+b,sign_value*h.y,-h.z+b),Vector3(h.x-b,sign_value*h.y,-h.z+b),Vector3(h.x-b,sign_value*h.y,h.z-b),Vector3(-h.x+b,sign_value*h.y,h.z-b),Vector3(0,sign_value,0))
		_quad(tool,Vector3(-h.x+b,-h.y+b,sign_value*h.z),Vector3(h.x-b,-h.y+b,sign_value*h.z),Vector3(h.x-b,h.y-b,sign_value*h.z),Vector3(-h.x+b,h.y-b,sign_value*h.z),Vector3(0,0,sign_value))
	for sx in [-1.0,1.0]:
		for sy in [-1.0,1.0]:
			_quad(tool,Vector3(sx*h.x,sy*(h.y-b),-h.z+b),Vector3(sx*(h.x-b),sy*h.y,-h.z+b),Vector3(sx*(h.x-b),sy*h.y,h.z-b),Vector3(sx*h.x,sy*(h.y-b),h.z-b),Vector3(sx,sy,0).normalized())
			_quad(tool,Vector3(sx*h.x,-h.y+b,sy*(h.z-b)),Vector3(sx*(h.x-b),-h.y+b,sy*h.z),Vector3(sx*(h.x-b),h.y-b,sy*h.z),Vector3(sx*h.x,h.y-b,sy*(h.z-b)),Vector3(sx,0,sy).normalized())
			_quad(tool,Vector3(-h.x+b,sx*h.y,sy*(h.z-b)),Vector3(-h.x+b,sx*(h.y-b),sy*h.z),Vector3(h.x-b,sx*(h.y-b),sy*h.z),Vector3(h.x-b,sx*h.y,sy*(h.z-b)),Vector3(0,sx,sy).normalized())
			for sz in [-1.0,1.0]:
				_tri(tool,Vector3(sx*h.x,sy*(h.y-b),sz*(h.z-b)),Vector3(sx*(h.x-b),sy*h.y,sz*(h.z-b)),Vector3(sx*(h.x-b),sy*(h.y-b),sz*h.z),Vector3(sx,sy,sz).normalized())
	tool.generate_tangents()
	var mesh:=tool.commit()
	_box_meshes[key]=mesh
	return mesh

static func _quad(tool:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,d:Vector3,normal:Vector3)->void:
	_tri(tool,a,b,c,normal)
	_tri(tool,a,c,d,normal)

static func _tri(tool:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,normal:Vector3)->void:
	# Godot front faces are clockwise. Explicit normals keep bevel highlights correct.
	var vertices:Array[Vector3]=[a,b,c]
	if (b-a).cross(c-a).dot(normal)>0.0:
		vertices=[a,c,b]
	for vertex in vertices:
		tool.set_normal(normal)
		var uv:=Vector2(vertex.x,vertex.z)
		if absf(normal.x)>.6: uv=Vector2(vertex.z,vertex.y)
		elif absf(normal.z)>.6: uv=Vector2(vertex.x,vertex.y)
		tool.set_uv(uv)
		tool.add_vertex(vertex)
