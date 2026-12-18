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
	print("STUNT TEST ","PASS" if errors==0 else "FAIL")
	quit(0 if errors==0 else 1)
