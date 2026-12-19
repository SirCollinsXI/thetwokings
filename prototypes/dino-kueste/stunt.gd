extends Node3D
## Active ragdoll with a fixed 120 Hz joint solver. The saddle carries the
## rider until release. The takeoff frame then remains fixed in the world
## so movement of the animal cannot drag the airborne actor or its cargo.
## The two torso points carry the arms and legs, each with a free joint and
## end point. Head, glove, hip and boot contacts can all change the landing.
const STEP := 1.0 / 120.0
const SPINE := .42
const HIP := 0
const NECK := 1
const GRIP_TIME := .97
const RADIUS := [.16,.215,.068,.071,.068,.071,.095,.113,.095,.113]
const GRAVITY := Vector3(0,-9.81,0)
const DRAG := .998
const Island := preload("res://world.gd")
# Per-surface kinetic friction, restitution, maximum yielding depth (m)
# and seconds to stand after an uncontrolled impact. Tuned for the trail.
const SURFACES := {
	"sand":   Vector4(.89,.035,.092,1.14),
	"grass":  Vector4(.53,.155,.018,1.05),
	"mud":    Vector4(.34,.018,.056,1.38),
	"water":  Vector4(1.4,.010,.00,1.40),
	"ice":    Vector4(.075,.17,.00,1.52),
	"rock":   Vector4(.76,.19,.00,1.26),
	"gravel": Vector4(.46,.13,.028,1.22),
	"bridge": Vector4(.58,.24,.00,1.19)
}
# A world-X gust affects loose cargo more than the heavier rider.
var wind := 0.0
var intercept := 0.0
var protect := 0.0
var impact_id := 0
var impact_point := Vector3.ZERO
var guard_point := Vector3.ZERO
var hazards: Array[Dictionary] = []
var _push := Vector3.ZERO
var _hit := Vector3.ZERO
var _pad := Vector4.ZERO
var _sink := 0.0
var _outward := 0.0
var _brace := 0.0
var _threat := Vector3.ZERO
var _approach_v := Vector3.ZERO
var phase := ""
var side := 1.0
var caught := false
var assisted := false
var focus_point := Vector3.ZERO
# Inputs from the mount and terrain. Outputs guide the pursuing animal.
var speed := 0.0
var medium := "sand"
var steer_hint := 0.0
var recovering := 0.0
var recovery := ""
var effort := 0.0
var ground_impact := 0.0
var near_miss := 0.0
var braced := false
var _fold := 0.0
var _purchase := 0.0
var _spring := 0.0
var _air_speed := 0.0
var _return_velocity := Vector3.ZERO
var _body_velocity := Vector3.ZERO
var _land := Vector3.ZERO
var _face := 0.0
var _recovery_time := 0.0
var _rein_connected := false
var _fixed_frame := false
# Optional terrain lookup in world coordinates (progress = -world.z).
var surface: Callable
var terrain_type: Callable
var _source: Node3D
var _visor: Node3D
var _digits: Array[Node3D] = []
var _pilot: MeshInstance3D
var _gloves: Array[MeshInstance3D] = []
var _boots: Array[MeshInstance3D] = []
var _shell: MeshInstance3D
var _nest: MeshInstance3D
var _terrain := PackedFloat32Array()
var _p := PackedVector3Array()
var _old := PackedVector3Array()
var _start := PackedVector3Array()
var _target := PackedVector3Array()
var _basis := Basis.IDENTITY
var _yaw := 0.0
var _acc := 0.0
var _time := 0.0
var _trust := 0.0
var _cargo := false
var _egg := Vector3.ZERO
var _egg_v := Vector3.ZERO
var _result := ""
var _air_time := 0.0
var _egg_spin := 0.0
var _return_spin := 0.0
var _start_egg := Vector3.ZERO
var _stick := Vector3.ZERO

func _copy(part: MeshInstance3D) -> MeshInstance3D:
	var dup := part.duplicate() as MeshInstance3D
	dup.visible = true
	add_child(dup)
	return dup

func _build(dino: Node3D) -> void:
	# Share the mesh resources with the mounted rider. Only animation
	# transforms change during the stunt, including scarf and helmet.
	_pilot = _copy(dino.get("_pilot"))
	_visor = _pilot.get_node_or_null("Aviator/FlyingCap") as Node3D
	_digits.clear()
	_rein_connected = "fallen_hand" in dino and "fallen_grip" in dino
	for i in 6:
		_gloves.append(_copy(dino.get("_arms")[i]))
		if i%3==2:
			_digits.append(_gloves[i].get_node_or_null("Fingers") as Node3D)
		_boots.append(_copy(dino.get("_knees")[i]))
	_shell = _copy(dino.get("_shell"))
	# The original basket is hidden with the pilot during a slip. Keep
	# the wicker on the saddle while only the egg comes loose.
	var basket := dino.get("_basket") as MeshInstance3D
	_nest = MeshInstance3D.new()
	_nest.mesh = basket.mesh
	_nest.material_override = basket.material_override
	add_child(_nest)
	_p.resize(10)
	_old.resize(10)
	_target.resize(10)
	_terrain.resize(10)

