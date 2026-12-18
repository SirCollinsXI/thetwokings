extends SceneTree
# Run alone with godot --headless --path coast3 --script roam_test.gd
const Model = preload("res://roam.gd")
const STEP := 1.0/60
var errors := 0

func check(passed: bool, label: String) -> void:
	if not passed:
		printerr("FAIL ", label)
		errors += 1

func route(mode: String) -> Model:
	var m := Model.new()
	m.loaded = true
	var hits := 0
	var depth := 0.0
	var lateral := 0.0
	var shock := 0.0
	for i in 3400:
		var rise := false
		match mode:
			"early": rise = m.warning<6 and m.warning>1
			"late": rise = m.warning<6 or m.landing>.25
			"held": rise = true
		m.advance(STEP, 0, 0, 0, rise, mode=="sprint", false, true)
		if m.impact>0: hits += 1
		depth = maxf(depth,m.mud)
		lateral = maxf(lateral,absf(m.offset))
		shock = maxf(shock,m.compression)
		if m.travel>=200: break
	check(m.travel>=200 and m.distance>=200, mode+" finish")
	check(lateral<.5 and depth>.9, mode+" centre line through mud")
	check(m.saves==(5 if mode in ["early","late"] else 0), mode+" releases")
	# The mud slows even a sprint below the passive cushioning threshold.
	check(hits==(4 if mode=="sprint" else 0), mode+" landing pulses")
	check(shock>.1 and shock<=1, mode+" suspension")
	print(mode, ": ",snappedf(m.elapsed,.01)," s, ",m.saves," saves, ",hits," hard contacts")
	return m

func steering() -> void:
	for direction: float in [-1.0,1.0]:
		var m := Model.new()
		for i in 480:
			var steering_input := direction if i>=160 and i<220 else 0.0
			m.advance(STEP, 0, steering_input, 0, false, false, false, true)
		check(m.offset*direction>1.8 and absf(m.offset)<3.2, "retains selected side")
	var tap := Model.new()
	for i in 315:
		tap.advance(STEP, 0, 1 if i>=160 and i<166 else 0, 0, false, false, false, true)
	check(tap.offset>.25 and tap.offset<.5, "brief steering tap selects a visible line")
	var free := Model.new()
	free.reset_at(34)
	for i in 80:
		free.advance(STEP, -1, 1, 0, false, true, false, false)
	check(free.distance==0 and free.speed==0 and free.heading>2.6,"pivot while braking")
	for i in 200:
		free.advance(STEP, 0, 0, 0, false, false, false, false)
	check(free.travel<23 and free.distance>12, "turn and ride back")
	var heading := free.heading
	for i in 60:
		free.advance(STEP,-1,0,0,false,true,false,false)
	check(absf(angle_difference(heading,free.heading))<.001 and free.speed==0,"manual retains heading")
	free.crash()
	check(free.collision and free.impact_kind=="crash","obstacle reaction")
	var old_s := free.travel
	free.advance(STEP, 0, 0, 0, false, false, false, false)
	check(not free.collision and free.impact==0 and free.travel>old_s, "one-step crash and rebound")
	free.loaded=true
	free.reset_at(90)
	check(free.loaded and free.elapsed>0 and free.travel==90 and free.offset==0,"checkpoint")
	free.x+=1.25
	free.advance(STEP, 0, 0, 0, false, false, false, false)
	check(free.traction.x<free.traction.y and free.traction.z<free.traction.w, "independent feet")
	var parked := free.x
	for i in 180:
		free.advance(STEP, -1, 0, 0, false, true, false, false)
	check(absf(free.x-parked)<.01, "no sideways creep on uneven mud with brakes held")
	free.reset_at(67)
	free.x+=8
	free.advance(STEP, 0, 0, 0, false, false, false, false)
	check(free.water>.6 and free.mud==0,"shallow ford")
	free.reset_at(130)
	free.x+=4
	free.advance(STEP, 0, 0, 0, false, false, false, false)
	check(free.collision and free.impact_kind=="edge" and absf(free.offset-3.7)<.001, "bridge rail")

func slippage(weight: float) -> float:
	var m := Model.new()
	m.loaded=true
	var worst := 0.0
	for i in 216:
		var turn := 1.0 if i>=160 else 0.0
		m.advance(STEP, 1, turn, weight*turn, false, true, false, true)
		worst=maxf(m.slip,worst)
	return worst

func jump(brace: bool) -> void:
	var m := Model.new()
	m.loaded=true
	m.reset_at(36)
	m.advance(STEP,0,0,0,false,false,true,true)
	check(m.refused and not m.airborne, "needs a running start")
	var hits := 0
	var launches := 0
	var cleared := false
	var peak := 0.0
	for i in 260:
		var hold := brace and m.airborne and m.vertical>0
		var previous := m.airborne
		m.advance(STEP,0,0,0,hold,false,m.travel>42.45,true)
		if m.airborne and not previous: launches+=1
		if m.travel>=44 and m.travel<44.1: cleared=m.airborne and m.bump==0
		if m.impact>0:
			hits+=1
			check(not m.airborne and m.impact_kind=="jump","impact at landing only")
		peak=maxf(peak,m.jump_height)
	check(cleared and peak>.3 and launches==1, "ballistic clearance, no auto-repeat")
	check(hits==(0 if brace else 1) and m.saves==int(brace), "active jump landing")

func bank_jump() -> void:
	var m := Model.new()
	m.reset_at(65)
	m.x += 6.75
	m.heading = -PI*.5
	m.speed = 7.0
	for i in 50:
		m.advance(STEP, 1, 0, 0, false, true, i==1, false)
		if m.y<Model.Island.surface(m.travel,m.x)-.001:
			check(false,"no penetration when jumping up the bank")
			break

func write_trace(path: String) -> void:
	var trace := FileAccess.open(path,FileAccess.WRITE)
	check(trace!=null,"trace output")
	if trace==null: return
	for i in 4096:
		var s := -8.0+(i%256)*.825
		var side := -6.0+floorf(i/256.0)*.98
		var v := (i%83)*.11
		var extension := (i%11)*.1
		var drop := (i%41)*.12
		var cargo := i%2==1
		var grip := Model.grip_at(s,side)
		var launch := Model.takeoff(v,extension,grip,cargo)
		var impact := Model.severity(v,drop,cargo)
		var row := PackedStringArray()
		for n in [s,side,v,extension,drop,int(cargo),grip,launch,impact]:
			row.append(String.num(n,12))
		trace.store_line(" ".join(row))
	trace.close()

func _init() -> void:
	var idle := route("idle")
	check(idle.elapsed>40 and idle.elapsed<50, "beginner pace")
	check(route("early").elapsed<idle.elapsed, "early release reward")
	check(route("late").elapsed<idle.elapsed, "late release reward")
	route("held")
	check(route("sprint").elapsed<32, "sprint")
	steering()
	check(slippage(.82)<slippage(0)*.85,"leaning into a corner reduces slip")
	jump(false)
	jump(true)
	bank_jump()
	var args := OS.get_cmdline_user_args()
	if args.size()==2 and args[0]=="--trace": write_trace(args[1])
	print("ROAM TEST ", "PASS" if errors==0 else "FAIL")
	quit(0 if errors==0 else 1)
