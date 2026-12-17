extends SceneTree
var game
var errors=0
var checks=0

func _init():
	call_deferred("test")

func check(b:bool,label:String):
	checks+=1
	if not b:
		printerr("FAIL "+label)
		errors+=1

func tap(p:Vector2):
	for b in [true,false]:
		var e=InputEventScreenTouch.new()
		e.pressed=b
		e.position=p
		e.index=1
		game._input(e)

func key(a:String):
	if not game.hud.actions.has(a):
		check(false,"Missing action "+a)
		return
	tap(game.hud.actions[a].get_center()*game.hud.unit)

func tick():
	for i in 1700:
		if not game.busy: break
		game._physics_process(.01667)
	check(not game.busy,"Animation complete")

func frames():
	await process_frame
	await process_frame

func test():
	var screen=SubViewport.new()
	screen.size=Vector2i(390,844)
	screen.render_target_update_mode=SubViewport.UPDATE_ALWAYS
	root.add_child(screen)
	game=load("res://main.tscn").instantiate()
	screen.add_child(game)
	await frames()
	for size in [Vector2i(390,844),Vector2i(844,390),Vector2i(320,568),Vector2i(768,1024),Vector2i(667,375),Vector2i(412,915),Vector2i(1024,768),Vector2i(568,320)]:
		screen.size=size
		await frames()
		game.reset(true)
		await frames()
		key("missions")
		await frames()
		check(game.challenge.menu,"Open missions")
		key("m1")
		await frames()
		check(game.challenge.mode==1 and not game.challenge.menu,"Roof challenge")
		key("help")
		await frames()
		check(game.help_open,"Open help")
		key("close")
		await frames()
		var p=game.camera.unproject_position(Vector3(1,.04,0))
		check(game.hud.hit(p)=="","East tap")
		tap(p)
		check(game.cost==2 and game.plan.top(game.plan.RIGHT)==1,"Build "+str(size))
		key("undo")
		await frames()
		check(game.cost==1 and game.future.size()==1,"Undo step")
		key("redo")
		await frames()
		check(game.cost==2 and game.future.is_empty(),"Restore step")
		key("park")
		tick()
		await frames()
		check(game.parked and game.actors.van.position.z==0,"Park")
		key("walk")
		tick()
		await frames()
		check(game.crossed and game.actors.hiker.position.x==3,"Walk")
		key("drive")
		tick()
		await frames()
		check(game.won and game.stars==2,"Roof")
		check(game.challenge.passed(game),"Roof used")
		key("retry")
		await frames()
		key("missions")
		await frames()
		key("m2")
		await frames()
		key("zoom")
		await frames()
		for x in range(-2,3):
			for z in range(-2,3):
				var s=game.camera.unproject_position(Vector3(x,.05,z))
				check(game.hud.hit(s)=="" and s.y<game.hud.deck*game.hud.unit and s.y>0,"Grid "+str(s)+" "+str(size))
		key("1")
		for y in range(1,5):
			tap(game.camera.unproject_position(Vector3(-1,y+.04,0)))
		key("5")
		check(game.markers.get_child_count()>=8 and game.plan.top(game.plan.LEFT)==5,"Landing preview preserves tower")
		tap(game.camera.unproject_position(Vector3(-1,5.04,0)))
		tick()
		await frames()
		check(game.plan.top(Vector2i.ZERO)==3 and game.cost==9,"Tip")
		key("drive")
		tick()
		await frames()
		key("walk")
		tick()
		await frames()
		check(game.won and game.stars==2,"Cross after driving")
		check(game.challenge.passed(game),"Bridge used")
		key("reset")
		await frames()
		check(game.cost==9 and not game.delivered and not game.won,"Restore")
		key("fire")
		await frames()
		key("slow")
		tick()
		await frames()
		check(game.fired and not game.slow,"Slow shot")
		key("drive")
		check(not game.busy and not game.delivered,"Blocked by debris")
		key("undo")
		check(not game.fired and game.plan.top(Vector2i.ZERO)==3,"Undo shot")
	game.reset(true)
	game.act("missions")
	game.act("m3")
	game.act("2")
	game.edit(game.plan.LEFT)
	game.act("0")
	game.edit(game.plan.RIGHT)
	for cmd in ["fire","park","walk","drive"]:
		game.act(cmd)
		tick()
	check(game.stars==3 and game.won and game.challenge.passed(game),"Three crowns")
	game.reset(true)
	game.act("drive")
	tick()
	game.edit(Vector2i.ZERO)
	game.edit(game.plan.RIGHT)
	game.act("walk")
	tick()
	check(game.won,"Build after delivery")
	game.reset(true)
	game.act("park")
	game.act("reset")
	check(not game.parked and not game.busy and game.actors.van.position.z>3,"Interrupt")
	game.reset(true)
	game.edit(game.plan.RIGHT)
	game.undo()
	game.edit(game.plan.LEFT)
	check(game.future.is_empty(),"Fresh branch drops redo")
	game.reset(true)
	game.act("missions")
	game.act("m2")
	game.edit(game.plan.RIGHT)
	for cmd in ["park","walk","drive"]:
		game.act(cmd)
		tick()
	check(game.won and not game.challenge.passed(game),"Roof does not count as bridge")
	for token in ["AABYBojX","AABYEiHqKyN6mV","AABYEiHrHzH6ds","AABYBoEgEwHrHzH6P-"]:
		check(game.Blueprint.restore(game.plan,token) and game.Blueprint.encode(game.plan)==token,"Plan "+token)
		if token=="AABYEiHqKyN6mV":
			check(game.tilt.candidates(game.plan,false,1).get(1)==game.plan.LEFT,"Tilt right")
			check(game.tilt.candidates(game.plan,false,-1).get(-1)==game.plan.LEFT,"Tilt when reversed")
	game.reset(true)
	print("WEHRGANG SCENE ",checks," checks, ",errors," errors")
	for player in game.sound.get_children(): player.stop()
	await create_timer(.48).timeout
	screen.queue_free()
	await frames()
	quit(1 if errors else 0)