func _mounted_pose(dino: Node3D) -> void:
	# Convert the moving saddle into this frame for an actual interception.
	var rider := dino.get("_pilot") as MeshInstance3D
	_target[HIP] = rider.position
	_target[NECK] = rider.position+rider.basis.y*SPINE
	for i in 2:
		_target[2+2*i] = dino.get("_arms")[3*i+1].position
		_target[3+2*i] = dino.get("_arms")[3*i+2].position
		_target[6+2*i] = dino.get("_knees")[3*i+1].position
		_target[7+2*i] = dino.get("_knees")[3*i+2].position
	if _fixed_frame:
		var saddle := global_transform.affine_inverse()*dino.global_transform
		for i in 10: _target[i] = saddle*_target[i]

func _basket(dino: Node3D) -> Vector3:
	var shell := dino.get("_shell") as MeshInstance3D
	return to_local(shell.global_position)

func start(dino: Node3D, direction: float, trust: float, cargo: bool) -> void:
	reset()
	if _source != dino:
		for item in get_children():
			remove_child(item)
			item.free()
		_gloves.clear()
		_boots.clear()
		_source = dino
		_build(dino)
	global_transform = dino.global_transform
	phase = "grip"
	side = -1.0 if direction < 0 else 1.0
	_cargo = cargo
	_trust = clampf(trust,0,1)
	_shell.visible = cargo
	_nest.visible = cargo
	var shell := dino.get("_shell") as MeshInstance3D
	for i in shell.get_child_count():
		_shell.get_child(i).visible = shell.get_child(i).visible
	caught = cargo
	_egg = _basket(dino)
	_egg_v = Vector3.ZERO
	_mounted_pose(dino)
	_p = _target.duplicate()
	_old = _p.duplicate()
	_start = _p.duplicate()
	_stick = _start[3+2*_anchor()]
	# Initial shock launches the hips first. The shoulder resists it.
	_old[HIP] -= Vector3(side*(1.9+.083*speed),-.65,.24)*STEP
	_old[NECK] -= Vector3(side*.68,-.21,.13)*STEP
	visible = true
	_render()

func reset() -> void:
	if _rein_connected and is_instance_valid(_source):
		_source.set("fallen_hand",-1)
	phase = ""
	steer_hint = 0.0
	intercept = 0.0
	protect = 0.0
	guard_point = Vector3.ZERO
	_pad = SURFACES.sand
	_sink = 0
	_outward = 0
	_brace = 0
	_approach_v = Vector3.ZERO
	recovering = 0.0
	recovery = ""
	ground_impact = 0.0
	near_miss = 0.0
	braced = false
	_fold = 0.0
	_purchase = 0.0
	_spring = 0.0
	_air_speed = 0.0
	_return_velocity = Vector3.ZERO
	_body_velocity = Vector3.ZERO
	_fixed_frame = false
	visible = false
	_time = 0.0
	_acc = 0.0
	effort = 0.0
	_yaw = 0.0
	_air_time = 0.0
	_egg_spin = 0.0
	_result = ""
	caught = false
	assisted = false
	focus_point = Vector3.ZERO

func step(dt: float, dino: Node3D, weight: float, catching: bool) -> String:
	if phase.is_empty() or dt <= 0.0:
		return ""
	if not _fixed_frame:
		global_transform = dino.global_transform
	_acc += minf(.1,dt)
	while _acc >= STEP and _result.is_empty():
		_acc -= STEP
		_outward = clampf(weight*side,0,1)
		_simulate(dino,clampf(-side*weight,0,1),catching)
	if not _result.is_empty():
		visible = false
		if _rein_connected: _source.set("fallen_hand",-1)
		phase = ""
		intercept = 0
		protect = 0
		return _result
	_render()
	return ""

func _floor_height(at: Vector3) -> float:
	if not surface.is_valid(): return 0.0
	var w := to_global(at)
	return float(surface.call(-w.z,w.x)) - global_position.y

func _spine() -> void:
	var y := (_p[NECK]-_p[HIP]).normalized()
	if y.length_squared() < .5: y = Vector3.UP
	var z := Vector3(sin(_yaw),0,cos(_yaw))
	var x := y.cross(z)
	if x.length_squared() < .01:
		x = y.cross(Vector3.RIGHT if absf(y.x)<.75 else Vector3.UP)
	x = x.normalized()
	_basis = Basis(x,y,x.cross(y))

func _root(limb: int) -> Vector3:
	var s := -1.0 if limb%2 == 0 else 1.0
	return _p[HIP]+_basis*(Vector3(s*.163,.353,0) if limb<2 else Vector3(.133*s,.012,0))

