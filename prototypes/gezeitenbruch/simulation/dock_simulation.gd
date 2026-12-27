extends Node3D
## A deliberately small, real-physics interaction scene. No ray tracing claims.
## The ferry is a guided kinematic platform, not a maritime fluid simulation.

signal message_emitted(message: String)
signal noise_emitted(position: Vector3, strength: float)

class ContactBody extends RigidBody3D:
	signal impact_at(position: Vector3, strength: float)
	var impact_cooldown: float = 0.0
	var last_impulse: float = 0.0
	func _integrate_forces(state: PhysicsDirectBodyState3D) -> void:
		impact_cooldown = maxf(0.0, impact_cooldown - state.step)
		if impact_cooldown > 0.0:
			return
		var strongest: float = 0.0
		var location: Vector3 = global_position
		for i: int in range(state.get_contact_count()):
			var impulse: float = state.get_contact_impulse(i).length()
			if impulse > strongest:
				strongest = impulse
				# Despite its name, Godot returns this point in world coordinates.
				location = state.get_contact_local_position(i)
		# Resting contacts carry gravity, too; only impulses well above a
		# single support step produce an audible gameplay event.
		if strongest > maxf(0.65, mass * 0.38):
			last_impulse = strongest
			impact_cooldown = 0.3
			impact_at.emit(location, clampf(strongest * 0.65, 0.7, 12.0))

var player: CharacterBody3D
var camera: Camera3D
var cart: RigidBody3D
var ferry: AnimatableBody3D
var guard: CharacterBody3D
var guard_state: String = "Routine"
var is_started: bool = false
var controls_enabled: bool = true
var cart_braked: bool = true
var last_noise_position: Vector3 = Vector3.ZERO
var last_noise_strength: float = 0.0
var noise_event_count: int = 0
var guard_known_position: Vector3 = Vector3.ZERO
var guard_target: Vector3 = Vector3.ZERO
var elapsed: float = 0.0

const START: Vector3 = Vector3(1.0, 1.6, 8.0)
const CART_START: Vector3 = Vector3(-2.0, 2.12, 1.0)
const GRAVITY: float = 9.81
const MAX_PROJECTILES: int = 14
const PATROL_A: Vector3 = Vector3(3.3, 1.51, -0.8)
const PATROL_B: Vector3 = Vector3(5.8, 1.51, 2.8)

var _player_visual: Node3D
var _guard_visual: Node3D
var _player_arms: Array[Node3D] = []
var _player_legs: Array[Node3D] = []
var _player_elbows: Array[Node3D] = []
var _player_knees: Array[Node3D] = []
var _guard_arms: Array[Node3D] = []
var _guard_legs: Array[Node3D] = []
var _guard_elbows: Array[Node3D] = []
var _guard_knees: Array[Node3D] = []
var _cart_wheels: Array[Node3D] = []
var _projectiles: Array[Dictionary] = []
var _yaw: float = 0.0
var _pitch: float = 0.32
var _camera_distance: float = 5.2
var _walk_phase: float = 0.0
var _guard_phase: float = 0.0
var _charge: float = 0.0
var _charging: bool = false
var _guard_timer: float = 0.0
var _guard_vision: float = 0.0
var _patrol_to_b: bool = true
var _guard_forward: Vector3 = Vector3.FORWARD
var _last_guard_notice: float = -10.0
var _last_cart_position: Vector3
var _ready_done: bool = false
var _cloth_normal: Texture2D

func _ready() -> void:
	setup()

func setup() -> void:
	if _ready_done:
		return
	_ready_done = true
	_register_input()
	_build_player()
	_build_cart()
	_build_ferry()
	_build_guard()
	reset_simulation()
	_update_camera(1.0)

func set_active(active: bool) -> void:
	is_started = active
	if not active:
		_charging = false
		_charge = 0.0
		if is_instance_valid(player):
			player.velocity = Vector3.ZERO

func set_controls_enabled(value: bool) -> void:
	controls_enabled = value
	if not value:
		_charging = false
		_charge = 0.0

func reset_simulation() -> void:
	if not _ready_done:
		return
	for entry: Dictionary in _projectiles:
		var body: RigidBody3D = entry["body"]
		if is_instance_valid(body):
			body.queue_free()
	_projectiles.clear()
	elapsed = 0.0
	player.position = START
	player.velocity = Vector3.ZERO
	cart.freeze = true
	cart.transform = Transform3D(Basis.IDENTITY, CART_START)
	cart.linear_velocity = Vector3.ZERO
	cart.angular_velocity = Vector3.ZERO
	cart_braked = true
	_last_cart_position = CART_START
	ferry.position = Vector3(5.5, 1.08, -9.0)
	ferry.rotation = Vector3.ZERO
	guard.position = PATROL_A
	guard.velocity = Vector3.ZERO
	guard_state = "Routine"
	guard_target = PATROL_B
	guard_known_position = PATROL_A
	_guard_forward = (PATROL_B - PATROL_A).normalized()
	_patrol_to_b = true
	_guard_timer = 0.0
	_guard_vision = 0.0
	_last_guard_notice = -10.0
	noise_event_count = 0
	last_noise_strength = 0.0
	_charging = false
	_charge = 0.0
	_yaw = 0.0
	_pitch = 0.32
	_player_visual.rotation.y = 0.0
	_update_camera(1.0)

func status_text() -> String:
	var brake: String = "Bremse fest" if cart_braked else "Bremse gelöst"
	var charge_text: String = " · Wurf %d%%" % int(_charge * 100.0) if _charging else ""
	var dock_text: String = "am Steg" if ferry.position.x > 5.15 else "unterwegs"
	return "%s · Wache: %s · Fähre: %s%s" % [brake, guard_state, dock_text, charge_text]

