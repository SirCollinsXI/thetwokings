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
	# Lighting is attached to physical lanterns, not arbitrary floating points.
	for position in [Vector3(-8.4, 1.5, -3.4), Vector3(8.7, 1.5, 1.7), Vector3(8.7, 1.5, -10.6), Vector3(5.5, 1.5, 10.8)]:
		lights.append(_lantern(root, position, m, 3.25))
	lights.append(_wall_lantern(root, Vector3(-2.87, 4.65, 5.2), m))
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
	materials.wood = _pbr("Salt-weathered oak", Color("665247"), Color("a68a67"), .47, false, 68, Vector3(.42, 3.2, 3.4))
	materials.wood_dark = _pbr("Wet oak", Color("3b3530"), Color("78604b"), .31, false, 68, Vector3(.42, 3.2, 3.4))
	materials.wood_light = _pbr("Worn timber edges", Color("75654f"), Color("af9877"), .61, false, 72, Vector3(.42, 3.2, 3.4))
	materials.stone = _pbr("Salt limestone", Color("3c484b"), Color("9b9f95"), .72, false, 25, Vector3(1.4, 1.4, 1.4))
	materials.stone_dark = _pbr("Damp quay stones", Color("2c3739"), Color("65716d"), .43, false, 37, Vector3(1.4, 1.4, 1.4))
	materials.brick = _pbr("Old workshop brick", Color("593b32"), Color("9b7053"), .73, false, 120, Vector3(2.5, 2.5, 2.5))
	materials.mortar = _solid(Color("454745"), .91)
	materials.iron = _pbr("Painted iron", Color("25383d"), Color("536b6d"), .32, true, 250, Vector3(3.0, 3.0, 3.0))
	materials.rust = _pbr("Iron oxide", Color("533b2f"), Color("a66943"), .67, true, 11, Vector3(2.0, 2.0, 2.0))
	materials.roof = _pbr("Slate blue roof", Color("263c49"), Color("53676b"), .4, true, 195, Vector3(2.5, 2.5, 2.5))
	materials.rope = _pbr("Tarred natural rope", Color("71664a"), Color("baaa7a"), .8, false, 84, Vector3(7.0, 7.0, 7.0))
	materials.white = _pbr("Lighthouse limewash", Color("9caaa8"), Color("d9ddd0"), .66, false, 325, Vector3(1.1, 1.1, 1.1))
	materials.red = _pbr("Faded red paint", Color("5d342e"), Color("a65b43"), .5, false, 128, Vector3(1.8, 1.8, 1.8))
	materials.glass = _solid(Color("ffc98a"), .18, false)
	materials.glass.emission_enabled = true
	materials.glass.emission = Color("ffa94b")
	materials.glass.emission_energy_multiplier = 1.8
	materials.sign = _solid(Color("b8aa87"), .86)
	return materials

static func _pbr(label: String, dark: Color, light: Color, roughness: float, metallic: bool, seed_value: int, scale_value: Vector3) -> StandardMaterial3D:
	var noise := FastNoiseLite.new()
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.seed = seed_value
	noise.frequency = .028
	noise.fractal_octaves = 4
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
	normal.noise = noise
	normal.seamless = true
	normal.as_normal_map = true
	normal.bump_strength = 2.3
	var rough_noise := NoiseTexture2D.new()
	rough_noise.width = 128
	rough_noise.height = 128
	rough_noise.noise = noise
	rough_noise.seamless = true
	var rough_ramp := Gradient.new()
	rough_ramp.colors = PackedColorArray([Color(.62,.62,.62), Color(1,1,1)])
	rough_noise.color_ramp = rough_ramp
	var material := StandardMaterial3D.new()
	material.resource_name = label
	material.albedo_texture = texture
	material.roughness = roughness
	material.roughness_texture = rough_noise
	material.normal_enabled = true
	material.normal_texture = normal
	material.normal_scale = .65
	material.metallic = .72 if metallic else 0.0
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

static func _build_quay(parent: Node3D, m: Dictionary, rng: RandomNumberGenerator) -> void:
	_box(parent, "QuayFoundation", Vector3(0, -.02, 4), Vector3(18, 2.8, 16), m.stone_dark, .035)
	_static_box(parent, "MainDeckCollision", Vector3(0, 1.0, 4), Vector3(18, 1.0, 16))
	var transforms: Array = [[],[],[]]
	var nail_transforms: Array[Transform3D] = []
	for row in range(9):
		for column in range(40):
			var pos := Vector3(-8.77 + column * .45, 1.44, -3.08 + row * 1.77)
			transforms[rng.randi_range(0,2)].append(Transform3D(Basis.IDENTITY, pos))
			if column % 2 == 0:
				for offset in [-.73, .73]:
					nail_transforms.append(Transform3D(Basis.IDENTITY, pos + Vector3(.12,.068,offset)))
	for index in range(3):
		_batch(parent, "DeckPlanks" + str(index), _beveled_box(Vector3(.428,.12,1.744), .014), transforms[index], [m.wood,m.wood_dark,m.wood_light][index])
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
	_batch(parent, "PierPlanks", _beveled_box(Vector3(2.99,.12,.348), .012), rows, m.wood)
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
		for z in range(14):
			var seam := _box(workshop,"RoofSeam",Vector3(side*1.53,4.67,-3.24+z*.5),Vector3(3.5,.04,.055),m.iron,.008)
			seam.rotation.z = -side * .42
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
	inside.light_energy=2.2
	inside.omni_range=5.0
	inside.shadow_enabled=true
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
		var sphere:=SphereMesh.new()
		sphere.radius=1.0
		sphere.height=2.0
		sphere.radial_segments=24
		sphere.rings=12
		rock.mesh=sphere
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
	tower.add_child(beacon)
	# Background wharf silhouettes are constructed geometry, visible in reflections too.
	for index in range(7):
		var x:=12.0+index*4.4
		var height:=2.5+sin(index*1.7)*.8
		_box(parent,"DistantWarehouse",Vector3(x,height*.5+1,-28),Vector3(3.7,height,5),m.stone,.08)
		var roof:=_box(parent,"DistantRoof",Vector3(x,height+1.1,-28),Vector3(4.0,.25,5.4),m.roof,.05)
		roof.rotation.z=.13
		for offset in [-.9,.9]:
			_box(parent,"DistantWindow",Vector3(x+offset,height*.5+1,-25.46),Vector3(.4,.7,.04),m.glass,.01)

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
	lamp.light_energy=3.0
	lamp.omni_range=8.5
	lamp.omni_attenuation=1.35
	lamp.shadow_enabled=true
	lamp.shadow_bias=.06
	root.add_child(lamp)
	return lamp

static func _wall_lantern(parent:Node3D,position:Vector3,m:Dictionary)->OmniLight3D:
	_segment(parent,position+Vector3(-.15,.22,0),position+Vector3(.46,.22,0),.035,m.iron)
	_cylinder(parent,"WorkshopLampGlass",position+Vector3(.42,-.1,0),.19,.15,.45,m.glass)
	_cylinder(parent,"WorkshopLampHood",position+Vector3(.42,.22,0),.02,.26,.2,m.iron)
	var light:=OmniLight3D.new()
	light.position=position+Vector3(.45,-.08,0)
	light.light_color=Color("ffd09a")
	light.light_energy=3.5
	light.omni_range=8
	light.shadow_enabled=true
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