func _material(point: Vector3) -> String:
	var name_at := medium
	if terrain_type.is_valid():
		var w := to_global(point)
		var s := -w.z
		name_at = String(terrain_type.call(s,w.x))
		# The ground shader places grass along the two sandy shoulders.
		var edge := absf(w.x-Island.center(s))
		if name_at=="sand" and s>=3 and s<=196 and (s<119 or s>151) and edge>=3.57 and edge<=5.7 and w.y>.17:
			return "grass"
	match name_at:
		"clay": return "mud"
		"ford": return "water"
		"wood": return "bridge"
		"stone": return "rock"
	return name_at if name_at in SURFACES else "sand"

func _contact(i: int) -> void:
	var floor_y: float = _terrain[i]+RADIUS[i]-minf(_sink,.015 if i>=2 else .10)
	if i==NECK:
		floor_y += .19*maxf(0.0,-_basis.y.y)
	if _p[i].y >= floor_y: return
	var v := _p[i]-_old[i]
	_p[i].y = floor_y
	# Diminish tangential travel by friction times the normal impulse.
	# In clay a planted glove can anchor the torso while a shoe slips.
	var mu := _pad.x
	if medium=="mud": mu *= .4 if i>=6 else 2.35
	if i==3 or i==5: mu *= 1.0+.45*_brace
	var tangent := sqrt(v.x*v.x+v.z*v.z)
	var loss := (1+_pad.y)*maxf(-v.y,9.81*STEP*STEP)*mu
	var slide := maxf(0.0,1.0-loss/maxf(tangent,.00001))
	if medium=="water": slide *= .63
	_old[i] = _p[i]-Vector3(v.x*slide,maxf(0.0,-_pad.y*v.y),v.z*slide)

func _constrain() -> void:
	# Position-based constraints, with lighter hands and feet. The free ends
	# pull back on the trunk, except when hanging from the saddle.
	var near_ground := phase=="ground" or (phase=="air" and _p[HIP].y-_floor_height(_p[HIP]) < 1.35)
	if near_ground:
		for i in 10: _terrain[i] = _floor_height(_p[i])
	for pass_id in 5:
		var axis := _p[NECK]-_p[HIP]
		var error := axis.normalized()*(axis.length()-SPINE)
		_p[HIP] += error*.4
		_p[NECK] -= error*.6
		_spine()
		for limb in 4:
			var joint := 2+2*limb
			var tip := joint+1
			var root_pos := _root(limb)
			var upper := .25 if limb<2 else .465
			var lower := .255 if limb<2 else .485
			var fixed := phase=="grip" and limb==_anchor()
			if fixed:
				# A pinned hand must transfer tension to the shoulder. Leave a
				# small bend in the elbow even at full extension.
				var pull := _stick-root_pos
				var correction := pull.normalized()*maxf(0,pull.length()-upper-lower+.004)
				_p[NECK] += correction*.8
				_p[HIP] += correction*.36
				root_pos = _root(limb)
			if fixed:
				_p[tip] = _stick
			# Limit folding (knees and wrists cannot penetrate the torso).
			var d := _p[tip]-root_pos
			var min_span := .19 if limb<2 else .32
			if not fixed and d.length()<min_span:
				_p[tip] = root_pos+d.normalized()*min_span
			d = _p[joint]-root_pos
			var e := d.normalized()*(d.length()-upper)
			var coupling := .095 if phase=="air" or phase=="ground" else 0.0
			_p[joint] -= (1.0-coupling)*e
			_p[NECK if limb<2 else HIP] += e*coupling
			d = _p[tip]-_p[joint]
			e = d.normalized()*(d.length()-lower)
			_p[joint] += e*(1.0 if fixed else .35)
			if not fixed: _p[tip] -= e*.65
		if near_ground:
			for i in 10: _contact(i)

func _anchor() -> int:
	# The inner hand remains on the grip until the rider is thrown free.
	return 0 if side>0.0 else 1

func _launch() -> void:
	phase = "air"
	_fixed_frame = true
	_air_speed = speed
	# Keep the point from which the rider was knocked loose in world
	# coordinates. The dinosaur can step in between this and the egg.
	_threat = global_position-global_basis.z*.46
	_time = 0.0
	effort = 0.0
	caught = false
	for i in 10:
		var v := Vector3(1.02*side,3.54,.35-_air_speed)
		if i==NECK: v += Vector3(side*1.63,.18,-.21)
		if i in [3,5]: v += Vector3(side*.62,1.4,-.78)
		if i>=6: v += Vector3(-side*.65,.35,.47)
		_old[i] = _p[i]-v*STEP
	_egg_v = Vector3(2.94*side,3.93,-.33-_air_speed)

