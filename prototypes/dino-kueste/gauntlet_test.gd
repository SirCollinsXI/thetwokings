extends SceneTree
# Run the three routes with real ground contact, rider input and expedition
# rules. No teleportation, time scaling or gear upgrades during a full ride.
const Trial=preload("res://gauntlet.gd")
const Expedition=preload("res://expedition.gd")
const Trike=preload("res://trike.gd")
const Stunt=preload("res://stunt.gd")
const STEP:=1.0/60
var trial:=Trial.new()
var world:=Trial.Island.new()
var dino:=Trike.new()
var stunt:=Stunt.new()
var j:=Expedition.new(world,dino,stunt)
var fails:=0

func check(passed:bool,info:String):
	if passed: return
	fails+=1
	printerr("GAUNTLET FAIL ",info)

func _initialize():
	call_deferred("_test")

func _ride(course:int,skilled:bool,weather:=0,sprint_only:=false,touch:=false):
	j.trust=55
	j.memory=0
	j.reset(false)
	world.configure_route(course,weather)
	trial.configure(true,course,j,false)
	var r:=j.ride
	var latest_tap:=-1
	var tap_end:=0
	var action_at:=-1
	var stick:=0.
	for i in 4200:
		var s:=r.travel
		var goal:=trial._station(trial.passed) if trial.passed<Trial.COUNT else Vector2(220,0)
		var remaining:=goal.x-s
		var turn:=0.
		var jump:=false
		var rise:=false
		var sprint:=sprint_only
		var weight:=0.
		if touch:
			# Tap the indicated lane for 160 ms, then let go. Use a
			# typical reaction delay after a jump or sprint prompt.
			if latest_tap!=trial.passed and trial.distance>0 and trial.distance<=10 and r.loaded:
				latest_tap=trial.passed
				tap_end=i+roundi(.16/STEP)
				stick=trial.target
			r.lane_input=i<tap_end
			turn=stick if r.lane_input else 0.
			r.auto_lean=course!=Trial.FIRE
			weight=.82*turn if r.auto_lean else .46*sin(s*.26)
			if action_at<0 and trial.flash==0 and trial.cue in ["jump","speed"]:
				action_at=i+roundi(.23/STEP)
			if action_at>=0 and i>=action_at:
				jump=course==Trial.ROOTS and i<action_at+8
				sprint=course==Trial.FIRE
			rise=jump or r.airborne
		elif skilled:
			if course==Trial.ROOTS:
				jump=remaining>0 and remaining<r.speed*.42
				rise=jump or r.airborne
			else:
				# Short joystick pulses. Release for the guide to straighten
				# up. Return to the trail between gates.
				sprint=course==Trial.FIRE and remaining>0 and remaining<8.
				var target:=goal.y-world.route_ideal(goal.x) if remaining<13. and s>13. else 0.
				var line:=r.offset-world.route_ideal(s)
				if i%30<15 and absf(line-target)>.28:
					turn=clampf((target-line)*.58,-.87,.87)
		var before:=trial.passed
		dino.position=Vector3(r.x,r.y,-r.travel)
		dino.rotation.y=-r.heading
		j.advance(STEP,0.,turn,weight,rise,sprint,jump,false)
		trial.tick(STEP,j)
		world.bridge(r.travel,0. if r.airborne else .58+.25*r.speed/8+.17*r.compression,r.offset,r.pressure,r.heading)
		world.follow(r,false,STEP)
		world._process(STEP)
		if before<trial.passed:
			action_at=-1
			check(is_equal_approx(absf(trial.flash),1.),"one pulse per outcome")
			if touch: check(trial.cue=="hit","touch course %d gate %d: %s"%[course,before+1,trial.cue])
		if j.arrived or j.stage=="lost":break
	print("TRIAL ",course," skilled ",skilled," touch ",touch," · ",trial.hits,"/5, ",r.elapsed," seconds, ",j.health," health, ",r.travel," metres")
	if sprint_only:
		check(trial.hits<4,"holding sprint cannot earn the reward")
		return
	check(j.arrived,"safe delivery")
	check(trial.passed==5 and trial.distance==-1,"all five gates attempted")
	check(trial.hits==(5 if skilled else 0),"skill distinguishes runs")

