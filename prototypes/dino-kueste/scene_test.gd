extends SceneTree
const Game = preload("res://main.gd")
const STEP := 1.0/60
var fails:=0

func _initialize():
	call_deferred("_test")

func check(valid:bool,note:String):
	if valid: return
	printerr("FAIL · ",note)
	fails+=1

func _test():
	var game := Game.new()
	root.add_child(game)
	await process_frame
	game.set_physics_process(false)
	game.mode=1
	var traces:=0
	var max_dist:=0.0
	var picked:=false
	var leap:=false
	var mud:=false
	var deck:=false
	var j:=game.journey
	for tick in 3600:
		game._physics_process(STEP)
		if tick%24==0:
			check(game.camera.global_transform.is_finite() and game.dino.global_transform.is_finite(),"pose")
			for i in 4: check(game.dino.foot_position(i).is_finite(),"foot")
			max_dist=maxf(max_dist,game.camera.position.distance_to(game.dino.position))
			traces+=1
		if game.ride.loaded:
			picked = game.dino._basket.visible and not game.world._egg.visible
		if absf(game.ride.travel-60)<.1 and game.ride.jump_height>.38: leap=true
		if game.ride.mud>.5: mud=true
		if game.world._bend>.03: deck=true
		if game.mode!=1: break
	print("Trail ",game.ride.travel," / ",game.ride.elapsed," s / egg ",j.health," / trust ",j.trust)
	check(j.stage=="hatched" and game.mode==3 and game.ride.travel>=200 and max_dist<20,"finish")
	check(picked and leap and mud and deck,"nest, fallen log, mud, deck")
	check(game.world._ruts.count(0.0)<game.world._ruts.size(),"mud retains tracks")
	check(j.health==100 and j.trust>55,"gentle introduction")
	for tick in 135: game._physics_process(STEP)
	check(game.hatchling!=null and game.hatchling.visible and not game.hatchling._pilot.visible and game.hatchling.markings==1 and not game.shell.visible,"hatch")
	j.genes=j.egg_genes
	j.egg_genes=2
	game.restart()
	check(not game.nursery.visible and game.world._egg.visible and game.dino.markings==1,"offspring")
	check(game.world._ruts.count(0.0)==game.world._ruts.size(),"fresh trail")
	game.mode=1
	game.mounted=false
	for i in 60: game._physics_process(STEP)
	check(game.mount==0.0 and game.ride.travel==0.0,"dismount")
	game.mounted=true
	for i in 120: game._physics_process(STEP)
	check(game.mount==1.0 and game.ride.travel>0.0,"mount")
	var time:=game.ride.elapsed
	game.mode=2
	for i in 18: game._physics_process(STEP)
	check(game.ride.elapsed==time,"pause")
	game.mode=1
	j.assisted=false
	for i in 100: j.advance(STEP,-1,1,0,false,false,false,false)
	check(cos(game.ride.heading)<0,"turn around")
	for i in 100: j.advance(STEP,0,0,0,false,false,false,false)
	check(game.ride.travel<1,"return")
	game.restart()
	j.assisted=true
	for tick in 480: game._physics_process(STEP)
	check(game.ride.loaded and j.checkpoint==16.0,"waypoint")
	game.ride.reset_at(131.9)
	game.ride.speed=8
	j.advance(STEP,1,0,0,false,true,false,false)
	check(j.memory==1 and game.world._fix>6,"damaged bridge")
	var repair:float=game.world._fix
	game.mode=2
	for i in 21: game._physics_process(STEP)
	check(game.world._fix==repair,"paused repair")
	game.mode=1
	for tick in 400: game._physics_process(STEP)
	check(game.world._fix==0 and not game.world._repair.visible,"crew repaired")
	j._damage(100)
	game._physics_process(STEP)
	check(j.stage=="lost" and game.mode==4,"shell shattered")
	var waypoint:=j.checkpoint
	game.restart(true)
	check(game.ride.travel==waypoint and game.ride.loaded and j.health==100,"retry")
	game.restart()
	game.mode=1
	for i in 260: game._physics_process(STEP)
	game.ride.reset_at(112.0)
	game.ride.speed=4.6
	for i in 10: game._physics_process(STEP)
	check(j.emotion=="defiant" and j.notice=="refuse","remembers bridge")
	for i in 670: game._physics_process(STEP)
	check(j.memory==0 and game.ride.travel>150,"calm crossing")
	game.restart()
	game.mode=1
	j.trust=45
	var started:=false
	var caught:=false
	for i in 1600:
		j.advance(STEP,1,0,0,false,true,false,game.stunt.phase=="air")
		game._place(STEP)
		if game.stunt.phase!="": started=true
		if j.notice=="catch":
			caught=true
			break
	check(started and caught and game.ride.loaded and not game.dino.fallen,"flight and recovery")
	print("Scene assertions failed: ",fails)
	if fails==0: print("COAST OK · 200 m / ",traces," poses / egg, offspring, steering, flight, repairs, retry")
	quit(1 if fails>0 else 0)
