extends Node3D
## A second set of lines over the island's terrain. None of the markers
## takes control of the rider. Only the leading crossing of a station counts.
const Island=preload("res://world.gd")
const SLALOM:=0
const ROOTS:=1
const FIRE:=2
const MIN_SPEED:=6.1
const CLEARANCE:=.20
const COUNT:=5
const PREVIEW:=16.0
const JUMP_LEAD:=.66 # input + takeoff + rise, in seconds
const SPRINT_LEAD:=10.0
const APPROACH:=0
const HIT:=1
const MISSED:=2
const PARTIAL:=3
# (Metres along trail, absolute lateral offset in metres). Stay away from
# auto-jump, the bridge repair site, the mud's deepest point and the sneeze.
const TRACKS:=[
 [Vector2(23,-2.15),Vector2(48,2.4),Vector2(68,-2.05),Vector2(97,2.75),Vector2(159,-1.95)],
 [Vector2(23,.65),Vector2(50,0),Vector2(80,-1.2),Vector2(109,.62),Vector2(163,.35)],
 [Vector2(22,1.52),Vector2(51,-.45),Vector2(81,1.52),Vector2(110,-.6),Vector2(164,1.74)]
]
const HALF_WIDTH:=[1.54,2.40,1.85]
const GOLD:=Color("ffcd45")
const PALE:=Color("fff0b0")
const DARK:=Color("362d30")
const BARK:=Color("995136")
const UP:=Vector3.UP
const R:=Vector3.RIGHT
const FACE:=Vector3.BACK
var active:=false
var route:=0
var hits:=0
var passed:=0
var distance:=-1
var lane:=0
var flash:=0.0
var cue:=""
var target:=0.0 # post-deadzone stick position, advice only
var _scores:Array[bool]=[]
var _markers:Array[MeshInstance3D]=[]
var _previous:=0.0
var _side:=0.0
var _height:=0.0
var _speed:=0.0
var _width:=0.0
var _materials:Array[StandardMaterial3D]=[]
var _geometry:Array[ArrayMesh]=[null,null,null]

func configure(enabled:bool,which:int,j,retry:bool) -> void:
	var resume:bool=retry and active and enabled and route==which and j.ride.travel>0
	active=enabled
	visible=active
	route=clampi(which,SLALOM,FIRE)
	_width=HALF_WIDTH[route]
	if not resume: _scores.clear()
	# Replay gates past the checkpoint, retaining the already earned ones.
	while not _scores.is_empty() and _station(_scores.size()-1).x>=j.ride.travel:
		_scores.pop_back()
	# A checkpoint can never award an unvisited station, even if an old
	# save resumes on a different route.
	while active and _scores.size()<COUNT and _station(_scores.size()).x<j.ride.travel:
		_scores.append(false)
	hits=_scores.count(true)
	passed=_scores.size()
	distance=-1
	lane=0
	flash=0
	cue=""
	target=0.
	if not active: return
	if _markers.is_empty(): _setup()
	if not _geometry[route]: _geometry[route]=_build()
	for i in COUNT:
		var g:=_station(i)
		var x:=Island.center(g.x)+g.y
		var m:=_markers[i]
		m.position=Vector3(x,j.world.floor_at(g.x,x),-g.x)
		m.scale=Vector3.ONE
		m.mesh=_geometry[route]
		m.material_override=_materials[APPROACH]
		m.visible=false
	_remember(j.ride)
	_signal_next(j)
	_show(j.ride.travel)

func _station(i:int) -> Vector2:
	return TRACKS[route][i]

func _remember(r) -> void:
	_previous=r.travel
	_side=r.offset
	_height=r.jump_height
	_speed=r.speed

