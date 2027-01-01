extends RefCounted
## Smaragdküste's motion model. Metres, seconds, fixed 60 Hz. World +X is right.
## Heading zero looks down -Z. Positive steering rotates towards +X.
const Island = preload("res://world.gd")
const BUMPS := [44.0,92.0,123.0,146.0,177.0]
const STAGGER := [0.0,0.5,0.25,0.75]
const STRIDE := 2.85
const GRAVITY := 9.81
const BODY_MASS := 2350.0
const RIDER_MASS := 65.0
const BASKET_LOAD := 19.0

var travel := 0.0
var x := 0.0
var offset := 0.0
var speed := 0.0
var heading := 0.0
var distance := 0.0
var steer := 0.0
var roll := 0.0
var balance := 0.0
var stand := 0.0
var compression := 0.0
var jump_height := 0.0
var airborne := false
var saves := 0
var saved := 0.0
var mud := 0.0
var elapsed := 0.0
var warning := 44.0
var landing := 0.0
var bump := 0.0
var impact := 0.0
var impact_kind := ""
var slip := 0.0
var traction := Vector4.ONE
var collision := false
var y := 0.0
var loaded := false
var agile := false
var sway := 0.0
var refused := false
var launch_speed := 0.0
var water := 0.0
var vertical := 0.0
var gait := 0.0

# Joint order is skull, neck, thorax, pelvis. Pitch angles in radians.
# The lateral tail is a fifth, separately integrated rotational link.
const SEGMENT_KG := Vector4(405,245,800,585)
const TAIL_KG := 315.0
const STATIC_AREA := Vector4(.082,.082,.070,.070) # footprint, m²
const WALK := Vector4(0,.5,.25,.75)
const TROT := Vector4(0,.5,.5,1.0)
const RUN := Vector4(0,.33,.41,.8)
const SPRINT := Vector4(0,.22,.52,.67)
const LUNGE := Vector4(0,.17,.51,.63)
var forward_lean := 0.0
var extra_load := 0.0
var cargo_offset := 0.0
var startle := 0.0
var exhausted := false
var pursuit := false
var floor_probe: Callable
var obstacle_probe: Callable  # local relief above the surface, in metres
var track_probe: Callable # depth in metres, saturation 0..1
var water_probe: Callable # ford saturation including current tide
var bridge_probe: Callable # deck displacement and vertical velocity
var route_probe: Callable # auxiliary trail offset from centre, metres
var fast_line := false
var auto_jump := false
var suspension := Vector4.ZERO # compression of each leg (m), front L/R then rear
var expertise := 0.0
var streak := 0
var best_streak := 0
var perfect := 0.0
var windup := 0.0
var near_miss := 0.0
var rebound := 0.0 # short forgiveness while a loaded plank rebounds
var spring := 0.0
var _suspension_v := Vector4.ZERO
var _load_time := 0.0
var _spring_speed := 0.0
var _spring_lock := 0.0
var _tail_help := 0.0
var _jump_guided := false
var _rush := 0.0
var wind := 0.0 # signed gust intensity along world +X
var baby_movement := Vector2.ZERO # lateral and forward reach, normalized
var saddle_slide := 0.0 # signed fraction of 9 cm travel
var tension := Vector4.ONE # front L/R, rear L/R, relative to static quarter weight
var footholds: Array[Vector2] = [Vector2.ZERO,Vector2.ZERO,Vector2.ZERO,Vector2.ZERO]
var _plans: Array[Vector2] = [Vector2.ZERO,Vector2.ZERO,Vector2.ZERO,Vector2.ZERO]
var _scanned := [false,false,false,false]
var _saddle_rate := 0.0
var _strap_rate := Vector4.ZERO
var _wind_push := 0.0
var _load_arm := Vector2.ZERO
var _squat := 0.0

var rig_angles := Vector4.ZERO
var pitch_body := 0.0
var tail_force := 0.0 # yaw around the tail root, positive towards rider's right
var rope := Vector2.ZERO # left and right rein tension
var gait_name := "idle"
var stride_speed := 0.0
var stagger := WALK
var strafe := 0.0
var backpedal := 0.0
var material := "sand"
var pressure := Vector4.ZERO # kPa
var normal_load := Vector4.ZERO # N
var sink_depth := Vector4.ZERO # transient indentation in metres
var slip_recovery := 0.0
var skidding_foot := -1

var _rates := Vector4.ZERO
var _pitch_air := 0.0
var _pitch_rate := 0.0
var _tail_rate := 0.0
var _lengthwise_accel := 0.0
var _braking := 0.0
var _skid_time := 0.0
var _skid_delay := 0.0
var _drag := 0.0
var _incline := 0.0
var _lurch := 0.0
var _tumble := 0.0
var _impact_pitch := 0.0
var _tail_feedback := 0.0
var _shock := 0.0


var _yaw := 0.0
var _turn_limit := 0.0
var _tilt := 0.0
var _rock := 0.0
var _swing := 0.0
var _sink := 0.0
var _jump_down := false
var _up := false
var _release := 0.0
var _pending := 0.0
var _reason := ""
var _forward := 1.0
var _line := 0.0
var lane_input := false
var auto_lean := false
var _kick := 0.0
var _slide := 0.0
var _cooldown := 0.0
var _last_bump := -1
var _guided := false
var _auto_pad := false
var _press := 0.0

func _init() -> void:
	y = Island.surface(0.0,0.0)

