extends RefCounted
## The 200 m rescue. All event windows use simulation time (including repairs).
const Motion = preload("res://roam.gd")
const Island = preload("res://world.gd")
const Hatching = preload("res://hatching.gd")
const Bond = preload("res://bond.gd")
var bond := Bond.new()
var arrived := false
var ride := Motion.new()
var egg := Hatching.new()
var affection := 0.0
var _petted := false
var _triggered := false
var _stunt_time := 0.0
var _hit_tail := {}
var world
var dino
var stunt
var assisted := true
var genes := 0
# A negative rating keeps the original native preset. On the web each
# individual inherits two independent scores, including mixed descendants.
var stamina_rating := -1.0
var balance_rating := -1.0
var parcel_mass := 0.0

func endurance() -> float:
	if stamina_rating<0: return 6.7 if genes==1 else 8.5
	return 8.5-(clampf(stamina_rating,35,100)-50.0)*1.8/35.0

func steadiness() -> float:
	if balance_rating<0: return 1.0 if genes==2 else 0.0
	return (clampf(balance_rating,35,100)-50.0)/35.0

var egg_genes := 1
var trust := 55.0
var memory := 0
var health := 100.0
var energy := 100.0
var stage := "nest"
var checkpoint := 0.0
var emotion := "calm"
var focus := 0.0
var direction := 0
var notice := ""
var _note := ""
var _hold := 0.0
var _brace := 0.0
var _panic := 0.0
var care:=0.0
var _checked_at:=-20.0
var _risk := 0.0
var _recover := 0.0
var _hit := {}
var _arm := true
var _tired := false
var _reluctant := false
var _crossed := false
var _damaged := false
var _plank_hit := false
var _help_jump := false
var _catch_jump := false
var _last_save := -1.0

func _init(island,animal,fall):
	world = island
	dino = animal
	stunt = fall

func reset(retry:bool):
	if retry and stage=="lost" and checkpoint>0:
		ride.reset_at(checkpoint)
		stage = "ride"
		ride.loaded = true
		health = 100.0
		world.set_cargo(true)
		_recover = 3.0
		_reluctant = false
		_damaged = false
		_plank_hit = false
	else:
		ride = Motion.new()
		world.set_cargo(false)
		stage = "nest"
		health = 100.0
		checkpoint = 0.0
		_recover = 0.0
		_reluctant = false
		_damaged = false
		_crossed = false
		_plank_hit = false
		_last_save = -1.0
	energy = 100.0
	affection = 0.0
	_petted=false
	_triggered=false
	_stunt_time=0
	_hit_tail.clear()
	ride.floor_probe=world.floor_at
	ride.track_probe=world.track_at
	ride.water_probe=world.water_at
	ride.bridge_probe=world.bridge_motion
	ride.route_probe=world.route_ideal
	ride.obstacle_probe=world.foot_obstacle
	ride.pursuit=false
	egg.reset(ride.travel,retry and egg.coconut>=1.6)
	bond.reset(egg_genes,ride.travel)
	arrived=false
	dino.set_markings(genes)
	stunt.reset()
	_hit.clear()
	notice = ""
	_note = ""
	_hold = 0
	_risk = 0
	_panic = 0
	care=0
	_checked_at=-20
	_brace = 0
	_tired = false
	_help_jump = false
	_catch_jump = false
	emotion = "calm"
	direction = 0
	focus = 0

func _say(code:String,seconds:=1.6):
	_note = code
	_hold = seconds

func pat(mounted:bool):
	if stunt.phase!="" or stage in ["hatched","lost"]: return
	if mounted and ride.loaded:
		if egg.pat():
			trust=minf(100,trust+4)
			_say("purr")
		elif egg.peek<=.3:
			_say("steady",1.0)
	elif not mounted:
		affection=2.3
		if not _petted:
			_petted=true
			trust=minf(100,trust+2)
		_say("purr")

func _damage(amount:float):
	if not ride.loaded: return
	health = maxf(0,health-amount)
	if health<=0:
		stage = "lost"
		ride.speed = 0
		ride.loaded = false
		stunt.reset()