func _signal_next(j) -> void:
	# While the previous result is visible, retain its reason. The position
	# and distance already belong to the next gate, as in the v1 HUD.
	if flash==0.: cue=""
	if passed>=COUNT:
		lane=0
		target=0.
		distance=-1
		return
	var g:=_station(passed)
	var r=j.ride
	var ahead:float=g.x-r.travel
	distance=maxi(0,roundi(ahead))
	var line:float=r.offset
	var guide:float=j.world.route_ideal(g.x)
	target=clampf((g.y-guide)/2.7,-1.,1.)
	if j.assisted:
		line+=guide-j.world.route_ideal(r.travel)
	var gap:=g.y-line
	lane=int(signf(gap)) if absf(gap)>_width else 0
	if flash!=0. or ahead>PREVIEW or ahead<0. or not r.loaded: return
	cue="aim" if lane!=0 else "ready"
	if route==ROOTS:
		# A fixed three metres is too early at a walk and too late at
		# sprint speed. Leave the actual leap entirely to the rider.
		var lead:float=maxf(0.,r.speed*cos(r.heading))*JUMP_LEAD
		if ahead<=lead:
			if not r.airborne and r.windup<=0.: cue="jump"
		elif lane==0: cue="approach"
	elif route==FIRE and r.speed<MIN_SPEED:
		if ahead<=SPRINT_LEAD: cue="speed"
		elif lane==0: cue="approach"

func _result(j,g:Vector2,u:float) -> String:
	var r=j.ride
	if r.pursuit or j.stunt.phase!="": return "fall"
	var lateral:=lerpf(_side,r.offset,u)-g.y
	# Include the exact edges despite single-precision mesh coordinates.
	if absf(lateral)>_width+.00001: return "left" if lateral<0 else "right"
	if route==ROOTS and lerpf(_height,r.jump_height,u)<CLEARANCE: return "jump"
	if route==FIRE and lerpf(_speed,r.speed,u)<MIN_SPEED: return "speed"
	return "hit"

func tick(dt:float,j) -> void:
	if not active: return
	var r=j.ride
	flash=move_toward(flash,0.,dt)
	if passed<COUNT and r.loaded and r.travel>_previous:
		var g:=_station(passed)
		if _previous<=g.x and r.travel>=g.x:
			# Test at the line rather than a whole frame afterwards. A
			# just-landed leap and a steering correction give stable results.
			var u:float=(g.x-_previous)/(r.travel-_previous)
			cue=_result(j,g,u)
			var success:=cue=="hit"
			if cue=="jump": r.speed*=.76
			var result:=HIT if success else (PARTIAL if cue in ["speed","jump"] else MISSED)
			_markers[passed].material_override=_materials[result]
			_scores.append(success)
			passed+=1
			if success: hits+=1
			j.energy=clampf(j.energy+(10. if success else -12.),0.,100.)
			flash=1. if success else -1.
	_remember(r)
	_signal_next(j)
	_show(r.travel)

func _show(metres:float) -> void:
	for i in COUNT:
		var m:=_markers[i]
		var ahead:=_station(i).x-metres
		m.visible=(i>=passed and ahead>=-1. and ahead<39.) or (i==passed-1 and absf(flash)>.46)
		if i<passed and m.visible:
			var t:=clampf((1.-absf(flash))/.54,0.,1.)
			# Keep both edges at the exact scored width. Expanding a failed
			# gate made a ride outside the post look like a valid crossing.
			m.scale=Vector3(1.,maxf(.01,1.-t*t),1.)

# Only nearby meshes are drawn. A common vertex-coloured mesh
# packs both totems, their pennants, the route glyph and the hurdle.
func _setup() -> void:
	for color:Color in [Color.WHITE,Color("42ffae"),Color("ff5c45"),Color("ffb735")]:
		var mat:=StandardMaterial3D.new()
		# Result colours must replace the pennant and pole colours. Gold
		# vertex colours would multiply green flashes into muddy yellow.
		mat.vertex_color_use_as_albedo=_materials.is_empty()
		mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.cull_mode=BaseMaterial3D.CULL_DISABLED
		mat.albedo_color=color
		_materials.append(mat)
	for i in COUNT:
		var marker:=MeshInstance3D.new()
		marker.name="Challenge %d"%(i+1)
		marker.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(marker)
		_markers.append(marker)

