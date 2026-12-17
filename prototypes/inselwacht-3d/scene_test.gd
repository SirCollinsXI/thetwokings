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
	for size in [Vector2i(390,844),Vector2i(844,390),Vector2i(320,568),Vector2i(768,1024)]:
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
		key("0")
		for z in [-1,0,1]:
			var p=game.camera.unproject_position(Vector3(0,.05,z))
			tap(p)
			tap(p)
		check(game.plan.cost()==6,"stack earth")
		key("launch")
		for i in 380: game._physics_process(.01667)
		check(game.phase==game.END and not game.won and game.debris.get_child_count()>0,"loss and debris")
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
		print("Touch ",size," ",game.plan.cost()," ",game.won)
	await create_timer(1.6).timeout
	print("Scene failures ",errors)
	quit(1 if errors else 0)
