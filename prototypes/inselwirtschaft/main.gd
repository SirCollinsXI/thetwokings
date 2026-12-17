extends Control

const Village := preload("res://village.gd")
const STEP := 0.65
const INK := Color("102939")
const PAPER := Color("fff7db")
const MINT := Color("8ae8cd")
const GOLD := Color("ffd580")
const TIMBER := Color("874a33")
const MATERIAL := {"Erde": Color("c57a42"), "Stein": Color("aabcc5"), "Eisen": Color("45678b")}

var world := Village.new()
var paused := false
var elapsed := 0.0
var step_button: Button
var reset_button: Button
var pause_button: Button
var ship_button: Button
var house_button: Button
var wall_button: Button


func _ready() -> void:
	pause_button = _button("Pause", func(): paused = not paused)
	step_button = _button("Einzelschritt", _step)
	ship_button = _button("Schiff stoppen", func(): world.sailing = not world.sailing)
	house_button = _button("Haus treffen", func(): world.hit_house(), true)
	wall_button = _button("Wall treffen", func(): world.hit_wall(), true)
	reset_button = _button("Neustart", _reset)
	_sync()
	_report()


func _button(title: String, action: Callable, damage := false) -> Button:
	var button := Button.new()
	button.text = title
	button.position = Vector2(22 + 171 * get_child_count(), 545)
	button.size = Vector2(157, 56)
	button.add_theme_font_size_override("font_size", 17)
	for state in ["normal", "hover", "pressed", "disabled"]:
		var panel := StyleBoxFlat.new()
		panel.set_corner_radius_all(9)
		var base := Color("984531") if damage else Color("1a5864")
		panel.bg_color = {
			"normal": base, "hover": base.lightened(0.1),
			"pressed": base.darkened(0.25), "disabled": Color("233c48")
		}[state]
		button.add_theme_stylebox_override(state, panel)
	button.pressed.connect(func():
		action.call()
		_sync()
		_report()
	)
	add_child(button)
	return button


# Short feedback on manual input only. The web shell routes this line to
# its status region. Automatic ticks stay quiet.
func _report() -> void:
	var mode := "Pause" if paused else "Läuft"
	var ship := "aktiv" if world.sailing else "gestoppt"
	print("Inselwirtschaft · %s · Takt %d · Schiff %s · Häuser %d · Wall %d" % [
		mode, world.tick, ship, world.houses.count(world.LOGS_PER_HOUSE), world.wall.size()
	])


func _step() -> void:
	paused = true
	elapsed = 0.0
	world.step()


func _reset() -> void:
	world = Village.new()
	elapsed = 0.0
	paused = false


func _process(delta: float) -> void:
	if paused:
		return
	elapsed += delta
	if elapsed >= STEP:
		elapsed -= STEP
		world.step()
		_sync()


func _sync() -> void:
	pause_button.text = "Weiter" if paused else "Pause"
	ship_button.text = "Schiff stoppen" if world.sailing else "Schiff starten"
	house_button.disabled = not world.houses.has(world.LOGS_PER_HOUSE)
	wall_button.disabled = world.wall.is_empty()
	queue_redraw()


func _note(x: int, y: int, message: String, px := 18, color := PAPER) -> void:
	draw_string(ThemeDB.fallback_font, Vector2(x, y), message, HORIZONTAL_ALIGNMENT_LEFT, -1, px, color)


func _island(center: Vector2, width: float) -> void:
	draw_set_transform(center, 0, Vector2(width / 120, 1))
	draw_circle(Vector2.ZERO, 126, Color("47bac0"), true, -1, true)
	draw_circle(Vector2.ZERO, 113, GOLD, true, -1, true)
	draw_circle(Vector2(0, -6), 103, Color("9abd60"), true, -1, true)
	draw_set_transform(Vector2.ZERO)


func _worker(at: Vector2, color: Color) -> void:
	draw_rect(Rect2(at + Vector2(-7, -13), Vector2(14, 14)), INK)
	draw_rect(Rect2(at + Vector2(-8, -16), Vector2(16, 12)), color)
	draw_circle(at + Vector2(0, -22), 8, GOLD)
	draw_rect(Rect2(at + Vector2(-11, -30), Vector2(22, 6)), INK)


func _forest() -> void:
	# Two logs per tree, one stump when its second log is taken.
	for i in 12:
		var x := 91 + 54 * (i % 4)
		var y := 216 + 46 * floori(i / 4.0)
		draw_rect(Rect2(x - 5, y - 7, 10, 9), TIMBER)
		if i * 2 < world.forest:
			draw_colored_polygon([Vector2(x - 23, y - 8), Vector2(x, y - 63), Vector2(x + 23, y - 8)], Color("165748"))
			draw_colored_polygon([Vector2(x - 17, y - 28), Vector2(x, y - 63), Vector2(x + 17, y - 28)], Color("377d46"))
	if world.forest > 0:
		var tree := floori((world.forest - 1) / 2.0)
		_worker(Vector2(109 + 54 * (tree % 4), 232 + 46 * floori(tree / 4.0)), Color("9c462f"))
	else:
		_worker(Vector2(188, 346), Color("9c462f"))
	for i in world.dock:
		draw_rect(Rect2(281 + 8 * (i % 3), 297 - 9 * floori(i / 3.0), 7, 8), TIMBER)


