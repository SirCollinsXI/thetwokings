extends SceneTree
const P = preload("res://plan.gd")
const B = preload("res://blueprint.gd")
var checks := 0
var errors := 0

func check(ok: bool,label: String):
	checks += 1
	if not ok:
		errors += 1
		printerr("BLUEPRINT FAIL ",label)

func roundtrip(p):
	var value := B.encode(p)
	var dst = P.new()
	check(B.restore(dst,value),"restore")
	check(value.length() <= 52 and B.encode(dst) == value,"canonical")
	check(p.blocks == dst.blocks and p.lost == dst.lost and p.beams.size() == dst.beams.size(),"data")
	check(p.cost() == dst.cost() and p.route(false) == dst.route(false) and p.route(true) == dst.route(true),"gameplay")
	check(p.obstruction(3.55,-3.55) == dst.obstruction(3.55,-3.55),"clearance")

func invalid(token: String):
	var dst = P.new()
	dst.edit(P.RIGHT,1,false)
	var before = dst.snapshot()
	check(not B.restore(dst,token) and dst.snapshot() == before,"invalid " + token.left(14))

func forged(words: Array,header := "AA"):
	var body := header
	for n in words: body += B._pair(n)
	invalid(body+B._check(body))

func _init():
	var p = P.new()
	roundtrip(p)
	p.edit(P.RIGHT,0,false)
	roundtrip(p)
	# A fresh round can add another shot to a previously shared, damaged board.
	for i in 10:
		p.edit(P.LEFT,1,false)
		p.shoot()
		roundtrip(p)
	for x in [P.LEFT,P.RIGHT,Vector2i(-2,-2),Vector2i(1,2)]:
		for mat in 4:
			p = P.new()
			p.blocks.clear()
			for i in 5: p.edit(x,mat,false)
			p.tip(x,false)
			roundtrip(p)
			p.shoot()
			roundtrip(p)
	p = P.new()
	p.blocks.clear()
	roundtrip(p)
	for i in 24: p.edit(Vector2i(i%5-2,-2),0,false)
	roundtrip(p)
	check(B.encode(p).length() == B.MAX_LENGTH,"full")
	for i in B.MAX_LENGTH:
		var s := B.encode(p)
		s[i] = "A" if s[i] != "A" else "B"
		invalid(s)
	for s in ["","A","AAAA","%0a","🔥🔥🔥🔥","A".repeat(8192)]: invalid(s)
	forged([0,0]) # Duplicate
	forged([1000]) # Above board
	forged([8,0]) # Noncanonical order
	forged([80]) # Fixed stone tower
	forged([400]) # Floating
	forged([3]) # Missing joint end
	forged([1,10]) # Earth joint
	forged([3,11,19,26]) # Overlong joint
	forged([0,8,200,208,400,408,603,610]) # Unreachable
	forged([0,200,400,600,800,1000])
	forged([4,12,20,28,36,44,52]) # Over budget
	forged([],"AZ") # Lost cost over budget
	forged([],"BA") # Future version
	forged([],"A!")
	var rng := RandomNumberGenerator.new()
	rng.seed = 987291
	for i in 64:
		p = P.new()
		for j in 35:
			var c := Vector2i(rng.randi_range(-2,2),rng.randi_range(-2,2))
			if j == 19: p.shoot()
			elif j%5 == 0: p.tip(c,false)
			else: p.edit(c,rng.randi_range(0,4),false)
			roundtrip(p)
	print("WEHRGANG BLUEPRINT ",checks," checks, ",errors," errors")
	quit(1 if errors else 0)
