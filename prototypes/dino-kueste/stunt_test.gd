extends SceneTree
# Run with godot --headless --path . --script stunt_test.gd
const Trike := preload("res://trike.gd")
const Stunt := preload("res://stunt.gd")
var dino := Trike.new()
var stunt := Stunt.new()
var errors := 0

func _initialize() -> void:
	call_deferred("_test")

func check(success: bool, label: String) -> void:
	if not success:
		printerr("FAIL ",label)
		errors += 1

func terrain(s: float, x: float) -> float:
	return 1.4+.023*x+.01*s

func run_case(hz: int, side: float, mode: String) -> void:
	var dt := 1.0/hz
	var label := "%s, %d Hz, %+.0f " % [mode,hz,side]
	var cargo := mode!="steer"
	var expect_save := mode not in ["miss","late","wrong"]
	dino.position = Vector3(2,terrain(11,2),-11)
	dino.rotation.y = side*.25
	dino.cargo = cargo
	dino.egg_health = 60.0 if side>0.0 else 100.0
	dino.fallen = false
	dino.pose(dt,5,0,0,0,0,0,Vector4.ZERO)
	stunt.start(dino,side,.9 if mode=="assist" else .25,cargo)
	check(stunt.phase=="grip" and stunt.visible,label+"slip")
	check(stunt._shell.visible==cargo and stunt._nest.visible==cargo,label+"basket")
	if cargo:
		check(stunt._shell.get_child(0).visible==(side>0),label+"cracks")
	dino.fallen = true
	dino.pose(dt,5,0,0,0,0,0,Vector4.ZERO)
	var phases := PackedStringArray(["grip"])
	var answer := ""
	var lowest := INF
	var longest := 0.0
	var glove_catch := false
	var finite := true
	for i in 4*hz:
		var t := i*dt
		var weight := 0.0
		if mode=="grip" and t>.38: weight = -side
		if mode=="steer" and t>1.12: weight = -side
		if mode=="wrong": weight = side
		var catch_egg := (mode=="air" and t>1.12) or (mode=="late" and t>1.91)
		dino.position.z -= dt*.3
		dino.position.y = terrain(-dino.position.z,dino.position.x)
		answer = stunt.step(dt,dino,weight,catch_egg)
		if answer!="": break
		if stunt.phase!=phases[-1]: phases.append(stunt.phase)
		finite = finite and stunt._pilot.transform.is_finite() and stunt._egg.is_finite()
		if stunt.phase=="air" or stunt.phase=="ground":
			for j in 4:
				longest = maxf(longest,stunt._root(j).distance_to(stunt._p[2+j*2]))
		if stunt.phase=="ground":
			for p in stunt._p:
				lowest = minf(lowest,p.y-stunt._floor_height(p))
		if stunt.phase=="return" and mode=="air":
			var glove := stunt._p[3+2*stunt._anchor()]
			if glove.distance_to(stunt._egg)<.36: glove_catch = true
	check(finite and longest<.55,label+"finite connected limbs")
	check(answer==("saved" if expect_save else "thrown"),label+"outcome "+answer)
	check(stunt.caught==(cargo and expect_save),label+"cargo")
	check(stunt.assisted==(mode=="assist"),label+"assistance")
	check(phases.has("air")==(mode!="grip"),label+"release")
	check(phases.has("return")==expect_save,label+"recovery")
	check(phases.has("ground")!=expect_save,label+"landing")
	if not expect_save: check(lowest>=.05 and lowest<.2,label+"terrain contact")
	if mode=="air": check(glove_catch,label+"glove contact")
	check(stunt.phase=="" and not stunt.visible and stunt.step(dt,dino,0,false)=="",label+"single result")
	stunt.reset()
	check(not stunt.assisted and not stunt.caught,label+"reset")

