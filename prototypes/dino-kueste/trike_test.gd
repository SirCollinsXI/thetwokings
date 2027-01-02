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
	d.clear_motion()
	_test_acting()
	_test_touch()
	d.set_hatchling(true)
	idle(1)
	check(not d._pilot.visible and not d._saddle.visible and not d._scar.visible,"juvenile without gear")
	print("TRIKE · %d checks, %d failures"%[checks,failures])
	quit(1 if failures>0 else 0)

func _test_acting() -> void:
	d.cargo=true
	d.focus=1
	idle(1)
	check(d._eyes_goal>d._nose_goal and d._nose_goal>d._attention,"gaze leads neck")
	d.focus=0
	d.footholds=[Vector2(.11,-.08),Vector2.ZERO,Vector2.ZERO,Vector2.ZERO]
	idle(1)
	check(absf(d.foot_position(0).x+.33)<.002,"selected foothold drives foreleg")
	d.saddle_slide=1
	d.tension=Vector4(1.0,1.3,1.4,.6)
	idle(2)
	check(d._straps.size()==4 and d._saddle.rotation.z<-.1,"saddle shift and four straps")
	check(d._straps[3].scale.x>d._straps[1].scale.x,"loaded straps contract")
	d.dirt=1
	d.wetness=0
	idle(180)
	check(d._dry_clay>.61,"surface crust")
	d.wetness=1
	idle(60)
	check(d._dry_clay==0,"crust dissolves")
	d.intent="joy"
	idle(22)
	check(d._hop>.10 and d.foot_position(2).y>.085,"delighted hop")
	d.clear_motion()
	d.focus=0
	d.dirt=0
	d.wetness=0
	var nest:=Vector3(1.34,.025,-1.87)
	var lifted:=Vector3.ZERO
	var gap:=0.0
	var finite:=true
	var visible:=false
	var max_step:=0.0
	var last:=Vector3.ZERO
	var nose:=Vector3.ZERO
	var inhale:=0.0
	var sneeze:=0.0
	for k in 720:
		var t:=k*STEP
		d.pose(STEP,200,0,0,0,0,0,Vector4.ZERO)
		var egg:=lifted+Vector3.UP*.27*smoothstep(1.9,2.31,t)
		egg=egg.lerp(Vector3(1.11,1.22,.47),smoothstep(2.28,2.80,t))
		egg=egg.lerp(Vector3(1.35,1.08,-1.34),smoothstep(2.78,3.65,t))
		egg=egg.lerp(nest+Vector3(0,.39,.68),smoothstep(3.62,4.0,t))
		d.finale(t,egg,nest,STEP)
		if t<=1.9: lifted=d._shell.global_position
		var hands:=d._arms[2].global_position.lerp(d._arms[5].global_position,.5)
		if t>=1.9 and t<4.0: gap=maxf(gap,hands.distance_to(egg+Vector3.DOWN*.108))
		if k>0: max_step=maxf(max_step,last.distance_to(hands))
		last=hands
		finite=finite and d.snout_world().is_finite() and hands.is_finite()
		visible=visible or d._shell.visible
		if k==468: nose=d.snout_world()
		if k==598: inhale=d.snout_world().y
		if k==609: sneeze=d.snout_world().y
	check(finite and max_step<.13,"continuous handoff")
	check(not visible,"no second shell")
	check(gap<.012,"shell cradled by both palms throughout transfer")
	check(nose.distance_to(Vector3(.64,.56,-1.93))<.15,"nose-to-nose meeting point")
	check(inhale-sneeze>.27,"counter-sneeze")
	d.finale_reset()
	idle(2)
	check(d._shell.visible and d._pilot.position.y>1.75,"return to saddle")

func _test_touch()->void:
	d.clear_motion()
	d.wetness=1.
	idle(1)
	var a:=d._horn_bead(0,.1)
	var b:=d._horn_bead(0,.95)
	check(a.y>b.y and a.z<b.z and d._bead_batch.visible,"rain tracks the horn towards the brow")
	idle(10)
	check(d._fall_time.y>0 and d._beads.get_instance_transform(1).origin.is_finite(),"rain leaves the horn")
	d.wetness=0
	idle(1)
	check(not d._bead_batch.visible,"dry horns")
	check(d._pads.instance_count==5 and d._pads.get_instance_color(1).a>.35,"four paw shadows and jaw")
	var at:=d._body.position.y
	d.windup=1.
	idle(1)
	check(d._body.position.y<at-.20 and d.foot_position(0).y==0,"wind-up keeps paws planted")
	d.windup=0.
	d.suspension=Vector4(.12,-.12,.06,-.06)
	idle(1)
	check(d._muscles[1].position.y>d._muscles[0].position.y+.09 and d.foot_position(0).y==0,"independent shoulders")
	d.suspension=Vector4.ZERO
	d.tap_gap=.28
	for t:float in [.073,.353]:
		d.tap_time=t
		idle(1)
		check(d.foot_position(1).y>.168 and d.foot_position(0).y==0,"echo with one forefoot")
		d.tap_time+=.074
		idle(1)
		check(d.foot_position(1).y==0,"echo between beats")
	d.tap_time=-1
	d.care=1.
	idle(31)
	check(d._head.rotation.y< -1.32 and d._nostrils.scale.y>1.3,"looks back and sniffs")
	d.care=0.
	idle(80)
	check(absf(d._head.rotation.y)<.22,"faces forward again")
	d.clear_motion()
	d._seat(STEP,Vector3.ZERO,1.,0.)
	var novice:=d.lean_velocity.x
	d.clear_motion()
	d.expertise=1.
	d._seat(STEP,Vector3.ZERO,1.,0.)
	check(d.lean_velocity.x<.66*novice,"expert catches shock earlier")
	d.clear_motion()
	var nest:=Vector3(1.34,.025,-1.87)
	for t:float in [7.95,8.52,15.25,15.52,16.46]:
		idle(1)
		d.finale(t,nest,nest,STEP)
		if t<8.:
			check(d.squish>.99 and d._spatter[7].get_shader_parameter("press")>.99,"contact compression")
			check(absf(d._head.to_local(d.snout_world()).z+1.036)<.001,"snout tracks compressed tip")
		elif t<9.: check(d.squish==0.,"nose rebounds")
		elif t<15.4: check(d.foot_position(1).y>.35,"foot lifts before shadow")
		elif t<16.: check(d.foot_position(1).distance_to(Vector3(.88,.235,-1.69))<.002,"stamp reaches nest surface")
		else: check(d.foot_position(1).distance_to(Vector3(.44,0,-.75))<.002,"step back from nest")
	d.finale_reset()
