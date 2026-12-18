extends SceneTree
# Replay the handoffs among palm, helmet, basket, loose shell and cradle.
const Mount=preload("res://trike.gd")
const Show=preload("res://chick.gd")
const Rescue=preload("res://stunt.gd")
const STEP:=1.0/60
var failures:=0
var animal:=Mount.new()
var chick:=Show.new()
var stunt:=Rescue.new()

func _initialize():
	call_deferred("_test")

func check(ok:bool,msg:String):
	if ok: return
	if failures<6: printerr("FAIL · ",msg)
	failures+=1

func pose():
	animal.pose(STEP,0,0,0,0,0,0,Vector4.ONE)

func _test():
	root.add_child(animal)
	root.add_child(chick)
	root.add_child(stunt)
	chick.setup(animal)
	chick.stunt=stunt
	chick.palm=Vector3(0,5.8,-3.6)
	var mesh:Mesh=animal._shell.mesh
	animal.cargo=true
	for i in 168:
		var t:float=(i-12)*STEP
		animal.position.z=-maxf(0,t)*4.5
		pose()
		chick.update(STEP,1,1.0 if i<9 else 0.0,0,0,0,t)
		var nut:Vector3=chick._fruit.global_position
		check(nut.is_finite() and chick._fruit.visible,"coconut")
		if i<12: check(nut.is_equal_approx(chick.palm),"palm")
		if i==60: check(nut.distance_to(chick._hat.to_global(Vector3(0,.54,.016)))<.02,"bonk")
		if t>=1.6: check(nut.distance_to(animal._shell.global_position)<.46,"basket")
	var nose_low:=100.0
	var nose_high:=-100.0
	var spray:=false
	for i in 242:
		var reveal:=clampf(float(i)/92,0,1)
		chick.inhale=smoothstep(95,124,i)
		pose()
		chick.update(STEP,1,0,reveal,1.0 if i in [125,126] else 0.0,1.0 if i>166 else 0.0,4)
		check(chick.face_point.is_finite(),"face")
		check(animal._shell.visible==(i==0),"single shell")
		check(chick._frame.visible==(i>0),"open seam")
		spray=spray or chick._drops[0].visible
		if i>166:
			var h:float=chick.face_point.y
			nose_low=minf(h,nose_low)
			nose_high=maxf(h,nose_high)
	check(spray and not chick._drops[0].visible,"sneeze droplets")
	check(nose_high-nose_low>.055,"climbing")
	check(chick._babies[0].visible and not chick._babies[1].visible,"blue")
	stunt.start(animal,1,.95,true)
	animal.fallen=true
	for i in 80:
		animal.position.z-=.043
		pose()
		stunt.step(STEP,animal,0,false)
		chick.update(STEP,1,0,1,0,0,4)
		check(chick._frame.global_position.distance_to(stunt._shell.global_position)<.002,"air catch")
	stunt.reset()
	animal.fallen=false
	animal.cargo=false
	pose()
	var village:=animal._shell.duplicate() as MeshInstance3D
	root.add_child(village)
	village.visible=true
	village.position=Vector3(4,4,-202)
	chick.at_nest=village
	chick.update(STEP,1,0,1,0,0,4)
	check(chick._frame.visible and chick._frame.global_position.is_equal_approx(village.position),"nursery")
	check(not chick._fruit.visible,"no loose prop")
	village.visible=false
	chick.update(STEP,1,0,1,0,0,4)
	check(not chick._frame.visible,"handoff to full hatchling")
	chick.reset()
	animal.cargo=true
	pose()
	check(animal._shell.visible and animal._shell.mesh==mesh,"reset")
	chick.update(STEP,2,0,1,0,0,-1)
	check(chick._babies[1].visible and not chick._babies[0].visible,"amber")
	if failures==0: print("CHICK OK · palm, helmet, shell, both markings, sneeze, recovery, nest, restart")
	quit(1 if failures>0 else 0)