func reset_at(s:float) -> void:
	# Return to a dry checkpoint without erasing the cargo or spending it twice.
	travel = clampf(s,-8.0,203.0)
	x = Island.center(travel)
	y = Island.surface(travel,x)
	offset=0.0; speed=0.0; heading=0.0; steer=0.0; roll=0.0; balance=0.0
	stand=0.0; compression=0.0; jump_height=0.0; airborne=false; saved=0.0
	mud=0.0; landing=0.0; impact=0.0; slip=0.0; traction=Vector4.ONE
	impact_kind=""; collision=false; sway=0.0; refused=false; launch_speed=0.0
	water=0.0; vertical=0.0; _yaw=0.0; _turn_limit=0.0; _tilt=0.0; _rock=0.0
	_swing=0.0; _sink=0.0; _jump_down=false; _up=false; _release=0.0
	_pending=0.0; _reason=""; _forward=1.0; _line=0.0; lane_input=false; _kick=0.0; _slide=0.0
	_cooldown=0.0; _last_bump=-1; bump=0.0; _guided=false; _auto_pad=false; _press=0.0
	rig_angles=Vector4.ZERO; pitch_body=0; tail_force=0; rope=Vector2.ZERO
	gait_name="idle"; stride_speed=0; stagger=WALK; strafe=0; backpedal=0
	material=Island.material_at(travel,x)
	pressure=Vector4.ZERO; normal_load=Vector4.ZERO; sink_depth=Vector4.ZERO
	slip_recovery=0; skidding_foot=-1
	_rates=Vector4.ZERO; _pitch_air=0; _pitch_rate=0; _tail_rate=0
	_lengthwise_accel=0; _braking=0; _skid_time=0; _skid_delay=0
	_drag=0; _incline=0; _lurch=0; _tumble=0; _impact_pitch=0
	_tail_feedback=0; _shock=0; pursuit=false; startle=0
	footholds.fill(Vector2.ZERO); _plans.fill(Vector2.ZERO); _scanned.fill(false)
	tension=Vector4.ONE; _strap_rate=Vector4.ZERO; _saddle_rate=0; saddle_slide=0
	_load_arm=Vector2.ZERO; _wind_push=0; wind=0; _squat=0; baby_movement=Vector2.ZERO
	suspension=Vector4.ZERO; _suspension_v=Vector4.ZERO; windup=0; _load_time=0
	near_miss=0; rebound=0; spring=0; _spring_speed=0; _spring_lock=0; _tail_help=0
	fast_line=false; streak=0; perfect=0; _rush=0; auto_jump=false; _jump_guided=false
	_warn()

# Portable parts: the same three constitutive laws run in core/roam.hpp.
static func grip_at(s:float, side:float) -> float:
	var wet := _mud(s,side)
	var ford := _water(s,side)
	var patch := 0.13*sin(s*3.1+side*2.7)*cos(.83*s-1.6*side)
	var dry := .89 if s>=122.0 and s<=148.0 else .97
	return clampf(dry-wet*(.57+patch)-ford*.46,.2,1.0)

static func _mud(s:float, side:float) -> float:
	return clampf(minf(s-85.0,103.0-s),0,1)*clampf((1.8-side)/.85,0,1)

static func _water(s:float, side:float) -> float:
	return clampf(minf(s-58.0,74.0-s),0,1)*clampf((side-6.6)/1.4,0,1)

static func takeoff(v:float, extension:float, grip:float, cargo:bool) -> float:
	# Running start and bent legs add impulse. Slippery feet limit push-off.
	var mass := BODY_MASS+RIDER_MASS+(BASKET_LOAD if cargo else 0.0)
	var push := (BODY_MASS+RIDER_MASS)*(2.25+.265*v+.28*extension)
	return push*(.68+.32*grip)/mass

static func severity(v:float, drop:float, cargo:bool) -> float:
	# Kinetic loading above the legs' passive shock absorption.
	var load := 1.0+(BASKET_LOAD/RIDER_MASS*.4 if cargo else 0.0)
	return clampf((.015+.014*v*v+.024*drop*drop)*load,0,1)

func _surface(s:float,across:float) -> float:
	if floor_probe.is_valid():
		return float(floor_probe.call(s,across))
	return Island.surface(s,across)

func _cargo_kg() -> float:
	return (BASKET_LOAD if loaded else 0.0)+clampf(extra_load,0.0,45.0)

func _unload() -> void:
	pressure=Vector4.ZERO
	normal_load=Vector4.ZERO
	sink_depth=Vector4.ZERO
	traction=Vector4.ZERO
	mud=0; water=0; _drag=0

# Independent damped struts follow local relief and load, including the
# rebound when a foot leaves the ground. Constrain travel, not contact force.
func _struts(dt:float,ground:Vector4) -> void:
	if dt<=0: return
	var mean:=ground.dot(Vector4.ONE)*.25
	var travel_limit:=Vector4.ONE*.14
	var target:=(ground-Vector4.ONE*mean)*.55
	target+=normal_load*(.037/(BODY_MASS*.25*GRAVITY))-Vector4.ONE*.037
	target=target.clamp(-travel_limit,travel_limit)
	if airborne: target=Vector4.ONE*(-.045)
	var n:=maxi(1,ceili(120*dt-.000001))
	var h:=dt/n
	for _sub in n:
		_suspension_v+=((target-suspension)*410.0-_suspension_v*26.0)*h
		suspension=(suspension+_suspension_v*h).clamp(-travel_limit,travel_limit)

