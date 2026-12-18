extends SceneTree
# Pose-level regressions. Run with godot --headless --script trike_test.gd.
const Trike = preload("res://trike.gd")
const STEP := 1.0/60
var d := Trike.new()
var failures := 0
var checks := 0

func check(ok:bool,detail:String) -> void:
	checks+=1
	if not ok:
		printerr("FAIL ",detail)
		failures+=1

func _initialize() -> void:
	call_deferred("_test")

func idle(frames:int) -> void:
	for i in frames:
		d.pose(STEP,0,0,0,0,0,0,Vector4.ZERO)

func _test() -> void:
	root.add_child(d)
	d.cargo=true
	d.traction=Vector4.ONE
	d.gait_name="walk"
	var lock:=Vector3.ZERO
	var drift:=0.0
	var strikes:=0
	for k in 84:
		var s:=k*.0475
		d.position.z=-s
		d.rotation.y=.001*k
		for i in 4: d.foot_probe(i,STEP,s,2.85)
		d.pose(STEP,s,2.85,0,0,0,0,Vector4.ZERO)
		if k>=59 and d.touchdown[0]:
			strikes+=1
			lock=d.to_global(d.foot_position(0))
		if strikes>0 and d._anchored[0]:
			drift=maxf(drift,lock.distance_to(d.to_global(d.foot_position(0))))
	check(strikes==1 and drift<.002,"loaded left forefoot holds through yaw")
	d.clear_motion()
	d.position=Vector3.ZERO
	d.rotation=Vector3.ZERO
	d.gait_name="idle"
	d.tail_force=.58
	idle(1)
	var initial:=d._tail_angle.x
	idle(30)
	check(initial<.05 and d._tail_angle.x>.27,"tail resists a sudden turn")
	d.tail_force=0
	var original:=d._body.mesh
	d.set_markings(1)
	check(d._body.mesh!=original and d._crest_variants[0].visible,"pigment switch")
	d.set_markings(0)
	check(d._body.mesh==original,"pristine mesh restored")
	d.wetness=1
	d.dirt=.78
	d.cracks=Vector4(0,.1,.4,.7)
	d.egg_health=60
	idle(2)
	check(d._spatter[3].get_shader_parameter("water")>.99 and d._spatter[4].get_shader_parameter("clay")>.77,"wet feet and muddy rider")
	for zone in 4:
		for i in 3:
			check(d._cracks[zone*3+i].visible==(i<zone),"progressive shell damage %d.%d"%[zone,i])
	d.wetness=0
	d.dirt=0
	d.reaching=1
	d.attend=1
	idle(53)
	check(d._spatter[4].get_shader_parameter("clay")==0,"coat rinsed")
	check(d._arms[5].global_position.distance_to(d._basket.to_global(Vector3(.248,.38,-.226)))<.02,"right hand touches nest")
	d.reaching=0
	d.attend=0
	d.helmet=1
	idle(60)
	check(d._arms[5].global_position.distance_to(d._helmet.to_global(Vector3(.151,.169,-.18)))<.02,"right hand pushes helmet up")
	d.helmet=0
	d.branch_grip=Vector3(-.39,2.25,-.26)
	idle(40)
	check(d._arms[2].global_position.distance_to(d.branch_grip)<.02,"left hand reaches branch")
	d.branch_grip=Vector3.ZERO
	d.fallen=true
	d.fallen_hand=0
	d.fallen_grip=Vector3(-.7,2.12,-.07)
	idle(20)
	check(d._halter[5].distance_to(d.fallen_grip)<.001,"rein follows ragdoll grip")
	d.fallen=false
	d.fallen_hand=-1
	d.mount=0
	d.trust=.55
	idle(156)
	check(d._arms[2].global_position.distance_to(d._head.to_global(Vector3(-.18,.023,-.917)))<.05,"nose rub")
	d.trust=1
	idle(270)
	check(d._rest>.98 and d._blink<.08,"trust and rest")
	d.clear_motion()
	d.trust=0
	idle(156)
	check(d._pet==0 and d._rest==0,"shy response")
	d.mount=1
	d.set_hatchling(true)
	idle(1)
	check(not d._pilot.visible and not d._saddle.visible and not d._scar.visible,"juvenile without gear")
	print("TRIKE · %d checks, %d failures"%[checks,failures])
	quit(1 if failures>0 else 0)