func _recover() -> void:
	# Pulse once as the trajectory changes, before the .69 s vault ends.
	if phase=="air" or _time>GRIP_TIME*.67: near_miss=.58
	phase = "return"
	protect = 0.0
	_time = 0.0
	_start = _p.duplicate()
	_start_egg = _egg
	_return_spin = _egg_spin
	_return_velocity = _body_velocity.limit_length(6.8)
	caught = _cargo

func _return_limbs(u: float) -> void:
	# Solve the catching arm and stirrup reach analytically, retaining
	# elbow and knee bend directions when changing between the two poses.
	_spine()
	for limb in 4:
		var joint := 2+2*limb
		var tip := joint+1
		var root := _root(limb)
		var upper := .25 if limb<2 else .465
		var lower := .255 if limb<2 else .485
		var delta := _p[tip]-root
		var axis := delta.normalized() if delta.length_squared()>.0001 else -_basis.y
		var span := clampf(delta.length(),.14 if limb<2 else .33,upper+lower-.004)
		var pole := _p[joint]-root
		pole -= axis*pole.dot(axis)
		if pole.length_squared()<.0001: pole = axis.cross(_basis.x)
		if pole.length_squared()<.0001: pole = axis.cross(_basis.y)
		var along := (upper*upper-lower*lower+span*span)/(2.0*span)
		var bend := sqrt(maxf(0.0,upper*upper-along*along))
		var follow := 1.0-smoothstep(.81,1.0,u)
		_p[joint] = _p[joint].lerp(root+axis*along+pole.normalized()*bend,follow)
		_p[tip] = _p[tip].lerp(root+axis*span,follow)

func _return_to_saddle(dino: Node3D) -> void:
	_mounted_pose(dino)
	intercept = move_toward(intercept,0.0,4.0*STEP)
	var u := smoothstep(0,.69,_time)
	var arc := sin(u*PI)
	var coast := _return_velocity*_time*pow(1.0-clampf(_time/.69,0,1),2.0)
	# Mira's head lifts the rider over the front of the saddle on a rescue.
	var lift := Vector3(0,.47,-.47 if assisted else 0.0)*arc+coast
	for i in 10:
		_p[i] = _start[i].lerp(_target[i],u)+lift
	var saddle_yaw := (global_basis.inverse()*dino.global_basis).get_euler().y
	_yaw = lerp_angle(_yaw,saddle_yaw,u)
	_p[NECK] = _p[HIP]+(_p[NECK]-_p[HIP]).normalized()*SPINE
	var hand := 3+2*_anchor()
	var hold := 0.0
	if _cargo and _air_time>0.0:
		hold = smoothstep(0,.14,_time)*(1.0-smoothstep(.33,.64,_time))
		_p[hand] += (Vector3(0,.04,.32)+(_start_egg-_start[hand]).limit_length(.25))*hold
	_return_limbs(u)
	if _cargo:
		_egg = _start_egg.lerp(_basket(dino),u)+coast
		if _air_time>0.0:
			# Catch the shell on the inside glove, cradle it through the
			# centre of the vault, then place it back into the moving nest.
			_egg = _egg.lerp(_p[hand]+Vector3(0,.18,.28),hold)
			_egg_spin = lerp_angle(_return_spin,0,u)
	if _time >= .69: _result = "saved"

func _falling_egg() -> void:
	var draft := global_basis.inverse()*Vector3.RIGHT*clampf(wind,-1,1)
	_egg_v += (GRAVITY+draft*2.7)*STEP
	_egg += STEP*_egg_v
	_egg_spin += STEP*_egg_v.x*1.7
	var floor_y := _floor_height(_egg)+.34
	if _egg.y>floor_y+.38: return
	var land := _material(_egg)
	var response: Vector4 = SURFACES[land]
	floor_y -= response.z*.76
	if land=="water":
		# In the ford the floating egg finds its waterline without a
		# rigid rebound. Water depth varies across the bank.
		var depth := clampf(.071-global_position.y-floor_y+.34,0,.62)
		var submerged := clampf((floor_y+depth-_egg.y)/.32,0,1)
		_egg_v.y += submerged*STEP*24
		_egg_v *= exp(-STEP*7.9*submerged)
	if _egg.y<floor_y:
		_egg.y = floor_y
		var slide := exp(-response.x*(absf(_egg_v.y)*.19+STEP*3.4))
		_egg_v.y = absf(_egg_v.y)*response.y
		_egg_v.x *= slide
		_egg_v.z *= slide

# Damped muscle controllers accelerate the free points toward feasible
# targets. Limb lengths and terrain contacts still win in the solver.
func _muscle(index: int, goal: Vector3, stiffness: float, damping: float) -> void:
	var v := _p[index]-_old[index]
	_p[index] += (goal-_p[index])*(stiffness*STEP*STEP)-v*(damping*STEP)