func _obstacles(previous:float):
	var s := ride.travel
	for i in world.dangers.size():
		var obj:Dictionary = world.dangers[i]
		if obj.get("spent",false): continue
		# Distinguish rear contact from torso contact when pivoting through
		# an obstacle. A lateral blow to the tail changes yaw and balance.
		var tail:Vector3=dino.to_global(Vector3(sin(ride.tail_force)*1.76,.81,2.50))
		var tail_gap:=Vector2(tail.x-obj.x,-tail.z-obj.s).length()
		if tail_gap>obj.radius+1.25: _hit_tail.erase(i)
		if tail_gap<obj.radius+.22 and absf(ride.tail_force)>.10 and not _hit_tail.has(i) and obj.height>.48:
			_hit_tail[i]=true
			ride.tail_hit(-signf(ride.tail_force)*clampf(absf(ride.tail_force)*1.4,.15,1.0))
			world.strike(i,ride.speed*.48,ride.heading)
		var along := absf(s-obj.s)
		var lateral := absf(ride.x-obj.x)
		if along>3.1 or lateral>obj.radius+1.6:
			_hit.erase(i)
			continue
		if _hit.has(i): continue
		var crosswise:bool = obj.kind in ["fence","log"]
		if crosswise:
			if along>.23 or lateral>obj.radius+.38: continue
		elif along*along+lateral*lateral>pow(obj.radius+.46,2): continue
		# Swept contact with the narrow crest, regardless of travel direction.
		if ride.jump_height>=obj.height-.13: continue
		_hit[i] = true
		world.strike(i,ride.speed,ride.heading)
		if obj.kind in ["bush","branch"] or obj.get("sapling",false):
			ride.speed*=.95
			continue
		if obj.kind=="fence" and obj.get("spent",false):
			ride.speed*=.54
			ride.tail_hit(.24)
			_say("timber",1.0)
			continue
		ride.crash()
		_say("crash",1.3)
	if not _damaged and (world._fix>0 or (s>=122 and s<131 and ride.impact>.72) or (s>=132 and s<=134 and ride.speed>6.85 and not ride.airborne)):
		_damaged = true
		world.break_board()
		memory = mini(3,memory+1)
		trust = maxf(0,trust-8)
		_say("bridgebreak",2.5)
	if _damaged and not _plank_hit and previous<135 and s>=135:
		_plank_hit = true
		if world._drop>.09 and ride.jump_height<.18 and ride.speed>4.9:
			ride.crash()
			_say("bridgebreak")
	if not _crossed and ride.loaded and s>=150:
		_crossed = true
		if not _damaged:
			memory = maxi(0,memory-1)
			trust = minf(100,trust+7)
			_say("bold")

func _goal():
	var s := ride.travel
	if stage=="nest" and absf(s-12.0)<=.65 and (assisted or absf(ride.offset-.2)<3.15) and not ride.airborne:
		ride.loaded = true
		stage = "ride"
		world.set_cargo(true)
		trust = minf(100,trust+4)
		_say("nest",2.8)
	if not ride.loaded: return
	for marker:float in [16.0,72.0,112.0,154.0]:
		if s>=marker and not ride.airborne: checkpoint=maxf(checkpoint,marker)
	if s>=200.0 and not ride.airborne and ride.landing<=0 and stunt.phase=="":
		stage="arrival"
		arrived=true
		ride.speed=0
		_note=""
		_hold=0

func complete():
	if not arrived or stage!="arrival": return
	stage="hatched"
	ride.loaded=false
	bond.finish(self)
	trust=minf(100,trust+6)
	_cues()