# Scan a small fan once during swing, predicting touchdown along the current
# turn. Compare steps across holes, loose stones and slippery patches. A
# planted foot keeps its offset until toe-off, independent of later choices.
const FOOT_TRIES := [Vector2.ZERO,Vector2(.20,0),Vector2(-.15,0),Vector2(0,-.17),Vector2(0,.17),Vector2(.14,-.12),Vector2(.14,.12)]
func _plan(i:int,cycle:float) -> Vector2:
	var span:=(1.0-cycle)*STRIDE
	var yaw:=_yaw*span/maxf(.3,stride_speed)
	var sign_x:=-1.0 if i%2==0 else 1.0
	var step:=Vector2(strafe, (1.0-2.0*backpedal)*(1.0-absf(strafe)))
	var hip:=Vector2(x,travel)+(step*span).rotated(-heading-.5*yaw)
	var axis:=heading+yaw
	var across:=Vector2.RIGHT.rotated(-axis)
	var along:=Vector2.DOWN.rotated(-axis)
	var centre:=hip+across*(.44*sign_x)+along*(.75 if i<2 else -.73)+(step*STRIDE*.195).rotated(-axis)
	var floor_y:=_surface(hip.y,hip.x)
	var best:=INF
	var chosen:=Vector2.ZERO
	for delta:Vector2 in FOOT_TRIES:
		var local:=Vector2(delta.x*sign_x,delta.y)
		var v:=centre+across*local.x-along*local.y
		var h:=_surface(v.y,v.x)
		var toe:=v+.15*along
		var rim:=v+.11*sign_x*across
		var uneven:=absf(h-_surface(toe.y,toe.x))+absf(h-_surface(rim.y,rim.x))
		var rock:=float(obstacle_probe.call(v.y,v.x)) if obstacle_probe.is_valid() else 0.0
		var grip:=.105 if Island.material_at(v.y,v.x)=="ice" else grip_at(v.y,v.x-Island.center(v.y))
		var cost:=1.6*uneven+.38*absf(h-floor_y)+rock*2.6+.23*(1.0-grip)+local.length()*.18
		if cost<best:
			chosen=local
			best=cost
		if best<.027: break
	return chosen

func _choose_step(i:int,cycle:float,mix:float) -> void:
	if mix<.35:
		footholds[i]=Vector2.ZERO
		_scanned[i]=false
		return
	if cycle<.40: return
	if cycle<.66:
		_scanned[i]=false
		footholds[i]=Vector2.ZERO
		return
	if not _scanned[i]:
		_plans[i]=_plan(i,cycle)
		_scanned[i]=true
	footholds[i]=_plans[i]*smoothstep(.66,.95,cycle)

func _feet(dt:float,weight:float) -> float:
	material=Island.material_at(travel,x)
	if airborne:
		_unload()
		_struts(dt,Vector4.ZERO)
		return 0.0
	var right := cos(heading)
	var ahead := sin(heading)
	var cargo := _cargo_kg()
	var mass := BODY_MASS+RIDER_MASS+cargo
	# Lean, turning inertia and the location of the load set separate left /
	# right and fore / hind weight transfers. Sum all support forces afterwards.
	var lateral := (_yaw*speed/GRAVITY)*(.25 if _guided else .56)
	var load_offset := (sway*.46+cargo_offset*.51+_load_arm.x)*cargo+.09*saddle_slide*RIDER_MASS
	var shift := clampf(.52*roll-lateral+.09*_wind_push+(.42*balance*RIDER_MASS+load_offset+.30*TAIL_KG*tail_force)/(mass*.44),-.7,.7)
	var landing_bias:=_shock*clampf(-pitch_body*.84,-.26,.26)
	var front := clampf(.08-.062*_lengthwise_accel+.095*forward_lean-.20*pitch_body+(-.52+_load_arm.y/.74)*cargo/mass+landing_bias,-.52,.62)
	var gait_mix := minf(1.0,stride_speed*.72)
	var supports := Vector4.ZERO
	var softness := Vector4.ZERO
	var grit := Vector4.ZERO
	var damp := Vector4.ZERO
	var ford := Vector4.ZERO
	var total := 0.0
	var candidate := -1
	var weakest := .63
	var ground := Vector4.ZERO
	for i in 4:
		var cycle := fposmod(distance/STRIDE+stagger[i],1.0)
		# Forces belong to the end of the integration step. Start
		# transferring weight during the final 4% of toe descent so the
		# displaced footprint and the impulse use the same touchdown.
		var landing_cycle:=cycle+stride_speed*dt/STRIDE
		_choose_step(i,cycle,gait_mix)
		var stance := 1.0-smoothstep(.32,.425,cycle)+smoothstep(.96,1.0,landing_cycle)
		var dz := STRIDE*(cycle-.195-smoothstep(.39,1.0,cycle))*gait_mix
		var side := (-.44 if i%2==0 else .44)-strafe*dz*.53+footholds[i].x
		var forward := (.75 if i<2 else -.73)-dz*(1.0-2.0*backpedal)*(1.0-absf(strafe))
		forward-=footholds[i].y
		var s := travel+forward*right-side*ahead
		var fx := x+side*right+forward*ahead
		var cross_track := fx-Island.center(s)
		var mat := Island.material_at(s,fx)
		ground[i]=_surface(s,fx)
		damp[i]=_mud(s,cross_track)
		var shallows:=_water(s,cross_track)
		ford[i]=float(water_probe.call(s,fx)) if water_probe.is_valid() and s>55 and s<78 else shallows
		traction[i]=clampf(grip_at(s,cross_track)-.46*(ford[i]-shallows),.2,1.0)
		match mat:
			"clay":
				softness[i]=.092*damp[i]
				grit[i]=.55*damp[i]
				# A compacted print gives purchase until it fills. Water
				# shears the clay and a deep lip resists extraction.
				if track_probe.is_valid():
					var mark:Vector2=track_probe.call(s,fx)
					var packed:=smoothstep(.006,.026,mark.x)
					var flooded:=maxf(mark.y,smoothstep(.04,.087,mark.x))
					traction[i]=clampf(traction[i]+packed*(.13-.36*flooded),.12,.96)
					softness[i]*=1.0-packed*(.45-.53*flooded)
					grit[i]+=packed*flooded*.67
			"sand":
				softness[i]=.026
				traction[i]*=.93
				grit[i]=.18
			"water":
				softness[i]=.041
				grit[i]=.18
			"ice":
				traction[i]=.105
			"gravel":
				traction[i]*=.79
				softness[i]=.009
				grit[i]=.36
			"rock": traction[i]=minf(1.0,traction[i]*1.035)
		if dt==0: stance=maxf(.5,stance)
		var load := lerpf(1.0,stance,gait_mix)
		load *= (1.0+shift*signf(side))*(1.0+(front if i<2 else -front))
		supports[i]=maxf(0,load)
		total+=supports[i]
		if load>.46 and traction[i]<weakest:
			candidate=i
			weakest=traction[i]
	_incline=clampf(atan((ground.x+ground.y-ground.z-ground.w)/2.96),-.30,.30)
	# If one foot loses traction the other legs catch the load. A timely
	# counterbalance shortens the skid; a late response leaves lateral speed.
	_skid_delay=maxf(0,_skid_delay-dt)
	if dt>0 and candidate>=0 and _skid_delay==0.0 and speed>2.65 and total>supports[candidate]+.3:
		var contrast := maxf(maxf(traction.x,traction.y),maxf(traction.z,traction.w))-weakest
		if contrast>.29 and (absf(lateral)>.10 or speed>5.6):
			skidding_foot=candidate
			_skid_time=.26; _skid_delay=1.15
			_tumble=.31
			var dir := (-1.0 if candidate%2==0 else 1.0)
			_tilt+=dir*.85
			_slide+=dir*.65
	if skidding_foot>=0:
		var i:=skidding_foot
		var direction := (-1.0 if i%2==0 else 1.0)
		var brace := clampf(-weight*direction,0,1)
		_skid_time-=dt*(1.0+1.5*brace)
		var released:=supports[i]*.80
		supports[i]-=released
		traction[i]*=.40
		for j in 4:
			if j!=i: supports[j]+=released/3
		if _skid_time<=0:
			if brace>.28 or slip<.50:
				slip_recovery=.55
				if brace>.28: near_miss=.60
				_rock*=.46
				_slide*=.52
			else:
				slip=minf(1.0,slip+.18)
			skidding_foot=-1
	# Full suspension phase in a bound has no ground reaction. Material
	# estimates still guide the run-up when there is no support to sample.
	var fractions := supports/maxf(.001,total)
	var stance_average := fractions if total>.001 else Vector4.ONE*.25
	normal_load=fractions*mass*GRAVITY*(1.0+_shock)
	_struts(dt,ground)
	pressure=normal_load/STATIC_AREA*.001
	for i in 4:
		var penetration:=softness[i]*sqrt(clampf(pressure[i]/80.0,0,2.4))
		sink_depth[i]=lerpf(sink_depth[i],penetration,1.0-exp(-dt*(19.0 if damp[i]>.15 else 32.0)))
	mud=damp.dot(stance_average)
	water=ford.dot(stance_average)
	_drag=grit.dot(stance_average)*sink_depth.dot(stance_average)
	return traction.dot(stance_average)

