extends SceneTree

var failures: Array[String] = []
var checks: int = 0

func _initialize() -> void:
	_run.call_deferred()

func verify(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		failures.append(label)
	print("PASS " if ok else "FAIL ", label)

func _run() -> void:
	var packed: PackedScene = load("res://main.tscn")
	var scene: Node3D = packed.instantiate()
	root.add_child(scene)
	await process_frame
	await physics_frame
	verify(scene.simulation.player != null, "Full scene initializes player and camera before reflection setup")
	verify(scene.water.reflection_camera.cull_mask & 2 == 0, "Reflection camera excludes water layer to avoid recursion")
	verify(scene.water.reflection_viewport.world_3d == root.world_3d, "Reflection viewport shares actual scene world")
	var source: Vector3 = scene.simulation.camera.global_position
	var reflected: Vector3 = scene.water.reflection_camera.global_position
	verify(absf(source.y + reflected.y) < 0.001, "Reflection eye mirrors camera about y=0 water plane")
	verify(absf(source.x - reflected.x) < 0.001 and absf(source.z - reflected.z) < 0.001, "Reflection retains horizontal camera position")
	verify(scene.sun.shadow_enabled, "Main directional light casts dynamic shadow maps")
	verify(scene.water.material.shader != null, "Water shader resource is loaded (not a GPU compilation test)")
	scene.simulation.set_active(true)
	for i: int in range(90):
		await physics_frame
	verify(scene.simulation.player.is_on_floor(), "Player settles on the real constructed dock")
	verify(absf(scene.simulation.player.global_position.y - 1.5) < 0.18, "Visual deck and collision floor match at 1.5m")
	scene.water.toggle_reflection()
	verify(scene.water.reflection_viewport.render_target_update_mode == SubViewport.UPDATE_DISABLED, "Disabling reflection stops its extra render pass")
	print(JSON.stringify({"checks": checks, "failures": failures, "visual_render_test": false, "actual_iphone_test": false}))
	scene.queue_free()
	await process_frame
	quit(0 if failures.is_empty() else 1)
