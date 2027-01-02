extends SceneTree

const Game = preload("res://regeln.gd")
var total := 0
var failed := 0

func check(truth: bool, label: String) -> void:
	total += 1
	if not truth:
		failed += 1
		printerr("FAIL ",label)

func simulate(g, n: int, columns: Array, win: bool, label: String) -> void:
	g.select(n)
	for c in columns.size():
		for code in columns[c]:
			g.material = "esi".find(code)
			check(g.build(c), "affordable and legal: " + label)
	g.begin()
	for tick in 60*50:
		g.step(1.0/60)
		if g.phase != Game.RUN: break
	check(g.phase == (Game.WON if win else Game.LOST), label + " " + str(g.field) + " " + g.message)
	g.rebuild()
	check(g.phase == Game.BUILD and g.field == g.blueprint and g.events.is_empty(),"clean retry with plan")

func bridge_tests() -> void:
	var road := preload("res://bruecke.gd").new()
	var stairs := ["e","e","e","e","ee"]
	var drive := ["ee","ee","ee","ee","ee"]
	for i in road.catalog().size():
		check(road.unlocked==i,"bridge unlock %d" % i)
		simulate(road,i,[],false,"empty road")
		match i:
			0:
				simulate(road,0,["e","e","","e","ee"],false,"missing middle")
				simulate(road,0,["e","e","e","e","e"],false,"last jump too high")
				simulate(road,0,stairs,true,"step onto B")
				simulate(road,0,["e","e","e","e","eee"],true,"two steps")
			1:
				simulate(road,1,stairs,false,"same route fails after shell")
				simulate(road,1,["e","e","e","e","eee"],true,"redundant top block")
			2:
				simulate(road,2,stairs,false,"car can't climb")
				simulate(road,2,["ee","ee","eee","ee","ee"],false,"bump in road")
				simulate(road,2,drive,true,"flat road")
			3:
				simulate(road,3,drive,false,"first column collapses")
				simulate(road,3,["es","ee","ee","ee","ee"],false,"stone wears out")
				simulate(road,3,["ei","ee","ee","ee","ee"],true,"armor on road")
	road.select(0)
	for col in 5: road.build(col)
	road.build(4)
	road.begin()
	for tick in 400: road.step(1.0/60)
	check(road.phase==Game.WON and road.cost()==6,"returned with old budget")
	road.select(1)
	check(road.phase==Game.BUILD and road.cost()==6,"carry stairs")
	road.begin()
	for tick in 400: road.step(1.0/60)
	check(road.phase==Game.LOST and road.failed_at==5 and road.broken==1,"identify last jump")
	road.rebuild()
	check(road.field[4].size()==2 and road.broken==0,"restore blueprint")
	road.build(4)
	road.begin()
	for tick in 400: road.step(1.0/60)
	check(road.phase==Game.WON and road.broken==1,"repaired route works")
	check(road.unlocked==3 and road.best["0"]==6,"independent records")

func _init() -> void:
	var g := Game.new()
	g.material = 2
	check(not g.build(1), "iron locked")
	g.material = 0
	for i in 4: check(g.build(0), "place")
	check(not g.build(0), "cannot overspend")
	g.undo()
	check(g.cost() == 3, "undo")
	g.clear()
	g.undo()
	check(g.cost() == 3, "restore after clear")
	check(g.build(0,true) and g.cost() == 2, "refund")
	g.select(5)
	check(g.level == 0,"no level skip")
	simulate(g,0,["e"],false,"one step")
	simulate(g,0,["ee"],false,"two steps")
	simulate(g,0,["e","eee"],false,"staircase")
	var solutions := [
		["","","eee"], ["ee","ee"], ["ss","ss"], ["si","si"],
		["sss","sss"], ["","","","si","si"], ["sii","sii","si"], ["ei","ei","","eees","eees"],
		["ee","ee","","ss","ss"], ["ss","ss","","si","si"],
		["si","si","","ssi","ssi"], ["ei","ei","","eessi","eessi"]
	]
	for i in Game.LEVELS.size():
		check(g.unlocked == i,"campaign advancement")
		simulate(g,i,[],false,"empty fails "+str(i+1))
		if i >= 1 and i <= 3: simulate(g,i,["ee"],false,"thin earth falls")
		if i == 2: simulate(g,i,["ee","ee"],false,"trike pushes through")
		if i == 3: simulate(g,i,["ss","ss"],false,"rex breaks rock")
		if i in [7,11]:
			simulate(g,i,["ei","ei","","eee","eee"],false,"arc clears standard layout")
		if i in [8,9]:
			check(not g.build(2), "occupied middle")
			simulate(g,i,["si","si"],false,"opposite side open")
		simulate(g,i,solutions[i],true,"solution "+str(i+1))
		check(g.unlocked == mini(i+1,Game.LEVELS.size()-1), "progress "+str(i+1))
	var credits: int = g.budget()
	simulate(g,0,["iiiii"],true,"return with iron")
	check(g.budget() == credits and g.best["0"] == 3, "no replay farming, keep best")
	bridge_tests()
	print("Inselwacht checks: ",total,", failures: ",failed)
	quit(1 if failed else 0)
