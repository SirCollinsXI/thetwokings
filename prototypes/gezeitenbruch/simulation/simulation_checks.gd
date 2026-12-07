extends SceneTree
## Run: godot --headless --path . --fixed-fps 60 --script simulation/simulation_checks.gd
## These are simulation checks; they do not prove graphics, touch feel or iPhone performance.

const Simulation = preload("res://simulation/dock_simulation.gd")
var sim: Node3D
var failures: Array[String] = []
var passed: Array[String] = []

func _initialize() -> void:
	call_deferred("run")

func check(condition: bool, label: String) -> void:
	if condition:
		passed.append(label)
		print("PASS ", label)
	else:
		failures.append(label)
		push_error("FAIL " + label)

func frames(count: int) -> void:
	for i: int in range(count):
		await physics_frame

func solid(size: Vector3, at: Vector3) -> StaticBody3D:
	var body: StaticBody3D = StaticBody3D.new()
	body.collision_layer = 1
	body.collision_mask = 0
	var shape: BoxShape3D = BoxShape3D.new()
	shape.size = size
	var collider: CollisionShape3D = CollisionShape3D.new()
	collider.shape = shape
	body.add_child(collider)
	root.add_child(body)
	body.position = at
	return body

func run() -> void:
	solid(Vector3(18.0, 1.5, 16.0), Vector3(0.0, 0.75, 4.0))
	solid(Vector3(3.0, 1.5, 9.0), Vector3(8.5, 0.75, -8.5))
	sim = Simulation.new()
	root.add_child(sim)
	await frames(3)
	check(sim.camera != null and sim.player != null and sim.cart != null and sim.ferry != null, "ready exposes complete public interface")
	check(not sim.is_started and sim.elapsed == 0.0, "simulation waits for explicit start")
	sim.set_active(true)
	await frames(90)
	check(sim.player.is_on_floor() and absf(sim.player.position.y - 1.5) < 0.08, "courier settles on the quay without sinking")
	var start_z: float = sim.player.position.z
	Input.action_press("gb_forward")
	await frames(35)
	Input.action_release("gb_forward")
	await frames(15)
	check(sim.player.position.z < start_z - 1.0, "movement uses continuous character physics")

	# A measurement camera must disable input without freezing the world.
	sim.reset_simulation()
	sim.set_controls_enabled(false)
	sim.player.position.y = 3.2
	sim.elapsed = 4.0
	await frames(2)
	var camera_run_start: Vector3 = sim.player.position
	var camera_run_ferry_x: float = sim.ferry.position.x
	Input.action_press("gb_forward")
	Input.action_press("gb_sprint")
	Input.action_press("gb_jump")
	Input.action_press("gb_throw")
	await frames(45)
	Input.action_release("gb_forward")
	Input.action_release("gb_sprint")
	Input.action_release("gb_jump")
	Input.action_release("gb_throw")
	await frames(15)
	check(Vector2(sim.player.position.x - camera_run_start.x, sim.player.position.z - camera_run_start.z).length() < 0.03 and int(sim.debug_snapshot()["projectile_count"]) == 0, "disabled controls ignore movement and manual throws")
	check(sim.player.is_on_floor() and absf(sim.ferry.position.x - camera_run_ferry_x) > 0.1, "measurement mode retains gravity and moving ferry")
	sim.reset_simulation()
	check(not sim.controls_enabled, "reset preserves the explicit control lock")
	sim.set_controls_enabled(true)
	await frames(3)

	# Actual projectile motion and actual impact, not a delayed hit at a chosen point.
	sim.player.position = Vector3(0.0, 1.51, 8.0)
	sim.player.velocity = Vector3.ZERO
	await frames(2)
	var ball: RigidBody3D = sim.throw_projectile(Vector3(0.0, 0.25, -1.0), 6.0)
	var original: Vector3 = ball.position
	var original_vy: float = ball.linear_velocity.y
	await frames(12)
	check(ball.position.distance_to(original) > 0.4 and ball.linear_velocity.y < original_vy - 0.7, "projectile travels and accelerates under gravity")
	await frames(110)
	check(sim.noise_event_count > 0, "physical contact impulse emits a sound event")
	check(absf(sim.last_noise_position.y - 1.5) < 0.45, "collision event reports the actual world contact point")

	# Brake state is physically meaningful.
	var before: Vector3 = sim.cart.position
	sim.cart.apply_central_impulse(Vector3(40.0, 0.0, 0.0))
	await frames(15)
	check(sim.cart.position.distance_to(before) < 0.03, "braked cart remains stationary under an impulse")
	sim.toggle_cart_brake(true)
	sim.cart.apply_central_impulse(Vector3(40.0, 0.0, 0.0))
	await frames(30)
	check(sim.cart.position.x > before.x + 0.1, "released cart responds to an impulse")
	sim.toggle_cart_brake(true)
	before = sim.cart.position
	await frames(20)
	check(sim.cart.position.distance_to(before) < 0.03, "reapplied brake stops cart motion")
	sim.reset_simulation()
	sim.player.position = Vector3(-2.0, 1.51, 3.2)
	sim.toggle_cart_brake(true)
	var cart_z_before_push: float = sim.cart.position.z
	Input.action_press("gb_forward")
	await frames(90)
	Input.action_release("gb_forward")
	await frames(10)
	check(sim.cart.position.z < cart_z_before_push - 0.1, "courier can physically push the released cart")
	sim.toggle_cart_brake(true)

	# An audible location is knowledge of the event, not of a hidden player.
	sim.player.position = Vector3(-7.0, 1.51, 10.0)
	sim.guard.position = Vector3(3.3, 1.51, -0.8)
	sim.guard.velocity = Vector3.ZERO
	await frames(2)
	var audible_point: Vector3 = Vector3(5.2, 1.5, -0.9)
	sim.register_noise(audible_point, 3.0)
	var known: Vector3 = sim.guard_known_position
	check(sim.guard_state == "Untersuchen" and known.distance_to(Vector3(audible_point.x, 1.51, audible_point.z)) < 0.02, "guard targets the sensed event location")
	sim.player.position = Vector3(-6.0, 1.51, 9.0)
	await frames(30)
	check(sim.guard_known_position.distance_to(known) < 0.02, "hidden player movement does not update guard knowledge")

	# Sight checks must respect an opaque physics obstacle.
	sim.set_active(false)
	sim.guard.position = Vector3(3.0, 1.51, 0.0)
	sim._guard_forward = Vector3.FORWARD
	sim.player.position = Vector3(3.0, 1.51, -3.0)
	await frames(2)
	check(sim._guard_can_see_player(), "guard sees an unobstructed player in its view cone")
	var occluder: StaticBody3D = solid(Vector3(2.0, 2.2, 0.4), Vector3(3.0, 2.6, -1.5))
	await frames(2)
	check(not sim._guard_can_see_player(), "solid cover blocks the guard sight ray")
	occluder.queue_free()
	await frames(2)

	# Moving platform test: no manually setting the player's X to the ferry's X.
	sim.reset_simulation()
	sim.set_active(true)
	sim.elapsed = 3.5
	await frames(2)
	sim.player.position = sim.ferry.position + Vector3(0.0, 0.45, 1.4)
	sim.player.velocity = Vector3.ZERO
	await frames(20)
	var relative_x: float = sim.player.position.x - sim.ferry.position.x
	var ferry_x: float = sim.ferry.position.x
	await frames(220)
	check(absf(sim.ferry.position.x - ferry_x) > 0.65, "guided ferry moves through physical frames")
	check(sim.player.is_on_floor() and absf((sim.player.position.x - sim.ferry.position.x) - relative_x) < 0.22, "moving platform carries courier through contact velocity")
	check(absf(sim.player.position.y - 1.5) < 0.08, "courier maintains ferry deck height")

	# Long-running experiment cannot accumulate unlimited thrown bodies.
	for i: int in range(24):
		sim.throw_projectile(Vector3.FORWARD, 2.0)
	await frames(2)
	check(int(sim.debug_snapshot()["projectile_count"]) <= 14, "projectile count is bounded")
	sim.reset_simulation()
	await frames(2)
	check(int(sim.debug_snapshot()["projectile_count"]) == 0 and sim.cart_braked, "reset restores a repeatable safe state")
	print(JSON.stringify({"suite": "dock_simulation", "passed": passed.size(), "failed": failures.size(), "failures": failures, "renderer_verified": false, "iphone_verified": false}))
	quit(0 if failures.is_empty() else 1)
