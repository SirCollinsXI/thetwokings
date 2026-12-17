extends SceneTree
var game
var errors=0

func _init():
	call_deferred("test")

func check(b:bool,label:String):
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
	tap(game.hud.actions[a].get_center()*game.hud.unit)

func test():
	var screen=SubViewport.new()
	screen.size=Vector2i(390,844)
	screen.render_target_update_mode=SubViewport.UPDATE_ALWAYS
	root.add_child(screen)
	game=load("res://main.tscn").instantiate()
	screen.add_child(game)
	for size in [Vector2i(390,844),Vector2i(844,390),Vector2i(320,568),Vector2i(768,1024),Vector2i(667,375),Vector2i(412,915),Vector2i(1024,768)]:
		screen.size=size
		await process_frame
		await process_frame
		game.reset_round()
		game.home()
		game.position_camera()
		await process_frame
		await process_frame
		game.plan.clear()
		game.render_blocks()
		await gestures(size)
		for x in range(-2,3):
			for z in range(-2,3):
				var t=game.camera.unproject_position(Vector3(x,.05,z))
				check(game.hud.hit(t)=="","open tap "+str(t))
				check(t.y<game.hud.deck*game.hud.unit,"clear of tools "+str(t))
		key("zoom")
		check(game.overhead,"overhead view")
		for x in range(-2,3):
			for z in range(-2,3):
				var t=game.camera.unproject_position(Vector3(x,.05,z))
				check(game.hud.hit(t)=="" and t.y<game.hud.deck*game.hud.unit and t.y>60*game.hud.unit,"top view tap "+str(t))
		key("view")
		key("0")
		for z in [-1,0,1]:
			var p=game.camera.unproject_position(Vector3(0,.05,z))
			tap(p)
			tap(p)
		check(game.plan.cost()==6,"stack earth")
		key("launch")
		for i in 380: game._physics_process(.01667)
		check(game.phase==game.END and not game.won and game.debris.get_child_count()>game.solids.size(),"loss and debris")
		await process_frame
		await process_frame
		key("build")
		game.plan.clear()
		game.render_blocks()
		await process_frame
		await process_frame
		key("2")
		for z in [-1,0,1]:
			var q=game.camera.unproject_position(Vector3(0,.05,z))
			tap(q)
			tap(q)
		check(game.plan.cost()==30,"stack iron")
		key("launch")
		for i in 370: game._physics_process(.01667)
		check(game.phase==game.END and game.won and game.props.egg.visible,"egg saved")
		await process_frame
		await process_frame
		key("replay")
		check(game.slow,"replay")
		for i in 370: game._physics_process(.01667)
		check(game.phase==game.END and game.won and not game.slow,"replay outcome")
		game.reset_round()
		game.plan.clear()
		game.render_blocks()
		await process_frame
		await process_frame
		key("1")
		for z in [-1,1]:
			tap(game.camera.unproject_position(Vector3(1,.05,z)))
		for z in [-1,0,1]:
			var q=game.camera.unproject_position(Vector3(0,.05,z))
			key("1")
			tap(q)
			if z==0: key("2")
			tap(q)
		check(game.plan.cost()==26 and game.plan.forecast().win,"mixed wall under 27")
		print("Touch ",size," ",game.plan.cost()," ",game.plan.forecast().win)
	await create_timer(1.6).timeout
	print("Scene failures ",errors)
	quit(1 if errors else 0)
func drag_screen(i:int,p:Vector2):
	var e=InputEventScreenDrag.new()
	e.position=p
	e.index=i
	game._input(e)

func gestures(size:Vector2):
	var start=size*.44
	var before=game.view
	game.contact(0,start,true)
	drag_screen(0,start+Vector2(42,20))
	game.contact(0,start+Vector2(42,20),false)
	check(before!=game.view and not game.plan.cost(),"drag changes only camera")
	game.contact(0,start,true)
	game.contact(1,start+Vector2(60,0),true)
	drag_screen(1,start+Vector2(90,0))
	game.contact(1,start+Vector2(90,0),false)
	game.contact(0,start,false)
	check(is_equal_approx(game.zoom,1.5) and not game.plan.cost(),"pinch changes only zoom")
	key("view")
	check(is_equal_approx(game.zoom,1.0) and game.view==before,"home")
	key("help")
	await process_frame
	await process_frame
	tap(start)
	check(game.help_open and not game.plan.cost(),"modal blocks world")
	key("close")
	await process_frame
	await process_frame
	check(not game.help_open,"modal closes")
