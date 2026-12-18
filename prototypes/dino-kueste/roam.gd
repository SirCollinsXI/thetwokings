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
	_pending=0.0; _reason=""; _forward=1.0; _line=0.0; _kick=0.0; _slide=0.0
	_cooldown=0.0; _last_bump=-1; bump=0.0; _guided=false; _auto_pad=false; _press=0.0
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

func _feet() -> float:
	if airborne:
		traction=Vector4.ZERO
		mud=0.0; water=0.0
		return 0.0
	var right := cos(heading)
	var ahead := sin(heading)
	var weighted := 0.0
	var total := 0.0
	var dirt := 0.0
	var wet := 0.0
	for i in 4:
		var cycle := fposmod(distance/STRIDE+STAGGER[i],1.0)
		var stance := clampf((.39-cycle)*10.0,0,1)
		var side := -.44 if i%2==0 else .44
		var forward := (.75 if i<2 else -.73)-STRIDE*(cycle-.195-smoothstep(.39,1.0,cycle))
		var s := travel+forward*right-side*ahead
		var cross_track := x+side*right+forward*ahead-Island.center(s)
		traction[i] = grip_at(s,cross_track)
		var load := lerpf(1.0,.08+.92*stance,minf(1,speed*.7))
		var shift := .34*roll+(.08*sway if loaded else 0.0)
		load *= clampf(1.0+shift*signf(side),.55,1.45)
		weighted += traction[i]*load
		dirt += _mud(s,cross_track)*load
		wet += _water(s,cross_track)*load
		total += load
	mud=dirt/total
	water=wet/total
	return weighted/total

func _lane(s:float) -> Vector2:
	# Narrow only near the bridge rails. These are world bounds, not a lane lock.
	var bridge := smoothstep(113.0,122.0,s)*(1.0-smoothstep(148.0,157.0,s))
	return Vector2(lerpf(-6.0,-3.7,bridge),lerpf(8.8,3.7,bridge))

func _steering(dt:float, turn:float, assisted:bool, grip:float) -> void:
	if airborne: return
	var slope := (Island.center(travel+.5)-Island.center(travel-.5))
	var tangent := atan(slope)
	var along := cos(heading-tangent)
	if absf(along)>.25: _forward=signf(along)
	_guided = assisted and absf(turn)<.055 and _kick<=0.0
	_press = 0.0 if absf(turn)<.055 else _press+dt
	var desired := turn*(2.33-.124*speed)
	if assisted: desired *= lerpf(1.0,.73,minf(1.0,speed/4.0))
	if _guided:
		# Follow the chosen parallel line, facing either direction. A steering
		# command disengages the guide; even at a standstill the animal can pivot.
		var bounds := _lane(travel+_forward*maxf(2.0,speed))
		var goal := clampf(_line,bounds.x+.5,bounds.y-.5)
		var angle := tangent+(0.0 if _forward>0 else PI)
		angle += atan((goal-offset)*_forward*.48)
		desired = clampf(angle_difference(heading,angle)*5.5,-2.40,2.40)
	elif not assisted or absf(turn)>=.055:
		# A quick tap has to move the chosen line even before yaw builds up.
		# Fade this out once the player is steering a sustained arc.
		var tap := smoothstep(.0,.13,_press)*(1.0-smoothstep(.3,1.0,_press))
		_line = offset+.39*tap*turn*_forward*minf(1.0,speed/3.5)
	_turn_limit = 2.80 if _guided else 2.65-.13*speed
	desired = clampf(desired,-_turn_limit,_turn_limit)
	_yaw = lerpf(_yaw,desired,1.0-exp(-dt*(15 if _guided else 5+6*grip)))
	heading = wrapf(heading+_yaw*dt,-PI,PI)
	steer = clampf(_yaw/_turn_limit,-1.0,1.0)

