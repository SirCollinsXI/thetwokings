extends RefCounted
## Memory follows each youngster. The observer uses real play time, while
## balancing, weather and all changes of load use simulation time.
var history:=Vector2(50,50)
var act:="normal"
var intent:=""
var intensity:=0.0
var tilt:=0.0
var thunder:=0.0
var wind:=0.0
var butterfly:=0.0
var movement:=Vector2.ZERO
var watch_time:=0.0
var watch_mix:=0.0
var stamp:=0.0
var looking:=false
var _lock:=false
var _quiet:=0.0
var _high:=0.0
var _time:=0.0
var _threat:=-1.0
var _spooked:=false
var _joy:=0.0
var _last_save:=0
var _last_head:=0.0
var _copy:=0.0
var _seen:=false
var _committed:=false
var _id:=0
var _trust:=.5
var height_practice:=0
var nap:=false
var quiet_crossing:=false
var _roused:=false
var thunder_at:=86.0
var shake_at:=103.0
var _bad:=0.0

func reset(gene:int,s:float):
	_id=clampi(gene-1,0,1)
	_trust=history[_id]*.01
	_committed=false
	nap=false
	quiet_crossing=false
	_roused=false
	_high=s
	_time=0
	_bad=0
	_quiet=0
	_seen=false
	_spooked=s>89
	_threat=-1
	_joy=0
	_last_save=0
	_last_head=0
	_copy=0
	stamp=0
	watch_time=0
	watch_mix=0
	looking=false
	_lock=false
	movement=Vector2.ZERO
	thunder=0
	butterfly=0
	intent=""
	act="normal"
	intensity=0
	tilt=0
	wind=0

func finish(j):
	if _committed: return
	_committed=true
	var care:float=.50*j.health+23.0+(.0 if not j.egg.soothed else 17.0)+minf(10.0,3.0*j.ride.saves)-minf(24,_bad*3.0)
	history[_id]=roundf(clampf(lerpf(history[_id],care,.38),0,100))

func observer(dt:float,want:bool,allowed:bool):
	if not want: _lock=false
	looking=allowed and want and not _lock
	stamp=maxf(0,stamp-dt)
	if looking:
		var old:=watch_time
		watch_time+=dt
		if old<3.30 and watch_time>=3.30: stamp=2.3
		if watch_time>=4.22:
			_lock=true
			looking=false
	elif watch_mix<.01:
		watch_time=0
	watch_mix=move_toward(watch_mix,1.0 if looking else 0.0,dt*1.72)

func _action(code:String,amount:float,weight:=0.0):
	act=code
	intensity=clampf(amount,0,1)
	tilt=clampf(weight,-1,1)

func _ease(t:float,a:float,b:float,width:=.26)->float:
	return smoothstep(a,a+width,t)*(1.0-smoothstep(b-width,b,t))