func _lane(s:float) -> Vector2:
	# Narrow only near the bridge rails. These are world bounds, not a lane lock.
	var bridge := smoothstep(113.0,122.0,s)*(1.0-smoothstep(148.0,157.0,s))
	return Vector2(lerpf(-6.0,-3.7,bridge),lerpf(8.8,3.7,bridge))

func _line_at(s:float) -> float:
	return float(route_probe.call(s)) if route_probe.is_valid() else 0.0

func _steering(dt:float, turn:float, assisted:bool, grip:float) -> void:
	if airborne: return
	var slope := (Island.center(travel+.5)-Island.center(travel-.5))
	var tangent := atan(slope)
	var along := cos(heading-tangent)
	if absf(along)>.25: _forward=signf(along)
	# Touch and stick name a lateral track in metres. Only the steering
	# angle changes. Contact, inertia and terrain still control motion.
	var aiming:=assisted and lane_input and _kick<=0.0
	if aiming: _line=clampf(turn,-1.0,1.0)*2.7
	_guided = assisted and (aiming or absf(turn)<.055) and _kick<=0.0
	_press = 0.0 if absf(turn)<.055 else _press+dt
	var desired := turn*(2.33-.124*speed)*(.948+.066*absf(rope.y-rope.x))
	if assisted: desired *= lerpf(1.0,.73,minf(1.0,speed/4.0))
	if _guided and not aiming and (backpedal>.02 or absf(strafe)>.02):
		# Side and reverse steps pick a new line rather than steering the
		# shoulders back towards the abandoned track.
		_line = offset-_line_at(travel)
		desired = clampf(angle_difference(heading,tangent+(0.0 if _forward>0 else PI))*5.5,-1.0,1.0)
	elif _guided:
		# Follow the chosen parallel line, facing either direction. A steering
		# command disengages the guide; even at a standstill the animal can pivot.
		var bounds := _lane(travel+_forward*maxf(2.0,speed))
		var goal := clampf(_line+_line_at(travel+.5*_forward*speed),bounds.x+.5,bounds.y-.5)
		var angle := tangent+(0.0 if _forward>0 else PI)
		angle += atan((goal-offset)*_forward*(.75 if aiming else .48))
		desired = clampf(angle_difference(heading,angle)*5.5,-2.40,2.40)
	elif not assisted or absf(turn)>=.055:
		# A quick tap has to move the chosen line even before yaw builds up.
		# Fade this out once the player is steering a sustained arc.
		var tap := smoothstep(.0,.13,_press)*(1.0-smoothstep(.3,1.0,_press))
		_line = offset-_line_at(travel)+.39*tap*turn*_forward*minf(1.0,speed/3.5)
	_turn_limit = 2.80 if _guided else 2.65-.13*speed
	desired = clampf(desired,-_turn_limit,_turn_limit)
	_yaw = lerpf(_yaw,desired,1.0-exp(-dt*(15 if _guided else 5+6*grip)))
	heading = wrapf(heading+_yaw*dt,-PI,PI)
	steer = clampf(_yaw/_turn_limit,-1.0,1.0)