func _resolve_fall(dt:float,weight:float,catching:bool):
	if not catching: _arm=true
	_stunt_time+=dt
	# Mira takes a few strides after the throw, then brakes. The ragdoll
	# retains its own velocity. Follow the moving saddle in world space.
	var braking:= -.24 if stunt.phase=="grip" else (-.66 if _stunt_time<1.46 else -1.0)
	if stunt.phase=="return": braking=-.29
	if stunt.phase=="ground": braking=-.84 if stunt.protect>.18 else -1.0
	var catch_turn:float=.46*stunt.intercept
	ride.pursuit=true
	ride.advance(dt,braking,catch_turn,0,false,false,false,false)
	stunt.speed=ride.speed
	dino.position=Vector3(ride.x,world.floor_at(ride.travel,ride.x)+ride.jump_height,-ride.travel)
	dino.rotation.y=-ride.heading
	var result:String = stunt.step(dt,dino,weight,catching and _arm)
	if result=="": return
	ride.pursuit=false
	_catch_jump = catching
	if result=="saved":
		_say("rescue" if stunt.assisted else "catch",2.2)
		trust=minf(100,trust+5)
		ride.balance=0
		ride.roll=0
		ride.slip=0
		ride.speed=minf(ride.speed,2.4)
	else:
		var severity:float=(.88 if assisted else 1.16)*(.82+.24*stunt.ground_impact)
		var soft:float=.28 if stunt.medium=="water" else (.16 if stunt.medium=="mud" else 0.0)
		_damage(egg.dent(severity,stunt.side,.26,.88+soft))
		_say("thrown",2.0)
		if stage!="lost":
			ride.reset_at(checkpoint)
			_hit.clear()
			_reluctant=false
			_help_jump=false
	_recover = 3.0
	_risk = 0
	stunt.reset()

func _consequence(dt:float,catching:bool):
	if ride.impact>0:
		_panic = .78
		if not _help_jump and _recover<=0:
			var hard := ride.impact
			if hard>.48 and ride.loaded and ride.elapsed-_checked_at>7 and ride.travel<190 and not ride.impact_kind=="edge":
				care=1.28
				_checked_at=ride.elapsed
			if ride.impact_kind=="edge": hard *= .53
			var lateral:=ride.sway+.54*ride.balance+.28*ride.roll
			var longitudinal:=clampf(ride.pitch_body*1.6+ride.forward_lean*.54,-1,1)
			if ride.impact_kind=="crash": longitudinal=1.0
			if absf(lateral)+absf(longitudinal)<.16: longitudinal=-.3
			var area:=.88 if ride.impact_kind=="crash" else 1.0
			area+=.28*ride.stand+.14*ride.mud
			_damage(egg.dent(hard,lateral,longitudinal,area)*(.58 if assisted else 1.0))
			trust=maxf(0,trust-3.0*hard)
			if _hold<=0: _say("shore" if ride.impact_kind=="edge" else ("hurt" if ride.loaded else "crash"),1.1)
	if not ride.airborne and ride.windup<=0 and ride.landing<=0: _help_jump=false
	var threshold := (.80 if assisted else .67)+(.09*steadiness())
	_risk = clampf(_risk+dt*(1.0 if ride.slip>threshold else -2.0),0,.8)
	var severe := ride.impact>=(.99 if assisted else .86) and ride.impact_kind!="edge"
	if stage!="ride" or ride.elapsed<7 or ride.airborne or _recover>0: return
	# On the free ride a sprinting, unprepared rider can slip when the
	# hatchling sneezes. Keeping the reins or leaning in protects the seat.
	var surprise:=not assisted and not _triggered and egg.sneeze>.58 and ride.speed>5.3 and ride.stand<.32
	if severe or _risk>.42 or surprise:
		if surprise: _triggered=true
		_stunt_time=0.0
		stunt.speed=ride.speed
		stunt.medium="mud" if ride.material=="clay" else ride.material
		var side := signf(ride.balance) if absf(ride.balance)>.1 else signf(ride.sway)
		stunt.start(dino,side,trust*.01,ride.loaded)
		_arm=not catching
		_hold=0

