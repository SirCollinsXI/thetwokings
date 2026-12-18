extends RefCounted

# A tick represents one action per worker. No visual or wall-clock dependencies.
const SITES := 12
const YIELD_PER_TREE := 2
const FOREST := SITES * YIELD_PER_TREE
const GROW_TICKS := 20
const LOGS_PER_HOUSE := 4
const CAPACITY := 4
const CROSSING := 4
const WALL_SIZE := 12
const SUPPLY := {"Erde": 8, "Stein": 6, "Eisen": 4}

# Only harvestable timber counts as supply. Each empty plot is either
# waiting in the planting queue or growing one sapling, never both.
var timber: Array[int] = []
var growth: Array[int] = []
var stumps: Array[int] = []
var forest: int:
	get:
		var available := 0
		for amount in timber:
			available += amount
		return available
var planting := true
var trees_grown := 0
var planter_site := -1
var logger_site := -1
var next_site := SITES - 1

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


func _init() -> void:
	timber.resize(SITES)
	timber.fill(YIELD_PER_TREE)
	growth.resize(SITES)
	growth.fill(0)


func young_trees() -> int:
	return SITES - growth.count(0)


func next_growth() -> int:
	var soonest := GROW_TICKS + 1
	for remaining in growth:
		if remaining > 0:
			soonest = mini(soonest, remaining)
	return soonest if soonest <= GROW_TICKS else 0


func _tend_forest() -> void:
	# Saplings grow independently of transport and of the planter's next job.
	planter_site = -1
	for i in SITES:
		if growth[i] <= 0:
			continue
		growth[i] -= 1
		if growth[i] == 0:
			timber[i] = YIELD_PER_TREE
			trees_grown += 1
	if planting and not stumps.is_empty():
		planter_site = stumps.pop_front()
		growth[planter_site] = GROW_TICKS


func _log() -> void:
	# Finish one tree before moving on. Cycle through the plots so younger
	# trees don't continually replace the oldest ones in the cutting order.
	for i in SITES:
		if timber[next_site] > 0:
			logger_site = next_site
			timber[logger_site] -= 1
			dock += 1
			if timber[logger_site] == 0:
				stumps.append(logger_site)
				next_site = posmod(next_site - 1, SITES)
			return
		next_site = posmod(next_site - 1, SITES)


func missing_wood() -> int:
	var missing := 0
	for used in houses:
		missing += LOGS_PER_HOUSE - used
	return missing


func step() -> void:
	tick += 1
	_tend_forest()
	logger_site = -1
	var need := missing_wood() - dock - cargo - depot
	if need > 0 and forest > 0:
		_log()
		logger_job = "Fällt Holz"
	else:
		logger_job = "Wartet auf Holz" if need > 0 else "Vorrat reicht"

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