func debug_snapshot() -> Dictionary:
	return {
		"active": is_started,
		"controls_enabled": controls_enabled,
		"player_position": player.global_position,
		"player_on_floor": player.is_on_floor(),
		"player_platform_velocity": player.get_platform_velocity(),
		"cart_position": cart.global_position,
		"cart_braked": cart_braked,
		"ferry_position": ferry.global_position,
		"guard_state": guard_state,
		"guard_position": guard.global_position,
		"guard_known_position": guard_known_position,
		"guard_target": guard_target,
		"projectile_count": _projectiles.size(),
		"noise_events": noise_event_count,
		"last_noise_position": last_noise_position,
		"last_noise_strength": last_noise_strength,
		"guided_ferry": true,
		"full_fluid_simulation": false
	}

func _unhandled_input(event: InputEvent) -> void:
	if not is_started or not controls_enabled:
		return
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var motion: InputEventMouseMotion = event
		_yaw -= motion.relative.x * 0.0026
		_pitch = clampf(_pitch + motion.relative.y * 0.0022, -0.18, 1.12)
	if event.is_action_pressed("gb_reset"):
		reset_simulation()
		message_emitted.emit("Dock zurückgesetzt. Alle Versuchsschritte sind wieder offen.")
	if event.is_action_pressed("gb_interact"):
		toggle_cart_brake()

func _physics_process(delta: float) -> void:
	if not _ready_done:
		return
	if is_started:
		elapsed += delta
		_update_ferry()
		_update_player(delta)
		_update_guard(delta)
		_update_cart(delta)
		_update_projectiles(delta)
		if controls_enabled and Input.is_action_just_pressed("gb_throw"):
			_charging = true
			_charge = 0.0
		if _charging:
			_charge = minf(1.0, _charge + delta / 1.2)
		if controls_enabled and Input.is_action_just_released("gb_throw") and _charging:
			var heading: Vector3 = Vector3(-sin(_yaw) * cos(_pitch), -sin(_pitch) + 0.37, -cos(_yaw) * cos(_pitch)).normalized()
			throw_projectile(heading, lerpf(7.0, 15.0, _charge))
			_charging = false
			_charge = 0.0
	_update_camera(delta)

func _update_player(delta: float) -> void:
	var input: Vector2 = Input.get_vector("gb_left", "gb_right", "gb_forward", "gb_back") if controls_enabled else Vector2.ZERO
	var basis_forward: Vector3 = Vector3(-sin(_yaw), 0.0, -cos(_yaw))
	var basis_right: Vector3 = Vector3(cos(_yaw), 0.0, -sin(_yaw))
	var desired: Vector3 = basis_right * input.x - basis_forward * input.y
	var speed: float = 5.2 if controls_enabled and Input.is_action_pressed("gb_sprint") else 3.2
	player.velocity.x = move_toward(player.velocity.x, desired.x * speed, delta * 17.0)
	player.velocity.z = move_toward(player.velocity.z, desired.z * speed, delta * 17.0)
	if player.is_on_floor():
		player.velocity.y = -0.15
		if controls_enabled and Input.is_action_just_pressed("gb_jump"):
			player.velocity.y = 4.7
	else:
		player.velocity.y -= GRAVITY * delta
	player.move_and_slide()
	for i: int in range(player.get_slide_collision_count()):
		var hit: KinematicCollision3D = player.get_slide_collision(i)
		var collider: Object = hit.get_collider()
		if collider is RigidBody3D and not collider.freeze:
			var direction: Vector3 = -hit.get_normal()
			direction.y = 0.0
			# Human-scale push force; lighter props receive a smaller impulse.
			var push_force: float = minf(90.0, collider.mass * 5.0)
			collider.apply_central_impulse(direction * push_force * delta)
	if desired.length() > 0.05:
		var aim_angle: float = atan2(-desired.x, -desired.z)
		_player_visual.rotation.y = lerp_angle(_player_visual.rotation.y, aim_angle, minf(1.0, delta * 13.0))
	var planar_speed: float = Vector2(player.velocity.x, player.velocity.z).length()
	_walk_phase += planar_speed * delta * 2.9
	var movement: float = minf(planar_speed / 2.7, 1.0)
	_animate_figure(_player_visual, _player_arms, _player_elbows, _player_legs, _player_knees, _walk_phase, movement, _charging)
	if player.global_position.y < -1.5:
		player.position = START
		player.velocity = Vector3.ZERO
		message_emitted.emit("Ins Wasser gefallen. Zurück am sicheren Kai.")

func _update_camera(delta: float) -> void:
	if not is_instance_valid(camera) or not is_instance_valid(player):
		return
	var focus: Vector3 = player.global_position + Vector3(0.0, 1.18, 0.0)
	var offset: Vector3 = Vector3(sin(_yaw) * cos(_pitch), sin(_pitch), cos(_yaw) * cos(_pitch)) * _camera_distance
	var desired: Vector3 = focus + offset
	if is_inside_tree() and player.is_inside_tree():
		var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(focus, desired)
		query.collision_mask = 1 | 2
		query.exclude = [player.get_rid()]
		var hit: Dictionary = get_world_3d().direct_space_state.intersect_ray(query)
		if not hit.is_empty():
			desired = hit["position"] + hit["normal"] * 0.22
	camera.global_position = camera.global_position.lerp(desired, minf(1.0, delta * 15.0))
	if camera.global_position.distance_squared_to(focus) > 0.02:
		camera.look_at(focus, Vector3.UP)

func toggle_cart_brake(force: bool = false) -> bool:
	if not force and player.global_position.distance_to(cart.global_position) > 3.1:
		message_emitted.emit("Gehe an den Lastwagen. E löst oder setzt seine Bremse.")
		return false
	cart_braked = not cart_braked
	cart.freeze = cart_braked
	if not cart_braked:
		cart.sleeping = false
		message_emitted.emit("Bremse gelöst. Du kannst den Lastwagen mit deinem Körper schieben.")
	else:
		cart.linear_velocity = Vector3.ZERO
		cart.angular_velocity = Vector3.ZERO
		message_emitted.emit("Feststellbremse angezogen.")
	return true

