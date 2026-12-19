extends RefCounted
## Eleven metres to collect the egg. Each little event happens once, including
## if the player returns to the nest. All envelopes use active play time.
const TAPS := [18.0,52.0,101.0,149.0,161.0]
var cracks := Vector4.ZERO # port, starboard, nose, back
var coconut := -1.0
var knock := 0.0
var peek := 0.0
var sneeze := 0.0
var climb := 0.0
var attend := 0.0
var helmet := 0.0
var reaching := 0.0
var startle := 0.0
var wetness := 0.0
var dirt := 0.0
var storm := 0.0
var shake := 0.0
var extra := 0.0
var shift := 0.0
var tapped := 0
var sneeze_at:=180.0
var tickle := -1.0
var soothed := false
var padding := 1
var _pat := 0.0
var _listen := 0.0
var _dry := 0.0
var _in_ford := false
var _clock := 0.0
var _highest := 0.0

func reset(s:float,keep_nut:bool):
	cracks=Vector4.ZERO
	coconut=2.6 if keep_nut and s>31.0 else -1.0
	knock=0
	peek=0
	sneeze=0
	climb=0
	attend=0
	helmet=0
	reaching=0
	startle=0
	wetness=0
	dirt=0
	storm=0
	shake=0
	extra=0
	shift=0
	tapped=0
	tickle=-1
	soothed=false
	_pat=0
	_listen=0
	_dry=0
	_in_ford=false
	_clock=0
	_highest=s
	while tapped<TAPS.size() and s>TAPS[tapped]: tapped+=1

func pat() -> bool:
	_pat=1.75
	if peek>.3 and not soothed:
		soothed=true
		return true
	return false

func dent(force:float,side:float,front:float,area:float) -> float:
	# Local shell model. Repeated blows in the same sector propagate existing
	# cracks. Padding spreads the force over a larger contact patch.
	var sector:int=(0 if side<0 else 1) if absf(side)>absf(front) else (2 if front>0 else 3)
	var pad_area:float=[.83,1.0,1.3][clampi(padding,0,2)]
	var stress:=clampf(force/maxf(.25,area*pad_area),0,1.52)
	var weakness:=cracks[sector]
	var loss:=(3.0+25.0*stress*stress)*(1.0+.61*weakness)
	cracks[sector]=minf(1,weakness+loss/46.0)
	return loss

func update(dt:float,r,weight:float,active:bool) -> String:
	var s:float=r.travel
	var cue:=""
	_clock+=dt
	_pat=maxf(0,_pat-dt)
	_listen=maxf(0,_listen-dt)
	_dry=maxf(0,_dry-dt)
	storm=smoothstep(62.0,90.0,s)*(1.0-smoothstep(104.0,130.0,s))
	if not r.airborne:
		dirt=clampf(dirt+dt*(r.mud*minf(1,r.speed*.42)*.68-r.water*.95-storm*.018),0,1)
		wetness=clampf(wetness+dt*(r.water*1.35+storm*.30-.034),0,1)
		if r.water>.39: _in_ford=true
		elif _in_ford and r.water<.08:
			_in_ford=false
			_dry=1.4
			cue="shake"
	shake=sin(PI*_dry/1.4)
	if not active: return cue
	_highest=maxf(s,_highest)
	# Seeking or a respawn can skip several markers in a single frame.
	while tapped<TAPS.size() and _highest>TAPS[tapped]+2.0: tapped+=1
	if _highest<167.0 and tapped<TAPS.size() and _highest>=TAPS[tapped]:
		_listen=1.32
		tapped+=1
		cue="knock"
	var t:=1.32-_listen
	knock=maxf(0,sin(t*TAU*3.0))*smoothstep(0,.59,_listen)
	if coconut<0 and s>=31.0-.80*clampf(r.speed,1.0,8.0) and s<32.0 and absf(r.offset)<3.15:
		coconut=0
	if coconut>=0:
		var old:=coconut
		coconut=minf(4.0,coconut+dt)
		if old<.8 and coconut>=.8:
			cue="bonk"
		if old<1.6 and coconut>=1.6: cue="nut"
	helmet=smoothstep(.78,.93,coconut)*(1.0-smoothstep(1.70,2.25,coconut))
	if _highest>69.0 and peek<=0: cue="peek"
	peek=move_toward(peek,(.72*smoothstep(69,78,_highest)+.28*smoothstep(164,171,_highest)),dt*1.8)
	if _highest>=sneeze_at and tickle<0 and peek>.82:
		tickle=0.0
		cue="sneeze"
	if tickle>=0: tickle+=dt
	sneeze=smoothstep(.0,.075,tickle)*(1.0-smoothstep(.18,.79,tickle))
	climb=smoothstep(.6,1.4,tickle)*(.25 if soothed else 1.0)
	if tickle>=1.24 and tickle-dt<1.24 and not soothed: cue="climb"
	var straighten:=smoothstep(1.15,1.5,coconut)*(1.0-smoothstep(2.05,2.47,coconut))
	var cradle:=maxf(smoothstep(0,.30,_pat),climb*(.3+.29*sin(_clock*4.2)))
	reaching=move_toward(reaching,maxf(straighten,cradle),dt*5.4)
	var listening:=smoothstep(0,.58,_listen)
	var watch:=maxf(listening,helmet)
	attend=move_toward(attend,maxf(watch,peek*(.60+.17*cos(_clock*3))),dt*2.7)
	startle=maxf(sneeze*(1.0-.75*clampf(-weight,0,1)),.27*helmet)
	extra=(1.68 if coconut>=1.60 else 0.0)+float(padding)*.62
	shift=clampf(.42*r.sway+(.24 if coconut>=1.6 else 0.0)+climb*.53*sin(_clock*6.2)+sneeze*.48,-1,1)
	if _listen>0 and r.speed>4.0: r.speed=move_toward(r.speed,4.0,dt*1.32)
	return cue