func _reins(dt:float,drive:float,turn:float) -> void:
	var pull:=clampf(.23-.33*forward_lean+.36*maxf(0,-drive)+.14*stand+.25*startle,0,1)
	var differential:=turn*.51+balance*.075
	var length:=Vector2(clampf(pull-differential,0,1),clampf(pull+differential,0,1))
	rope=rope.lerp(length,1.0-exp(-dt*13.0))

func tail_hit(impulse:float) -> void:
	var kick:=clampf(impulse,-1,1)
	_tail_rate+=kick*3.1
	_tilt-=kick*1.25
	_rock-=kick*.91
	_yaw+=kick*.43
	_tumble=maxf(_tumble,.3)

func _joint_system(dt:float,acceleration:float) -> void:
	# Articulated sagittal model: segment inertias around their joints,
	# equal and opposite torques through each damped rotational spring.
	# Limits and substeps keep the reduced solver stable at coarse dt.
	var inertia:=SEGMENT_KG*Vector4(.22,.24,.28,.26)
	inertia.z+=RIDER_MASS*(.51+.27*stand)
	inertia.w+=_cargo_kg()*.54
	var pull:=.5*(rope.x+rope.y)
	var beat:=sin(gait)*minf(1.0,stride_speed*.4)
	var target_head:=.115*beat+.20*pull-.07-.38*startle-.080*forward_lean
	var target_neck:=.11*pull-.024-.12*compression+.09*startle
	var target_spine:=.06*beat+.12*compression
	if airborne:
		_pitch_rate+=(-9.0*forward_lean-3.1*_pitch_rate-5.0*_pitch_air)*dt
		_pitch_air=clampf(_pitch_air+_pitch_rate*dt,-.60,.55)
	# Opposing compression of the fore and hind legs under longitudinal
	# acceleration pitches the chest down under braking, hips down on launch.
	var transfer:=clampf(.026*_lengthwise_accel-.30*_load_arm.y*_cargo_kg()/RIDER_MASS,-.23,.16)
	_squat=lerpf(_squat,0.0 if airborne else transfer,1.0-exp(-dt*12.0))
	var leg_pitch:=(suspension.z+suspension.w-suspension.x-suspension.y)/2.96
	var desired:=_incline+_squat-.062*forward_lean-.04*compression+_impact_pitch+.47*leg_pitch
	if airborne: desired=_pitch_air+clampf(vertical*.043,-.19,.19)
	var pitch_target:=Vector2(desired+target_spine*.45,desired-target_spine*.55)
	var substeps:=maxi(1,ceili(dt*120.0-.000001))
	var step:=dt/float(substeps)
	var tail_inertia:=TAIL_KG*1.26
	for _sub in substeps:
		var skull:=5200.0*(target_head+rig_angles.y-rig_angles.x)+660.0*(_rates.y-_rates.x)
		var neck:=4900.0*(target_neck+rig_angles.z-rig_angles.y)+530.0*(_rates.z-_rates.y)
		var spine:=8200.0*(target_spine+rig_angles.w-rig_angles.z)+780.0*(_rates.w-_rates.z)
		var torque:=Vector4(skull,neck-skull,spine-neck,-spine)
		torque.z+=inertia.z*(88.0*(pitch_target.x-rig_angles.z)-15.0*_rates.z)
		torque.w+=inertia.w*(81.0*(pitch_target.y-rig_angles.w)-15.0*_rates.w)
		_rates+=torque/inertia*step
		rig_angles+=_rates*step
		for i in 4:
			if absf(rig_angles[i])>.78:
				rig_angles[i]=signf(rig_angles[i])*.78
				_rates[i]=0
		# Lateral inertial counterweight, slack when planted and still.
		# Extend out of the bend. The sweeping mass damps yaw and its
		# contribution decays naturally on a countersteer or tail strike.
		var target:=clampf(-acceleration*.093-.17*balance-.23*roll+.07*beat,-.88,.88)
		var motor:=tail_inertia*(21.0*(target-tail_force)-6.4*_tail_rate)
		_tail_rate+=motor/tail_inertia*step
		tail_force=clampf(tail_force+_tail_rate*step,-.94,.94)
		_tail_feedback=-motor*.00063
	_tail_help=-sin(tail_force)*TAIL_KG*1.12/((BODY_MASS+RIDER_MASS+_cargo_kg())*.86)
	pitch_body=rig_angles.z*.57+rig_angles.w*.43

func _pace(dt:float,goal:float,grip:float) -> void:
	# Active legs have a finite force budget. During braking the friction
	# circle reserves part of the ground reaction for lateral acceleration.
	var mass:=BODY_MASS+RIDER_MASS+_cargo_kg()
	var mu_limit:=GRAVITY*grip
	var turn_cost:=minf(.86*mu_limit,absf(speed*_yaw-_wind_push))
	var braking:=minf(18400.0/mass,sqrt(maxf(0,mu_limit*mu_limit-turn_cost*turn_cost)))
	var thrust:=minf(mu_limit,12100.0*grip/mass)
	var slope:=GRAVITY*sin(_incline)
	var acceleration:=maxf(.42,thrust-.36*slope) if speed<goal else maxf(.53,braking+.55*slope)
	speed=move_toward(speed,goal,dt*acceleration)

