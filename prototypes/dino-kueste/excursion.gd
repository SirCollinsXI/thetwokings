extends Node3D
## Optional detours and a time-indexed personal ghost. Record the path, never input.
const Island = preload("res://world.gd")
const STEP:=.20
const MAX_FRAMES:=900
var route:=0
var job:=0 # 0 open, 1 carrying/following, 2 done, -1 missed
var shortcut:=false
var used:=false
var slow:=0.0
var near:=0.0
var _history:=PackedFloat32Array()
var _path:=PackedFloat32Array()
var _ghost:=Node3D.new()
var _parcel:=Node3D.new()
var _ties:Array[MeshInstance3D]=[]
var _pickup:=0.0
var _parcel_tilt:=0.0
var _parcel_velocity:=0.0
var _animal:=Node3D.new()
var _family:=Node3D.new()
var _beacon:=Node3D.new()
var _foot:=[]
var _timer:=0.0
var _previous:=0.0
var _lock:=0.0
var record_ok:=true
var previous_time:=0.0
var ghost_enabled:=false

func _part(parent:Node3D,where:Vector3,size:Vector3,tone:Color,shape:=0) -> MeshInstance3D:
	var part:=MeshInstance3D.new()
	var mat:=StandardMaterial3D.new()
	mat.albedo_color=tone
	if tone.a<.99:
		mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	if shape==1:
		part.mesh=BoxMesh.new()
	elif shape==2:
		var cone:=CylinderMesh.new()
		cone.top_radius=.015; cone.bottom_radius=.5; cone.height=1; cone.radial_segments=7
		part.mesh=cone
	else:
		var body:=SphereMesh.new()
		body.radial_segments=8; body.rings=4
		part.mesh=body
	part.material_override=mat
	part.position=where
	part.scale=size
	part.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(part)
	return part

func _creature(parent:Node3D,ghost:=false):
	var jade:=Color("#70ffd9",.31) if ghost else Color("#ff9860")
	var gold:=Color("#dcfff6",.44) if ghost else Color("#ffe28d")
	_part(parent,Vector3(0,.69,0),Vector3(.96,.93,1.58),jade)
	_part(parent,Vector3(0,.96,-.84),Vector3(.82,.83,.97),jade)
	_part(parent,Vector3(0,1.11,-.59),Vector3(1.13,.91,.24),gold).rotation.x=.36
	_part(parent,Vector3(0,.83,-1.23),Vector3(.60,.34,.39),gold)
	_part(parent,Vector3(0,.68,.99),Vector3(.43,1.17,.46),jade,2).rotation.x=1.69
	for side in [-1,1]:
		_part(parent,Vector3(side*.23,1.22,-1.07),Vector3(.14,.41,.19),gold,2).rotation.x=-.96
		if not ghost: _part(parent,Vector3(side*.32,1.05,-1.08),Vector3(.11,.16,.15),Color("#142835"))
		for z in [-1,1]:
			var foot:=_part(parent,Vector3(side*.29,.28,z*.43),Vector3(.28,.61,.33),jade)
			_foot.append(foot)
	if ghost:
		_part(parent,Vector3(0,1.41,.03),Vector3(.45,.74,.38),jade)
		_part(parent,Vector3(0,1.87,-.08),Vector3(.41,.44,.46),gold)

func _ready():
	for n in [_parcel,_animal,_family,_ghost,_beacon]:
		add_child(n)
		n.visible=false
	_part(_parcel,Vector3.UP*.39,Vector3(.84,.72,.74),Color("#a95026"),1)
	for x in [-.29,.29]:
		_part(_parcel,Vector3(x,.39,0),Vector3(.104,.75,.77),Color("#ffcc72"),1)
	_part(_parcel,Vector3.UP*.39,Vector3(.88,.16,.8),Color("#ffcf72"),1)
	# Leather loops run to the near and far edge of the saddle. The
	# horizontal gold band stays on the box while it is on the beach.
	for side:int in [-1,1]:
		var tie:=_part(self,Vector3.ZERO,Vector3.ONE,Color("#723421"),1)
		tie.visible=false
		_ties.append(tie)
		var loop:=Vector3(.456,.56,side*.235)
		_part(_parcel,loop,Vector3(.06,.17,.13),Color("#c5782b"),1)
		_part(_parcel,loop+Vector3.RIGHT*.026,Vector3(.053,.102,.069),Color("#fff6a0"),1)
	_creature(_animal)
	_creature(_family)
	_creature(_ghost,true)
	_ghost.scale=Vector3.ONE*1.73
	_animal.scale=Vector3.ONE*.62
	_family.scale=Vector3.ONE*1.12
	_part(_beacon,Vector3.ZERO,Vector3(.44,.49,.44),Color("#ffe060"),2).rotation.z=PI
	_part(_beacon,Vector3.UP*.32,Vector3(.44,.21,.44),Color("#fff6ae"),2)