func _hang(dino: Node3D, reach: float) -> void:
	var displacement := smoothstep(.0,.32,_time)
	var grip := dino.get("_body") as MeshInstance3D
	var handle := grip.transform*Vector3(side*.22,.91,-.29)
	_stick = _start[3+2*_anchor()].lerp(handle,displacement)
	# Opposing weight and a squeeze on the reins stiffen the trunk and
	# bring the outer arm back across the chest. Fatigue makes it sink.
	_spring += (reach-_spring)*(1.0-exp(-STEP*13.0))
	var drop := clampf(.13*_time-.18*_spring,-.18,.16)
	var across := .84-.42*_spring+.073*sin(9.3*_time)
	var pelvis := handle+Vector3(side*(across-.21),-.54-drop,.36)
	var chest := handle+Vector3(side*(across-.40),-.18-drop,.22)
	var rigidity := 102.0+94.0*_spring
	_muscle(HIP,_start[HIP].lerp(pelvis,displacement),rigidity,11.0)
	_muscle(NECK,_start[NECK].lerp(chest,displacement),rigidity+43.0,12.0)
	_yaw = -.54*side*displacement*(1.0-.76*_spring)
	var free := 3+2*(1-_anchor())
	var wave := _root(1-_anchor())+Vector3(side*.36,.12+.30*sin(16*_time),.14)
	_muscle(free,wave.lerp(handle+Vector3(side*.17,.08,.04),_spring),165,8.0)
	for i in 2:
		var foot := 7+2*i
		var kick := sin(15.0*_time+PI*i)
		var stirrup := grip.transform*Vector3(side*.69,.21,-.055)
		var flail := _p[HIP]+Vector3(side*(.33+.13*kick),-.58,.37*kick)
		_muscle(foot,flail.lerp(stirrup,_spring if i==_anchor() else 0.0),96.0,6.0)

func _pursuit(dino: Node3D) -> Vector3:
	# Solve the descending intersection with saddle height. Clamp the
	# horizon before estimating the future position of both moving bodies.
	var local := dino.to_local(to_global(_p[HIP]))
	var seat := dino.get("_pilot") as MeshInstance3D
	var v := _body_velocity.limit_length(11.0)
	var altitude := local.y-seat.position.y
	var discriminant := v.y*v.y+19.62*altitude
	var lead_time := clampf((v.y+sqrt(maxf(0,discriminant)))/9.81,.085,.58)
	var landing := dino.to_local(to_global(_p[HIP]+v*lead_time))
	landing.z += speed*lead_time
	var ahead := maxf(.74,absf(landing.z))
	steer_hint = clampf(landing.x/ahead,-1,1)
	# Favour the predicted landing point as familiarity grows. A caller
	# steers only the mount; the rider's flight remains independent.
	var want := (.37+.63*_trust)*steer_hint
	intercept = lerpf(intercept,want,1.0-exp(-13*STEP))
	if altitude<-.4 and v.y<0 and _cargo: _guard(dino)
	return local

func _danger_near(shell: Vector3) -> Vector3:
	# Solve the closest approach to moving boulders. Broken branches and
	# fences drop out as soon as the world marks their fragments spent.
	var best := _threat
	var distance := 4.7
	for obj:Dictionary in hazards:
		if obj.kind in ["bush","branch"]: continue
		var point := Vector3(obj.x,shell.y,-obj.s)
		if obj.spent:
			if obj.kind!="rock" or not is_instance_valid(obj.node): continue
			point = obj.node.to_global(Vector3.UP*.64)
			var velocity:Vector3 = obj.velocity
			point += velocity*clampf((shell-point).dot(velocity)/maxf(.001,velocity.length_squared()),0,.48)
			point.y=shell.y
		var gap:float = point.distance_to(shell)-obj.radius
		if gap<distance:
			distance = gap
			best = point
	return best

func _guard(dino: Node3D) -> void:
	if not _cargo: return
	# Once interception is lost, lead the loose egg as well. Leave a
	# shoulder's width between it and Mira so she never aims at the egg.
	var shell := to_global(_egg+Vector3(_egg_v.x,0,_egg_v.z).limit_length(5.5)*.24)
	var line := _danger_near(shell)-shell
	line.y=0
	guard_point = shell+line.normalized()*minf(.98,line.length()*.58)
	var gap := dino.to_local(guard_point)
	var bearing := atan2(gap.x,-gap.z)
	var correction := clampf(bearing*.93,-1.0,1.0)
	correction *= smoothstep(.10,.43,Vector2(gap.x,gap.z).length())
	protect = move_toward(protect,.65+.35*_trust,STEP*4.2)
	intercept = lerpf(intercept,correction*protect,1.0-exp(-9*STEP))
	steer_hint = correction

