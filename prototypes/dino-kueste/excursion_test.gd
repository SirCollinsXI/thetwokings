extends SceneTree
# Inputs below are on the same road, with an independent record per mode and route.
const Game=preload("res://main.gd")
const STEP:=1.0/60
var fails:=0
func check(valid:bool,note:String):
	if valid:return
	fails+=1
	printerr("EXCURSION FAIL: ",note)

func _initialize():
	call_deferred("_test")

func _test():
	var game:=Game.new()
	root.add_child(game)
	await process_frame
	game.set_physics_process(false)
	var outing:=game.outing
	var j:=game.journey
	for route in 3:
		game.mode=1
		game.route=route
		game.period=(route+1)%4
		game.seed_id=route*3
		game.restart()
		check(game.world.route==route and outing.route==route,"selected path")
		var high:=false
		var reached:=false
		for i in 4500:
			game._physics_process(STEP)
			var r:=game.ride
			if route==2 and r.travel<48: r.speed=maxf(r.speed,5.5)
			if not high and r.travel>94 and route==0:
				game.inspect=true
				if j.bond.watch_time>.85:
					game._tap()
					high=game.high>0
			if j.arrived:
				reached=true
				break
		check(reached and j.health>0,"guided ride reaches village")
		check(route!=0 or high,"responding paw")
		check(route!=2 or outing.job==2,"fast volcano escape")
		var rec:=outing.record(game.ride.elapsed)
		check(rec.length()>0,"record written")
		outing.start(route,rec,false,true)
		var time:=game.ride.elapsed
		check(absf(outing.previous_time-time)<.001 and outing.record(time+.1)=="","ghost time")
		game.ride.elapsed=5
		game.ride.travel=7
		outing._race(game.ride,game.world)
		check(outing._ghost.visible,"ghost ahead")
		outing.start(route,rec,true,true)
		check(not outing.record_ok,"no checkpoint shortcut into best list")
		print("PATH ",route," · ",time," s · ghost bytes ",rec.length())
	for route in 2:
		game.route=route
		game.restart()
		j.stage="ride"
		game.ride.loaded=true
		game.ride.travel=97 if route==0 else 68
		game.ride.offset=3.5 if route==0 else -3.4
		outing.update(STEP,j,game.dino,true)
		check(outing.job==1,"side pickup")
		game.ride.travel=200 if route==0 else 113
		j.arrived=route==0
		outing.update(STEP,j,game.dino,true)
		check(outing.job==2,"delivery or reunion")
	game.restart()
	game.ride.travel=44.5
	game.ride.perfect=.68
	outing.update(STEP,j,game.dino,true)
	check(outing.shortcut,"perfect unlock")
	game.ride.offset=-3.3
	game.ride.travel=56
	game.world.follow(game.ride,outing.shortcut,STEP)
	outing.update(STEP,j,game.dino,true)
	check(outing.used and game.ride.fast_line,"fast line")
	print("EXCURSION · ",fails," failures")
	quit(1 if fails else 0)
