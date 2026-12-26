extends Node3D

const ViewportPixels = preload("res://graphics/viewport_pixels.gd")
const WATER_LAYER: int = 2
const DETAIL_SUBDIVISIONS: Array[int] = [96, 160, 224]

var source_camera: Camera3D
var reflection_camera: Camera3D
var reflection_viewport: SubViewport
var material: ShaderMaterial
var water_height: float = 0.0
var elapsed: float = 0.0
var enabled: bool = true
var reflection_scale: float = 0.5
var detail_level: int = 1

var _surface: MeshInstance3D
var _plane: PlaneMesh

func setup(camera: Camera3D) -> void:
	source_camera = camera
	# setup can be used again to follow a replacement gameplay camera.
	if is_instance_valid(reflection_viewport):
		reflection_viewport.world_3d = source_camera.get_world_3d()
		_update_camera()
		return
	reflection_viewport = SubViewport.new()
	reflection_viewport.name = "PlanarReflectionViewport"
	reflection_viewport.world_3d = source_camera.get_world_3d()
	reflection_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS if enabled else SubViewport.UPDATE_DISABLED
	reflection_viewport.msaa_3d = Viewport.MSAA_DISABLED
	add_child(reflection_viewport)
	reflection_camera = Camera3D.new()
	reflection_camera.name = "MirroredCamera"
	# Water is exclusively visual layer 2, preventing recursive reflection.
	reflection_camera.cull_mask = source_camera.cull_mask & ~WATER_LAYER
	reflection_viewport.add_child(reflection_camera)
	reflection_camera.current = true
	_surface = MeshInstance3D.new()
	_surface.name = "HarbourWater"
	_plane = PlaneMesh.new()
	_plane.size = Vector2(140.0, 140.0)
	_surface.mesh = _plane
	_surface.position = Vector3(0.0, water_height, -25.0)
	_surface.layers = WATER_LAYER
	_surface.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_surface.extra_cull_margin = 0.2
	material = ShaderMaterial.new()
	material.shader = preload("res://shaders/harbour_water.gdshader")
	material.set_shader_parameter("planar_scene", reflection_viewport.get_texture())
	material.set_shader_parameter("water_plane_height", water_height)
	material.set_shader_parameter("reflection_enabled", 1.0 if enabled else 0.0)
	_surface.material_override = material
	add_child(_surface)
	set_quality(reflection_scale, detail_level)
	_update_camera()

## Scale is relative to the source camera's viewport, clamped to 0.25..1.0.
## Detail 0/1/2 selects low/medium/high mesh and normal detail. No physics changes.
## May be called before setup; changing quality never re-enables a disabled pass.
func set_quality(new_reflection_scale: float, detail: int) -> void:
	reflection_scale = clampf(new_reflection_scale, 0.25, 1.0) if is_finite(new_reflection_scale) else 0.5
	detail_level = clampi(detail, 0, DETAIL_SUBDIVISIONS.size() - 1)
	if _plane:
		var subdivisions: int = DETAIL_SUBDIVISIONS[detail_level]
		if _plane.subdivide_width != subdivisions:
			_plane.subdivide_width = subdivisions
			_plane.subdivide_depth = subdivisions
	if material:
		material.set_shader_parameter("detail_level", detail_level)
	_update_reflection_size()

func _update_reflection_size() -> void:
	if not is_instance_valid(source_camera) or not is_instance_valid(reflection_viewport):
		return
	var source_viewport: Viewport = source_camera.get_viewport()
	# Window ViewportTexture.get_size() applies stretch twice in Godot 4.7.2.
	# Use the same render-pixel source as the diagnostics and frame report.
	# https://github.com/godotengine/godot/issues/110922
	var source_size: Vector2i = ViewportPixels.render_size(source_viewport)
	var target_size: Vector2i = Vector2i(
		maxi(2, roundi(source_size.x * reflection_scale)),
		maxi(2, roundi(source_size.y * reflection_scale))
	)
	# Preserve the actual camera aspect, including portrait and ultrawide windows.
	if reflection_viewport.size != target_size:
		reflection_viewport.size = target_size
	if material:
		material.set_shader_parameter("reflection_texel_size", Vector2(1.0 / target_size.x, 1.0 / target_size.y))

func mirror_point(point: Vector3) -> Vector3:
	return Vector3(point.x, 2.0 * water_height - point.y, point.z)

func _update_camera() -> void:
	if not is_instance_valid(source_camera) or not is_instance_valid(reflection_camera):
		return
	_update_reflection_size()
	# Camera transforms include eye offsets; the reflection camera keeps its own
	# offsets at zero so they are not applied a second time.
	var source_transform: Transform3D = source_camera.get_camera_transform()
	var origin: Vector3 = source_transform.origin
	var forward: Vector3 = -source_transform.basis.z
	var up: Vector3 = source_transform.basis.y
	var mirrored_up: Vector3 = Vector3(up.x, -up.y, up.z)
	reflection_camera.global_position = mirror_point(origin)
	reflection_camera.look_at(mirror_point(origin + forward), mirrored_up)
	reflection_camera.projection = source_camera.projection
	reflection_camera.fov = source_camera.fov
	reflection_camera.size = source_camera.size
	reflection_camera.frustum_offset = source_camera.frustum_offset
	reflection_camera.keep_aspect = source_camera.keep_aspect
	reflection_camera.near = source_camera.near
	reflection_camera.far = source_camera.far
	reflection_camera.cull_mask = source_camera.cull_mask & ~WATER_LAYER
	var projection: Projection = reflection_camera.get_camera_projection()
	var view: Projection = Projection(reflection_camera.get_camera_transform().affine_inverse())
	material.set_shader_parameter("reflected_view_projection", projection * view)
	material.set_shader_parameter("water_plane_height", water_height)
	_surface.position.y = water_height

func _process(delta: float) -> void:
	if not material:
		return
	elapsed += minf(delta, 0.1)
	material.set_shader_parameter("time_seconds", elapsed)
	_update_camera()

func toggle_reflection() -> void:
	set_reflection_enabled(not enabled)

func set_reflection_enabled(value: bool) -> void:
	enabled = value
	if material:
		material.set_shader_parameter("reflection_enabled", 1.0 if enabled else 0.0)
	if is_instance_valid(reflection_viewport):
		reflection_viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS if enabled else SubViewport.UPDATE_DISABLED
		if enabled:
			_update_camera()
