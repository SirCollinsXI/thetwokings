extends SceneTree
# Contact/load, rider and articulated-body regressions for the current coast.
const Model=preload("res://roam.gd")
const STEP:=1.0/60
var checks:=0
var failures:=0

func check(passed:bool,description:String) -> void:
	checks+=1
	if not passed:
		printerr("FAIL ",description)
		failures+=1

func standing(s:float,across:=0.0,load:=0.0,shift:=0.0) -> Model:
	var m:=Model.new()
	m.reset_at(s)
	m.x+=across
	m.loaded=true
	m.extra_load=load
	m.cargo_offset=shift
	for i in 45: m.advance(STEP,-1,0,0,false,false,false,false)
	return m

func surface_loads() -> void:
	var sand:=standing(10)
	var clay:=standing(94)
	var rock:=standing(78)
	var ice:=standing(165,-3)
	var gravel:=standing(43)
	var wood:=standing(134)
	var water:=standing(67,7.8)
	check([sand.material,clay.material,rock.material,ice.material,gravel.material,wood.material,water.material]==["sand","clay","rock","ice","gravel","bridge","water"],"terrain at each sample")
	check(clay.sink_depth.x>sand.sink_depth.x and sand.sink_depth.x>gravel.sink_depth.x and rock.sink_depth.x==0.0,"pressure indentation")
	check(ice.traction.x<clay.traction.x and gravel.traction.x<rock.traction.x,"ice and gravel grip")
	var extra:=standing(10,0,4,.85)
	var opposing:=standing(10,0,4,-.85)
	var expected:float=(Model.BODY_MASS+Model.RIDER_MASS+Model.BASKET_LOAD+4)*Model.GRAVITY
	check(absf(extra.normal_load.dot(Vector4.ONE)-expected)<.05,"sum of support force equals laden weight")
	check(absf(extra.pressure.dot(Model.STATIC_AREA)*1000.0-expected)<.05,"pressure times pad area")
	check(extra.pressure.y>opposing.pressure.y and extra.sway>opposing.sway and extra.balance>opposing.balance,"moving basket shifts support")
	check(wood.pressure.x>60 and wood.pressure.x<100,"standing scale in kPa")
	# Deliberately interrupt one forefoot with the edge of a slippery patch.
	var m:=Model.new()
	m.reset_at(154)
	m.x-=1.76
	m.heading=atan(Model.Island.center(155)-Model.Island.center(154))
	m.speed=7
	var lost:=false
	var recovered:=false
	for i in 110:
		var hand:=0.0 if m.skidding_foot<0 else (1.0 if m.skidding_foot%2==0 else -1.0)
		m.advance(STEP,1,0,hand,false,true,false,false)
		lost=lost or m.skidding_foot>=0
		recovered=recovered or m.slip_recovery>0
	check(lost and recovered,"one-foot skid and recovery")

func landing(lean:float) -> Vector3:
	var m:=Model.new()
	m.reset_at(21.0)
	m.loaded=true
	m.speed=5
	var peak_pitch:=0.0
	var unloaded:=true
	for i in 60:
		m.forward_lean=lean
		m.advance(STEP,0,0,0,false,false,i==0,false)
		if m.airborne:
			if absf(m.pitch_body)>absf(peak_pitch): peak_pitch=m.pitch_body
			unloaded=unloaded and m.pressure==Vector4.ZERO
		elif m.impact>0:
			check(unloaded and m.pressure.dot(Model.STATIC_AREA)>24.0,"unloaded in flight and loaded at impact")
			return Vector3(peak_pitch,m.impact,m.rope.x)
	return Vector3.ZERO

func attitude() -> void:
	var neutral:=landing(0)
	var nose_down:=landing(1)
	var nose_up:=landing(-1)
	check(nose_down.x<neutral.x and neutral.x<nose_up.x,"touch pitch control")
	check(neutral.y>0 and nose_up.y>neutral.y and nose_down.y>neutral.y,"level landing is softer")
	check(nose_up.z>nose_down.z,"pull and release both reins")
	var m:=Model.new()
	for i in 165: m.advance(STEP,0,0,0,false,false,false,true)
	for i in 41: m.advance(STEP,0,.9,.45,false,false,false,true)
	check(m.rope.y>m.rope.x and m.tail_force<-.12,"right rein and counter-rotating tail")
	var spin:=m.heading
	var tail:=m.tail_force
	m.tail_hit(1)
	for i in 12: m.advance(STEP,0,0,0,false,false,false,false)
	check(m.tail_force>tail and m.heading!=spin,"tail collision affects yaw")
	m.startle=1
	for i in 26: m.advance(STEP,0,0,0,false,false,false,true)
	check(m.rig_angles.is_finite() and m.rig_angles.x<m.rig_angles.z-.08,"head pitches separately")
	m.reset_at(28)
	check(m.rig_angles==Vector4.ZERO and m.tail_force==0 and m.normal_load==Vector4.ZERO,"checkpoint clears impulses")

func modes() -> void:
	var m:=Model.new()
	var seen:={}
	for i in 540:
		var drive:float=-1 if i<115 else 1
		var weight:float=-.85 if i>=96 and i<115 else 0
		m.exhausted=i>=410
		if i==390:m.crash()
		m.advance(STEP,drive,0,weight,false,i>=290,false,true)
		seen[m.gait_name]=true
		if i==93: check(m.travel<-.55 and m.stride_speed>.9,"reverse after braking")
		if i==113: check(m.x<-.2,"side step while stopped")
	m.reset_at(25)
	m.exhausted=false
	for i in 6:
		m.advance(STEP,1,0,0,false,true,false,true)
		seen[m.gait_name]=true
	for state in ["idle","reverse","side","creep","walk","trot","run","sprint","stumble","lunge","tired"]:
		check(seen.has(state),"gait "+state)
	m.reset_at(25)
	m.exhausted=false
	m.pursuit=true
	for i in 130:m.advance(STEP,-1,0,0,false,false,false,false)
	check(m.travel==25 and m.backpedal==0,"no reversing during rescue")

func endurance() -> void:
	var m:=Model.new()
	m.loaded=true
	var stable:=true
	var min_gap:=0.0
	for tick in 3600:
		m.forward_lean=sin(tick*.057)
		m.extra_load=3.0
		m.cargo_offset=cos(tick*.079)
		m.startle=1.0 if tick%700<17 else 0
		if tick%185==2: m.tail_hit(cos(tick*.034))
		m.advance(STEP,sin(tick*.1),sin(tick*.023),cos(tick*.035),tick%18<11,true,tick%75==0,false)
		stable=stable and m.rig_angles.is_finite() and m.pressure.is_finite() and absf(m.pitch_body)<.79 and absf(m.tail_force)<=.95
		min_gap=minf(min_gap,m.y-Model.Island.surface(m.travel,m.x))
	check(stable,"joint limits under repeated thrust, stirrup, tail and cargo impulses")
	check(min_gap>=-.001,"bank contact does not tunnel")

func _init() -> void:
	surface_loads()
	attitude()
	modes()
	endurance()
	print("MOTION ", "OK" if failures==0 else "FAILED", " · ",checks," checks, ",failures," failures")
	quit(1 if failures>0 else 0)