func _fly(inward: float, reach: float) -> void:
	var aim := -side*inward
	var draft := global_basis.inverse()*Vector3.RIGHT*clampf(wind,-1,1)
	var bank := (Vector3(aim*7.7,0,-.8*inward)+draft*1.48)*STEP*STEP
	_p[HIP] += bank
	_p[NECK] += bank
	_yaw += side*(.94-1.6*inward)*STEP
	# The inside hand reaches for the shell. The other arm counterbalances
	# and the knees tuck to control rotation, then extend for landing.
	var tuck := 1.0-smoothstep(.46,.93,_air_time)
	for i in 2:
		var hand := 3+2*i
		var knee := 6+2*i
		var outward := -1.0 if i==0 else 1.0
		var grasp := _root(i)+_basis*Vector3(outward*.36,.14*tuck-.33*(1-tuck),-.18)
		if _cargo and i==_anchor():
			grasp = grasp.lerp(_egg,reach)
		_muscle(hand,grasp,66.0+90.0*reach,1.5)
		_muscle(knee,_root(i+2)-_basis.z*.36*tuck-_basis.y*(.43-.16*tuck),50.0,1.1)
	if _body_velocity.y< -1.2:
		_prepare_contact()

func _prepare_contact() -> void:
	# Use time to impact, including sloping ground. Reaching in from a
	# failed catch now plants the outer glove and extends the leading boot.
	# The other arm tucks in to clear the shoulder on the subsequent roll.
	var below:=_p[HIP]+_body_velocity*.085
	var height:=maxf(0.0,_p[HIP].y-_floor_height(below)-.34)
	var vy:=_body_velocity.y
	var left:=(vy+sqrt(vy*vy+19.62*height))/9.81
	if left>.31: return
	_fold=(1.0-smoothstep(.04,.31,left))*(.28+.72*_brace)
	var forward:=Vector3(_body_velocity.x,0,_body_velocity.z).normalized()
	for i in 2:
		var lead:=i!=_anchor()
		var across:=-1.0 if i==0 else 1.0
		var hand:=_root(i)+Vector3(across*.07,-.46,0)+forward*.12
		if not lead: hand=_p[NECK]-_basis.z*.18+_basis.x*across*.12
		hand.y=maxf(hand.y,_floor_height(hand)+.07)
		var foot:=_root(i+2)+Vector3(.16*across,-.82 if lead else -.44,0)
		foot+=forward*(.20 if lead else -.34)
		foot.y=maxf(foot.y,_floor_height(foot)+.11)
		_muscle(3+i*2,hand,335*_fold,6*_fold)
		_muscle(7+i*2,foot,215*_fold,4*_fold)
	# Only award the full benefit if a limb is actually within contact
	# tolerance of the collision plane. Releasing the key can't undo it.
	for tip in [3,5,7,9]:
		var gap:float=_p[tip].y-_floor_height(_p[tip])-RADIUS[tip]
		if gap<.045:
			_purchase=maxf(_purchase,_fold*_brace)

func _touch_down() -> void:
	phase = "ground"
	_time = 0.0
	_face = _yaw
	medium = _material(_p[HIP])
	_pad = SURFACES[medium]
	match medium:
		"mud","ice": recovery = "slip"
		"water": recovery = "wade"
		"sand","grass": recovery = "roll"
		_: recovery = "kneel"
	_hit = _p[HIP]
	_hit.y = _floor_height(_hit)
	impact_id += 1
	impact_point = to_global(_hit)
	# Use the approach before the contact solver removes normal velocity.
	var fall := maxf(-_approach_v.y,-_body_velocity.y)
	braced=_purchase>.32
	ground_impact = clampf(fall/6.4,0,1)*(1.0-.17*_brace-.20*_purchase)
	var run := Vector3(_approach_v.x,0,_approach_v.z).limit_length(6.6)
	var direction := run.normalized()
	if direction.is_zero_approx(): direction=Vector3.RIGHT*side
	var slide := minf(1.46,run.length_squared()/(2.0*9.81*_pad.x))
	if medium=="water": slide=minf(slide,.20)
	var slope := Vector3(_floor_height(_hit-Vector3.RIGHT*.24)-_floor_height(_hit+Vector3.RIGHT*.24),
		0,_floor_height(_hit-Vector3.BACK*.24)-_floor_height(_hit+Vector3.BACK*.24))
	var downhill := slope.limit_length(.22)*(.46 if medium!="ice" else 2.8)
	_push = direction*(slide*(1-.39*_brace-.19*_purchase)+.08)+downhill
	_land = _hit+_push
	_recovery_time = _pad.w*(1.0-.13*_brace-.085*_purchase)

