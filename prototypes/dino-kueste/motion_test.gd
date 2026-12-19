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
		m.wind=sin(tick*.18)
		m.baby_movement=Vector2(sin(tick*.11),cos(tick*.21))
		m.cargo_offset=cos(tick*.079)
		m.startle=1.0 if tick%700<17 else 0
		if tick%185==2: m.tail_hit(cos(tick*.034))
		m.advance(STEP,sin(tick*.1),sin(tick*.023),cos(tick*.035),tick%18<11,true,tick%75==0,false)
		stable=stable and m.tension.is_finite() and m.tension[m.tension.min_axis_index()]>=0 and absf(m.saddle_slide)<=1
		stable=stable and m.rig_angles.is_finite() and m.pressure.is_finite() and absf(m.pitch_body)<.79 and absf(m.tail_force)<=.95
		min_gap=minf(min_gap,m.y-Model.Island.surface(m.travel,m.x))
	check(stable,"joint limits under repeated thrust, stirrup, tail and cargo impulses")
	check(min_gap>=-.001,"bank contact does not tunnel")

func brake(v:float,cargo:bool,on_ice:=false) -> Vector2:
	var m:=Model.new()
	m.reset_at(158.0 if on_ice else 2.0)
	if on_ice: m.x-=3
	m.speed=v
	m.loaded=cargo
	var low:=0.0
	for tick in 360:
		m.advance(STEP,-1,0,0,false,false,false,false)
		low=minf(low,m.pitch_body)
		if m.speed<.001: break
	check(m.speed==0,"full stop")
	return Vector2(m.distance,low)

func momentum() -> void:
	var unloaded:=brake(6,false)
	var cargo:=brake(6,true)
	var slow:=brake(3,true)
	var ice:=brake(6,true,true)
	check(cargo.x>unloaded.x and cargo.x>3.5*slow.x and ice.x>cargo.x*3,"braking distance reflects mass, kinetic energy and available friction")
	var m:=Model.new()
	for i in 46: m.advance(STEP,1,0,0,false,false,false,false)
	check(cargo.y<-.08 and m.pitch_body>.10 and m._squat>.06,"front dive under braking and rear squat on acceleration")

func planning() -> void:
	var m:=Model.new()
	m.reset_at(40)
	m.floor_probe=func(_s:float,_x:float)->float: return 1.0
	m.stride_speed=4.5
	var nominal:=m.x-.44
	var stone:=func(_s:float,across:float)->float: return .16 if absf(across-nominal)<.12 else 0.0
	m.obstacle_probe=stone
	m._choose_step(0,.71,1)
	m._choose_step(1,.71,1)
	m._choose_step(0,.99,1)
	m._choose_step(1,.99,1)
	var planted:=m.footholds[0]
	check(absf(planted.x)>.12 and absf(planted.x)<=.20 and m.footholds[1]==Vector2.ZERO,"one front foot steps around the rock")
	m.obstacle_probe=Callable()
	m._choose_step(0,.2,1)
	check(m.footholds[0]==planted,"planned contact stays fixed")
	m._choose_step(0,.54,1)
	m._choose_step(0,.82,1)
	check(m.footholds[0]==Vector2.ZERO,"toe released for next clear step")

func rigging() -> void:
	var m:=Model.new()
	m.loaded=true
	m.baby_movement=Vector2(1,.25)
	for tick in 50: m.advance(STEP,-1,0,0,false,false,false,false)
	check(m.tension.y>m.tension.x and m.tension.y>m.tension.w and m.tension.z<m.tension.w,"front right strap takes the largest load")
	check(absf(m.tension.dot(Vector4.ONE)-4.0)<.01,"four straps carry the same total at rest")
	check(m.normal_load.y>m.normal_load.x and m.balance>0,"baby mass reaches the ground and rider")
	m.baby_movement=Vector2(-1,0)
	m.advance(STEP,-1,0,0,false,false,false,false)
	check(m.tension.y>m.tension.x,"the basket resists reversal")
	for tick in 42: m.advance(STEP,-1,0,0,false,false,false,false)
	check(m.tension.y<m.tension.x and m.balance<0,"the corner straps recover")
	m.reset_at(14)
	m.speed=5
	var min_tension:=4.0
	var max_tension:=4.0
	for tick in 75:
		m.advance(STEP,0,0,0,false,false,tick==1,false)
		var total:=m.tension.dot(Vector4.ONE)
		if m.airborne: min_tension=minf(min_tension,total)
		elif tick>1: max_tension=maxf(max_tension,total)
	check(min_tension<1.0 and max_tension>4.5,"straps relax in flight and take up load on landing")
	m.reset_at(3)
	for tick in 120: m.advance(STEP,1,.95 if tick>89 else 0.0,0,false,false,false,true)
	var shift:=m.saddle_slide
	for tick in 270: m.advance(STEP,1,0,0,false,false,false,true)
	check(shift<-.3 and absf(m.saddle_slide)<.28,"girth catches a sliding saddle")
	m.reset_at(3)
	check(m.tension==Vector4.ONE and m.saddle_slide==0 and m.baby_movement==Vector2.ZERO,"checkpoint clears strap and girth reactions")
	var travel:=PackedFloat32Array()
	for gust in [-1,0,1]:
		m.reset_at(3)
		m.wind=gust
		for tick in 160: m.advance(STEP,1,0,0,false,false,false,false)
		travel.append(m.x)
	check(travel[0]+.18<travel[1] and travel[2]>.18+travel[1],"wind pushes both ways")
	m.reset_at(3)
	m.wind=1
	var parked:=m.x
	for tick in 45: m.advance(STEP,-1,0,0,false,false,false,false)
	check(m.x==parked,"lateral wind does not drag a planted animal")

