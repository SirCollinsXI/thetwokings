extends SceneTree

const FrameReport = preload("res://graphics/frame_report.gd")
var failures: Array[String] = []
var checks: int = 0

func _initialize() -> void:
	_run.call_deferred()

func verify(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		failures.append(label)
	print("PASS " if ok else "FAIL ", label)

func _key(code: Key) -> InputEventKey:
	var event: InputEventKey = InputEventKey.new()
	event.keycode = code
	event.pressed = true
	return event

func _run() -> void:
	var scene: Node3D = load("res://main.tscn").instantiate()
	root.add_child(scene)
	await process_frame
	var player_position: Vector3 = scene.simulation.player.position
	var ticks: int = Engine.physics_ticks_per_second
	scene.quality.apply_profile(0)
	var low_size: Vector2i = scene.water.reflection_viewport.size
	var shadow_count: int = 0
	for light: Light3D in scene.quality.local_lights:
		if light.shadow_enabled:
			shadow_count += 1
	verify(shadow_count <= 1, "Fluessig enforces the local shadow budget")
	scene.water.toggle_reflection()
	scene.quality.apply_profile(2)
	verify(not scene.water.enabled and scene.water.reflection_viewport.render_target_update_mode == SubViewport.UPDATE_DISABLED, "Quality change preserves the user's disabled reflection and stopped pass")
	verify(scene.water.reflection_viewport.size.x > low_size.x, "Detail provides a larger actual reflection target")
	verify(scene.simulation.player.position == player_position and Engine.physics_ticks_per_second == ticks, "Graphics profiles do not move the player or change the physics tick rate")
	verify(scene.simulation.cart_braked and not scene.simulation.is_started, "Graphics profiles do not release cargo or start gameplay")
	scene._start()
	var ball: RigidBody3D = scene.simulation.throw_projectile(Vector3(0, 0.8, -1), 8.0)
	scene._unhandled_input(_key(KEY_F2))
	var ball_position: Vector3 = ball.global_position
	for i: int in range(8):
		await process_frame
	verify(ball.global_position.distance_to(ball_position) < 0.0001, "Graphics menu also freezes rigid-body motion, preserving unheard contacts")
	verify(scene.settings_panel.visible and not scene.simulation.is_started, "F2 opens settings and suspends character controls")
	scene._unhandled_input(_key(KEY_ESCAPE))
	verify(not scene.settings_panel.visible and scene.simulation.is_started and scene.simulation.controls_enabled, "Escape returns from graphics to controlled gameplay")
	verify(not scene.frame_report.start(scene.quality.snapshot(), scene.water.reflection_viewport), "Headless Dummy rendering cannot produce a hardware benchmark")
	var intervals: Array[float] = [8.0, 10.0, 12.0, 16.0, 50.0]
	var result: Dictionary = FrameReport.summarize(intervals)
	verify(absf(result.average_fps - 5000.0 / 96.0) < 0.0001, "FPS is total frames divided by time, not average reciprocal intervals")
	verify(result.p95_ms == 50.0 and result.frames_over_33_333_ms == 1, "Long frame remains visible in percentile and hitch count")
	verify(FrameReport.summarize([]).count == 0, "Empty sample set does not invent performance data")
	scene.simulation.set_controls_enabled(false)
	scene.inspection_camera.global_position = Vector3(12.0, 5.0, -3.0)
	scene.water.source_camera = scene.inspection_camera
	scene.water._update_camera()
	scene.frame_report.active = true
	scene._unhandled_input(_key(KEY_ESCAPE))
	verify(not scene.frame_report.active and scene.simulation.controls_enabled and scene.settings_panel.visible, "Escape cancels measurement, restores controls and returns to settings")
	verify(scene.water.source_camera == scene.simulation.camera, "Cancelling measurement returns reflections to the gameplay camera")
	verify(scene.water.reflection_camera.global_position.distance_to(scene.water.mirror_point(scene.simulation.camera.global_position)) < 0.001, "Paused results menu updates the restored reflection projection synchronously")
	print(JSON.stringify({"checks": checks, "failures": failures, "gpu_performance_measured": false}))
	scene.queue_free()
	await process_frame
	quit(0 if failures.is_empty() else 1)