func _rise(dino: Node3D) -> void:
	recovering = minf(1.0,_time/_recovery_time)
	var t := recovering
	var to_mount := to_local(dino.global_position)-_land
	var yaw_target := atan2(-to_mount.x,-to_mount.z)
	var align := smoothstep(.2,.87,t)
	_yaw = lerp_angle(_face,yaw_target,align)
	_guard(dino)
	var up := smoothstep(.30,.87,t)
	var roll := 0.0
	var cough := 0.0
	var skid := 0.0
	if recovery=="roll":
		# A tucked lateral shoulder roll transfers weight onto both feet.
		var finish := .53 if medium=="grass" else .62
		roll = -side*TAU*(1.0-smoothstep(.0,finish,t))
		# A placed glove feeds directly into a tighter shoulder roll;
		# an uncontrolled spill keeps the arms spread for longer.
		if braced: roll+=side*.47*sin(TAU*minf(1.0,t/finish))
		if medium=="grass": up=smoothstep(.24,.74,t)
	elif recovery=="slip":
		skid = sin(smoothstep(.24,.62,t)*PI)
		up = .48*smoothstep(.08,.30,t)-.43*smoothstep(.30,.44,t)+.95*smoothstep(.45,.94,t)
		if medium=="ice":
			skid = sin(smoothstep(.08,.76,t)*PI)
			up = smoothstep(.44,.90,t)
	elif recovery=="wade":
		cough = sin(t*31)*smoothstep(.42,.54,t)*(1-smoothstep(.81,1.0,t))
		up = smoothstep(.27,.80,t)
	else:
		up = .38*smoothstep(.09,.31,t)+.62*smoothstep(.49,.90,t)
	var approach := Basis(Vector3.UP,_yaw)
	var forward := -approach.z
	var lean := approach*Vector3(sin(roll),cos(roll),0)
	# Integrate the decelerating skid; planting a glove trims the slide.
	var halt := .82 if medium=="ice" else .64 if medium=="mud" else .48
	var coast := clampf(t/halt,0,1)
	var anchor := _hit+_push*(coast*(2-coast))+Vector3(side*.11*skid,0,0)
	_sink = _pad.z*ground_impact*(1.0-smoothstep(.30,.72,t))
	var rebound := 0.0
	if medium=="bridge": rebound=.126*sin(23*t)*exp(-4.2*t)
	if medium=="gravel": rebound=.04*sin(44*t)*exp(-5.4*t)
	if medium=="water": rebound=-.105*(1.0-up)
	var pelvis := anchor+Vector3.UP*(_floor_height(anchor)-anchor.y+.21+.68*up+.125*absf(sin(roll))+.033*cough-_sink+rebound)
	var chest := pelvis+lean*SPINE+forward*(.15*(1-up)+.071*cough)
	var power := smoothstep(0,.15,t)
	_muscle(HIP,pelvis,265*power,21*power)
	_muscle(NECK,chest,310*power,17*power)
	for i in 2:
		var s := -1.0 if i==0 else 1.0
		var foot := anchor+approach.x*s*(.17+.24*skid)+forward*s*(.16*(1.0-up)+.035)
		foot.y = _floor_height(foot)+.113
		var knee := foot+Vector3.UP*(.20+.22*up)+forward*(.35-.20*up)
		var palm := anchor+approach.x*s*.27+forward*.30
		palm.y = _floor_height(palm)+.074
		var hand := pelvis+approach.x*s*.26+forward*(.08+.11*cough)
		var brace := 1-smoothstep(.28,.62,t)
		if medium=="ice":
			hand += approach.x*s*.23*skid
			foot += forward*s*.43*skid
		if medium=="bridge":
			palm += forward*s*.23*(1.0-up)
		if medium=="rock" or medium=="gravel":
			knee -= Vector3.UP*.13*(1.0-up) if s==side else Vector3.ZERO
		if recovery=="roll":
			brace*=smoothstep(.24,.46,t)
			if braced:
				var tuck:=1.0-smoothstep(.26,.55,t)
				hand=hand.lerp(chest-forward*.13+approach.x*s*.16,tuck)
				foot=foot.lerp(pelvis+approach.x*s*.18-forward*.30,tuck)
				knee=knee.lerp(pelvis+forward*.32-lean*.17,tuck)
		if recovery=="wade":
			hand+=approach.x*s*(.19*absf(cough)+.16*(1.0-up))
			foot.y+=.19*maxf(0.0,s*sin(15*t))*sin(t*PI)
		brace = clampf(brace+.25*_brace*(1-up),0,1)
		_muscle(3+2*i,hand.lerp(palm,brace),190*power,10*power)
		_muscle(6+2*i,knee,235*power,14*power)
		_muscle(7+2*i,foot,360*power,16*power)

