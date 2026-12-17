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
	print("Inselwacht checks: ",total,", failures: ",failed)
	quit(1 if failed else 0)
