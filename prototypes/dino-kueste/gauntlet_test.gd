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

func _ride(course:int,skilled:bool,weather:=0,sprint_only:=false):
	j.trust=55
	j.memory=0
	j.reset(false)
	world.configure_route(course,weather)
	trial.configure(true,course,j,false)
	var r:=j.ride
	for i in 4200:
		var s:=r.travel
		var goal:=trial._station(trial.passed) if trial.passed<Trial.COUNT else Vector2(220,0)
		var remaining:=goal.x-s
		var turn:=0.
		var jump:=false
		var rise:=false
		var sprint:=sprint_only
		if skilled:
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
		j.advance(STEP,0.,turn,0.,rise,sprint,jump,false)
		trial.tick(STEP,j)
		world.bridge(r.travel,0. if r.airborne else .58+.25*r.speed/8+.17*r.compression,r.offset,r.pressure,r.heading)
		world.follow(r,false,STEP)
		world._process(STEP)
		if before<trial.passed:
			check(is_equal_approx(absf(trial.flash),1.),"one pulse per outcome")
		if j.arrived or j.stage=="lost":break
	print("TRIAL ",course," skilled ",skilled," · ",trial.hits,"/5, ",r.elapsed," seconds, ",j.health," health, ",r.travel," metres")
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
	_ride(Trial.FIRE,false,1,true)
	_boundaries()
	print("GAUNTLET · ",fails," failures")
	quit(1 if fails else 0)