func _moving(drift: bool, input: float, surface_name: String, trusted: bool = false) -> Dictionary:
	# Two trajectories with identical launch speed but different post-launch
	# mount movement must leave the rider at the same world location in air.
	var dt := 1.0/60
	dino.clear_motion()
	dino._time = 0.0
	dino.position = Vector3(1.0,terrain(22,1),-22)
	dino.rotation.y = .14
	dino.cargo = true
	dino.fallen = false
	dino.pose(dt,5,4,0,0,0,0,Vector4.ZERO)
	stunt.speed = 4.0
	stunt.medium = surface_name
	stunt.start(dino,1,.92 if trusted else .4,true)
	dino.fallen = true
	var seen := {}
	var frame := Transform3D.IDENTITY
	var steady := true
	var signals := false
	var minimum := 1.0
	var low := INF
	var answer := ""
	var flying := 0
	var grip := true
	for i in 240:
		var s := stunt.phase
		if s=="air" and flying==0: frame=stunt.global_transform
		stunt.speed = 4.0 if s=="grip" else 2.2
		if s=="ground": stunt.speed=0
		dino.position -= dino.basis.z*dt*stunt.speed
		if s=="air" and drift:
			dino.position.x += .315
			dino.rotation.y += .011
		dino.position.y = terrain(-dino.position.z,dino.position.x)
		dino.pose(dt,5+i*dt*4,stunt.speed,0,0,0,0,Vector4.ZERO)
		answer=stunt.step(dt,dino,input if s=="air" else 0,false)
		if answer!="": break
		if s=="grip" and stunt.phase=="grip":
			grip = grip and stunt._p[3].distance_to(stunt._stick)<.002
		if s=="air" and stunt.phase=="air":
			flying+=1
			signals = signals or absf(stunt.steer_hint)>.15
			steady = steady and frame.is_equal_approx(stunt.global_transform)
			if flying==14:
				seen.pos = stunt.to_global(stunt._p[0])
				seen.egg = stunt.to_global(stunt._egg)
				seen.hand = stunt._p[3]
		if stunt.phase=="ground":
			if stunt.recovering>.3 and stunt.recovering<.42: minimum=minf(minimum,stunt._p[0].y)
			if stunt.recovering>.5 and stunt.recovering<.6: low=minf(low,stunt._p[0].y)
	check(steady and signals,"independent release and pursuit hint")
	check(grip,"hand locked to moving rein")
	if answer=="thrown":
		var styles := {"mud":"slip","water":"wade","sand":"roll","rock":"kneel"}
		check(stunt.recovery==styles[surface_name],"landing style "+surface_name)
		check(stunt.recovering>.95 and stunt._basis.y.y>.85,"upright after "+surface_name)
		check(stunt._p[0].y-stunt._floor_height(stunt._p[0])>.72,"stand after "+surface_name)
		if surface_name=="mud": check(low+.05<minimum,"clay slip before getting up")
	check(not answer.is_empty(),"stunt terminates")
	seen.answer=answer
	seen.assist=stunt.assisted
	stunt.reset()
	return seen

func _test() -> void:
	root.add_child(dino)
	root.add_child(stunt)
	await process_frame
	stunt.surface = terrain
	var pieces := 0
	for hz in [15,60,120]:
		for side in [-1.0,1.0]:
			for mode in ["miss","wrong","grip","air","assist","steer","late"]:
				run_case(hz,side,mode)
				if not pieces: pieces = stunt.get_child_count()
				check(stunt.get_child_count()==pieces,"reused mesh instances")
	var sand:=_moving(false,0,"sand")
	var drift:=_moving(true,0,"sand")
	check(sand.pos.distance_to(drift.pos)<.002 and sand.egg.distance_to(drift.egg)<.002,"ballistic frame invariance")
	var steer:=_moving(false,-1,"sand")
	check(steer.answer=="saved" and steer.pos.x<sand.pos.x-.045,"steer into catch")
	check(steer.hand.distance_to(sand.hand)>.08,"reach for moving egg")
	var out_of_reach:=_moving(true,-1,"rock")
	check(out_of_reach.answer=="thrown","intercept requires reachable saddle")
	var trust:=_moving(false,0,"mud",true)
	check(trust.assist and trust.answer=="saved","Mira intercept")
	for ground in ["mud","water","rock"]:
		check(_moving(false,0,ground).answer=="thrown",ground+" get up")
	print("STUNT TEST ","PASS" if errors==0 else "FAIL")
	quit(0 if errors==0 else 1)