func start(which:int,rec:String,retry:bool,show_ghost:bool):
	if not retry:
		route=which
		job=0
		_preload_ghost(rec)
		record_ok=true
		used=false
		_timer=0
	else:
		record_ok=false
	_pickup=1.0 if job==1 else 0.0
	_parcel_tilt=0.0
	_parcel_velocity=0.0
	for tie in _ties: tie.visible=false
	ghost_enabled=show_ghost
	slow=0; near=0; _lock=0
	_previous=0
	shortcut=false
	_path.clear()
	for n in [_parcel,_animal,_family,_ghost,_beacon]: n.visible=false

func _preload_ghost(rec:String):
	_history.clear()
	previous_time=0
	if rec.is_empty() or rec.length()>MAX_FRAMES*28: return
	var bytes:=Marshalls.base64_to_raw(rec)
	if bytes.size()<84 or bytes.size()%20!=4: return
	var floats:=bytes.to_float32_array()
	for value in floats:
		if not is_finite(value) or absf(value)>2000.0: return
	previous_time=floats[0]
	if previous_time<1 or previous_time>MAX_FRAMES*STEP: return
	_history=floats.slice(1)

func record(seconds:float) -> String:
	if not record_ok or seconds>=MAX_FRAMES*STEP or _path.size()<20: return ""
	if previous_time>0 and seconds>=previous_time: return ""
	var data:=PackedFloat32Array([seconds])
	data.append_array(_path)
	return Marshalls.raw_to_base64(data.to_byte_array())

func _race(r,world):
	var tick:float=r.elapsed/STEP
	if record_ok and tick<MAX_FRAMES and tick>=_path.size()/5:
		_path.append_array(PackedFloat32Array([r.x,r.travel,r.jump_height,r.heading,r.distance]))
	_ghost.visible=false
	var n:=floori(tick)
	if not ghost_enabled or n<0 or (n+2)*5>_history.size() or tick<5: return
	var a:=n*5
	var p:=tick-n
	var s:=lerpf(_history[a+1],_history[a+6],p)
	var x:=lerpf(_history[a],_history[a+5],p)
	var gap:=Vector2(x-r.x,s-r.travel).length()
	if gap<2.1 or gap>45: return
	var y:=lerpf(_history[a+2],_history[a+7],p)
	_ghost.position=Vector3(x,world.floor_at(s,x)+y+.055,-s)
	_ghost.rotation.y=-lerp_angle(_history[a+3],_history[a+8],p)
	_ghost.visible=true
	_legs(8,lerpf(_history[a+4],_history[a+9],p)*2.65)

func _legs(offset:int,angle:float):
	for i in 4:
		var phase:=angle+(PI if i in [1,2] else 0.0)
		_foot[i+offset].rotation.x=sin(phase)*.34
		_foot[i+offset].position.y=.28+maxf(0,cos(phase))*.095

func spot(world,s:float,offset:float) -> Vector3:
	var x:=Island.center(s)+offset
	return Vector3(x,world.floor_at(s,x),-s)