func throw_projectile(direction: Vector3, speed: float = 11.0) -> RigidBody3D:
	while _projectiles.size() >= MAX_PROJECTILES:
		var old_entry: Dictionary = _projectiles.pop_front()
		var old: RigidBody3D = old_entry["body"]
		if is_instance_valid(old):
			old.queue_free()
	var ball: ContactBody = ContactBody.new()
	ball.name = "ThrownBall"
	ball.mass = 0.65
	ball.continuous_cd = true
	ball.contact_monitor = true
	ball.max_contacts_reported = 8
	ball.collision_layer = 2
	ball.collision_mask = 1 | 2 | 4 | 8
	ball.linear_damp = 0.08
	var material: PhysicsMaterial = PhysicsMaterial.new()
	material.bounce = 0.36
	material.friction = 0.55
	ball.physics_material_override = material
	var shape: SphereShape3D = SphereShape3D.new()
	shape.radius = 0.13
	_shape(ball, shape)
	var mesh: SphereMesh = SphereMesh.new()
	mesh.radius = 0.13
	mesh.height = 0.26
	mesh.radial_segments = 20
	mesh.rings = 12
	_mesh(ball, mesh, _material(Color("b57d49"), 0.7))
	add_child(ball)
	var heading: Vector3 = direction.normalized()
	ball.global_position = player.global_position + Vector3(0.0, 1.3, 0.0) + heading * 0.65
	ball.add_collision_exception_with(player)
	ball.linear_velocity = heading * clampf(speed, 1.0, 22.0) + player.velocity * 0.35
	ball.add_to_group("dynamic_physics")
	ball.impact_at.connect(_on_collision_noise)
	_projectiles.append({"body": ball, "age": 0.0})
	return ball

func _update_projectiles(delta: float) -> void:
	for i: int in range(_projectiles.size() - 1, -1, -1):
		var entry: Dictionary = _projectiles[i]
		var body: RigidBody3D = entry["body"]
		entry["age"] = float(entry["age"]) + delta
		if not is_instance_valid(body):
			_projectiles.remove_at(i)
		elif float(entry["age"]) > 13.0 or body.global_position.y < -3.0:
			body.queue_free()
			_projectiles.remove_at(i)

func _on_collision_noise(position: Vector3, strength: float) -> void:
	if not is_started:
		return
	register_noise(position, strength)

func register_noise(position: Vector3, strength: float) -> void:
	# Public so a test can inject a sensed event without moving the player.
	# Gameplay calls this from a ContactBody's physics contact impulse only.
	last_noise_position = position
	last_noise_strength = strength
	noise_event_count += 1
	noise_emitted.emit(position, strength)
	var reach: float = clampf(2.0 + strength * 1.35, 3.0, 15.0)
	var distance: float = guard.global_position.distance_to(position)
	if distance > reach or strength < 0.7:
		return
	var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(guard.global_position + Vector3.UP * 1.4, position + Vector3.UP * 0.1)
	query.collision_mask = 1
	var obstruction: Dictionary = get_world_3d().direct_space_state.intersect_ray(query)
	if not obstruction.is_empty() and distance > reach * 0.5:
		return
	guard_known_position = Vector3(position.x, 1.51, position.z)
	# Keep this small test NPC on walkable quay. It does not navigate water.
	guard_target = Vector3(clampf(position.x, -0.4, 6.4), 1.51, clampf(position.z, -2.7, 9.0))
	guard_state = "Untersuchen"
	_guard_timer = 6.0
	_guard_vision = 0.0
	if elapsed - _last_guard_notice > 2.5:
		message_emitted.emit("Die Wache untersucht das Geräusch am Kai.")
		_last_guard_notice = elapsed

func _update_guard(delta: float) -> void:
	var sees_player: bool = _guard_can_see_player()
	_guard_vision = minf(1.0, _guard_vision + delta * 1.5) if sees_player else maxf(0.0, _guard_vision - delta * 1.2)
	if _guard_vision > 0.65:
		guard_state = "Alarm"
		guard_known_position = player.global_position
		guard_target = Vector3(clampf(guard_known_position.x, -0.4, 6.4), 1.51, clampf(guard_known_position.z, -2.7, 9.0))
		_guard_timer = 3.0
		if elapsed - _last_guard_notice > 4.0:
			message_emitted.emit("Die Wache hat dich gesehen. Deckung unterbricht die Sichtverbindung.")
			_last_guard_notice = elapsed
	_guard_timer = maxf(0.0, _guard_timer - delta)
	if guard_state == "Alarm" and not sees_player and _guard_timer <= 0.0:
		guard_state = "Suchen"
		_guard_timer = 3.0
	elif guard_state == "Untersuchen" and (guard.global_position.distance_to(guard_target) < 0.65 or _guard_timer <= 0.0):
		guard_state = "Suchen"
		_guard_timer = 3.0
	elif guard_state == "Suchen" and _guard_timer <= 0.0:
		guard_state = "Routine"
		guard_target = PATROL_B if _patrol_to_b else PATROL_A
	if guard_state == "Routine" and guard.global_position.distance_to(guard_target) < 0.5:
		_patrol_to_b = not _patrol_to_b
		guard_target = PATROL_B if _patrol_to_b else PATROL_A
	var difference: Vector3 = guard_target - guard.global_position
	difference.y = 0.0
	var direction: Vector3 = difference.normalized() if difference.length() > 0.45 else Vector3.ZERO
	if guard_state == "Suchen":
		direction = Vector3.ZERO
		_guard_forward = _guard_forward.rotated(Vector3.UP, delta * 0.8)
	elif direction.length_squared() > 0.05:
		_guard_forward = _guard_forward.lerp(direction, minf(1.0, delta * 6.0)).normalized()
	var speed: float = 1.55 if guard_state == "Alarm" else 0.9
	guard.velocity.x = move_toward(guard.velocity.x, direction.x * speed, delta * 4.0)
	guard.velocity.z = move_toward(guard.velocity.z, direction.z * speed, delta * 4.0)
	guard.velocity.y = -0.1 if guard.is_on_floor() else guard.velocity.y - GRAVITY * delta
	guard.move_and_slide()
	_guard_visual.rotation.y = atan2(-_guard_forward.x, -_guard_forward.z)
	var walking: float = Vector2(guard.velocity.x, guard.velocity.z).length()
	_guard_phase += walking * delta * 3.3
	_animate_figure(_guard_visual, _guard_arms, _guard_elbows, _guard_legs, _guard_knees, _guard_phase, minf(walking, 1.0), false)
	if guard.global_position.y < -1.0:
		guard.position = PATROL_A
		guard.velocity = Vector3.ZERO

