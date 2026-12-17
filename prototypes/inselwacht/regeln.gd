extends RefCounted

# Island material densities, friction, restitution and impact model adapted
# from the 3D project. Each column is a grounded contact chain in side view.
const MATERIAL := ["Erde", "Stein", "Eisen"]
const PRICE := [1, 2, 4]
const PROPS := [Vector3(1500, .84, .01), Vector3(2650, .72, .06), Vector3(7870, .50, .08)]
const ACTOR_KG := {"Mensch":85.0, "Stego":880.0, "Trike":1450.0, "Rex":1650.0}
const SPEED := {"Mensch":2.4, "Stego":2.3, "Trike":2.65, "Rex":3.95}
const HIGH := 5
const WIDTH := 5
const LEVELS := [
	["Der Wanderer",4,["Mensch"],"Er klettert zwei hoch. Bau drei übereinander."],
	["Stachelrücken",6,["Stego"],"Stego! Bau zwei hoch und stütze seitlich ab."],
	["Drei Hörner",10,["Trike"],"Stein ist schwerer. Setz ihn auf Stoßhöhe."],
	["König der Insel",16,["Rex"],"Der Rex rennt. Verstärke den Kern mit Eisen."],
	["Das Kanonenfloß",20,["Leicht"],"Fang die Kugel vor dem Ei ab."],
	["Schwere Ladung",24,["Schwer"],"Flacher Schuss. Schütze den Sockel."],
	["Vier Breitseiten",28,["Leicht","Leicht","Schwer","Schwer"],"Zweimal hoch, zweimal flach. Schäden bleiben."],
	["Gegenfeuer",32,["Schwer","Schwer","Leicht","Leicht"],"Zwei flach, zwei im Bogen. Bau vier hoch!"],
	["Der Ausbruch",36,["Stego","Trike"],"Halte beide im Gehege. Links und rechts bauen!"],
	["Nest in Gefahr",40,["Trike","Rex"],"Das Ei in der Mitte braucht zwei Schutzwände."],
	["Landgang",44,["Schwer","Leicht","Trike","Rex"],"Erst die Kanonen, dann kommen die Dinos."],
	["Vulkannacht",48,["Rex","Leicht","Schwer","Schwer","Leicht","Rex"],"Der fünfte Angriff fliegt über vier Reihen."]
]
const BUILD := 0
const RUN := 1
const WON := 2
const LOST := 3
var level := 0
var unlocked := 0
var best := {}
var blueprint := [[],[],[],[],[]]
var field := []
var wear := [[],[],[],[],[]]
var history := []
var phase := BUILD
var wave := 0
var material := 0
var message := ""
var events := []
var actor := ""
var x := 0.0
var y := 0.0
var direction := 1
var next_col := 0
var power := 0.0
var origin := 0.0
var target := 0.0
var shot_age := 0.0
var shot_duration := 0.0
var pause := 0.0
var shot_delay := 0.0
var contact := 0.0
var added := 0
var last_hit := -1
var launch := 0.0
var previous_height := 0.0
var broken := 0

func catalog() -> Array:
	return LEVELS

func budget() -> int:
	return catalog()[unlocked][1]

func access() -> int:
	return 2 if unlocked >= 3 else (1 if unlocked >= 2 else 0)

func cost() -> int:
	var total := 0
	for col in blueprint:
		for mat in col:
			total += PRICE[mat]
	return total

func select(n: int) -> void:
	if n < 0 or n > unlocked or n >= catalog().size(): return
	level = n
	blueprint = [[],[],[],[],[]]
	history.clear()
	material = 0
	rebuild()

func rebuild() -> void:
	wave = 0
	phase = BUILD
	broken = 0
	added = 0
	events.clear()
	field = blueprint.duplicate(true)
	for c in WIDTH:
		wear[c] = []
		wear[c].resize(field[c].size())
		wear[c].fill(0.0)
	_start_wave()
	message = catalog()[level][3]

func centered() -> bool:
	return level in [8,9]

func build(col: int, remove := false) -> bool:
	if phase != BUILD or col < 0 or col >= WIDTH: return false
	if centered() and col == 2:
		message = "Die Mitte bleibt frei."
		return false
	if remove:
		if blueprint[col].is_empty(): return false
	else:
		if material < 0 or material > access(): return false
		if blueprint[col].size() >= HIGH:
			message = "Höher geht’s nicht. Stütze die Seite."
			return false
		if cost() + PRICE[material] > budget():
			message = "Zu teuer. Nutze Abbau für eine Erstattung."
			return false
	history.append(blueprint.duplicate(true))
	if history.size() > 80: history.pop_front()
	if remove: blueprint[col].pop_back()
	else: blueprint[col].append(material)
	rebuild()
	return true

func undo() -> void:
	if phase != BUILD or history.is_empty(): return
	blueprint = history.pop_back()
	rebuild()

func clear() -> void:
	if phase != BUILD or cost() == 0: return
	history.append(blueprint.duplicate(true))
	blueprint = [[],[],[],[],[]]
	rebuild()

func begin() -> void:
	if phase == RUN: return
	rebuild()
	phase = RUN
	launch = .20

func sequence() -> Array:
	return catalog()[level][2]

func flight(i: int) -> float:
	if sequence()[i] == "Schwer": return .83
	# Late high shots punish reuse of a uniformly low wall.
	if level == 11 and i == 4: return 1.87
	if level == 7: return 1.65
	return 1.36