func _tack(dt:float,lateral:float) -> void:
	# Leather sticks until tangential force exceeds static friction. Restoring
	# girth tension and viscous drag oppose the slip, with more purchase when
	# the rider stands. The saddle carries the rider and the basket together.
	var kg:=RIDER_MASS+_cargo_kg()
	var pressure_bias:=.09*saddle_slide
	var shear:=kg*(GRAVITY*(.51*roll+.29*balance)-lateral+_wind_push)-pressure_bias*4800.0
	var hold:=kg*GRAVITY*(.11+.10*stand-.05*minf(1,mud+water))
	var n:=maxi(1,ceili(dt*120.0-.000001))
	var h:=dt/float(n)
	for _sub in n:
		_saddle_rate+=(shear/kg/.09-9.2*_saddle_rate)*h
		_saddle_rate=move_toward(_saddle_rate,0,hold*h/kg/.09)
		saddle_slide=clampf(saddle_slide+_saddle_rate*h,-1,1)
		if absf(saddle_slide)>=1: _saddle_rate=0.0
	if not loaded:
		tension=Vector4.ONE
		_strap_rate=Vector4.ZERO
		return
	# The moving hatchling is already part of the load. Its motion changes
	# the mass moment without creating extra weight. Four independent damped
	# straps stretch with the corner load, then slacken in free fall.
	var lat:=clampf((_load_arm.x+.15*cargo_offset+.08*sway)/.28+.21*roll-.033*lateral,-.86,.86)
	var fore:=clampf(_load_arm.y/.25-.042*_lengthwise_accel-.26*pitch_body,-.86,.86)
	var ratio:=(1.0+_shock)*_cargo_kg()/BASKET_LOAD if not airborne else .08
	for i in 4:
		var target:=ratio*(1.0+(lat if i%2==1 else -lat))*(1.0+(fore if i<2 else -fore))
		for _sub in n:
			_strap_rate[i]+=(242.0*(target-tension[i])-19.5*_strap_rate[i])*h
			tension[i]=maxf(0.0,tension[i]+_strap_rate[i]*h)
			if tension[i]==0.0: _strap_rate[i]=0.0

func _body(dt:float, weight:float, grip:float) -> void:
	var cargo:=_cargo_kg()
	var rider_load:=1.0+cargo/RIDER_MASS
	var acceleration:float=0.0 if airborne else _yaw*speed
	if _guided: acceleration*=.35
	_tack(dt,acceleration)
	_joint_system(dt,acceleration)
	var demand:=(acceleration-_wind_push)/GRAVITY
	var bank:=clampf(demand*.81,-.82,.82)+sin(gait)*.045*speed/6.0
	bank+=(suspension.y+suspension.w-suspension.x-suspension.z)*.22
	if airborne: bank=clampf(-weight*.58+roll*.25,-.68,.68)
	var pull:=.5*(rope.x+rope.y)
	var torque:=69.0*(weight*.88+.35*roll-balance)-9.0*(_rock-_tilt)
	# A practised rider damps fast saddle oscillations and anticipates a
	# bend without cancelling deliberate weight input.
	torque+=clampf(expertise,0,1)*(6.6*clampf(demand,-1,1)-3.4*_rock)
	if agile: torque+=18.0*(weight*.88-balance)-1.4*_rock
	torque+=cargo*.30*(sway-balance+cargo_offset*.64+_load_arm.x*2.8)
	torque+=_wind_push*3.1+saddle_slide*3.6
	torque+=5.5*(rope.y-rope.x)-pull*2.7*_rock
	var twist:=.25*(tension.y+tension.w-tension.x-tension.z)
	var pendulum:=cargo*.092*(sway+cargo_offset*.85+twist*.42)+_wind_push*1.35
	_tilt+=(46.0*(bank-roll)-9.5*_tilt-torque*.105*rider_load+pendulum+_tail_feedback)*dt
	_rock+=(torque/rider_load-10.0*balance-3.8*_rock-acceleration*(1.9+stand*.66))*dt
	roll=clampf(roll+_tilt*dt,-1.0,1.0)
	balance=clampf(balance+_rock*dt,-1.0,1.0)
	_swing+=(26.0*(balance-sway+.55*cargo_offset+.35*twist+.19*saddle_slide)-5.2*_swing-acceleration*1.03+_wind_push)*dt
	sway=clampf(sway+_swing*dt,-1.0,1.0)
	if airborne:
		_slide+=_wind_push*dt
		return
	# Leaning into the bend relieves the outer feet; steering alone cannot
	# generate arbitrarily high lateral forces on wet surfaces.
	var error:=absf(demand-.80*balance-_tail_help)
	var overload:=maxf(0.0,error-.63*grip)
	var target:=clampf((overload*.95+.17*mud*speed/6.0)*rider_load,0.0,1.0)
	slip=lerpf(slip,target,1.0-exp(-dt*(7 if target>slip else (5 if agile else 3))))
	var drift:=(traction.x-traction.y+traction.z-traction.w)*.48
	var buffeting:=_wind_push*(.14 if _guided else .31)*(1.4-grip)
	_slide=lerpf(_slide,drift-signf(demand)*slip*speed*.45+buffeting,1.0-exp(-dt*5.2))

func _footwork(dt:float,drive:float,turn:float,weight:float) -> void:
	var stopped:=drive<-.93 and speed<.09 and not airborne and not pursuit and _kick<=0 and absf(turn)<.055
	var side:=weight if stopped and absf(weight)>.35 else 0.0
	_braking=_braking+dt if stopped and side==0.0 else 0.0
	strafe=move_toward(strafe,side,dt*4.8)
	backpedal=move_toward(backpedal,1.0 if _braking>.90 else 0.0,dt*4.6)
	stride_speed=maxf(speed,absf(strafe)*1.46+backpedal*1.24)

func _animate_gait(dt:float) -> void:
	var target:=WALK
	if airborne: gait_name="air"
	elif _tumble>0 or _kick>0: gait_name="stumble"
	elif absf(strafe)>.05: gait_name="side"
	elif backpedal>.05: gait_name="reverse"
	elif speed<.05: gait_name="idle"
	elif exhausted: gait_name="tired"
	elif _lurch>0 or startle>.45:
		gait_name="lunge"
		target=LUNGE
	elif speed<=1.15: gait_name="creep"
	elif speed<=3.35: gait_name="walk"
	elif speed<=5.2 and _rush<=0:
		gait_name="trot"
		target=TROT
	elif speed<=6.68:
		gait_name="run"
		target=RUN
	else:
		gait_name="sprint"
		target=SPRINT
	stagger=stagger.lerp(target,1.0-exp(-dt*5.2))