func _simulate(dino: Node3D, inward: float, catching: bool) -> void:
	_time += STEP
	near_miss=maxf(0,near_miss-STEP)
	var reach := maxf(inward,1.0 if catching else 0.0)
	if phase in ["air","ground"]:
		_brace = lerpf(_brace,reach,1.0-exp(-12*STEP))
	if phase=="return":
		_return_to_saddle(dino)
		return
	if phase=="grip":
		_egg = _basket(dino)
		effort = clampf(effort+STEP*(reach-.15),0,1)
		if _time>.32 and effort>.155:
			_recover()
			return
		if _time>=GRIP_TIME:
			_launch()
	elif phase=="air":
		_air_time += STEP
		effort = clampf(effort+STEP*(reach-.10),0,1)
		var gap := _pursuit(dino)
		var near := Vector2(gap.x,gap.z).length() < 2.85
		var can_reach := _p[HIP].y>1.17+_floor_height(_p[HIP])
		var reachable := Vector2(gap.x,gap.z).length() < 1.06+1.01*_trust
		if reachable and can_reach and _trust>=.8 and _time>.32 and effort<.1 and _outward<.42:
			assisted = true
			_recover()
			return
		if near and can_reach and _time>.28 and effort>.135:
			_recover()
			return
		if _time>1.55: _touch_down()
	elif phase=="ground" and _time>=_recovery_time:
		_result = "thrown"
		return

	var before := _p[HIP]
	for i in 10:
		var v := (_p[i]-_old[i])*DRAG
		_old[i] = _p[i]
		_p[i] += v+GRAVITY*STEP*STEP
	if phase=="grip": _hang(dino,reach)
	elif phase=="air": _fly(inward,reach)
	elif phase=="ground": _rise(dino)
	if _cargo and phase in ["air","ground"]: _falling_egg()
	_constrain()
	if phase=="air": _approach_v=_body_velocity
	_body_velocity = (_p[HIP]-before)/STEP
	if phase=="air" and (_p[HIP].y < .35+_floor_height(_p[HIP]) or _p[NECK].y < .36+_floor_height(_p[NECK])):
		_touch_down()

func _bone(node: MeshInstance3D,a: Vector3,b: Vector3) -> void:
	var y := b-a
	if y.length_squared() < .000001: return
	var z := Vector3.RIGHT.cross(y)
	if z.length_squared() < .000001: z = Vector3.FORWARD.cross(y)
	z = z.normalized()
	node.transform = Transform3D(Basis(y.cross(z).normalized(),y,z),a)

func _render() -> void:
	_spine()
	_pilot.transform = Transform3D(_basis,_p[HIP])
	focus_point = _source.to_local(to_global(_p[HIP]+_basis.y*.28))
	if _rein_connected:
		_source.set("fallen_hand",_anchor() if phase=="grip" else -1)
		if phase=="grip": _source.set("fallen_grip",to_global(_p[3+2*_anchor()]))
	var helmet := _pilot.get_node("Aviator") as MeshInstance3D
	var pant := sin(_time*30)*smoothstep(.42,.54,recovering)*(1-smoothstep(.81,1,recovering)) if recovery=="wade" else 0.0
	var tuck:=_fold if phase=="air" else _fold*(1.0-smoothstep(.13,.49,recovering)) if phase=="ground" else 0.0
	helmet.rotation = Vector3(.11*sin(_time*9)+.23*pant-.28*tuck,-.2*side,.19*_basis.y.x)
	if _visor:
		# A loosely fitted cap shifts on impact before the rider gets up.
		var jolt := .65*ground_impact*exp(-4.3*recovering)
		_visor.rotation = Vector3(-.26*jolt,0,-.17*side*jolt)
		_visor.position = Vector3(0,-.075*jolt,-.039*jolt)
	var cloth := _pilot as Node3D
	for i in 3:
		cloth = cloth.get_node("Scarf%d"%i) as Node3D
		cloth.rotation = Vector3(.35*sin(14*_time-i*.6),.32*side+.26*wind,.1*cos(_time*11-i))
	for i in 2:
		var off := i*3
		var elbow := 2+i*2
		var knee := 6+i*2
		_bone(_gloves[off],_root(i),_p[elbow])
		_bone(_gloves[off+1],_p[elbow],_p[elbow+1])
		_gloves[off+2].position = _p[elbow+1]
		_gloves[off+2].basis = _gloves[off+1].basis.orthonormalized()
		if _digits[i]:
			# Fingers open on release and close again on the shell.
			var squeeze := 0.0
			if phase=="grip": squeeze=1.0 if i==_anchor() else _spring
			elif phase=="return": squeeze=1.0 if i==_anchor() else smoothstep(.21,.56,_time)
			elif phase=="air": squeeze=smoothstep(.06,.19,effort)
			_digits[i].rotation.y=(-1.0 if i==0 else 1.0)*lerpf(-.51,.55,squeeze)
		_bone(_boots[off],_root(i+2),_p[knee])
		_bone(_boots[off+1],_p[knee],_p[knee+1])
		_boots[off+2].position = _p[knee+1]
		_boots[off+2].basis = _basis
		if phase=="ground":
			var planted := smoothstep(.25,.68,recovering)
			_boots[off+2].basis = _basis.slerp(Basis(Vector3.UP,_yaw),planted)
	if _cargo:
		_nest.global_transform = _source.get("_basket").global_transform
		_shell.position = _egg
		_shell.rotation.z = _egg_spin
