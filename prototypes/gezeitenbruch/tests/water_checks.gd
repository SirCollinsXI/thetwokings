extends SceneTree
## CPU-side contract checks. These do not compile GPU shaders or assess images.

const PlanarWater = preload("res://planar_water.gd")
const ViewportPixels = preload("res://graphics/viewport_pixels.gd")
var failures: Array[String] = []
var checks: int = 0

func _initialize() -> void:
	_run.call_deferred()

func verify(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		failures.append(label)
	print("PASS " if ok else "FAIL ", label)

func check_projection(water: Node3D, label: String) -> void:
	var matrix: Projection = water.material.get_shader_parameter("reflected_view_projection")
	var max_error: float = 0.0
	for point: Vector3 in [Vector3(0.0, water.water_height, 0.0), Vector3(3.0, water.water_height, -4.0), Vector3(-2.0, water.water_height, -10.0)]:
		var clip: Vector4 = matrix * Vector4(point.x, point.y, point.z, 1.0)
		var uv: Vector2 = Vector2(clip.x, clip.y) / clip.w * 0.5 + Vector2(0.5, 0.5)
		uv.y = 1.0 - uv.y
		var camera_uv: Vector2 = water.reflection_camera.unproject_position(point) / Vector2(water.reflection_viewport.size)
		max_error = maxf(max_error, uv.distance_to(camera_uv))
	verify(max_error < 0.00001, label + ": shader projection matches Camera3D screen coordinates")

func _run() -> void:
	var source_viewport: SubViewport = SubViewport.new()
	source_viewport.size = Vector2i(1280, 720)
	source_viewport.own_world_3d = true
	root.add_child(source_viewport)
	var camera: Camera3D = Camera3D.new()
	source_viewport.add_child(camera)
	camera.position = Vector3(4.0, 4.0, 8.0)
	camera.look_at(Vector3(0.0, 0.0, -10.0))
	camera.fov = 63.0
	camera.near = 0.08
	camera.far = 200.0
	camera.current = true
	var water := PlanarWater.new()
	water.water_height = 1.25
	water.set_quality(0.25, 0)
	water.toggle_reflection()
	source_viewport.add_child(water)
	water.setup(camera)
	await process_frame
	water._process(0.0)
	verify(water.reflection_viewport.size == Vector2i(320, 180), "Quality can be configured before setup")
	verify(not water.enabled and water.reflection_viewport.render_target_update_mode == SubViewport.UPDATE_DISABLED, "Disabled reflection stays disabled during setup")
	verify(water.reflection_camera.get_world_3d() == camera.get_world_3d(), "Reflection uses the source camera's actual world")
	verify(water.reflection_camera.cull_mask & 2 == 0, "Reflection excludes its own water mesh")
	verify(water.mirror_point(Vector3(2.0, 4.0, 3.0)).is_equal_approx(Vector3(2.0, -1.5, 3.0)), "Nonzero water height is used by the mirror transform")
	verify(is_equal_approx(float(water.material.get_shader_parameter("water_plane_height")), 1.25), "Projection plane and geometric plane use the same height")
	verify(is_equal_approx(water.reflection_camera.near, camera.near) and is_equal_approx(water.reflection_camera.far, camera.far), "Reflection uses the camera's clipping range")
	check_projection(water, "Landscape")

	water.set_quality(0.5, 2)
	source_viewport.size = Vector2i(1920, 1080)
	await process_frame
	water._process(0.0)
	verify(water.reflection_viewport.size == Vector2i(960, 540), "Half-size Full HD is 960x540 render pixels")
	verify(water.reflection_viewport.render_target_update_mode == SubViewport.UPDATE_DISABLED, "Quality change does not restart a disabled render pass")
	var surface: MeshInstance3D = water.get_node("HarbourWater")
	verify(surface.mesh.subdivide_width == 224 and surface.mesh.subdivide_depth == 224, "High detail updates geometry density")
	verify(int(water.material.get_shader_parameter("detail_level")) == 2, "High detail updates the fragment normal level")
	verify(water.material.get_shader_parameter("reflection_texel_size").is_equal_approx(Vector2(1.0 / 960.0, 1.0 / 540.0)), "Reflection filter tracks actual texel size")
	check_projection(water, "Full HD")

	source_viewport.size = Vector2i(900, 1200)
	await process_frame
	water._process(0.0)
	verify(water.reflection_viewport.size == Vector2i(450, 600), "Portrait resize preserves capture aspect")
	check_projection(water, "Portrait")
	source_viewport.size = Vector2i(2560, 1080)
	camera.keep_aspect = Camera3D.KEEP_WIDTH
	camera.h_offset = 0.25
	camera.v_offset = 0.4
	await process_frame
	water._process(0.0)
	verify(water.reflection_viewport.size == Vector2i(1280, 540), "Ultrawide resize preserves capture aspect")
	verify(water.reflection_camera.global_position.is_equal_approx(water.mirror_point(camera.get_camera_transform().origin)), "Camera eye offsets are mirrored once")
	check_projection(water, "Ultrawide KEEP_WIDTH with eye offsets")

	water.toggle_reflection()
	verify(water.enabled and water.reflection_viewport.render_target_update_mode == SubViewport.UPDATE_ALWAYS, "Toggle restores the actual scene render pass")
	verify(is_equal_approx(float(water.material.get_shader_parameter("reflection_enabled")), 1.0), "Toggle and water shader agree")
	water.set_quality(4.0, 10)
	verify(is_equal_approx(water.reflection_scale, 1.0) and water.detail_level == 2, "Quality caps unsafe upper values")
	water.set_quality(-1.0, -5)
	verify(is_equal_approx(water.reflection_scale, 0.25) and water.detail_level == 0, "Quality caps unsafe lower values")
	water.set_quality(INF, 1)
	verify(is_equal_approx(water.reflection_scale, 0.5), "Non-finite scale falls back to a valid render size")
	var children_before: int = water.get_child_count()
	water.setup(camera)
	verify(water.get_child_count() == children_before, "Repeated setup does not add another render pass or water mesh")

	# Root Window and SubViewport have different size semantics. This covers the
	# actual canvas_items stretch regression that an isolated SubViewport missed.
	source_viewport.size = Vector2i(1920, 1080)
	source_viewport.size_2d_override = Vector2i(640, 360)
	source_viewport.size_2d_override_stretch = true
	await process_frame
	water._process(0.0)
	verify(ViewportPixels.render_size(source_viewport) == Vector2i(1920, 1080), "SubViewport 2D override does not change its render target size")
	verify(water.reflection_viewport.size == Vector2i(960, 540), "Reflection uses SubViewport pixels despite a smaller logical 2D override")

	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	root.content_scale_size = Vector2i(1280, 720)
	root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
	root.size = Vector2i(1920, 1080)
	var window_camera: Camera3D = Camera3D.new()
	root.add_child(window_camera)
	window_camera.position = Vector3(4.0, 4.0, 8.0)
	window_camera.look_at(Vector3(0.0, 0.0, -10.0))
	window_camera.current = true
	var window_water := PlanarWater.new()
	root.add_child(window_water)
	window_water.set_quality(0.5, 1)
	window_water.setup(window_camera)
	await process_frame
	window_water._process(0.0)
	verify(root.get_visible_rect().size.is_equal_approx(Vector2(1280.0, 720.0)), "Full HD canvas_items Window retains its logical 1280x720 canvas")
	verify(ViewportPixels.render_size(root) == Vector2i(1920, 1080), "Root Window helper returns 1920x1080, without applying stretch twice")
	verify(window_water.reflection_viewport.size == Vector2i(960, 540), "Root Window half-size reflection is 960x540 under 150 percent stretch")
	check_projection(window_water, "Root Window with canvas_items stretch")
	root.size = Vector2i(2560, 1080)
	await process_frame
	window_water._process(0.0)
	verify(ViewportPixels.render_size(root) == Vector2i(1920, 1080), "Letterboxed Window reports its content render size, excluding black bars")
	verify(window_water.reflection_viewport.size == Vector2i(960, 540), "Letterboxing does not inflate reflection resolution or alter its aspect")
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_VIEWPORT
	root.size = Vector2i(1920, 1080)
	await process_frame
	window_water._process(0.0)
	verify(ViewportPixels.render_size(root) == Vector2i(1280, 720), "Viewport stretch reports the lower render target before presentation scaling")
	verify(window_water.reflection_viewport.size == Vector2i(640, 360), "Reflection follows render pixels when the whole viewport is scaled")

	print(JSON.stringify({"checks": checks, "failures": failures, "gpu_shader_compilation": false, "visual_render_test": false}))
	source_viewport.queue_free()
	window_water.queue_free()
	window_camera.queue_free()
	await process_frame
	quit(0 if failures.is_empty() else 1)