func _cues():
	var s := ride.travel
	notice = _note if _hold>0 else ""
	direction = 0
	emotion = "calm"
	focus = clampf(ride.steer*.7,-1,1)
	if s<13:
		focus = clampf((.2-ride.offset)*.34,-1,1)
		emotion="curious"
	elif s<32: focus=-.65
	elif s>49 and s<60:
		focus=clampf(-ride.offset*.4,-1,1)
		emotion="curious"
	if egg.attend>.25 or egg.helmet>.2:
		focus=lerpf(focus,.94,egg.attend)
		emotion="curious"
	if _tired: emotion="tired"
	if notice=="purr": emotion="happy"
	if ride.saved>0 or notice in ["bold","catch","nest","rescue"]: emotion="happy"
	if _panic>0 or ride.slip>.58: emotion="afraid"
	if _brace>0 or notice=="refuse": emotion="defiant"
	if stage in ["arrival","hatched"]:
		emotion="happy"
		focus=1.0
		return
	if stunt.phase!="":
		notice=""
		direction=-int(stunt.side)
		focus=stunt.side
		emotion="rescue"
		return
	if egg.sneeze>.08:
		emotion="afraid"
		focus=1.0
	if notice!="": return
	if stage=="nest" and s>13:
		notice="seek"
	elif s<0 or cos(ride.heading)<.1:
		notice="turn"
	elif ride.slip_recovery>0: notice="grip"
	elif ride.slip>.45: notice="slip"
	elif _tired: notice="tired"
	elif s>48 and s<60 and absf(ride.offset)<2.0 and not ride.airborne: notice="log"
	elif s>76 and s<86 and ride.offset<1.8: notice="dry"
	elif s>108 and s<122: notice="bridge"
	if notice=="turn" or notice=="seek" or absf(ride.offset)>4:
		var goal := atan2(Island.center(s+5.0)-ride.x,5.0)
		if stage=="nest" and s>13: goal=atan2(Island.center(12)+.2-ride.x,12-s)
		direction=int(signf(angle_difference(ride.heading,goal)))

func advance(dt:float,throttle:float,turn:float,weight:float,rise:bool,sprint:bool,jump:bool,catching:bool):
	if stage in ["lost","hatched","arrival"]: return
	_hold = maxf(0,_hold-dt)
	care=maxf(0,care-dt)
	if care>0 and throttle<=0 and not sprint:
		throttle=minf(throttle,-.97 if care>.37 else -.25)
	_recover = maxf(0,_recover-dt)
	_panic = maxf(0,_panic-dt)
	_brace = maxf(0,_brace-dt)
	if stunt.phase!="":
		bond.advance(dt,self)
		_resolve_fall(dt,weight if absf(weight)>.16 else turn,catching)
		_cues()
		return
	if not jump: _catch_jump=false
	var s := ride.travel
	var cue:=egg.update(dt,ride,weight,ride.loaded)
	bond.advance(dt,self)
	if cue!="":
		_say(cue,.82 if cue=="bonk" else (2.4 if cue=="climb" else 1.2))
	ride.extra_load=(egg.extra if ride.loaded else 0.0)+parcel_mass
	ride.cargo_offset=(egg.shift if ride.loaded else 0.0)+parcel_mass*.041
	ride.startle=egg.startle
	ride.exhausted=_tired
	if egg.sneeze>.05 and assisted:
		throttle=minf(throttle,-.18)
		sprint=false
	if not _reluctant and s>112 and s<122 and cos(ride.heading)>.4 and (ride.speed>6.4 or memory>0):
		_reluctant=true
		_brace=.78+.38*memory
		_say("refuse",_brace+.35)
	if _brace>0:
		sprint=false
		throttle=-.53
	if _tired:
		sprint=false
		throttle=minf(throttle,0)
		if energy>32: _tired=false
	energy=clampf(energy+dt*(-endurance() if sprint and ride.speed>5 else 4.3),0,100)
	if energy<=0: _tired=true
	# Learned calm when the rescued youngster becomes the next mount.
	var calm:=0.0 if genes==0 else (bond.history[genes-1]-50.0)*.01
	if calm>0: ride.startle*=1.0-.52*calm
	ride.agile=steadiness()>=.70
	var saves:=ride.saves
	var log_s:float=world.dangers[0].s
	var help := assisted and not jump and not ride.airborne and absf(ride.offset)<1.9 and ride.speed>3.65 and (log_s-s)*cos(ride.heading)>0 and absf(log_s-s)<ride.speed*.43
	ride.auto_jump=help
	if help: _help_jump=true
	ride.advance(dt,throttle,turn,weight,rise,sprint,(jump and not _catch_jump) or help,assisted)
	if ride.refused:
		_help_jump=false
		_say("refuse",1.1)
	if ride.saves>saves and ride.elapsed-_last_save>=1:
		trust=minf(100,trust+4)
		_last_save=ride.elapsed
	_obstacles(s)
	_consequence(dt,catching)
	_goal()
	_cues()