func _guard_can_see_player() -> bool:
	var difference: Vector3 = player.global_position - guard.global_position
	var distance: float = difference.length()
	if distance > 7.8 or distance < 0.05:
		return false
	var planar: Vector3 = Vector3(difference.x, 0.0, difference.z).normalized()
	if _guard_forward.dot(planar) < 0.66:
		return false
	var from: Vector3 = guard.global_position + Vector3.UP * 1.48
	var to: Vector3 = player.global_position + Vector3.UP * 1.25
	var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(from, to)
	query.collision_mask = 1 | 2 | 4
	query.exclude = [guard.get_rid()]
	var result: Dictionary = get_world_3d().direct_space_state.intersect_ray(query)
	return not result.is_empty() and result["collider"] == player

func _update_ferry() -> void:
	# Smooth travel with a short real dwell at the east quay.
	var phase: float = fmod(elapsed, 20.0)
	var progress: float = 0.0
	if phase < 3.0:
		progress = 0.0
	elif phase < 10.0:
		progress = smoothstep(0.0, 1.0, (phase - 3.0) / 7.0)
	elif phase < 13.0:
		progress = 1.0
	else:
		progress = 1.0 - smoothstep(0.0, 1.0, (phase - 13.0) / 7.0)
	ferry.position = Vector3(lerpf(5.5, 3.5, progress), 1.08, -9.0)

func _update_cart(delta: float) -> void:
	var motion: Vector3 = cart.global_position - _last_cart_position
	var roll: float = motion.dot(cart.global_transform.basis.z) / 0.22
	for wheel: Node3D in _cart_wheels:
		wheel.rotate_object_local(Vector3.UP, roll)
	_last_cart_position = cart.global_position
	if cart.global_position.y < -2.0:
		cart.freeze = true
		cart_braked = true
		cart.position = CART_START
		cart.rotation = Vector3.ZERO
		cart.linear_velocity = Vector3.ZERO
		cart.angular_velocity = Vector3.ZERO
		message_emitted.emit("Lastwagen geborgen und am Kai gesichert.")

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.name = "Courier"
	player.collision_layer = 4
	player.collision_mask = 1 | 2 | 8
	player.floor_snap_length = 0.3
	player.floor_stop_on_slope = true
	player.platform_floor_layers = 1
	var capsule: CapsuleShape3D = CapsuleShape3D.new()
	capsule.radius = 0.29
	capsule.height = 1.74
	_shape(player, capsule, Vector3(0.0, 0.89, 0.0))
	add_child(player)
	var figure: Dictionary = _figure(player, Color("b45b32"), true)
	_player_visual = figure["root"]
	_player_arms.assign(figure["arms"])
	_player_legs.assign(figure["legs"])
	_player_elbows.assign(figure["elbows"])
	_player_knees.assign(figure["knees"])
	camera = Camera3D.new()
	camera.name = "PlayerCamera"
	camera.fov = 63.0
	camera.near = 0.08
	camera.far = 200.0
	camera.current = true
	add_child(camera)

func _build_guard() -> void:
	guard = CharacterBody3D.new()
	guard.name = "HarbourWatch"
	guard.collision_layer = 8
	guard.collision_mask = 1 | 2 | 4
	guard.floor_snap_length = 0.35
	var capsule: CapsuleShape3D = CapsuleShape3D.new()
	capsule.height = 1.76
	capsule.radius = 0.29
	_shape(guard, capsule, Vector3(0.0, 0.9, 0.0))
	add_child(guard)
	var figure: Dictionary = _figure(guard, Color("405b66"), false)
	_guard_visual = figure["root"]
	_guard_arms.assign(figure["arms"])
	_guard_legs.assign(figure["legs"])
	_guard_elbows.assign(figure["elbows"])
	_guard_knees.assign(figure["knees"])
	var lamp: OmniLight3D = OmniLight3D.new()
	lamp.position = Vector3(-0.3, 1.2, -0.3)
	lamp.light_color = Color("ffd19a")
	lamp.light_energy = 0.6
	lamp.omni_range = 2.0
	_guard_visual.add_child(lamp)
	lamp.add_to_group("harbour_local_lights")
	# Visible source moves with the figure and is included in scene reflections.
	var lantern_metal: StandardMaterial3D = _material(Color("3b423e"), 0.4, 0.7)
	var lantern_glow: StandardMaterial3D = _material(Color("e9bb75"), 0.26)
	lantern_glow.emission_enabled = true
	lantern_glow.emission = Color("d99745")
	lantern_glow.emission_energy_multiplier = 1.1
	_ellipsoid(_guard_visual, Vector3(0.055, 0.09, 0.055), Vector3(-0.3, 1.16, -0.3), lantern_glow)
	_cylinder(_guard_visual, 0.065, 0.065, 0.025, Vector3(-0.3, 1.065, -0.3), lantern_metal)
	_cylinder(_guard_visual, 0.028, 0.07, 0.055, Vector3(-0.3, 1.265, -0.3), lantern_metal)
	for x: float in [-0.35, -0.25]:
		_tube_between(_guard_visual, Vector3(x, 1.08, -0.3), Vector3(x, 1.25, -0.3), 0.006, lantern_metal)

