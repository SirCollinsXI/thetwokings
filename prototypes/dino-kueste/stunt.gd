extends Node3D
## Short active ragdoll in the moving saddle frame. Distances are in metres.
## The two torso points carry the arms and legs, each with a free joint and
## end point. Head, glove, hip and boot contacts can all change the landing.
const STEP := 1.0 / 120.0
const SPINE := .42
const HIP := 0
const NECK := 1
const GRIP_TIME := .97
const RADIUS := [.16,.215,.068,.071,.068,.071,.095,.113,.095,.113]
const GRAVITY := Vector3(0,-8.6,0)
const DRAG := .998
var phase := ""
var side := 1.0
var caught := false
var assisted := false
var focus_point := Vector3.ZERO
# Optional terrain lookup in world coordinates (progress = -world.z).
var surface: Callable
var _source: Node3D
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
var _effort := 0.0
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
	for i in 6:
		_gloves.append(_copy(dino.get("_arms")[i]))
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
	var rider := dino.get("_pilot") as MeshInstance3D
	_target[HIP] = rider.position
	_target[NECK] = rider.position+rider.basis.y*SPINE
	for i in 2:
		_target[2+2*i] = dino.get("_arms")[3*i+1].position
		_target[3+2*i] = dino.get("_arms")[3*i+2].position
		_target[6+2*i] = dino.get("_knees")[3*i+1].position
		_target[7+2*i] = dino.get("_knees")[3*i+2].position

func _basket(dino: Node3D) -> Vector3:
	var shell := dino.get("_shell") as MeshInstance3D
	return dino.to_local(shell.global_position)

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
	_stick = Vector3(side*.176,1.98,-.28)
	visible = true
	_render()

func reset() -> void:
	phase = ""
	visible = false
	_time = 0.0
	_acc = 0.0
	_effort = 0.0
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
	global_transform = dino.global_transform
	_acc += minf(.1,dt)
	while _acc >= STEP and _result.is_empty():
		_acc -= STEP
		_simulate(dino,maxf(0.0,-side*clampf(weight,-1,1)),catching)
	if not _result.is_empty():
		visible = false
		phase = ""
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

func _contact(i: int) -> void:
	var floor_y: float = _terrain[i]+RADIUS[i]
	if i==NECK:
		floor_y += .19*maxf(0.0,-_basis.y.y)
	if _p[i].y >= floor_y: return
	var v := _p[i]-_old[i]
	_p[i].y = floor_y
	_old[i] = _p[i]-Vector3(v.x*.75,maxf(0.0,-.25*v.y),v.z*.75)

func _constrain() -> void:
	# Position-based constraints, with lighter hands and feet. The free ends
	# pull back on the trunk, except when hanging from the saddle.
	var near_ground := phase=="ground" or (phase=="air" and _p[HIP].y < 1.3)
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
	_time = 0.0
	_effort = 0.0
	caught = false
	for i in 10:
		var v := Vector3(1.02*side,3.54,.35)
		if i==NECK: v += Vector3(side*1.63,.18,-.21)
		if i in [3,5]: v += Vector3(side*.62,1.4,-.78)
		if i>=6: v += Vector3(-side*.65,.35,.47)
		_old[i] = _p[i]-v*STEP
	_egg_v = Vector3(2.94*side,3.93,-.33)

func _recover() -> void:
	phase = "return"
	_time = 0.0
	_start = _p.duplicate()
	_start_egg = _egg
	_return_spin = _egg_spin
	caught = _cargo

func _return_to_saddle(dino: Node3D) -> void:
	_mounted_pose(dino)
	var u := smoothstep(0,.69,_time)
	var arc := sin(u*PI)
	# Mira's head lifts the rider over the front of the saddle on a rescue.
	var lift := Vector3(0,.47,-.47 if assisted else 0.0)*arc
	for i in 10:
		_p[i] = _start[i].lerp(_target[i],u)+lift
	_yaw = lerpf(_yaw,0,u)
	_p[NECK] = _p[HIP]+(_p[NECK]-_p[HIP]).normalized()*SPINE
	if _cargo:
		_egg = _start_egg.lerp(_basket(dino),u)
		if _air_time>0.0:
			# Catch the shell on the inside glove, cradle it through the
			# centre of the vault, then place it back into the moving nest.
			var hand := 3+2*_anchor()
			var hold := smoothstep(0,.14,_time)*(1.0-smoothstep(.33,.64,_time))
			_p[hand] += Vector3(0,.04,.32)*hold
			_egg = _egg.lerp(_p[hand]+Vector3(0,.18,.28),hold)
			_egg_spin = lerp_angle(_return_spin,0,u)
	if _time >= .69: _result = "saved"