func _body(dt:float, weight:float, grip:float) -> void:
	var rider_load := 1.0+(BASKET_LOAD/RIDER_MASS if loaded else 0.0)
	var acceleration:float = 0.0 if airborne else _yaw*speed
	if _guided: acceleration *= .35
	var demand := acceleration/GRAVITY
	var bank := clampf(demand*.81,-.82,.82)+sin(gait)*.045*speed/6.0
	var torque := 69.0*(weight*.88+.35*roll-balance)-9.0*(_rock-_tilt)
	if agile: torque += 18.0*(weight*.88-balance)-1.4*_rock
	if loaded: torque += 5.2*(sway-balance)
	_tilt += (46.0*(bank-roll)-9.5*_tilt-torque*.105*rider_load)*dt
	_rock += (torque/rider_load-10.0*balance-3.8*_rock-acceleration*(1.9+stand*.66))*dt
	roll = clampf(roll+_tilt*dt,-1.0,1.0)
	balance = clampf(balance+_rock*dt,-1.0,1.0)
	_swing += (26.0*(balance-sway)-5.2*_swing-acceleration*1.03)*dt
	sway = clampf(sway+_swing*dt,-1.0,1.0)
	if airborne: return
	# Leaning into the bend relieves the outer feet; steering alone cannot
	# generate arbitrarily high lateral forces on wet surfaces.
	var error := absf(demand-.80*balance)
	var overload := maxf(0.0,error-.63*grip)
	var target := clampf((overload*.95+.17*mud*speed/6.0)*rider_load,0.0,1.0)
	slip = lerpf(slip,target,1.0-exp(-dt*(7 if target>slip else (5 if agile else 3))))
	var drift := (traction.x-traction.y+traction.z-traction.w)*.48
	_slide = lerpf(_slide,drift-signf(demand)*slip*speed*.45,1.0-exp(-dt*5.2))

func _contact(force:float, reason:String) -> void:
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
	impact_kind=_reason if impact>0 else ""
	speed*=1.0-.27*_pending
	_swing += _pending*2.0
	landing=0.0; _pending=0.0

func _cushion() -> void:
	saves+=1; saved=1.0; _release=0.0; landing=0.0
	_rock*=.25; _tilt*=.38; _swing*=.53; _sink=minf(4.0,_sink)
	_pending=0.0

func crash() -> void:
	if _cooldown>0: return
	collision=true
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
	if absf(direction)<.25: return
	for b:float in BUMPS:
		var ahead := (b-travel)/direction
		if ahead>.0: warning=minf(warning,ahead)

func advance(dt:float,throttle:float,turn:float,weight:float,rise:bool,sprint:bool,jump:bool,assisted:bool) -> void:
	collision=false; impact=0; impact_kind=""; refused=false
	if dt<=0 or dt>.1: return
	elapsed+=dt
	bump=maxf(0,bump-dt)
	_release=maxf(0,_release-dt)
	_kick=maxf(0,_kick-dt)
	_cooldown=maxf(0,_cooldown-dt)
	saved=maxf(0,saved-dt)
	if _up and not rise and stand>=.35:
		_release=.48
		if landing>0: _cushion()
	if rise: _release=0
	_up=rise
	stand=lerpf(stand,1.0 if rise else 0.0,1.0-exp(-dt*10))
	if landing>0:
		landing=maxf(0,landing-dt)
		if landing<=0: _hard_landing()
	var grip:=_feet()
	if jump and not _jump_down and not airborne:
		if speed<1.4 or _kick>0.0 or landing>0.0:
			refused=true
		else:
			airborne=true
			launch_speed=takeoff(speed,stand,grip,loaded)
			traction=Vector4.ZERO
			vertical=launch_speed
	_jump_down=jump
	if not airborne:
		var drive:=clampf(throttle,-1,1)
		var goal:=4.6+drive*(4.6 if drive<0 else 1.4)
		if sprint and drive>=0: goal=8
		goal *= (1.0-.34*mud-.41*water)*(1-.29*slip)*(1+.12*saved)
		if _kick>0.0: goal=0.0
		speed=move_toward(speed,goal,dt*(5.0*grip if speed<goal else 7.5))
	_steering(dt,clampf(turn,-1.0,1.0),assisted,grip)
	_body(dt,clampf(weight,-1.0,1.0),grip)
	var old_s:=travel
	var old_x:=x
	var ds:=dt*(-3.7*_kick/.36 if _kick>0 else speed)
	var lateral:=_slide*dt*minf(1.0,speed*2.0)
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
			_line=offset
	elif not is_equal_approx(offset,side) and _cooldown<=0.0:
		crash()
		impact_kind="edge"
		_line=clampf(offset,limits.x+.7,limits.y-.7)
	var ground:=Island.surface(travel,x)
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
			_contact(severity(speed,closing_speed,loaded),"jump")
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
	_warn()
