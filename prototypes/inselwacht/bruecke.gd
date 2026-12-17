extends "res://regeln.gd"

# A second, independent progression. The tests use the same material properties,
# prices, projectile trajectories and damage events as the defensive campaign.
const STAGES := [
	["Die Treppe",8,["Wanderer"],"Keine Lücke. Er schafft zwei Stufen pro Schritt."],
	["Nach dem Schuss",10,["Schwer","Wanderer"],"Erst schießt das Floß. Bleibt die Treppe begehbar?"],
	["Inselpost",12,["Postauto"],"Das Auto braucht eine ebene Straße von A nach B."],
	["Doppelt hält?",15,["Schwer","Schwer","Postauto"],"Zwei Treffer. Schütze die Fahrbahn mit Eisen."]
]
const WALK_SPEED := 2.3
const CAR_SPEED := 3.2
var failed_at := -1
var departure := -1.32

func catalog() -> Array:
	return STAGES

func access() -> int:
	return [0,1,1,2][unlocked]

func car() -> bool:
	return level >= 2

func bank(start: bool) -> int:
	if car(): return 2
	return 0 if start else 4

func select(n: int) -> void:
	# Continue with the exact winning plan. The new hazard is the only change.
	var carry := phase == WON and n == level + 1 and n in [1,3]
	var previous := blueprint
	super.select(n)
	if carry:
		blueprint = previous.duplicate(true)
		rebuild()

func flight(_i: int) -> float:
	# Low fire intersects the upper surface just inside the first column.
	return .76 if car() else .83

func _start_wave() -> void:
	failed_at = -1
	if sequence()[wave] == "Schwer":
		super._start_wave()
		message = "Schuss %d von %d   ·   danach %s" % [wave+1,sequence().size()-1,sequence().back()]
		return
	actor = "Auto" if car() else "Mensch"
	direction = 1
	contact = 0
	pause = 0
	launch = .38
	shot_delay = 0
	shot_age = 0
	next_col = 0
	x = departure
	y = bank(true)
	previous_height = y
	target = 6.32
	message = "Die Post fährt los!" if car() else "Der Wanderer läuft los!"

func begin() -> void:
	super.begin()
	_start_wave()

func _finish(success: bool) -> void:
	# There is no egg here. A shot that misses the road also ends its wave.
	if actor == "Floß":
		super._finish(true)
	elif success:
		super._finish(true)
		message = "Ziel B erreicht!   ·   %d Taler verbaut" % cost()
		if added > 0: message += "   ·   +%d" % added
	else:
		phase = LOST
		contact = .23

func _obstacle(h: int) -> String:
	if h == 0: return "Wasser in Spalte %d. Schließe die Lücke." % (next_col+1)
	if car() and h != previous_height:
		return "Stufe in Spalte %d! Die Straße muss eben sein." % (next_col+1)
	var diff := h - int(previous_height)
	if absi(diff) > 2:
		if next_col == WIDTH: return "Bis B fehlen %d Stufen. Erhöhe Spalte 5." % diff
		if diff > 0: return "Spalte %d ist zu hoch. Er kann zwei hoch." % (next_col+1)
		return "Zu steil bergab. Erhöhe Spalte %d." % (next_col+1)
	return ""

func step(dt: float) -> void:
	if phase != RUN: return
	if actor == "Floß":
		super.step(dt)
		return
	if launch > 0:
		launch -= dt
		return
	var edge := float(next_col)
	var h: int = field[next_col].size() if next_col < WIDTH else bank(false)
	var barrier := _obstacle(h)
	if not barrier.is_empty():
		var halt := edge - (1.14 if car() else .40)
		x = minf(halt, x + dt * (CAR_SPEED if car() else WALK_SPEED))
		if x >= halt:
			failed_at = next_col
			message = barrier
			_finish(false)
		return
	x += dt * (CAR_SPEED if car() else WALK_SPEED)
	# Keep the hiker's toes off the wall while he climbs. The car stays level.
	var progress := clampf(x - edge + .5,0,1)
	var climbing := h > previous_height
	var blend := smoothstep(.0 if climbing else .42,.58 if climbing else 1.0,progress)
	y = lerpf(previous_height,h,blend)
	if h != previous_height: y += sin(progress*PI) * .19
	var at_edge := edge - 1.1 if car() else edge + .5
	if x >= at_edge and next_col < WIDTH:
		next_col += 1
		previous_height = h
		y = h
	if x >= target:
		x = target
		_finish(true)