func _boundaries():
	# Check forward crossing, direction cue, resource limits and checkpoint
	# rollback in isolation, independent of the full-ride input test.
	j.reset(false)
	world.configure_route(Trial.SLALOM,1)
	trial.configure(true,Trial.SLALOM,j,false)
	check(trial.lane==-1 and trial.distance==23,"first left cue")
	var r:=j.ride
	r.loaded=true
	j.energy=90
	r.offset=-2.
	r.travel=22.95
	trial.tick(STEP,j)
	r.travel=23.05
	trial.tick(STEP,j)
	check(trial.hits==1 and j.energy==100 and trial.lane==1,"reward")
	r.travel=22.
	trial.tick(STEP,j)
	r.travel=24.
	trial.tick(STEP,j)
	check(trial.hits==1 and trial.passed==1,"no second credit after reversing")
	r.travel=48.2
	trial.tick(STEP,j)
	check(trial.hits==1 and j.energy==88 and trial.flash<0,"miss")
	r.travel=68.2
	trial.tick(STEP,j)
	r.travel=97.2
	trial.tick(STEP,j)
	r.reset_at(72.)
	trial.configure(true,Trial.SLALOM,j,true)
	check(trial.hits==2 and trial.passed==3 and trial.distance==25,"checkpoint rollback")
	trial.configure(false,Trial.SLALOM,j,false)
	check(not trial.visible and not trial.active and trial.hits==0,"normal mode clears the trial")
	r.reset_at(112.)
	trial.configure(true,Trial.FIRE,j,true)
	check(trial.hits==0 and trial.passed==4 and trial.distance>0,"new course cannot inherit progress")
	check(trial.get_child_count()==5,"markers reused")

func _cross(course:int,side:float,speed:float,height:float,reason:String,color:int,assisted:=true):
	# Cross half way through a frame. The off-axis movement afterwards,
	# landing or braking must not be used to overturn the line result.
	j.reset(false)
	j.assisted=assisted
	world.configure_route(course,1)
	var g:Vector2=Trial.TRACKS[course][0]
	var r:=j.ride
	r.loaded=true
	r.travel=g.x-speed*STEP*.5
	r.offset=g.y+side-.02
	r.speed=speed+.04
	r.jump_height=height+.015
	r.pursuit=reason=="fall"
	trial.configure(true,course,j,false)
	var marker:=trial._markers[0]
	check(marker.material_override==trial._materials[Trial.APPROACH],"pending gate")
	r.travel=g.x+speed*STEP*.5
	r.offset+=.04
	r.speed-=.08
	r.jump_height-=.03
	trial.tick(STEP,j)
	check(trial.cue==reason and trial.hits==int(reason=="hit"),"crossing "+reason)
	check(marker.material_override==trial._materials[color],"colour "+reason)
	check(not trial._materials[color].vertex_color_use_as_albedo,"clear result")
	for i in 12: trial.tick(STEP,j)
	check(trial.cue==reason and marker.visible and marker.scale.x==1.,"fixed posts and reason "+reason)
	for i in 60: trial.tick(STEP,j)
	check(trial.flash==0 and trial.cue=="" and not marker.visible,"cleared after result")
	j.assisted=true

func _feedback():
	_cross(0,Trial.HALF_WIDTH[0],8.,.1,"hit",Trial.HIT)
	_cross(0,-Trial.HALF_WIDTH[0]-.01,4.,.1,"left",Trial.MISSED,false)
	_cross(0,Trial.HALF_WIDTH[0]+.01,8.,.1,"right",Trial.MISSED)
	_cross(0,0.,4.,.1,"fall",Trial.MISSED)
	_cross(1,0.,4.,.205,"hit",Trial.HIT,false)
	_cross(1,0.,4.,.195,"jump",Trial.PARTIAL)
	_cross(2,0.,6.11,.1,"hit",Trial.HIT)
	_cross(2,0.,6.09,.1,"speed",Trial.PARTIAL,false)
	j.reset(false)
	world.configure_route(Trial.ROOTS,1)
	var r:=j.ride
	r.loaded=true
	r.travel=19.
	r.offset=.65
	r.speed=3.
	trial.configure(true,Trial.ROOTS,j,false)
	check(trial.cue=="approach","wait at a walk")
	r.speed=8.
	trial.tick(STEP,j)
	check(trial.cue=="jump","earlier cue at a sprint")
	r.travel=23.
	trial.configure(true,Trial.ROOTS,j,false)
	r.travel+=.04
	trial.tick(STEP,j)
	check(trial.passed==1 and trial.cue=="jump" and trial.flash<0,"start exactly at line")

func _test():
	root.add_child(world)
	world.set_process(false)
	root.add_child(stunt)
	stunt.surface=world.floor_at
	stunt.terrain_type=Trial.Island.material_at
	stunt.hazards=world.dangers
	root.add_child(dino)
	dino.floor_query=world.floor_at
	root.add_child(trial)
	for route in 3:
		_ride(route,true)
		_ride(route,false)
		_ride(route,true,1,false,true)
	_ride(Trial.FIRE,false,1,true)
	_boundaries()
	_feedback()
	print("GAUNTLET · ",fails," failures")
	quit(1 if fails else 0)