func _start_wave() -> void:
	var kind: String = sequence()[wave]
	actor = "Floß" if kind in ["Leicht","Schwer"] else kind
	direction = -1 if (level == 8 and wave == 0) or (level == 9 and wave == 1) else 1
	next_col = (1 if direction < 0 else 3) if level == 8 else (4 if direction < 0 else 0)
	origin = 2.5 if level == 8 else (6.6 if direction < 0 else -1.6)
	target = 2.5 if level == 9 else (-1.6 if direction < 0 else 6.6)
	y = 0
	x = origin
	last_hit = -1
	pause = 0
	contact = 0
	launch = .20
	previous_height = 0
	shot_age = 0
	shot_delay = .52
	if actor == "Floß":
		shot_duration = flight(wave)
		power = (410.0 if kind == "Schwer" else 145.0) * (target - origin) / shot_duration
	else:
		power = ACTOR_KG[actor] * SPEED[actor]
	message = "Angriff %d/%d   ·   %s" % [wave+1, sequence().size(),kind]

func shot_point(age: float, duration := shot_duration) -> Vector2:
	# Solve v_y for the target. Gravity and recoil timing from the island raft.
	var u := clampf(age / duration, 0, 1)
	return Vector2(lerpf(origin,target,u),lerpf(1.45,1.05,u) + 5.5 * duration * duration * u * (1.0-u))

func threshold(c: int, row: int) -> float:
	var p: Vector3 = PROPS[field[c][row]]
	var support := 1.0
	for neighbor in [c-1,c+1]:
		if neighbor >= 0 and neighbor < WIDTH and field[neighbor].size() > row:
			support += 1.75
	var slender := float(field[c].size())
	return (1.0-wear[c][row]) * p.x * (.68 + .59 * p.y) * support / maxf(1,slender*slender / support)

func _hit(c: int, row: int) -> bool:
	var mat: int = field[c][row]
	var limit := threshold(c,row)
	var holds := power < limit
	var prop: Vector3 = PROPS[mat]
	var kg: float = ACTOR_KG.get(actor,410.0 if sequence()[wave]=="Schwer" else 145.0)
	var transfer := power * prop.x / (kg + prop.x)
	events.append([c,row,mat,holds,direction,transfer/prop.x,field[c].size()-1-row])
	if actor != "Floß": contact = .23
	if holds:
		wear[c][row] = minf(.95,wear[c][row] + .62 * power / limit)
		message = "%s hält!   %d < %d Ns" % [MATERIAL[mat], roundi(power),ceili(limit)]
		pause = .58
		return true
	field[c].remove_at(row)
	wear[c].remove_at(row)
	broken += 1
	message = "%s bricht.   %d ≥ %d Ns" % [MATERIAL[mat],roundi(power),roundi(limit)]
	power = maxf(0,power - maxf(limit, transfer * (1.0-prop.z)))
	return false

func _finish(success: bool) -> void:
	if not success:
		phase = LOST
		if actor == "Mensch": message = "Er klettert bis zu zwei Stufen. Lass keine Treppe!"
		elif actor == "Floß": message = "Treffer! Schließe die Lücke auf der Flugbahn."
		elif level == 8: message = "Entwischt! Stütze die Wand auf der Ausbruchseite."
		else: message = "%s kommt durch. Zwei Reihen stützen sich." % actor
		return
	if wave+1 < sequence().size():
		wave += 1
		_start_wave()
		return
	phase = WON
	best[str(level)] = mini(best.get(str(level),budget()+1),cost())
	if level == unlocked and unlocked < catalog().size()-1:
		var old := budget()
		unlocked += 1
		added = budget()-old
	message = "Gehalten!   %d Taler verbaut." % cost()
	if added:
		message = "+%d Taler für alle Level" % added
		if unlocked == 2: message += "   ·   Stein frei!"
		if unlocked == 3: message += "   ·   Eisen frei!"

func step(dt: float) -> void:
	if phase != RUN: return
	contact = maxf(0,contact-dt)
	if launch > 0:
		launch -= dt
		return
	if pause > 0:
		pause -= dt
		if pause <= 0: _finish(true)
		return
	if actor == "Floß":
		if shot_delay > 0:
			shot_delay -= dt
			if shot_delay <= 0: contact = .23
			return
		shot_age += dt
		var point := shot_point(shot_age)
		var c := floori(point.x)
		var row := floori(point.y)
		if c >= 0 and c < WIDTH and c != last_hit and row >= 0 and row < field[c].size():
			last_hit = c
			if _hit(c,row): return
		if shot_age >= shot_duration: _finish(false)
		return
	var edge := float(next_col) + (1.0 if direction < 0 else 0.0)
	var moving: float = SPEED[actor]
	if actor != "Mensch":
		moving = maxf(.9, power / ACTOR_KG[actor])
	x += direction * dt * moving
	if next_col >= 0 and next_col < WIDTH and (x-edge)*direction >= 0:
		var h: int = field[next_col].size()
		if actor == "Mensch":
			if h > int(previous_height)+2:
				x = edge
				contact = .23
				pause = .54
				message = "Zu hoch für den Wanderer!"
				return
			previous_height = h
		elif h >= 2:
			if _hit(next_col,1):
				x = edge
				return
			# A wall levers at shoulder height. Unsupported upper blocks settle.
			while field[next_col].size() > 1:
				if _hit(next_col,1):
					x = edge
					return
		next_col += direction
		if actor != "Mensch": previous_height = minf(1,h)
	if next_col < 0 or next_col >= WIDTH or (centered() and level == 9 and next_col == 2):
		if (x - (edge if next_col < 0 or next_col >= WIDTH else target))*direction >= 0: previous_height = 0
	y = move_toward(y,previous_height,dt*9.5)
	if (x-target)*direction >= 0: _finish(false)