func _carry_parcel(dt:float,dino,r,target:Vector3,animate:bool):
	if job!=1:
		for tie in _ties: tie.visible=false
		if job==0: _parcel.global_transform=Transform3D(Basis.IDENTITY,target)
		return
	# Anchor to the animated saddle instead of the rigid dinosaur root.
	# Dampen relative swing against the straps. A full hard landing gives
	# the pannier a little kick but cannot pull it through the hind leg.
	var saddle:Transform3D=dino._saddle.global_transform
	_pickup=minf(1.0,_pickup+dt/.36) if animate else 1.0
	var blend:=smoothstep(0.0,1.0,_pickup)
	var rest:=clampf(.23*r.roll-.094*r.sway+.12*r.compression,-.145,.145) if animate else 0.0
	var step:=minf(dt,1.0/30.0)
	_parcel_velocity+=(107.0*(rest-_parcel_tilt)-13.5*_parcel_velocity)*step
	_parcel_tilt=clampf(_parcel_tilt+_parcel_velocity*step,-.17,.17)
	var socket:=saddle*Vector3(.842,.143-.058*r.compression,.674)
	var loc:=target.lerp(socket,blend)
	loc.y+=.59*sin(PI*blend)
	var basis:=saddle.basis.orthonormalized()*Basis(Vector3.BACK,_parcel_tilt)
	var scale_factor:=lerpf(1.0,.47*saddle.basis.get_scale().y,blend)
	var orientation:=Basis.IDENTITY.slerp(basis,blend).scaled(Vector3.ONE*scale_factor)
	_parcel.global_transform=Transform3D(orientation,loc)
	for i in 2:
		var tie:=_ties[i]
		var side:float=i*2-1
		tie.visible=blend>.91
		if not tie.visible: continue
		var hook:=saddle*Vector3(.47,.467,.329+.08*side)
		var latch:=_parcel.to_global(Vector3(.485,.56,.235*side))
		var span:=latch-hook
		var axis:=span.normalized()
		var width:=axis.cross(saddle.basis.y).normalized()
		var thickness:=axis.cross(width)
		tie.global_transform=Transform3D(Basis(width*.043,thickness*.024,span),hook+span*.5)

func update(dt:float,j,dino,can_animate:bool):
	var r=j.ride
	var world=j.world
	var s:float=r.travel
	var elapsed:float=r.elapsed
	if _previous>s+6: record_ok=false
	_previous=s
	_timer+=dt
	_lock=maxf(0,_lock-dt)
	slow=maxf(0,slow-dt)
	near=maxf(0,near-dt)
	if (r.near_miss>.01 or j.stunt.near_miss>.01 or j.notice in ["rescue","catch"]) and _lock<=0:
		near=.84
		slow=.28 if can_animate else 0
		_lock=3.0
	if s>=42 and s<=53 and r.perfect>0: shortcut=true
	if world.fast_line: used=true
	if not j.arrived and j.stage!="lost": _race(r,world)
	else: _ghost.visible=false
	if j.arrived and route==0 and job==1: job=2
	if route==2:
		if job==0 and (s>=154 or elapsed>37.0): job=2 if elapsed<=37.0 and r.loaded else -1
		return
	var beach:=route==0
	var station:=97.0 if beach else 68.0
	var side:=3.5 if beach else -3.4
	var target:=spot(world,station,side)
	if job==0 and r.loaded and absf(station-s)<1.9 and absf(side-r.offset)<1.7 and r.jump_height<.68:
		job=1
		_animal.position=target
	if job==0 and s>station+3.0: job=-1
	_beacon.visible=job==0 and absf(station-s)<33
	_beacon.position=target+Vector3.UP*(1.73+.15*sin(_timer*4))
	if beach:
		_parcel.visible=(job==0 and absf(station-s)<42) or job==1
		_carry_parcel(dt,dino,r,target,can_animate)
		return
	_family.visible=s>=74 and s<140 and job>0
	_family.position=spot(world,115,-4.5)
	_family.rotation.y=-2.37
	_animal.visible=(job==0 and absf(s-station)<45) or job==1 or (job==2 and s<140)
	if job==0:
		_animal.position=target
		_animal.rotation.y=-2.42+sin(_timer)*.3
	elif job>=1:
		if s>=112: job=2
		var goal:=spot(world,s-1.6,clampf(r.offset-1.57,-4.6,5.6)) if job==1 else spot(world,114,-3.65)
		var diff:Vector3=goal-_animal.position
		_animal.position=_animal.position.move_toward(goal,dt*maxf(6.7,r.speed+1.5))
		if diff.length()>.12: _animal.rotation.y=lerp_angle(_animal.rotation.y,atan2(-diff.x,-diff.z),1-exp(-8*dt))
		_legs(0,_timer*(12 if diff.length()>.3 else .65))
