extends SceneTree
# Static centreline sweep. Check the focus ray after the camera settles.
const Game=preload("res://main.gd")
var bodies: Array[Dictionary]=[]
var failures:=0

func _initialize():
	call_deferred("_test")

func _check_sight(game,focus:Vector3):
	var eye:Vector3=game.camera.position
	for body in bodies:
		var item:MeshInstance3D=body.node
		if not item.visible: continue
		var hit:Dictionary=body.mesh.intersect_segment(item.to_local(eye),item.to_local(focus))
		if hit.is_empty(): continue
		var depth:float=(eye-item.to_global(hit.position)).dot(game.camera.basis.z)
		if depth<game.camera.near: continue
		if item.material_override==game.elements._canopy and depth<game.elements._canopy.get_shader_parameter("foreground"): continue
		failures+=1
		if failures<=5: printerr("Camera obstruction at ",game.ride.travel," m by ",item.name," on ",root.size)

func _test():
	var game:=Game.new()
	root.add_child(game)
	await process_frame
	game.set_physics_process(false)
	for node in game.world.get_children():
		if node is MeshInstance3D and node.mesh and node.visible:
			var shape:=TriangleMesh.new()
			shape.create_from_faces(node.mesh.get_faces())
			bodies.append({"node":node,"mesh":shape})
	for size in [Vector2i(844,390),Vector2i(390,844),Vector2i(1280,720)]:
		root.content_scale_size=size
		root.size=size
		for view in ["chase","side","off"]:
			game.mode=1
			game.mounted=view!="off"
			game.show_card=1 if view=="off" else 0
			game.side=view=="side"
			for i in 401:
				var s:=i*.5
				game.ride.reset_at(s)
				game.ride.heading=atan(game.world.center(s+.5)-game.world.center(s-.5))
				game.age=s/4.6
				game._place(0)
				game._view(0)
				_check_sight(game,game.dino.position+Vector3.UP*1.26)
		game.mode=3
		game.side=false
		game.mounted=true
		game.show_card=1
		game.hatch_time=0
		game.journey.arrived=true
		game._hatch(2.0)
		game._view(0)
		_check_sight(game,game.nursery.position+Vector3.UP*.43)
		_check_sight(game,game.dino.position+Vector3.UP*1.52)
		game.journey.arrived=false
		game.chick.reset()
	if failures==0: print("SIGHT OK · 3609 centreline rays and 6 village rays")
	quit(1 if failures>0 else 0)
