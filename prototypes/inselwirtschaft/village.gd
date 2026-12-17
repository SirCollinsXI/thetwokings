extends RefCounted

# A tick represents one action per worker. No visual or wall-clock dependencies.
const FOREST := 24
const LOGS_PER_HOUSE := 4
const CAPACITY := 4
const CROSSING := 4
const WALL_SIZE := 12
const SUPPLY := {"Erde": 8, "Stein": 6, "Eisen": 4}

var forest := FOREST
var dock := 0
var cargo := 0
var depot := 0
var wood_lost := 0
var houses: Array[int] = [0, 0, 0]
var wall: Array[String] = []
var stock := SUPPLY.duplicate()
var rubble: Array[String] = []

# The boat starts at the logging island. A full outbound trip and the empty
# return both take CROSSING ticks. A stopped ship keeps its load.
var position := 0
var returning := false
var sailing := true
var deliveries := 0
var tick := 0
var logger_job := "Bereit"
var carpenter_house := -1
var mason_house := -1
var carpenter_job := "Bereit"
var mason_job := "Bereit"


func missing_wood() -> int:
	var missing := 0
	for used in houses:
		missing += LOGS_PER_HOUSE - used
	return missing


func step() -> void:
	tick += 1
	var need := missing_wood() - dock - cargo - depot
	if need > 0 and forest > 0:
		forest -= 1
		dock += 1
		logger_job = "Fällt Holz"
	else:
		logger_job = "Wald leer" if forest == 0 else "Vorrat reicht"

	if sailing:
		_move_ship()
	# Each worker commits at most one unit. The second sees the new stock.
	carpenter_house = -1
	mason_house = -1
	carpenter_job = _build_house() if missing_wood() > 0 else _build_wall(true)
	mason_job = _build_wall() if wall.size() < WALL_SIZE else _build_house(true)


func _move_ship() -> void:
	if returning:
		position -= 1
		returning = position > 0
		return
	if position == 0:
		# Don't strand a partial load at the end of the forest or order.
		if dock == 0 or (dock < CAPACITY and forest > 0 and dock + depot < missing_wood()):
			return
		cargo = mini(dock, CAPACITY)
		dock -= cargo
	position += 1
	if position == CROSSING:
		depot += cargo
		cargo = 0
		deliveries += 1
		returning = true


func _build_house(helping := false) -> String:
	for i in houses.size():
		if houses[i] == LOGS_PER_HOUSE:
			continue
		if depot == 0:
			return "Wartet auf Holz"
		if helping:
			mason_house = i
		else:
			carpenter_house = i
		depot -= 1
		houses[i] += 1
		return ("Hilft an Haus %d" if helping else "Baut Haus %d") % (i + 1)
	return "Fertig"


func _build_wall(helping := false) -> String:
	if wall.size() == WALL_SIZE:
		return "Fertig"
	for material in SUPPLY:
		if stock[material] > 0:
			stock[material] -= 1
			wall.append(material)
			return ("Hilft am Wall" if helping else "Baut am Wall")
	return "Lager leer"


func hit_house() -> void:
	var target := houses.find(LOGS_PER_HOUSE)
	if target != -1:
		wood_lost += houses[target]
		houses[target] = 0


func hit_wall() -> void:
	for i in mini(3, wall.size()):
		rubble.append(wall.pop_back())