func _build_cart() -> void:
	var body: ContactBody = ContactBody.new()
	cart = body
	cart.name = "FreightCart"
	cart.mass = 18.0
	cart.collision_layer = 2
	cart.collision_mask = 1 | 2 | 4 | 8
	cart.axis_lock_angular_x = true
	cart.axis_lock_angular_z = true
	cart.linear_damp = 1.1
	cart.angular_damp = 3.0
	cart.contact_monitor = true
	cart.max_contacts_reported = 8
	var physical: PhysicsMaterial = PhysicsMaterial.new()
	physical.friction = 0.25
	physical.bounce = 0.02
	cart.physics_material_override = physical
	var shape: BoxShape3D = BoxShape3D.new()
	shape.size = Vector3(1.8, 1.15, 1.35)
	_shape(cart, shape, Vector3(0.0, -0.015, 0.0))
	add_child(cart)
	cart.add_to_group("dynamic_physics")
	body.impact_at.connect(_on_collision_noise)
	var timber: StandardMaterial3D = _material(Color("6b4932"), 0.68)
	var iron: StandardMaterial3D = _material(Color("272d2c"), 0.5, 0.75)
	_box(cart, Vector3(1.78, 0.14, 1.28), Vector3(0.0, -0.27, 0.0), timber)
	for x: float in [-0.8, 0.8]:
		_box(cart, Vector3(0.1, 0.64, 1.3), Vector3(x, 0.06, 0.0), timber)
		for z: float in [-0.48, 0.48]:
			var wheel: MeshInstance3D = _cylinder(cart, 0.23, 0.23, 0.1, Vector3(x * 1.1, -0.38, z), iron)
			wheel.rotation.z = PI / 2.0
			_cart_wheels.append(wheel)
	for z: float in [-0.6, 0.6]:
		_box(cart, Vector3(1.65, 0.6, 0.09), Vector3(0.0, 0.05, z), timber)
		_box(cart, Vector3(1.75, 0.045, 0.11), Vector3(0.0, 0.25, z), iron)
	for x: float in [-0.43, 0.35]:
		_box(cart, Vector3(0.65, 0.62, 0.8), Vector3(x, 0.15, 0.0), _material(Color("967348"), 0.8))
		for band_z: float in [-0.27, 0.27]:
			_box(cart, Vector3(0.69, 0.66, 0.035), Vector3(x, 0.15, band_z), iron)
	_box(cart, Vector3(0.09, 0.08, 1.15), Vector3(0.48, -0.1, 1.0), timber)
	_box(cart, Vector3(0.09, 0.08, 1.15), Vector3(-0.48, -0.1, 1.0), timber)

func _build_ferry() -> void:
	ferry = AnimatableBody3D.new()
	ferry.name = "GuidedFerry"
	ferry.collision_layer = 1
	ferry.collision_mask = 2 | 4 | 8
	ferry.sync_to_physics = true
	add_child(ferry)
	var deck_shape: BoxShape3D = BoxShape3D.new()
	deck_shape.size = Vector3(3.2, 0.3, 5.8)
	_shape(ferry, deck_shape, Vector3(0.0, 0.27, 0.0))
	var wood: StandardMaterial3D = _material(Color("71664d"), 0.47)
	var painted: StandardMaterial3D = _material(Color("324e54"), 0.37, 0.45)
	var cream: StandardMaterial3D = _material(Color("c7bd98"), 0.52)
	var metal: StandardMaterial3D = _material(Color("353b3c"), 0.38, 0.72)
	_box(ferry, Vector3(3.15, 0.7, 5.65), Vector3(0.0, -0.13, 0.0), painted)
	var buoy_material: StandardMaterial3D = _material(Color("cf7138"), 0.56)
	var fender_material: StandardMaterial3D = _material(Color("252d2d"), 0.82)
	# Opaque hull details remain visible to the reflection camera even when
	# the player turns away from the ferry in the main view.
	for side: float in [-1.0, 1.0]:
		_box(ferry, Vector3(0.035, 0.065, 5.52), Vector3(side * 1.59, 0.08, 0.0), cream)
		for z: float in [-1.9, 1.9]:
			_capsule(ferry, 0.105, 0.55, Vector3(side * 1.63, -0.06, z), fender_material)
		var buoy_mesh: TorusMesh = TorusMesh.new()
		buoy_mesh.inner_radius = 0.112
		buoy_mesh.outer_radius = 0.186
		buoy_mesh.rings = 32
		buoy_mesh.ring_segments = 12
		var buoy: MeshInstance3D = _mesh(ferry, buoy_mesh, buoy_material, Vector3(side * 1.57, 0.91, 2.08))
		buoy.rotation.z = PI / 2.0
		var marker: StandardMaterial3D = _material(Color("cf4a38") if side < 0.0 else Color("3b9b84"), 0.23)
		marker.emission_enabled = true
		marker.emission = marker.albedo_color
		marker.emission_energy_multiplier = 1.5
		_ellipsoid(ferry, Vector3(0.045, 0.065, 0.045), Vector3(side * 1.38, 1.16, 2.65), marker)
	for i: int in range(25):
		_box(ferry, Vector3(3.15, 0.08, 0.215), Vector3(0.0, 0.38, -2.72 + i * 0.225), wood)
	_box(ferry, Vector3(3.2, 0.08, 5.77), Vector3(0.0, 0.26, 0.0), metal)
	# A small rear wheelhouse leaves an open boarding/loading deck.
	_box(ferry, Vector3(1.9, 1.65, 1.65), Vector3(0.0, 1.25, -1.75), cream)
	var cabin_shape: BoxShape3D = BoxShape3D.new()
	cabin_shape.size = Vector3(1.9, 1.65, 1.65)
	_shape(ferry, cabin_shape, Vector3(0.0, 1.25, -1.75))
	_box(ferry, Vector3(2.18, 0.16, 1.92), Vector3(0.0, 2.15, -1.75), painted)
	_box(ferry, Vector3(2.2, 0.035, 1.94), Vector3(0.0, 2.075, -1.75), cream)
	var glass: StandardMaterial3D = _material(Color("285664"), 0.08, 0.1)
	_box(ferry, Vector3(1.42, 0.58, 0.035), Vector3(0.0, 1.56, -0.91), glass)
	for x: float in [-0.72, 0.0, 0.72]:
		_box(ferry, Vector3(0.045, 0.64, 0.05), Vector3(x, 1.56, -0.88), cream)
	for y: float in [1.25, 1.87]:
		_box(ferry, Vector3(1.49, 0.045, 0.05), Vector3(0.0, y, -0.88), cream)
	for x: float in [-0.965, 0.965]:
		_box(ferry, Vector3(0.035, 0.58, 1.1), Vector3(x, 1.56, -1.7), glass)
	_cylinder(ferry, 0.2, 0.23, 1.0, Vector3(0.0, 2.7, -2.05), metal)
	for x: float in [-1.52, 1.52]:
		# East gate remains clear near center so the player can board.
		for z: float in [-2.6, -1.7, 1.65, 2.6]:
			_cylinder(ferry, 0.035, 0.035, 0.85, Vector3(x, 0.84, z), metal)
		for z: float in [-2.15, 2.12]:
			_box(ferry, Vector3(0.05, 0.06, 0.95), Vector3(x, 1.24, z), cream)
	var lamp: OmniLight3D = OmniLight3D.new()
	lamp.position = Vector3(0.0, 1.92, -0.65)
	lamp.light_color = Color("ffd398")
	lamp.light_energy = 1.8
	lamp.omni_range = 4.2
	lamp.shadow_enabled = true
	ferry.add_child(lamp)
	lamp.add_to_group("harbour_local_lights")