func leap(hold:bool) -> Vector2:
	var m:=Model.new()
	m.reset_at(15)
	m.floor_probe=func(_s:float,_x:float)->float: return 0.0
	m.speed=4.6
	m.y=0
	var origin:=0.
	var loaded:=false
	var flight:=false
	for tick in 95:
		m.advance(STEP,0,0,0,false,false,tick==0 or hold,false)
		if not flight and not m.airborne and m.windup>.65: loaded=true
		if m.airborne and not flight:
			origin=m.distance
			flight=true
		if flight and not m.airborne:
			check(loaded,"hind legs visibly fold before takeoff")
			return Vector2(m.launch_speed,m.distance-origin)
	return Vector2.ZERO

func flow() -> void:
	var tap:=leap(false)
	var hold:=leap(true)
	check(tap.x>3 and hold.x>tap.x+.25 and hold.y>tap.y+.20,"longer preparation extends ballistic range")
	var m:=Model.new()
	m.reset_at(39)
	m.loaded=true
	m.speed=4.6
	var notices:=0
	for tick in 1350:
		var was:=m.saves
		m.advance(STEP,0,0,0,m.warning>0.38 and m.warning<3.0,false,false,true)
		if m.saves>was and m.perfect>0: notices+=1
		if m.travel>93: break
	check(notices==2 and m.streak==2 and m._rush>0 and m.expertise>.09,"manual timing unlocks speed chain and learns")
	m.crash()
	check(m.streak==0 and m.best_streak==2 and m.expertise>0,"crash ends chain but keeps personal progress")
	var compression:=Model.new()
	var recoil:=Model.new()
	for ride:Model in [compression,recoil]:
		ride.reset_at(128)
		ride.speed=4.6
		for i in 12: ride.advance(STEP,0,0,0,true,false,false,true)
	compression.bridge_probe=func(_s:float,_x:float)->Vector2: return Vector2(-.04,-.35)
	recoil.bridge_probe=func(_s:float,_x:float)->Vector2: return Vector2(-.04,.35)
	compression.advance(STEP,0,0,0,false,false,false,true)
	recoil.advance(STEP,0,0,0,false,false,false,true)
	check(recoil.spring>0 and compression.spring==0 and recoil.speed>compression.speed+.39,"only a rising plank pays back energy")
	for i in 15: recoil.advance(STEP,0,0,0,true,false,false,true)
	recoil.advance(STEP,0,0,0,false,false,false,true)
	check(recoil.spring<.6 and recoil.rebound==0,"one loaded section cannot be farmed by mashing")
	var base:=Model.new()
	var shortcut:=Model.new()
	for ride:Model in [base,shortcut]:
		ride.reset_at(62)
		ride.x-=2.7
		ride.fast_line=ride==shortcut
		for i in 110: ride.advance(STEP,0,0,0,false,false,false,false)
	check(shortcut.speed>base.speed+.6,"open inside line carries more speed")

func impressions() -> void:
	var m:=Model.new()
	m.reset_at(94)
	var fresh:=m._feet(STEP,0)
	m.track_probe=func(_s:float,_x:float)->Vector2: return Vector2(.025,0)
	var packed:=m._feet(STEP,0)
	m.track_probe=func(_s:float,_x:float)->Vector2: return Vector2(.056,.9)
	var wet:=m._feet(STEP,0)
	check(wet<fresh-.08 and packed>fresh+.08,"old tracks grip until flooded or deep")
	m.reset_at(69)
	m.x+=6.5
	m.water_probe=func(_s:float,_x:float)->float: return .84
	m._feet(STEP,0)
	check(absf(m.water-.84)<.001,"live ford tide changes drag")
	m.reset_at(5)
	var edge:=m.x
	m.floor_probe=func(s:float,x:float)->float: return .16 if s>5 and x<edge else .0
	for i in 48: m.advance(STEP,-1,0,0,false,false,false,true)
	check(m.suspension.x>m.suspension.y+.04 and absf(m.suspension.x)<.141,"independent compression at raised front foot")
	m.reset_at(15)
	check(m.suspension==Vector4.ZERO and m.spring==0 and m.windup==0,"reset clears strut and bridge energy")
	var shakes:=Vector2.ZERO
	for i in 2:
		m=Model.new()
		m.expertise=float(i)
		m.tail_hit(1)
		for tick in 60:
			m.advance(STEP,-1,0,0,false,false,false,true)
			shakes[i]+=absf(m._rock)
	check(shakes.y<shakes.x,"experience damps recoil")

func _init() -> void:
	flow()
	impressions()
	momentum()
	planning()
	rigging()
	surface_loads()
	attitude()
	modes()
	endurance()
	print("MOTION ", "OK" if failures==0 else "FAILED", " · ",checks," checks, ",failures," failures")
	quit(1 if failures>0 else 0)