func _contact(force:float, reason:String) -> void:
	_shock=maxf(_shock,force*1.18)
	_impact_pitch=-.16*force
	bump=.45
	_pending=force; _reason=reason
	_sink=9.0*force+4.0
	_tilt += (-1.0 if sin(gait)<0.0 else 1.0)*force*2.2
	_rock -= 1.5*_tilt
	if _release>0:
		_cushion()
	elif _up and stand>=.35:
		landing=.55
	else:
		_hard_landing()

func _hard_landing() -> void:
	if _auto_pad and _reason=="bump":
		# Mira braces instinctively at walking pace. This costs momentum but
		# keeps beginners safe and never grants a manual save.
		_sink=minf(_sink,5.5)
	else:
		impact=maxf(impact,_pending)
	if not (_reason=="jump" and _jump_guided):
		streak=0
		_rush=0
	impact_kind=_reason if impact>0 else ""
	if impact>.70:
		_tumble=.42
	speed*=1.0-.27*_pending
	_swing += _pending*2.0
	landing=0.0; _pending=0.0

func _cushion() -> void:
	# Broad window keeps the cargo safe. Releasing in the narrower window
	# earns extra speed and a continuous running gait across the next bend.
	var error:=.55-landing if landing>0.0 else .48-_release
	if error<=.245:
		perfect=.9
	streak+=1
	best_streak=maxi(best_streak,streak)
	if streak>=2: _rush=3.0
	expertise=minf(1.0,expertise+(.055 if error<=.245 else .025))
	saves+=1; saved=1.0; _release=0.0; landing=0.0
	_shock*=.4
	_impact_pitch*=.45
	_rock*=.25; _tilt*=.38; _swing*=.53; _sink=minf(4.0,_sink)
	_pending=0.0

func crash() -> void:
	if _cooldown>0: return
	collision=true
	streak=0; _rush=0; _load_time=0; windup=0; spring=0; rebound=0; perfect=0
	_impact_pitch=-.22
	_shock=1.15
	_tumble=.53
	impact=maxf(impact,clampf(.20+.058*speed+.008*speed*speed,.20,1.0))
	impact_kind="crash"
	_kick=.36; _cooldown=.72
	_sink=5.0+impact*8
	_rock+=impact*2.0
	speed=0.0; _slide=0.0
	landing=0.0; _pending=0.0

func _warn() -> void:
	warning=999.0
	if airborne:
		var t := (vertical+sqrt(vertical*vertical+2.0*GRAVITY*jump_height))/GRAVITY
		warning=t*maxf(speed,1.0)
		return
	var direction := cos(heading)
	if backpedal>.02 or absf(strafe)>.02 or absf(direction)<.25: return
	for b:float in BUMPS:
		var ahead := (b-travel)/direction
		if ahead>.0: warning=minf(warning,ahead)

func _deck(dt:float,released:bool) -> void:
	# Detect the support moving UP under the rider, not just a rise in
	# road elevation as the rider advances. A held key alone gives no boost.
	rebound=maxf(0,rebound-dt)
	_spring_lock=maxf(0,_spring_lock-dt)
	spring=maxf(0,spring-dt)
	if airborne or pursuit or speed<1.6 or travel<122 or travel>148 or not bridge_probe.is_valid():
		rebound=0
		return
	if _spring_lock>0: return
	var deck:Vector2=bridge_probe.call(travel,x)
	if deck.x<-.018 and deck.y>.24:
		rebound=.21
		_spring_speed=clampf(deck.y,.04,.5)
	if rebound>0 and released:
		# Transfer part of the stored elastic energy into forward motion;
		# Mira contributes leg extension as the deck lifts.
		var kick:=.30+.54*_spring_speed+.18*stand
		speed+=minf(kick,maxf(0,8.35-speed))
		spring=.8
		rebound=0
		_spring_lock=1.35
		_sink-=1.1
		_rates.z+=.24
		_rates.w-=.13

func _prepare_jump(dt:float,jump:bool,assisted:bool,grip:float) -> void:
	if jump and not _jump_down and not airborne and _load_time<=0:
		if speed<1.4 or _kick>0.0 or landing>0.0 or pursuit:
			refused=true
		else:
			_load_time=dt
			_jump_guided=auto_jump
	elif _load_time>0:
		_load_time+=dt
	_jump_down=jump
	if _load_time<=0:
		windup=move_toward(windup,0.0,12.0*dt)
		return
	if speed<.8 or landing>0 or pursuit:
		_load_time=0
		windup=0
		refused=true
		return
	# Tap to queue one ordinary jump. In free ride holding through the
	# countermovement loads the hind legs deeper for a longer trajectory.
	var hold:=jump and not assisted
	windup=smoothstep(0,.125,_load_time)
	if _load_time+.000001<(.18 if hold else .10): return
	var extension:=smoothstep(.10,.18,_load_time)
	var crouch:=.13*windup+.36*extension
	_load_time=0
	airborne=true
	launch_speed=(takeoff(speed,stand,grip,loaded)+crouch*grip)/(1.0+extra_load/(BODY_MASS+RIDER_MASS))
	_pitch_air=pitch_body+.04
	_pitch_rate=_rates.z*.15-.36*forward_lean
	_unload()
	vertical=launch_speed