func _figure(parent: Node3D, coat: Color, backpack: bool) -> Dictionary:
	var root: Node3D = Node3D.new()
	root.name = "RoundedArticulatedFigure"
	parent.add_child(root)
	var cloth: StandardMaterial3D = _fabric_material(coat, 0.83)
	var seams: StandardMaterial3D = _fabric_material(coat.darkened(0.24), 0.88)
	var dark: StandardMaterial3D = _fabric_material(Color("28333a"), 0.93)
	var skin: StandardMaterial3D = _material(Color("bc9270"), 0.83)
	var leather: StandardMaterial3D = _material(Color("33302a"), 0.62)
	var rubber: StandardMaterial3D = _material(Color("202623"), 0.91)
	var brass: StandardMaterial3D = _material(Color("98764a"), 0.43, 0.65)
	# Elliptical sections form a coat with shoulders, waist and a rounded hem.
	# These are original procedural meshes; the collision capsule stays unchanged.
	_capsule(root, 0.24, 0.65, Vector3(0.0, 1.17, 0.0), cloth, Vector3(1.0, 1.0, 0.73))
	_ellipsoid(root, Vector3(0.28, 0.13, 0.18), Vector3(0.0, 1.37, 0.005), cloth)
	var hem: MeshInstance3D = _cylinder(root, 0.224, 0.254, 0.18, Vector3(0.0, 0.93, 0.01), cloth)
	hem.scale.z = 0.72
	var hem_edge: MeshInstance3D = _cylinder(root, 0.25, 0.251, 0.025, Vector3(0.0, 0.845, 0.01), seams)
	hem_edge.scale.z = 0.72
	_ellipsoid(root, Vector3(0.215, 0.15, 0.15), Vector3(0.0, 0.85, 0.0), dark)
	_cylinder(root, 0.073, 0.085, 0.13, Vector3(0.0, 1.49, -0.015), skin)
	var collar: MeshInstance3D = _cylinder(root, 0.12, 0.145, 0.11, Vector3(0.0, 1.46, 0.015), seams)
	collar.scale.z = 0.84
	_capsule(root, 0.009, 0.48, Vector3(0.0, 1.17, -0.18), brass)
	_ellipsoid(root, Vector3(0.018, 0.028, 0.012), Vector3(0.0, 1.39, -0.188), brass)
	for side: float in [-1.0, 1.0]:
		var pocket: MeshInstance3D = _capsule(root, 0.073, 0.17, Vector3(side * 0.14, 1.04, -0.163), seams, Vector3(1.0, 1.0, 0.3))
		pocket.rotation.z = side * 0.12
		_capsule(root, 0.006, 0.095, Vector3(side * 0.14, 1.09, -0.186), brass).rotation.z = PI / 2.0
	# Small anatomical forms, restrained face detail and a soft working cap.
	_ellipsoid(root, Vector3(0.147, 0.18, 0.139), Vector3(0.0, 1.64, -0.015), skin)
	_ellipsoid(root, Vector3(0.105, 0.073, 0.105), Vector3(0.0, 1.54, -0.036), skin)
	_ellipsoid(root, Vector3(0.027, 0.045, 0.04), Vector3(0.0, 1.635, -0.15), skin)
	for side: float in [-1.0, 1.0]:
		_ellipsoid(root, Vector3(0.025, 0.047, 0.025), Vector3(side * 0.145, 1.635, -0.005), skin)
		_ellipsoid(root, Vector3(0.014, 0.009, 0.006), Vector3(side * 0.051, 1.678, -0.139), _material(Color("34332d"), 0.9))
	_ellipsoid(root, Vector3(0.154, 0.12, 0.147), Vector3(0.0, 1.762, 0.0), dark)
	var cap_band: MeshInstance3D = _cylinder(root, 0.157, 0.157, 0.045, Vector3(0.0, 1.726, 0.0), seams if not backpack else dark)
	cap_band.scale.z = 0.96
	if not backpack:
		_ellipsoid(root, Vector3(0.165, 0.018, 0.12), Vector3(0.0, 1.725, -0.12), leather)
		_ellipsoid(root, Vector3(0.027, 0.032, 0.009), Vector3(0.0, 1.77, -0.145), brass)
	var arms: Array[Node3D] = []
	var legs: Array[Node3D] = []
	var elbows: Array[Node3D] = []
	var knees: Array[Node3D] = []
	for side: float in [-1.0, 1.0]:
		var arm: Node3D = Node3D.new()
		arm.name = "ShoulderLeft" if side < 0.0 else "ShoulderRight"
		root.add_child(arm)
		arm.position = Vector3(side * 0.27, 1.38, 0.0)
		arm.rotation.z = side * 0.075
		_capsule(arm, 0.091, 0.33, Vector3(0.0, -0.14, 0.0), cloth)
		var elbow: Node3D = Node3D.new()
		elbow.name = "Elbow"
		arm.add_child(elbow)
		elbow.position = Vector3(0.0, -0.29, 0.0)
		elbow.rotation.x = 0.15
		_capsule(elbow, 0.076, 0.29, Vector3(0.0, -0.12, 0.0), cloth)
		_cylinder(elbow, 0.07, 0.068, 0.045, Vector3(0.0, -0.24, 0.0), seams)
		_ellipsoid(elbow, Vector3(0.058, 0.09, 0.046), Vector3(0.0, -0.305, -0.005), skin)
		_ellipsoid(elbow, Vector3(0.027, 0.048, 0.029), Vector3(side * -0.045, -0.286, -0.027), skin)
		arms.append(arm)
		elbows.append(elbow)
		var leg: Node3D = Node3D.new()
		leg.name = "HipLeft" if side < 0.0 else "HipRight"
		root.add_child(leg)
		leg.position = Vector3(side * 0.125, 0.84, 0.0)
		_capsule(leg, 0.112, 0.4, Vector3(0.0, -0.16, 0.0), dark, Vector3(1.0, 1.0, 1.04))
		var knee: Node3D = Node3D.new()
		knee.name = "Knee"
		leg.add_child(knee)
		knee.position = Vector3(0.0, -0.37, 0.0)
		_capsule(knee, 0.089, 0.36, Vector3(0.0, -0.145, 0.0), dark)
		var ankle: Node3D = Node3D.new()
		knee.add_child(ankle)
		ankle.position = Vector3(0.0, -0.33, 0.0)
		_capsule(ankle, 0.086, 0.19, Vector3(0.0, 0.025, 0.0), leather)
		_ellipsoid(ankle, Vector3(0.105, 0.086, 0.19), Vector3(0.0, -0.045, -0.055), leather)
		_ellipsoid(ankle, Vector3(0.108, 0.027, 0.194), Vector3(0.0, -0.11, -0.055), rubber)
		for lace_y: float in [-0.015, 0.025, 0.065]:
			_tube_between(ankle, Vector3(-0.047, lace_y, -0.079), Vector3(0.047, lace_y - 0.013, -0.079), 0.0045, seams)
		legs.append(leg)
		knees.append(knee)
	if backpack:
		var canvas_material: StandardMaterial3D = _fabric_material(Color("6a6247"), 0.89)
		var strap_material: StandardMaterial3D = _material(Color("48412f"), 0.71)
		_capsule(root, 0.215, 0.55, Vector3(0.0, 1.19, 0.255), canvas_material, Vector3(1.0, 1.0, 0.64))
		_ellipsoid(root, Vector3(0.214, 0.12, 0.12), Vector3(0.0, 1.4, 0.29), canvas_material)
		_capsule(root, 0.145, 0.3, Vector3(0.0, 1.11, 0.39), canvas_material, Vector3(1.0, 1.0, 0.33))
		for x: float in [-0.145, 0.145]:
			var points: Array[Vector3] = [Vector3(x, 1.01, -0.15), Vector3(x, 1.31, -0.175), Vector3(x, 1.47, -0.07), Vector3(x, 1.46, 0.13), Vector3(x, 1.29, 0.35), Vector3(x, 0.98, 0.33)]
			for i: int in range(points.size() - 1):
				_tube_between(root, points[i], points[i + 1], 0.022, strap_material)
			_capsule(root, 0.018, 0.36, Vector3(x * 0.55, 1.22, 0.4), strap_material, Vector3(1.0, 1.0, 0.45))
			_box(root, Vector3(0.043, 0.05, 0.013), Vector3(x * 0.55, 1.12, 0.415), brass)
	return {"root": root, "arms": arms, "legs": legs, "elbows": elbows, "knees": knees}