func _ship() -> void:
	for x in [313, 569]:
		for i in 8:
			draw_rect(Rect2(x + 10 * i, 249, 9, 26), TIMBER)
	for i in 10:
		draw_rect(Rect2(395 + 17 * i, 261, 7, 2), MINT)
	var x := 389 + 45 * world.position
	draw_set_transform(Vector2(x, 263), 0, Vector2(-1 if world.returning else 1, 1))
	draw_rect(Rect2(-27, -32, 23, 24), PAPER)
	draw_rect(Rect2(-22, -27, 11, 9), INK)
	draw_rect(Rect2(-31, -36, 31, 5), Color("dc5b33"))
	for i in world.cargo:
		draw_rect(Rect2(7 * i, -28, 6, 19), GOLD)
	draw_colored_polygon([Vector2(-39, -10), Vector2(42, -10), Vector2(26, 10), Vector2(-24, 10)], INK)
	draw_set_transform(Vector2.ZERO)


func _village() -> void:
	for i in world.houses.size():
		var x := 723 + 106 * i
		var used := world.houses[i]
		draw_rect(Rect2(x - 34, 221, 68, 7), INK)
		for j in used:
			draw_rect(Rect2(x - 32, 212 - j * 9, 64, 8), TIMBER)
		if used == world.LOGS_PER_HOUSE:
			draw_colored_polygon([Vector2(x - 41, 186), Vector2(x, 153), Vector2(x + 41, 186)], Color("bc4226"))
			draw_rect(Rect2(x - 21, 196, 16, 25), INK)
			draw_rect(Rect2(x + 5, 194, 16, 16), GOLD)
		_note(x - 13, 249, "%d/4" % used, 15, INK)
	var carpenter_x := 704 + 106 * world.carpenter_house if world.carpenter_house >= 0 else 749
	var mason_x := 742 + 106 * world.mason_house if world.mason_house >= 0 else 886
	_worker(Vector2(carpenter_x, 290), Color("d85037"))
	_worker(Vector2(mason_x, 290), Color("3370aa"))
	for i in world.wall.size():
		var x := 717 + 38 * (i % 6)
		var y := 333 - 21 * floori(i / 6.0)
		draw_rect(Rect2(x, y, 37, 20), INK)
		draw_rect(Rect2(x + 2, y + 2, 33, 16), MATERIAL[world.wall[i]])


func _prompt() -> String:
	if world.missing_wood() > 0 and world.forest + world.dock + world.cargo + world.depot == 0:
		return "Kein Holz mehr. Starte neu, um den Wald zurückzusetzen."
	if world.wall.size() < world.WALL_SIZE and world.stock.values().max() == 0:
		return "Das Lager ist leer. Der Wall bleibt beschädigt. Mit Neustart füllst du das Lager."
	if not world.sailing:
		return "Schiff gestoppt. Erst nach der Ankunft können die Bauleute das Holz verwenden."
	if world.missing_wood() > 0:
		return "Vier Stämme pro Haus. Stoppe das Schiff und beobachte den Holzvorrat am Kai."
	return "Triff ein Haus oder den Wall. Wer fertig ist, hilft beim Wiederaufbau."


func _draw() -> void:
	draw_rect(Rect2(0, 0, 1056, 624), INK)
	draw_rect(Rect2(0, 76, 1056, 348), Color("166475"))
	_note(23, 49, "Inselwirtschaft", 32)
	_note(326, 46, "Lieferungen  %d" % world.deliveries, 19, MINT)
	_note(526, 46, "Häuser  %d/3" % world.houses.count(world.LOGS_PER_HOUSE), 19)
	_note(709, 46, "Wall  %d/12" % world.wall.size(), 19)
	_note(883, 46, ("Pause  " if paused else "Takt  ") + str(world.tick), 19, GOLD)
	_island(Vector2(184, 255), 151)
	_island(Vector2(824, 255), 203)
	_forest()
	_ship()
	_village()
	_note(22, 112, "HOLZFÄLLERINSEL", 21)
	_note(362, 112, "FRACHT  %d/4" % world.cargo, 21)
	_note(633, 112, "DINO-INSEL", 21)
	_note(22, 404, "Wald  %d    ·    Kai  %d" % [world.forest, world.dock])
	var status := "Rückfahrt" if world.returning else ("Zum Dorf" if world.cargo else "Am Kai")
	_note(362, 404, status if world.sailing else "Gestoppt")
	_note(633, 404, "Holz %d    Erde %d    Stein %d    Eisen %d" % [world.depot, world.stock.Erde, world.stock.Stein, world.stock.Eisen])
	_note(22, 462, "Holzfäller    " + world.logger_job, 18, MINT)
	_note(362, 462, "Zimmerer    " + world.carpenter_job, 18, Color("ffac8f"))
	_note(712, 462, "Maurer    " + world.mason_job, 18, Color("97d3ff"))
	_note(22, 512, _prompt(), 19)