func _tri(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,tint:Color) -> void:
	st.set_color(tint)
	st.add_vertex(a)
	st.add_vertex(b)
	st.add_vertex(c)

func _quad(st:SurfaceTool,a:Vector3,b:Vector3,c:Vector3,d:Vector3,tint:Color) -> void:
	_tri(st,a,b,c,tint)
	_tri(st,a,c,d,tint)

func _pole(st:SurfaceTool,base:Vector3,low:float,high:float,radius:float,tone:Color) -> void:
	for k in 6:
		var a:=base+R*radius*sin(k*PI/3.)+FACE*radius*cos(k*PI/3.)
		var b:=base+R*radius*sin((k+1)*PI/3.)+FACE*radius*cos((k+1)*PI/3.)
		_quad(st,a+UP*low,b+UP*low,b+UP*high,a+UP*high,tone.darkened(.07*absf(2.5-k)))

func _build() -> ArrayMesh:
	var st:=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	# Red is reserved for an actual miss, including on the volcano.
	var cloth:Color=[Color("14868c"),Color("337239"),Color("7043c7")][route]
	for side in [-1,1]:
		var out:Vector3=R*side
		var foot:=out*(_width+.09)
		_pole(st,foot,-.33,2.89,.093,DARK)
		_pole(st,foot,.02,.46,.17,cloth)
		_pole(st,foot,.46,.57,.17,GOLD)
		for y:float in [.85,1.32,1.79,2.26,2.73]:
			_pole(st,foot,y,y+.23,.104,GOLD)
		_pole(st,foot,2.9,3.04,.132,PALE)
		var p:=foot+UP*2.85+out*.09
		var q:=p+out*.94-FACE*.21
		_quad(st,p,q,q-UP*.75,p-UP*.75,cloth)
		_tri(st,q,q-UP*.75,q+out*.61-UP*.375+FACE*.06,cloth.darkened(.2))
		_quad(st,p,q,q-UP*.08,p-UP*.08,GOLD)
		_quad(st,p-UP*.67,q-UP*.67,q-UP*.75,p-UP*.75,GOLD)
		var center:=p+out*.50-UP*.375-FACE*.08
		# Slalom pennants point into the opening, jungle signs point up,
		# volcanic signs carry a double speed chevron.
		var up:=UP if route==ROOTS else -out
		var crosswise:=out if route==ROOTS else UP
		for n in (2 if route==FIRE else 1):
			var symbol:=center+up*(.12-n*.25 if route==FIRE else 0.)+FACE*.09
			for wing in [-1,1]:
				var v:Vector3=crosswise*.23*wing
				_quad(st,symbol+up*.22,symbol+v-up*.05,symbol+v-up*.22,symbol+up*.05,PALE)
		# The hanging gold pointers mark the two edges of the timing line.
		var anchor:=foot+UP*2.55+FACE*.15
		_tri(st,anchor+UP*.29,anchor-UP*.29,anchor-out*.45,GOLD)
		_tri(st,anchor+FACE*.025+UP*.14,anchor+FACE*.025-UP*.14,anchor-out*.22+FACE*.025,PALE)
	if route==ROOTS:
		var joint:=-R*_width
		for k in 10:
			var tip:=R*(_width*(k+1)*.2-_width)+UP*.042*sin((k+1)*.93)
			var color:=BARK if k%2 else GOLD
			_quad(st,joint,tip,tip+UP*.235,joint+UP*.235,color.darkened(.18))
			_quad(st,joint+UP*.235,tip+UP*.235,tip+UP*.22-FACE*.31,joint+UP*.22-FACE*.31,color)
			joint=tip
	else:
		for i in 12:
			var a:=R*_width*(i/6.-1.)+UP*.064
			var b:=a+R*_width/6.
			_quad(st,a,b,b-FACE*.19,a-FACE*.19,GOLD if i%2 else cloth)
	return st.commit()