func advance(dt:float,j):
	var r=j.ride
	var e=j.egg
	var s:float=r.travel
	var amber:=_id==1
	if nap and s<148 and (r.impact>.34 or r.slip>.44 or r.speed>5.85 or r.spring>0 or r.airborne):
		_roused=true
	if nap and s>=148 and not _roused: quiet_crossing=true
	_time+=dt
	_high=maxf(_high,s)
	wind=(.62*sin(_time*.95)+.36*cos(_time*2.4))*(.21+.75*e.storm)
	r.wind=wind
	j.stunt.wind=wind
	if _high>=thunder_at and not _spooked:
		_spooked=true
		_threat=0
	if _threat>=0: _threat+=dt
	thunder=_ease(_threat,0,.54,.11)
	if r.saves>_last_save:
		_last_save=r.saves
		_joy=1.3
	_joy=maxf(0,_joy-dt)
	var smooth_run:bool=r.speed<5.4 and absf(r.steer)<.48 and r.slip<.4 and not r.airborne
	_quiet=minf(15,_quiet+dt) if smooth_run else maxf(0,_quiet-8*dt)
	if r.impact>.42: _bad+=r.impact
	if j.stunt.phase=="ground": _bad+=dt
	var alarm:=_threat>=0 and _threat<(2.1 if amber else 1.15)+(.5-_trust)*1.3
	var look_back:bool=e.attend>.41 or e.sneeze>.1
	intent=""
	if j.stunt.protect>.18 or alarm or (r.loaded and r.slip>.49): intent="protect"
	elif j.notice in ["rescue","catch"] or _joy>0: intent="joy"
	elif j.affection>0: intent="rub"
	elif r.speed<.18 or r.gait_name=="idle":
		intent=["sniff","flies","rub","rest"][int(_time/3.6)%4]
	elif look_back: intent="watch"
	elif s<10: intent="sniff"
	elif s>47 and s<50: intent="flies"
	elif s>145 and s<148: intent="rub"
	# A brief delayed response to Mira shaking her head.
	if s>=shake_at and not _seen:
		_seen=true
		e.shake=1
		_last_head=_time
	if _seen and _time-_last_head<.74:
		e.shake=maxf(e.shake,sin(PI*(_time-_last_head)/.74))
	_copy=move_toward(_copy,e.shake,dt*3)
	var push:float=clampf(r.steer*1.3+r.roll*.86,-1,1)
	var wiggle:=0.0
	var lunge:=0.0
	butterfly=0
	_action("normal",0)
	if r.loaded and e.peek>.20:
		var after:float=e.tickle
		var reach:=1.0 if not amber else .6
		if looking or watch_mix>.45:
			if watch_time<2.54:
				_action("wave",_ease(watch_time,.32,2.54,.3),.25)
			else:
				_action("kiss",_ease(watch_time,2.54,4.19,.60))
			lunge=-intensity*.78
		elif j.care>.02:
			_action("check",_ease(1.28-j.care,0,1.28),.4)
		elif alarm and not e.soothed:
			_action("hide",minf(1,_threat*6.2),-wind)
			lunge=-.35
		elif absf(push)>(.39 if amber else .58) or r.airborne or r.slip>.48:
			_action("grip",maxf(.65,absf(push)),push)
			wiggle=-push*.68
		elif e.sneeze>.01 or (s>=e.sneeze_at-5.0 and after<.75):
			wiggle=.6*e.sneeze
		elif after>=.75 and after<2.32:
			var hic:=_ease(fposmod(after-.75,.77),0,.46,.13)
			_action("hiccup",hic)
			e.climb=clampf(e.climb+.46*hic,0,1.3)
			lunge=.68*hic
			wiggle=.34*hic
		elif after>=2.32 and j.health>84 and (_quiet>1.3 or e.soothed):
			_action("sleep",smoothstep(2.32,3.12,after))
		elif _seen and _time-_last_head<1.84:
			var delta:=_time-_last_head
			_action("copy",_ease(delta,.43,1.84),sin(delta*17)*.82)
			wiggle=tilt*intensity*.53
		elif e.coconut>1.6 and s>=110 and s<121:
			_action("bite",_ease(s,110,121,1.5),.87)
			wiggle=.79*intensity
		elif s>=125 and s<130 and not nap:
			_action("heights",_ease(s,125,130,1.0),clampf(height_practice*.33,0,1))
		elif e.coconut>1.6 and s>=121 and s<125:
			_action("sit",_ease(s,121,125,.8),.9)
			wiggle=.91*intensity
		elif s>=130 and s<148 and not _roused and (nap or _quiet>3.9-2.0*_trust) and j.health>78:
			nap=true
			_action("sleep",smoothstep(130.0,132.0,s))
		elif quiet_crossing and s>=148 and s<155:
			butterfly=1.0
			_action("wake",_ease(s,148,155,.75))
		elif _roused and s<148:
			_action("check",.94,.75)
		elif s>=150 and s<164:
			butterfly=_ease(s,150,164,1.7)
			_action("look",butterfly*reach,-.92)
			wiggle=-.96*intensity
		elif s>166 and s<e.sneeze_at-5.0:
			_action("roar",_ease(s,166,175,2.45),.33)
		elif amber and (r.speed>5.3 or e.soothed):
			_action("grip",.66,push)
		else:
			_action("look",.73*reach,sin(_time*1.8))
			wiggle=.3*tilt*intensity
	movement=movement.lerp(Vector2(wiggle,lunge),1.0-exp(-dt*12.0))
	r.baby_movement=movement
