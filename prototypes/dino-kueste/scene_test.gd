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
	var bonk:=false
	var peek:=false
	var sneeze:=false
	var climb:=false
	var pat:=false
	var storm:=false
	var steps:=0
	var j:=game.journey
	var baby=game.chick._babies[0]
	var before:=Vector3.ZERO
	var step_max:=0.0
	var paths:={}
	var nuzzle:=100.0
	var distinct:=0
	var snoot:=false
	var close_started:=false
	var count:=0
	for tick in 4800:
		game._physics_process(STEP)
		if game.ride.travel>=94 and not close_started:
			game.inspect=true
			close_started=true
		paths[j.bond.act]=true
		if j.bond.stamp>0: snoot=true
		if game.ride.travel>194 and baby.is_visible_in_tree():
			var here:Vector3=game.chick.body_world()
			if before!=Vector3.ZERO:
				step_max=maxf(step_max,here.distance_to(before))
			before=here
		if j.arrived:
			count+=1
			if game.dino._shell.is_visible_in_tree() or not baby.is_visible_in_tree() or game.chick._babies[1].is_visible_in_tree(): distinct+=1
			if game.hatch_time>7.72 and game.hatch_time<8.05: nuzzle=minf(nuzzle,game.chick.face_point.distance_to(game.dino.snout_world()))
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
		if j.egg.helmet>.8 and game.ride.travel<36: bonk=true
		if j.egg.peek>.85 and game.ride.travel<180: peek=true
		if j.egg.sneeze>.88 and game.ride.travel>=180 and game.chick._frame.visible: sneeze=true
		if j.egg.climb>.8 and not pat:
			climb=true
			j.pat(true)
			pat=true
		if j.egg.storm>.8 and j.egg.dirt>.4: storm=true
		steps=game.stepped
		if j.stage in ["hatched","lost"]: break
	print("One baby · ",count," frames · largest step ",step_max," m · nose gap ",nuzzle," m · duplicates/missing ",distinct," · actions ",paths.keys())
	check(step_max<.2 and distinct==0 and count>=695 and nuzzle<.085,"one continuous baby, no teleport, nose contact")
	check(snoot and paths.has("wave") and paths.has("kiss") and paths.has("hide") and paths.has("hiccup"),"gaze, thunder and hiccups")
	check(j.bond.history.x>50 and j.bond.history.y==50,"separate temperament memory")
	print("Trail ",game.ride.travel," / ",game.ride.elapsed," s / egg ",j.health," / trust ",j.trust)
	check(j.stage=="hatched" and game.mode==3 and game.ride.travel>=200 and max_dist<20,"finish")
	check(picked and leap and mud and deck,"nest, fallen log, mud, deck")
	check(game.world._ruts.count(0.0)<game.world._ruts.size(),"mud retains tracks")
	check(bonk and j.egg.coconut>=1.6 and j.egg.extra>1.6,"coconut and extra load")
	check(peek and sneeze and climb and j.egg.soothed and j.egg.tapped==5,"living egg")
	check(storm and steps>120,"storm and footfalls")
	check(j.health==100 and j.trust>55,"gentle introduction")
	for tick in 135: game._physics_process(STEP)
	check(baby.is_visible_in_tree() and not game.dino._shell.is_visible_in_tree() and game.chick.body_world().distance_to(game.nursery.position)<.6,"hatch")
	var saved_bond:=j.bond.history
	j.complete()
	check(j.bond.history==saved_bond,"once only")
	j.genes=j.egg_genes
	j.egg_genes=2
	game.restart()
	check(j.egg.tickle<0 and j.egg.coconut<0 and j.egg.cracks==Vector4.ZERO,"reset egg")
	var first:=j.egg.dent(.55,1,0,1.0)
	var second:=j.egg.dent(.55,1,0,1.0)
	var fresh:=j.egg.dent(.55,-1,0,1.0)
	check(second>first and is_equal_approx(fresh,first),"crack stays local")
	j.egg.padding=2
	check(j.egg.dent(.55,0,1,1.0)<first,"padding")
	j.egg.padding=1
	j.egg.cracks=Vector4.ZERO
	check(not game.nursery.visible and game.world._egg.visible and game.dino.markings==1,"offspring")
	check(game.world._ruts.count(0.0)==game.world._ruts.size(),"fresh trail")
	game.mode=1
	game.mounted=false
	for i in 60: game._physics_process(STEP)
	check(game.mount==0.0 and game.ride.travel==0.0,"dismount")
	var bond:=j.trust
	j.pat(false)
	j.pat(false)
	check(j.affection>0 and j.trust==bond+2,"petting reward once")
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
	var takeoff:=0.0
	for i in 1600:
		j.advance(STEP,1,0,0,false,true,false,game.stunt.phase=="air")
		game._place(STEP)
		if not started and game.stunt.phase!="":
			started=true
			takeoff=game.ride.distance
		if j.notice=="catch":
			caught=true
			break
	check(game.ride.distance-takeoff>.4,"mount continues during a fall")
	check(started and caught and game.ride.loaded and not game.dino.fallen,"flight and recovery")
	# The old reduced-motion pan lost the baby at ~0.4 s on tall displays.
	# Check the actual projection from entry, through pause and fast forward.
	root.content_scale_size=Vector2i(390,844)
	root.size=root.content_scale_size
	game.reduce=true
	game.restart()
	game.mode=1
	j.assisted=true
	j.egg_genes=2
	j.stage="ride"
	j.ride.reset_at(195.0)
	j.ride.loaded=true
	j.egg.reset(195.0,true)
	j.bond.reset(2,195.0)
	game.world.set_cargo(true)
	var outside:=0
	var paused:=false
	for tick in 960:
		game._physics_process(STEP)
		if not j.arrived: continue
		var point:=game.chick.body_world()
		if not game.camera.is_position_in_frustum(point): outside+=1
		if not paused and game.hatch_time>1.3:
			var before_pause:=game.hatch_time
			game.mode=2
			for i in 12: game._physics_process(STEP)
			check(game.hatch_time==before_pause and point==game.chick.body_world(),"no movement in paused handoff")
			paused=true
			game.mode=1
			game.speed_up=true
		if j.stage=="hatched": break
	check(outside==0 and paused and j.stage=="hatched" and game.chick._babies[1].is_visible_in_tree(),"portrait reduced motion, fast forward and amber")
	print("Portrait camera · ",outside," frames out of view")
	print("Scene assertions failed: ",fails)
	if fails==0: print("COAST OK · 200 m / ",traces," poses / egg, offspring, steering, flight, repairs, retry")
	quit(1 if fails>0 else 0)