func _falling_egg() -> void:
	_egg_v += GRAVITY*STEP
	_egg += STEP*_egg_v
	_egg_spin += STEP*_egg_v.x*1.7
	var floor_y := _floor_height(_egg)+.34
	if _egg.y<floor_y:
		_egg.y = floor_y
		_egg_v.y = absf(_egg_v.y)*.27
		_egg_v.x *= .82
		_egg_v.z *= .82

func _simulate(dino: Node3D, inward: float, catching: bool) -> void:
	_time += STEP
	var reach := maxf(inward,1.0 if catching else 0.0)
	if phase=="return":
		_return_to_saddle(dino)
		return
	if phase=="grip":
		_egg = _basket(dino)
		_effort = clampf(_effort+STEP*(reach-.15),0,1)
		if _time>.32 and _effort>.155:
			_recover()
			return
		if _time>=GRIP_TIME:
			_launch()
	elif phase=="air":
		_air_time += STEP
		_effort = clampf(_effort+STEP*(reach-.10),0,1)
		if _trust>=.8 and _time>.32 and _effort<.1:
			assisted = true
			_recover()
			return
		if _time > .28 and _effort>.135 and _p[HIP].y>1.17:
			_recover()
			return
		if _time>1.46:
			phase = "ground"
			_time = 0.0
	elif phase=="ground" and _time>.67:
		_result = "thrown"
		return

	for i in 10:
		var v := (_p[i]-_old[i])*DRAG
		_old[i] = _p[i]
		_p[i] += v+GRAVITY*STEP*STEP
	if phase=="grip":
		var u := smoothstep(0,.38,_time)
		var swing := sin(8.7*_time)*u
		_p[HIP] = _start[HIP].lerp(Vector3(side*(.83+.1*swing),1.37+.08*swing,.15),u)
		_p[NECK] = _start[NECK].lerp(Vector3(side*(.65+.08*swing),1.75+.07*swing,.09),u)
		_yaw = -.54*side*u
		if _time < .38:
			_stick = _start[3+2*_anchor()].lerp(Vector3(side*.176,1.98,-.28),u)
		# The outer hand waves and the feet kick while the inner hand grips.
		var free := 3+2*(1-_anchor())
		_p[free] += (Vector3(side*1.27,1.91+.24*sin(19*_time),.23)-_p[free])*STEP*STEP*145
		for i in 2:
			var foot := 7+2*i
			var kick := sin(15.0*_time+PI*i)
			_p[foot] += (Vector3(side*(1.25+.13*kick),.87,.14+.40*kick)-_p[foot])*STEP*STEP*82
	elif phase=="air":
		var steer := -side*inward*6.0*STEP*STEP
		_p[HIP].x += steer
		_p[NECK].x += steer
		_yaw += side*.94*STEP
		# The tucked knees and reaching glove steer the pose in flight.
		var hand := 3+2*_anchor()
		if _cargo and reach>.12:
			_p[hand] += (_egg-_p[hand])*STEP*STEP*120.0
		for i in 2:
			var knee := 6+2*i
			_p[knee] += (-_basis.z*.26+_basis.y*.10)*STEP*STEP*15.0
	if _cargo and phase in ["air","ground"]:
		_falling_egg()
	_constrain()
	if phase=="air" and (_p[HIP].y < .35+_floor_height(_p[HIP]) or _p[NECK].y < .36+_floor_height(_p[NECK])):
		phase = "ground"
		_time = 0.0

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
	focus_point = _p[HIP]+_basis.y*.28
	var helmet := _pilot.get_node("Aviator") as MeshInstance3D
	helmet.rotation = Vector3(.11*sin(_time*9),-.2*side,.19*_basis.y.x)
	var cloth := _pilot as Node3D
	for i in 3:
		cloth = cloth.get_node("Scarf%d"%i) as Node3D
		cloth.rotation = Vector3(.35*sin(14*_time-i*.6),.32*side,.1*cos(_time*11-i))
	for i in 2:
		var off := i*3
		var elbow := 2+i*2
		var knee := 6+i*2
		_bone(_gloves[off],_root(i),_p[elbow])
		_bone(_gloves[off+1],_p[elbow],_p[elbow+1])
		_gloves[off+2].position = _p[elbow+1]
		_bone(_boots[off],_root(i+2),_p[knee])
		_bone(_boots[off+1],_p[knee],_p[knee+1])
		_boots[off+2].position = _p[knee+1]
		_boots[off+2].basis = _basis
	if _cargo:
		_nest.global_transform = _source.get("_basket").global_transform
		_shell.position = _egg
		_shell.rotation.z = _egg_spin