func _animate_figure(root: Node3D, arms: Array[Node3D], elbows: Array[Node3D], legs: Array[Node3D], knees: Array[Node3D], phase: float, movement: float, charging: bool) -> void:
	# A small articulated gait, not motion capture or foot-locking IK.
	# The rigid collision capsule continues to control the gameplay position.
	root.position.y = (1.0 - cos(phase * 2.0)) * 0.009 * movement
	root.rotation.x = -0.025 * movement
	root.rotation.z = sin(phase) * 0.015 * movement
	for i: int in range(2):
		var offset: float = 0.0 if i == 0 else PI
		var swing: float = sin(phase + offset)
		legs[i].rotation.x = swing * 0.4 * movement
		knees[i].rotation.x = -maxf(0.0, -swing) * 0.62 * movement
		var arm_angle: float = -swing * 0.3 * movement + 0.045
		var elbow_angle: float = 0.16 + maxf(0.0, swing) * 0.16 * movement
		if charging and i == 1:
			arm_angle = 1.2
			elbow_angle = 0.9
		arms[i].rotation.x = lerpf(arms[i].rotation.x, arm_angle, 0.22)
		elbows[i].rotation.x = lerpf(elbows[i].rotation.x, elbow_angle, 0.22)

func _fabric_material(color: Color, roughness: float) -> StandardMaterial3D:
	var material: StandardMaterial3D = _material(color, roughness)
	if _cloth_normal == null:
		# Exact procedural tangent-space weave normals; no imported asset.
		var size: int = 64
		var data: PackedByteArray = PackedByteArray()
		data.resize(size * size * 3)
		for y: int in range(size):
			for x: int in range(size):
				var dx: float = cos(float(x) * TAU / 4.0) * 0.18
				var dy: float = cos(float(y) * TAU / 4.0) * 0.15
				var n: Vector3 = Vector3(-dx, -dy, 1.0).normalized()
				var index: int = (y * size + x) * 3
				data[index] = int((n.x * 0.5 + 0.5) * 255.0)
				data[index + 1] = int((n.y * 0.5 + 0.5) * 255.0)
				data[index + 2] = int((n.z * 0.5 + 0.5) * 255.0)
		var image: Image = Image.create_from_data(size, size, false, Image.FORMAT_RGB8, data)
		image.generate_mipmaps()
		_cloth_normal = ImageTexture.create_from_image(image)
	material.normal_enabled = true
	material.normal_texture = _cloth_normal
	material.normal_scale = 0.45
	material.uv1_scale = Vector3(3.0, 3.0, 3.0)
	return material

