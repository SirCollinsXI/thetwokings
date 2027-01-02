extends SceneTree

# godot --headless --path . --script test.gd
# Model checks only. Camera, multitouch, WebGL, sound and falling debris
# are separate integration tests.
const Plan = preload("res://plan.gd")
const EARTH := 0
const STONE := 1
const IRON := 2
const REMOVE := 3
var checks := 0
var failures := 0

func check(ok:bool, label:String) -> void:
	checks += 1
	if not ok:
		printerr("FAIL: ", label)
		failures += 1

func place(p, x:int, z:int, parts:Array) -> void:
	for m in parts:
		check(p.edit(Vector2i(x,z),m) == "", "legal build at (%s,%s), material %s" % [x,z,m])

func wall(p, x:int, parts:Array) -> void:
	for z in Plan.LANES:
		place(p,x,z,parts)

func reject(p, at:Vector2i, m:int) -> void:
	var before:Dictionary = p.cells.duplicate(true)
	var depth:int = p.history.size()
	check(p.edit(at,m) != "", "invalid placement rejected at %s, material %s" % [at,m])
	check(p.cells == before and p.history.size() == depth, "failed edit is inert")

func test_build() -> void:
	var p = Plan.new()
	check(Plan.PRICE == [1,3,5] and Plan.COINS == 30, "mission prices and budget")
	check(Plan.MAX_H == 4 and Plan.LANES == [0,-1,1], "height and attack lanes")
	p.clear()
	p.undo()
	check(p.history.is_empty() and p.cost() == 0, "empty clear and undo")
	for side in [Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT,Vector2i.RIGHT]:
		reject(p,side*3,EARTH)
	for code in [-1,REMOVE,4]:
		reject(p,Vector2i.ZERO,code)
	place(p,2,-2,[EARTH,STONE,IRON,EARTH])
	check(p.cost() == 10, "mixed stack")
	reject(p,Vector2i(2,-2),STONE)
	place(p,2,-2,[REMOVE,REMOVE])
	check(p.column(2,-2) == [EARTH,STONE] and p.cost() == 4, "LIFO refund")
	p.undo()
	check(p.column(2,-2) == [EARTH,STONE,IRON] and p.cost() == 9, "undo removal")
	place(p,-2,2,[STONE])
	p.clear()
	check(p.cells.is_empty() and p.cost() == 0, "clear all")
	p.undo()
	check(p.cost() == 12 and p.column(-2,2) == [STONE], "undo clear")
	p.undo()
	check(p.cost() == 9 and p.column(-2,2).is_empty(), "undo across clear")
	place(p,2,-2,[REMOVE,REMOVE,REMOVE])
	check(p.cells.is_empty(), "last block removed")
	for x in range(-2,3):
		for z in range(-2,3):
			place(p,x,z,[EARTH])
	check(p.cost() == 25 and p.cells.size() == 25, "all cells accessible")
	check(p.forecast().hits.is_empty(), "single layer stepped over")
	place(p,0,0,[IRON])
	check(p.cost() == Plan.COINS, "exact budget allowed")
	reject(p,Vector2i.ZERO,EARTH)
	p.undo()
	check(p.cost() == 25, "rejected edit does not displace last undo")

func test_defenses() -> void:
	var p = Plan.new()
	var result:Dictionary = p.forecast()
	check(not result.win and result.lane == 0 and result.hits.is_empty() and result.remaining == Plan.ENERGY, "undefended")
	place(p,0,0,[IRON,IRON])
	check(p.strength(0) >= Plan.ENERGY and not p.forecast().win and p.lane() != 0, "Rex avoids isolated iron tower")
	place(p,0,-1,[IRON,IRON])
	check(p.lane() == 1 and p.forecast().hits.is_empty(), "open right flank")
	place(p,0,1,[IRON,IRON])
	result = p.forecast()
	check(p.cost() == 30 and result.win and result.remaining == 0.0, "iron wall")
	check(result.hits.size() == 1 and result.hits[0].held, "stopped at iron")
	place(p,0,-1,[REMOVE])
	check(p.lane() == -1 and not p.forecast().win, "open left flank")
	p.undo()
	check(p.forecast().win, "repair by undo")

	p = Plan.new()
	wall(p,0,[STONE,STONE])
	check(not p.forecast().win, "unbraced stone fails")
	check(p.strength(0) > p.strength(1), "side ties")
	wall(p,-1,[STONE])
	check(not p.forecast().win, "front step is not a buttress")
	for z in Plan.LANES:
		p.undo()
	wall(p,1,[STONE])
	result = p.forecast()
	check(p.cost() == 27 and result.win, "stone wall and three rear braces")
	for z in Plan.LANES:
		check(p.strength(z) >= Plan.ENERGY, "stone holds lane %s" % z)
	var before:Dictionary = p.cells.duplicate(true)
	var depth:int = p.history.size()
	check(p.forecast() == result and p.cells == before and p.history.size() == depth, "forecast is reproducible and leaves blueprint intact")
	place(p,1,1,[REMOVE])
	check(not p.forecast().win and p.lane() == 1, "missing outer brace")

	p = Plan.new()
	place(p,0,0,[EARTH,IRON])
	var light_base:float = p.resistance(0,0)
	place(p,0,0,[IRON,IRON])
	check(p.resistance(0,0) < light_base, "heavy top levers apart weak base")
	check(not p.forecast().win, "tall isolated column fails")

	p = Plan.new()
	wall(p,-2,[EARTH,EARTH])
	wall(p,-1,[EARTH,EARTH])
	wall(p,0,[STONE,STONE])
	result = p.forecast()
	check(p.cost() == 30 and result.win, "two sacrificial earth rows protect stone")
	check(result.hits.size() == 3, "three collisions")
	var left:float = Plan.ENERGY
	for i in result.hits.size():
		var hit:Dictionary = result.hits[i]
		check(hit.x == i-2 and is_equal_approx(hit.force,left), "front to back energy transfer")
		check(hit.held == (i == 2), "only stone holds")
		left -= hit.work
	check(left <= 0.0 and result.remaining == 0.0, "absorbed energy")
	p.undo()
	check(not p.forecast().win, "hole in final wall")

func test_earth_bound() -> void:
	# resistance() only reads self, left, right and rear. Maximise over all
	# four heights, ignoring budget and letting every column have ideal
	# neighbors simultaneously, even where the grid ends. This overestimates
	# every legal earth defense, independent of which lane Rex chooses.
	var p = Plan.new()
	var stacks := []
	for h in range(Plan.MAX_H+1):
		var stack := []
		stack.resize(h)
		stack.fill(EARTH)
		stacks.append(stack)
	var strongest := 0.0
	var cases := 0
	for own in stacks:
		for left in stacks:
			for right in stacks:
				for rear in stacks:
					p.cells = {Vector2i.ZERO:own, Vector2i.UP:left, Vector2i.DOWN:right, Vector2i.RIGHT:rear}
					strongest = maxf(strongest,p.resistance(0,0))
					cases += 1
	var upper := 5.0 * strongest
	print("Earth: %d neighborhoods, even 5 optimal columns absorb at most %.4f of %.2f" % [cases,upper,Plan.ENERGY])
	check(strongest > 0.0 and upper < Plan.ENERGY, "pure earth cannot stop Rex")

func _init() -> void:
	test_build()
	test_defenses()
	test_earth_bound()
	print("Inselwacht 3D: %d checks, %d failures" % [checks,failures])
	quit(1 if failures else 0)
