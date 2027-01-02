extends SceneTree
# Fixed-step regression for the 0.12 camera, touch lanes and parcel sockets.
# Run with godot --headless --path prototypes/dino-kueste --script controls12_test.gd.
const Game=preload("res://main.gd")
const Cove=preload("res://sanctuary.gd")
const DT:=1.0/60
var failures:=0

func _initialize():
	call_deferred("_test")

func expect(ok:bool,what:String):
	if ok:return
	failures+=1
	printerr("Controls 0.12: ",what)

func _test():
	var game:=Game.new()
	root.add_child(game)
	await process_frame
	game.set_physics_process(false)
	var cam:=game.camera
	var cove:=Cove.new()
	root.add_child(cove)
	var first:={"id":1,"growth":1.0,"duo":true,"award":true,"color":"#407bde"}
	var second:={"id":2,"growth":1.0,"genes":2}
	cove.configure([first,second])
	expect(cove._duo and cove._animals.size()==2,"parent comparison")
	var a:=cove._animals[0].get_node("Spine") as MeshInstance3D
	var b:=cove._animals[1].get_node("Spine") as MeshInstance3D
	expect(a.mesh.surface_get_array_len(0)>b.mesh.surface_get_array_len(0),"medal geometry")
	for entry in [[390,720,.5,.22,1.,.345],[844,390,.245,.5,.49,.79],[390,720,.5,.33,1.,.55],[320,577,.5,.14,.95,.18]]:
		var screen:=Vector2i(entry[0],entry[1])
		root.content_scale_size=screen
		root.size=screen
		cove.frame([0,1,entry[2],entry[3],entry[4],entry[5],0])
		cove.tick(2.0,cam,float(screen.x)/screen.y)
		var center:=Vector2(entry[2],entry[3])
		var half:=Vector2(entry[4],entry[5])*.5
		var stage:=Rect2(center-half,half*2).grow(.003)
		for animal in cove._animals:
			for m in animal.find_children("*","MeshInstance3D",true,false):
				var fits:=true
				for v in m.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
					if not stage.has_point(cam.unproject_position(m.to_global(v))/Vector2(screen)):
						fits=false
						break
				expect(fits,"parent in free area on %s" % screen)
	var before:=cove._animals[0].rotation.y
	cove.frame([1.13,1.3,.52,.233,.94,.33,.2])
	cove.tick(DT,cam,.55)
	expect(absf(angle_difference(before,cove._animals[0].rotation.y)-1.13)<.001,"rotation")
	expect(cam.global_transform.is_finite() and cam.projection==Camera3D.PROJECTION_FRUSTUM,"frustum")
	cove.free()
	cam.projection=Camera3D.PROJECTION_PERSPECTIVE
	cam.frustum_offset=Vector2.ZERO
	game.mode=1
	game.restart()
	game.show_card=0.0
	game.ride.stand=1.0
	game._view(0)
	expect(absf(game.yaw-game.heading-.627)<.01,"rise camera")
	game.orbit=Vector2(-.8,0)
	game._view(0)
	expect(absf(game.yaw-game.heading+.695)<.01,"manual orbit priority")
	game.orbit=Vector2.ZERO
	game.reduce=true
	game._view(0)
	expect(absf(game.yaw-game.heading-.105)<.01,"reduced motion")
	game.reduce=false
	var ride:=game.ride
	for signum in [-1,1]:
		ride.reset_at(17.0)
		ride.speed=4.6
		ride.auto_lean=true
		for i in 145:
			ride.lane_input=i<8
			var turn:=float(signum) if ride.lane_input else 0.0
			ride.advance(DT,0,turn,.65*turn,false,false,false,true)
		expect(absf(ride.offset-signum*2.7)<.13,"lane hold %s at %s" % [signum,ride.offset])
	var outing:=game.outing
	ride.reset_at(97.0)
	ride.offset=3.5
	ride.x+=ride.offset
	ride.loaded=true
	game.journey.stage="ride"
	for i in 90:
		ride.roll=.25*cos(i*.17)
		ride.compression=.27*abs(sin(i*.125))
		game._place(DT)
		outing.update(DT,game.journey,game.dino,true)
		if i<24:continue
		var p:Vector3=game.dino._saddle.to_local(outing._parcel.global_position)
		expect(absf(p.x-.842)<.002 and absf(p.z-.674)<.002,"pannier anchor")
		expect(outing._ties[0].visible and outing._ties[1].visible,"two straps")
	game.journey.arrived=true
	outing.update(DT,game.journey,game.dino,true)
	expect(outing.job==2 and not outing._parcel.visible and not outing._ties[0].visible,"delivery")
	if not failures:print("CONTROLS 0.12 OK · parent pair, 4 layouts, orbit, lean, lane hold, saddle straps")
	quit(1 if failures else 0)
