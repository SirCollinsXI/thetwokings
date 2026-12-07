extends Node3D

var source_camera: Camera3D
var reflection_camera: Camera3D
var reflection_viewport: SubViewport
var material: ShaderMaterial
var water_height: float = 0.0
var elapsed: float = 0.0
var enabled: bool = true

func setup(camera: Camera3D) -> void:
	source_camera = camera
	reflection_viewport = SubViewport.new()
	reflection_viewport.name = "PlanarReflectionViewport"
	reflection_viewport.size = Vector2i(640, 360)
	reflection_viewport.world_3d = get_viewport().world_3d
	reflection_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	reflection_viewport.msaa_3d = Viewport.MSAA_DISABLED
	add_child(reflection_viewport)
	reflection_camera = Camera3D.new()
	reflection_camera.name = "MirroredCamera"
	# Water is exclusively visual layer 2, preventing recursive reflection.
	reflection_camera.cull_mask = 1
	reflection_camera.near = 0.15
	reflection_camera.far = 180.0
	reflection_viewport.add_child(reflection_camera)
	reflection_camera.current = true
	var surface: MeshInstance3D = MeshInstance3D.new()
	surface.name = "HarbourWater"
	var plane: PlaneMesh = PlaneMesh.new()
	plane.size = Vector2(140.0, 140.0)
	plane.subdivide_width = 140
	plane.subdivide_depth = 140
	surface.mesh = plane
	surface.position = Vector3(0.0, water_height, -25.0)
	surface.layers = 2
	surface.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	material = ShaderMaterial.new()
	material.shader = preload("res://shaders/harbour_water.gdshader")
	material.set_shader_parameter("planar_scene", reflection_viewport.get_texture())
	material.set_shader_parameter("water_plane_height", water_height)
	surface.material_override = material
	add_child(surface)
	_update_camera()

func mirror_point(point: Vector3) -> Vector3:
	return Vector3(point.x, 2.0 * water_height - point.y, point.z)

func _update_camera() -> void:
	if not is_instance_valid(source_camera) or not is_instance_valid(reflection_camera):
		return
	var origin: Vector3 = source_camera.global_position
	var forward: Vector3 = -source_camera.global_basis.z
	var up: Vector3 = source_camera.global_basis.y
	var mirrored_up: Vector3 = Vector3(up.x, -up.y, up.z)
	reflection_camera.global_position = mirror_point(origin)
	reflection_camera.look_at(mirror_point(origin + forward), mirrored_up)
	reflection_camera.fov = source_camera.fov
	reflection_camera.keep_aspect = source_camera.keep_aspect
	var projection: Projection = reflection_camera.get_camera_projection()
	var view: Projection = Projection(reflection_camera.global_transform.affine_inverse())
	material.set_shader_parameter("reflected_view_projection", projection * view)

func _process(delta: float) -> void:
	if not material:
		return
	elapsed += minf(delta, 0.1)
	material.set_shader_parameter("time_seconds", elapsed)
	_update_camera()

func toggle_reflection() -> void:
	enabled = not enabled
	material.set_shader_parameter("reflection_enabled", 1.0 if enabled else 0.0)
	reflection_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS if enabled else SubViewport.UPDATE_DISABLED