func _capsule(parent: Node3D, radius: float, height: float, position: Vector3, material: Material, scale_value: Vector3 = Vector3.ONE) -> MeshInstance3D:
	var mesh: CapsuleMesh = CapsuleMesh.new()
	mesh.radius = radius
	mesh.height = maxf(height, radius * 2.0)
	mesh.radial_segments = 24
	mesh.rings = 8
	var instance: MeshInstance3D = _mesh(parent, mesh, material, position)
	instance.scale = scale_value
	return instance

func _ellipsoid(parent: Node3D, radius: Vector3, position: Vector3, material: Material) -> MeshInstance3D:
	var mesh: SphereMesh = SphereMesh.new()
	mesh.radius = 1.0
	mesh.height = 2.0
	mesh.radial_segments = 24
	mesh.rings = 12
	var instance: MeshInstance3D = _mesh(parent, mesh, material, position)
	instance.scale = radius
	return instance

func _tube_between(parent: Node3D, from: Vector3, to: Vector3, radius: float, material: Material) -> MeshInstance3D:
	var direction: Vector3 = to - from
	var mesh: MeshInstance3D = _cylinder(parent, radius, radius, direction.length(), (from + to) * 0.5, material)
	if direction.length_squared() > 0.00001:
		mesh.quaternion = Quaternion(Vector3.UP, direction.normalized())
	return mesh

func _register_input() -> void:
	_action("gb_forward", [KEY_W, KEY_UP])
	_action("gb_back", [KEY_S, KEY_DOWN])
	_action("gb_left", [KEY_A, KEY_LEFT])
	_action("gb_right", [KEY_D, KEY_RIGHT])
	_action("gb_sprint", [KEY_SHIFT])
	_action("gb_jump", [KEY_SPACE])
	_action("gb_interact", [KEY_E])
	_action("gb_throw", [KEY_F])
	_action("gb_reset", [KEY_R])
	var mouse: InputEventMouseButton = InputEventMouseButton.new()
	mouse.button_index = MOUSE_BUTTON_LEFT
	InputMap.action_add_event("gb_throw", mouse)

func _action(action_name: String, keys: Array) -> void:
	if not InputMap.has_action(action_name):
		InputMap.add_action(action_name)
	for key: int in keys:
		var event: InputEventKey = InputEventKey.new()
		event.physical_keycode = key
		if not InputMap.action_has_event(action_name, event):
			InputMap.action_add_event(action_name, event)

func _material(color: Color, roughness: float = 0.8, metallic: float = 0.0) -> StandardMaterial3D:
	var material: StandardMaterial3D = StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = roughness
	material.metallic = metallic
	return material

func _mesh(parent: Node3D, mesh: Mesh, material: Material, position: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var instance: MeshInstance3D = MeshInstance3D.new()
	instance.mesh = mesh
	instance.material_override = material
	instance.position = position
	parent.add_child(instance)
	return instance

func _box(parent: Node3D, size: Vector3, position: Vector3, material: Material) -> MeshInstance3D:
	var mesh: BoxMesh = BoxMesh.new()
	mesh.size = size
	return _mesh(parent, mesh, material, position)

func _cylinder(parent: Node3D, top: float, bottom: float, height: float, position: Vector3, material: Material) -> MeshInstance3D:
	var mesh: CylinderMesh = CylinderMesh.new()
	mesh.top_radius = top
	mesh.bottom_radius = bottom
	mesh.height = height
	mesh.radial_segments = 20
	return _mesh(parent, mesh, material, position)

func _shape(parent: CollisionObject3D, shape: Shape3D, position: Vector3 = Vector3.ZERO) -> CollisionShape3D:
	var collision: CollisionShape3D = CollisionShape3D.new()
	collision.shape = shape
	collision.position = position
	parent.add_child(collision)
	return collision
