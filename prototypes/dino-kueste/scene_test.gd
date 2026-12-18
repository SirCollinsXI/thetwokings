extends SceneTree
const Game = preload("res://main.gd")
func _initialize():
	call_deferred("_test")

func _test():
	var game := Game.new()
	root.add_child(game)
	await process_frame
	game.set_physics_process(false)
	game.mode = 1
	var traces := 0
	var max_dist := 0.0
	for tick in 3300:
		game._physics_process(1.0/60)
		if tick%24==0:
			if not game.camera.global_transform.is_finite() or not game.dino.global_transform.is_finite():
				quit(1)
				return
			for i in 4:
				if not game.dino.foot_position(i).is_finite():
					quit(1)
					return
			max_dist = maxf(max_dist,game.camera.position.distance_to(game.dino.position))
			traces += 1
		if game.ride.done: break
	if not game.ride.done or game.mode!=3 or game.ride.travel!=200.0 or max_dist>20:
		quit(1)
		return
	game.restart()
	game.mode = 1
	game.mounted = false
	for i in 60: game._physics_process(1.0/60)
	if game.mount!=0.0 or game.ride.travel!=0.0:
		quit(1)
		return
	game.mounted = true
	for i in 120: game._physics_process(1.0/60)
	if game.mount!=1.0 or game.ride.travel<=0.0:
		quit(1)
		return
	print("COAST OK · 200 m / ",traces," poses / dismount / restart")
	quit()
