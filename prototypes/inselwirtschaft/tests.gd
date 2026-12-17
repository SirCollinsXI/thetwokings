extends SceneTree

const Village := preload("res://village.gd")
var failures := 0


func check(ok: bool, message: String) -> void:
	if not ok:
		failures += 1
		if failures < 10:
			push_error(message)


func advance(v: Village, steps: int) -> void:
	for i in steps:
		v.step()
		var wood := v.forest + v.dock + v.cargo + v.depot + v.wood_lost
		for built in v.houses:
			check(built >= 0 and built <= v.LOGS_PER_HOUSE, "Invalid house size")
			wood += built
		check(wood == v.FOREST, "Lost or duplicated timber")
		check(mini(v.forest, v.dock) >= 0 and mini(v.cargo, v.depot) >= 0, "Negative wood")
		check(v.cargo <= v.CAPACITY and v.wall.size() <= v.WALL_SIZE, "Capacity exceeded")
		for item in v.SUPPLY:
			var total: int = v.stock[item] + v.wall.count(item) + v.rubble.count(item)
			check(v.stock[item] >= 0 and total == v.SUPPLY[item], "Bad balance for " + item)


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var v := Village.new()
	advance(v, 4)
	check(v.cargo == 4 and v.position == 1, "First shipment did not depart")
	v.sailing = false
	advance(v, 20)
	check(v.position == 1 and v.cargo == 4 and v.dock == 8, "Boat or cargo moved")
	check(v.missing_wood() == 12 and v.wall.size() == 12, "Unloading is required")
	v.sailing = true
	advance(v, 3)
	check(v.houses[0] == 2 and v.mason_job == "Hilft an Haus 1", "Missing mason support")
	advance(v, 30)
	check(v.missing_wood() == 0 and v.deliveries == 3 and v.forest == 12, "Initial village")
	v.sailing = false
	v.hit_house()
	advance(v, 10)
	check(v.houses[0] == 0 and v.dock == 4, "Repair without delivery")
	v.sailing = true
	advance(v, 5)
	check(v.missing_wood() == 0 and v.deliveries == 4, "Repair after delivery")

	v.hit_wall()
	advance(v, 1)
	check(v.wall.size() == 11 and v.carpenter_job == "Hilft am Wall", "Missing carpenter support")
	advance(v, 1)
	check(v.wall.size() == 12 and v.wall.has("Eisen"), "Wall not repaired with iron")
	for i in 2:
		v.hit_wall()
		v.hit_house()
		advance(v, 15)
	check(v.wall.size() == 9 and v.rubble.count("Eisen") == 4, "Stock depletion")
	check(v.forest == 0 and v.missing_wood() == 0, "Last wood delivery")
	v.hit_house()
	advance(v, 30)
	check(v.missing_wood() == 4 and v.deliveries == 6, "Phantom wood after depletion")

	var fresh := Village.new()
	check(fresh.forest == v.FOREST and fresh.stock == v.SUPPLY, "Restart retained losses")
	check(fresh.wall.is_empty() and fresh.missing_wood() == 12, "Restart retained buildings")
	# Vary the timing, including repeated hits and ship pauses during return.
	for i in 180:
		if i % 7 == 0:
			fresh.sailing = not fresh.sailing
		if i % 13 == 0:
			fresh.hit_house()
			fresh.hit_wall()
		advance(fresh, 1)
	await _scene_test()
	print("Inselwirtschaft – %d Fehler" % failures)
	quit(1 if failures else 0)


# Drive the actual scene through its controls. Synthetic pointer input checks
# the button hit areas without requiring an installed window system.
func _click(button: Button) -> void:
	for down in [true, false]:
		var event := InputEventMouseButton.new()
		event.button_index = MOUSE_BUTTON_LEFT
		event.pressed = down
		event.position = button.get_global_rect().get_center()
		root.push_input(event, true)


func _scene_test() -> void:
	var scene := preload("res://main.tscn").instantiate()
	root.add_child(scene)
	await process_frame
	_click(scene.pause_button)
	check(scene.paused, "Pause")
	check(scene.house_button.disabled and scene.wall_button.disabled, "Early damage")
	_click(scene.ship_button)
	for i in 12:
		_click(scene.step_button)
	check(scene.world.dock == 12 and scene.world.missing_wood() == 12, "Single step and hold")
	_click(scene.ship_button)
	for i in 30:
		_click(scene.step_button)
	check(scene.world.missing_wood() == 0, "Restart boat")
	_click(scene.house_button)
	_click(scene.wall_button)
	check(scene.world.missing_wood() == 4 and scene.world.wall.size() == 9, "Hits")
	_click(scene.reset_button)
	check(not scene.paused and scene.world.tick == 0 and scene.world.forest == 24, "Reset")
	scene.queue_free()
	await process_frame
