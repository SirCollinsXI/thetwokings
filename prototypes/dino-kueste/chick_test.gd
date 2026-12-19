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
	for action in ["hiccup","bite","sit","copy","hide","sleep","grip","wave","kiss","roar","look"]:
		chick.act=action
		chick.tilt=.63
		chick.intensity=1
		chick.lens=animal._shell.to_global(Vector3(.13,.41,.8))
		for k in 18:
			chick.update(STEP,1,0,1,0,0,4)
			check(chick.face_point.is_finite() and chick.body_world().is_finite(),"acting "+action)
		if action=="kiss": check(chick.face_point.distance_to(chick.lens)<.001,"nose prints lens")
		if action=="hide": check(chick._pivot.rotation.x>-.68,"sheltering")
		if action=="sleep": check(chick._babies[0].get_node("Lookout/Eyes").scale.y<.09,"asleep")
	chick.act="normal"
	chick.intensity=0
	chick.inhale=0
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
	village.visible=false
	var basket:=chick._frame.global_transform
	village.global_transform=basket
	var nest:=basket.origin+Vector3(1,-1.92,-1.87)
	var shell:=Transform3D(Basis(Vector3.UP,PI),nest+Vector3(0,.39,.68))
	var parent:=nest+Vector3(-.64,.6,-.43)
	var same_body:=chick._babies[0].get_instance_id()
	chick.at_nest=village
	var previous:=chick.body_world()
	var spray_again:=false
	var max_move:=0.0
	for k in 780:
		var t:=k*STEP
		village.global_transform=basket.interpolate_with(shell,smoothstep(.35,3.8,t))
		chick.update(STEP,1,0,1,0,0,4)
		chick.finale(t,1,nest,parent,STEP)
		check(chick._frame.visible and chick._frame.global_position.is_equal_approx(village.position),"moving cradle")
		check(not chick._fruit.visible and not animal._shell.visible,"no loose prop")
		check(chick._babies[0].get_instance_id()==same_body and chick._babies[0].is_visible_in_tree() and not chick._babies[1].visible,"same individual")
		check(chick._frame.get_node("Cup").is_visible_in_tree(),"empty shell remains")
		if k>0: max_move=maxf(max_move,previous.distance_to(chick.body_world()))
		if k==472: check(chick.face_point.distance_to(parent)<.004,"snouts meet")
		if t>9.02 and t<9.36: spray_again=spray_again or chick._drops[2].visible
		previous=chick.body_world()
	check(max_move<.074,"continuous body motion")
	check(spray_again and not chick._drops[2].visible,"sneeze in village")
	check(chick.body_world().distance_to(nest+Vector3.UP*.276)<.10,"back in nest")
	check(chick._babies[0].get_node("Rump").visible,"legs unfolded")
	chick.reset()
	animal.cargo=true
	pose()
	check(animal._shell.visible and animal._shell.mesh==mesh,"reset")
	chick.update(STEP,2,0,1,0,0,-1)
	check(chick._babies[1].visible and not chick._babies[0].visible,"amber")
	if failures==0: print("CHICK OK · both markings, 11 gestures, recovery, continuous handoff, first steps, nose tap, two sneezes, reset. Largest body step ",max_move)
	quit(1 if failures>0 else 0)
