extends SceneTree
# Guard the camera target against the opaque parts of the roster dialog.
const Sanctuary=preload("res://sanctuary.gd")
var problems:=0

func _initialize():
	call_deferred("_test")

func _check(ok:bool,what:String):
	if not ok:
		problems+=1
		printerr("Sanctuary: ",what)

func _test():
	var cove:=Sanctuary.new()
	var camera:=Camera3D.new()
	root.add_child(camera)
	root.add_child(cove)
	await process_frame
	var mira:={"id":0,"genes":0,"growth":1.0}
	var chick:={"id":4,"genes":1,"growth":0.0,"mark":3,"color":"#407bde","accent":"#ffda80"}
	var family:=[chick,mira,{"id":7,"genes":2,"growth":.5}]
	cove.configure(family)
	var count:=cove.get_child_count()
	_check(cove.position.x>370,"ride and cove separation")
	_check(cove._animals.size()==3,"family visible")
	_check(cove._animals[0].scale.x<cove._animals[1].scale.x,"younger animal smaller")
	_check(count-3<=12,"bounded scenery draws")
	var foam:=cove._surf
	for size:Vector2i in [Vector2i(320,568),Vector2i(353,585),Vector2i(390,844),Vector2i(768,1024),Vector2i(720,720),Vector2i(568,320),Vector2i(844,390),Vector2i(1280,720)]:
		root.content_scale_size=size
		root.size=size
		var aspect:=float(size.x)/size.y
		var desired:=Vector2(.5,.325) if aspect<=1 else Vector2(.26,.5)
		for pick in [mira,chick]:
			cove.configure([pick,pick,{},false])
			_check(cove._animals.size()==1,"single selected animal")
			for dt in [0.0,1.0,1.8]:
				cove.tick(dt,camera,aspect)
				var dino:Node3D=cove._animals[0]
				var focus:=dino.global_position+Vector3.UP*.83*dino.scale.x
				var projected:=camera.unproject_position(focus)/Vector2(size)
				_check(projected.distance_to(desired)<.005,"framing %s %s" % [size,projected])
				_check(camera.is_position_in_frustum(focus),"visible focus")
				var feet:=camera.unproject_position(dino.global_position)/Vector2(size)
				_check(feet.y<(.54 if aspect<=1 else .85),"feet clear of HUD")
	cove.reduced=true
	cove.configure(family)
	cove.tick(.0,camera,1.0)
	var still:=camera.transform
	cove.tick(.5,camera,1.0)
	_check(camera.transform.is_equal_approx(still) and not cove._kite.visible,"reduced motion")
	_check(cove._surf==foam and cove.get_child_count()==count,"reuse without duplicates")
	if problems==0: print("SANCTUARY OK · portrait, landscape, growth, selection, reduced motion")
	quit(1 if problems else 0)