func advance(dt:float,throttle:float,turn:float,weight:float,rise:bool,sprint:bool,jump:bool,assisted:bool) -> void:
	collision=false; impact=0; impact_kind=""; refused=false
	if dt<=0 or dt>.1: return
	elapsed+=dt
	bump=maxf(0,bump-dt)
	_release=maxf(0,_release-dt)
	_kick=maxf(0,_kick-dt)
	_cooldown=maxf(0,_cooldown-dt)
	saved=maxf(0,saved-dt)
	perfect=maxf(0,perfect-dt)
	near_miss=maxf(0,near_miss-dt)
	_rush=maxf(0,_rush-dt)
	var released:=_up and not rise and stand>=.35
	_deck(dt,released)
	if released:
		_release=.48
		if landing>0: _cushion()
	if rise: _release=0
	_up=rise
	stand=lerpf(stand,1.0 if rise else 0.0,1.0-exp(-dt*10))
	if landing>0:
		landing=maxf(0,landing-dt)
		if landing<=0: _hard_landing()
	var previous_speed:=speed
	_tumble=maxf(0,_tumble-dt)
	_lurch=maxf(0,_lurch-dt)
	slip_recovery=maxf(0,slip_recovery-dt)
	_shock*=exp(-dt*12.0)
	_impact_pitch*=exp(-dt*8.0)
	var drive:=clampf(throttle,-1,1)
	# Dynamic pressure on the exposed flank. A full gust is 26 m/s over
	# 5 m² projected broadside. Rotate into the animal's local lateral axis.
	var gust:=26.0*clampf(wind,-1,1)*cos(heading)
	_wind_push=.5*1.225*5.0*gust*absf(gust)/(BODY_MASS+RIDER_MASS+_cargo_kg())
	_load_arm=baby_movement.limit_length(1.0)*Vector2(.32,.23)*(10.0/_cargo_kg()) if loaded else Vector2.ZERO
	# Once the chosen lane is reached, centre the rider and reins even if
	# the thumb still holds the target. Preserve independent sensor input.
	var pull:=turn
	if assisted and lane_input and not airborne:
		pull=clampf(2.7*turn+_line_at(travel)-offset,-1.0,1.0)
		if auto_lean and weight*turn>0: weight*=minf(1,absf(pull))
	_reins(dt,drive,pull)
	var grip:=_feet(dt,weight)
	_prepare_jump(dt,jump,assisted,grip)
	if not airborne:
		var goal:=4.6+drive*(4.6 if drive<0 else 1.4)
		if sprint and drive>=0: goal=8
		goal *= (1.0-.34*mud-.41*water)*(1-.29*slip)*(1+.12*saved)
		if fast_line and travel>=53 and travel<=82 and offset<0: goal*=1.20
		goal*=1.0+.14*spring+.13*smoothstep(0,.95,_rush)
		goal=minf(goal,9.2)
		goal*=clampf(1.0-_drag-.14*startle,.66,1.0)
		if _kick>0.0: goal=0.0
		if sprint and speed<.20 and goal>6: _lurch=.53
		_pace(dt,goal,grip)
	_lengthwise_accel=lerpf(_lengthwise_accel,(speed-previous_speed)/dt,1.0-exp(-dt*10.0))
	_footwork(dt,drive,turn,weight)
	_steering(dt,clampf(turn,-1.0,1.0),assisted,grip)
	_body(dt,clampf(weight,-1.0,1.0),grip)
	var old_s:=travel
	var old_x:=x
	var ds:=dt*(-3.7*_kick/.36 if _kick>0 else speed-backpedal*1.24)
	var lateral:=(_slide*minf(1.0,speed*2.0)+strafe*1.46)*dt
	x+=sin(heading)*ds+cos(heading)*lateral
	travel+=cos(heading)*ds-sin(heading)*lateral
	var end_hit := travel < -8.0 or travel > 203.0
	travel=clampf(travel,-8,203)
	var limits:=_lane(travel)
	var side:=x-Island.center(travel)
	offset=clampf(side,limits.x,limits.y)
	x=Island.center(travel)+offset
	var moved:=sqrt((travel-old_s)*(travel-old_s)+(x-old_x)*(x-old_x))
	distance+=moved
	gait=distance*TAU/STRIDE
	if end_hit and _cooldown<=0:
		# The two ends are a stopping area. Steering still turns in place.
		speed=0.0
		_slide=0.0
		if assisted and absf(turn)<.055:
			heading=0.0 if travel<0 else PI
			_yaw=0.0
			_line=offset-_line_at(travel)
	elif not is_equal_approx(offset,side) and _cooldown<=0.0:
		crash()
		impact_kind="edge"
		_line=clampf(offset,limits.x+.7,limits.y-.7)-_line_at(travel)
	var ground:=_surface(travel,x)
	if airborne:
		var old_ground := y-jump_height
		y+=vertical*dt-.5*GRAVITY*dt*dt
		vertical-=GRAVITY*dt
		jump_height=maxf(0,y-ground)
		# A steep bank can intercept the arc even before its apex. Measure
		# touchdown speed relative to the rising or falling terrain.
		if y<=ground:
			airborne=false
			var closing_speed := maxf(0,(ground-old_ground)/dt-vertical)
			# Align the trunk with the landing plane; a low nose or a
			# large lateral bank costs more than a balanced landing.
			var angle:=absf(pitch_body-_incline)+.56*absf(roll)
			var hardness:=1.13 if material=="rock" else .89 if material in ["clay","water"] else 1.0
			var stress:=severity(speed,closing_speed,loaded)*hardness
			stress*=1.0+.4*angle+extra_load/(RIDER_MASS*4.0)
			_contact(minf(1.0,stress),"jump")
			# Jumping bypassed the normal contact pass at the start of
			# this tick. Supply the actual impact load to the terrain now.
			_feet(0,weight)
			vertical=0
	else:
		var idx:=0
		for b:float in BUMPS:
			if (old_s<b and travel>=b) or (old_s>b and travel<=b):
				if idx!=_last_bump:
					_auto_pad=assisted and speed<=5.2
					_contact(severity(speed,0,loaded),"bump")
				_last_bump=idx
			idx+=1
	if not airborne: y=ground
	_sink-=(113.0*compression+13.0*_sink)*dt
	compression=clampf(compression+_sink*dt,0,1)
	if compression==0.0: _sink=0
	_animate_gait(dt)
	_warn()
