extends Node3D
## The basket is on the rump. The little animal looks out, along local +Z.
## All meshes are made once from the same primitives as Mira. The shell is
## split along a jagged seam in the actual spotted mesh, retaining its spots.
const CREAM := Color("fff0c8")
const INK := Color("13223e")
const WHITE := Color("fffef3")
const GOLD := Color("ffbf43")
const ORANGE := Color("ee7252")
const HINGE := Vector3(0,.121,-.223)
const COATS=preload("res://trike.gd").COATS
var _plain:Array[Dictionary]=[]
var _coat_keys:=[[],[]]
var playmate:=preload("res://playmate.gd").new()
var proud:=false
var chase:=false
var friends:=false
var _return_five:=false
var _slap:=-1.0
var _carried_nut:=false
var palm := Vector3.ZERO
var stunt
var at_nest:MeshInstance3D:
	set(value):
		at_nest = value
		_start_pose.clear()
		if value!=null:
			# Preserve the last sleepy, startled or playful travelling pose.
			if _frame.visible:
				for part in _pose_parts(_babies[_active]):
					_start_pose.append(part.transform)
			# This is only a moving spatial reference. The existing split
			# egg and the original baby remain the sole rendered objects.
			value.layers = 0
			value.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			for crack in value.get_children():
				if crack is MeshInstance3D: crack.layers = 0
# Only one of the two colour variants is ever on stage. The whole body
# remains a child of LivingEgg, even while walking in village coordinates.
var _start_pose:Array[Transform3D]=[]
var act := "normal"
var intensity := 0.0
var tilt := 0.0
var lens := Vector3.ZERO
var _acting := ""
var _clock := 0.0
var _active := 0
var _final_blow := false
var _landed := false
var _trail_end := Vector3.ZERO
var _direction := Vector3.BACK
var face_point := Vector3.ZERO
var inhale := 0.0
var _host
var _shell: MeshInstance3D
var _hat: Node3D
var _frame := Node3D.new()
var _pivot := Node3D.new()
var _babies: Array[Node3D] = []
var _fruit: MeshInstance3D
var _stars: MeshInstance3D
var _drops: Array[MeshInstance3D] = []
var _timer := 0.0
var _spray := 3.0
var _sneezed := false
var _previous := -1.0
var _start := Vector3.ZERO
var _hit := Vector3.ZERO
var _speed := Vector3.ZERO
var _last := Vector3.ZERO
var _contact := Vector3.ZERO

func setup(dino:Node3D) -> void:
	_host = dino
	_shell = dino.get("_shell")
	_hat = dino.get("_pilot").get_node("Aviator")
	add_child(_frame)
	_frame.name = "LivingEgg"
	_frame.add_child(_pivot)
	_pivot.position = HINGE
	_split_shell()
	for gene in 2:
		var baby:=_build_chick(gene)
		_babies.append(baby)
		var original:={}
		for part in baby.find_children("*","MeshInstance3D",true,false):
			original[part]=part.mesh
		_plain.append(original)
		_coat_keys[gene]=[0,COATS[gene+1]]
	_make_fruit()
	_make_drops()
	playmate.setup(self)
	reset()

func _pose_parts(baby:Node3D) -> Array[Node3D]:
	var head:=baby.get_node("Lookout") as Node3D
	return [baby,head,head.get_node("Eyes"),head.get_node("Jaw"),head.get_node("Snout"),
		baby.get_node("LittlePaw0"),baby.get_node("LittlePaw1"),_pivot]

func body_world() -> Vector3:
	return _babies[_active].global_position if _frame.visible else _shell.global_position

func paw_world()->Vector3:
	return _babies[_active].get_node("LittlePaw1").to_global(Vector3(.048,-.025,.132))

func high_five()->bool:
	if act!="wave" or _slap>=0 or at_nest!=null or not _frame.visible:return false
	_slap=0
	friends=true
	return true

func reset() -> void:
	proud=false
	chase=false
	friends=false
	_return_five=false
	_slap=-1
	_carried_nut=false
	playmate.reset()
	act="normal"
	intensity=0
	tilt=0
	lens=Vector3.ZERO
	_acting=""
	_clock=0
	_active=0
	_final_blow=false
	_landed=false
	_trail_end=Vector3.ZERO
	_direction=Vector3.BACK
	for baby in _babies: baby.visible=false
	at_nest = null
	_frame.visible = false
	inhale = 0.0
	_sneezed = false
	_spray = 3.0
	_timer = 0.0
	_previous = -1.0
	_speed = Vector3.ZERO
	_last = _host.global_position
	face_point = _shell.global_position
	_shell.visible = true
	_stars.visible = false
	_fruit.visible = false
	for drop in _drops: drop.visible = false

func _split_shell() -> void:
	var arrays := _shell.mesh.surface_get_arrays(0)
	var vertices:PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var colors:PackedColorArray = arrays[Mesh.ARRAY_COLOR]
	var cuts := PackedFloat32Array()
	for v in vertices:
		var theta := atan2(v.x,v.z)
		cuts.append(v.y-.115-.044*cos(9.0*theta)-.015*sin(4.0*theta))
	# Trike._carry makes a body of 18 sectors followed by seven sets of
	# raised spots. Keep each whole spot on its half, even on a jagged edge.
	var core:int=(2*_host.PROFILE.size()-4)*18*3
	if vertices.size()==core+7*26*18:
		var first:=core
		for i in 7:
			for sectors:int in [14,6,6]:
				var last:=first+18*sectors
				var side:=0.0
				for k in range(first,last): side+=cuts[k]
				for k in range(first,last): cuts[k]=side
				first=last
	else:
		core=vertices.size()
	for high in [false,true]:
		var origin := HINGE if high else Vector3.ZERO
		for i in range(0,vertices.size(),3):
			if i>=core:
				if (cuts[i]>=0)==high:
					_host._tri(vertices[i]-origin,vertices[i+1]-origin,vertices[i+2]-origin,colors[i])
				continue
			var part := PackedVector3Array()
			var seam := PackedVector3Array()
			for j in 3:
				var a := i+j
				var b := i+(j+1)%3
				if (cuts[a]>=0)==high: part.append(vertices[a])
				if (cuts[a]>=0)!=(cuts[b]>=0):
					var p := vertices[a].lerp(vertices[b],cuts[a]/(cuts[a]-cuts[b]))
					part.append(p)
					seam.append(p)
			for k in range(2,part.size()):
				_host._tri(part[0]-origin,part[k-1]-origin,part[k]-origin,colors[i])
				_host._tri(part[0]*.91-origin,part[k]*.91-origin,part[k-1]*.91-origin,Color("d27737"))
			if seam.size()==2:
				var a := seam[0] if high else seam[1]
				var b := seam[1] if high else seam[0]
				_host._tri(a-origin,b-origin,b*.91-origin,CREAM)
				_host._tri(a-origin,b*.91-origin,a*.91-origin,CREAM)
		_host._piece(_pivot if high else _frame,"Cap" if high else "Cup")

# Keep the active rig intact throughout the handoff from basket to nest.
# At the start of each ride only the incoming baby's skin needs painting.
func apply_coat(data:Dictionary) -> void:
	var gene:=clampi(int(data.get("genes",1)),1,2)
	var index:=gene-1
	var colors:Array=_host.coat_palette(data,gene)
	var mark:=clampi(int(data.get("mark",0)),0,3)
	var key:=[mark,colors]
	if key==_coat_keys[index]:return
	_coat_keys[index]=key
	var palette:Dictionary=_host.coat_pigments(COATS[gene],colors)
	for part:MeshInstance3D in _plain[index]:
		var source:Mesh=_plain[index][part]
		if mark==0 and colors==COATS[gene]:
			part.mesh=source
			continue
		if mark and part.name=="Lookout":
			# Between the small horn buds, leaving the inherited eye markings.
			for i in [-3,-1,1,3]:
				var angle:float=i*.403
				var p:=Vector3(.171*sin(angle),.042+.134*cos(angle),-.018)
				_host.coat_motif(p,Vector3.BACK,.020,mark,colors[1])
			for side in [-1,1]:
				var p:=Vector3(.145*side,-.018,.099)
				_host.coat_motif(p,Vector3(side,0,.53),.017,mark,colors[1])
		elif mark and part.name=="Rump":
			for side in [-1,1]:
				for j in [-1,0,1]:
					var p:=Vector3(side*(.14-.007*j*j),.008,-.106+.056*j)
					_host.coat_motif(p,Vector3(side,.15,.3*j),.023,mark,colors[1])
		part.mesh=_host.coat_mesh(source,palette)

func _build_chick(gene:int) -> Node3D:
	var colors:Array = COATS[gene+1]
	var blue:Color = colors[0]
	var sky:Color = colors[1]
	var deep:Color = colors[2]
	var rose:Color = colors[3]
	var trim:Color = colors[4]
	var belly:Color = colors[5]
	var baby := Node3D.new()
	_frame.add_child(baby)
	baby.name = "Saphir" if gene==0 else "Bernstein"
	# Chest, soft belly and the two little limbs braced on the shell.
	_host._egg(Vector3.ZERO,.152,.19,.128,blue,12)
	_host._egg(Vector3(0,-.015,.082),.094,.164,.057,belly)
	_host._piece(baby,"Chest")
	for i in 2:
		var s := -1.0 if i==0 else 1.0
		_host._rod(Vector3.ZERO,Vector3(.048*s,-.033,.12),.05,.043,blue)
		_host._egg(Vector3(.048*s,-.025,.132),.054,.05,.058,sky)
		for j in [-1,0,1]:
			_host._egg(Vector3(.048*s+.025*j,-.047,.182-.011*absf(j)),.014,.028,.016,CREAM,6)
		# Three pads become visible as the wrist turns to face the lens.
		_host._egg(Vector3(.048*s,-.073,.117),.032,.009,.021,Color("f59983"),9)
		for j in [-1,0,1]:
			_host._egg(Vector3(.048*s+.022*j,-.072,.152-.007*absf(j)),.011,.009,.011,Color("f78f79"),7)
		var paw:Node3D = _host._piece(baby,"LittlePaw%d"%i)
		paw.position = Vector3(.105*s,.011,.036)
	# A short forearm joins the reaching wrist to its shoulder.
	_host._rod(Vector3.ZERO,Vector3.BACK,.056,.049,blue,8)
	var reach:Node3D=_host._piece(baby,"Reach")
	reach.visible=false
	# Hindquarters fold beneath the shell rim. The tiny dorsal plates and
	# two jointed tail pieces are uncovered as the youngster crawls out.
	_host._egg(Vector3(0,-.015,-.106),.145,.145,.181,blue,12)
	_host._egg(Vector3(0,-.069,-.101),.118,.088,.145,belly,10)
	for j in 4:
		var z:float=-.11-.044*j
		var h:float=.121-.005*j*j
		_host._egg(Vector3(0,h,z),.023,.03-.004*j,.028,trim,6)
		for s in [-1,1]:
			_host._egg(Vector3(s*(.12-.004*j*j),.045,z),.018,.021,.023,sky,6)
	var rump:Node3D=_host._piece(baby,"Rump")
	for i in 2:
		var s:float=-1 if i==0 else 1
		_host._egg(Vector3(0,-.035,0),.066,.099,.074,blue,9)
		_host._rod(Vector3(0,-.049,0),Vector3(-.011*s,-.152,-.036),.052,.04,sky)
		_host._egg(Vector3(-.011*s,-.169,-.009),.057,.042,.072,sky,9)
		for j in [-1,0,1]:
			_host._egg(Vector3(-.011*s+.028*j,-.179,.053-.011*absf(j)),.014,.021,.021,CREAM,6)
		var rear:Node3D=_host._piece(rump,"Heel%d"%i)
		rear.position=Vector3(.11*s,-.004,-.178)
	_host._rod(Vector3.ZERO,Vector3(0,.026,-.175),.068,.039,blue,10)
	_host._egg(Vector3(0,.056,-.083),.029,.026,.053,trim,7)
	var tail:Node3D=_host._piece(rump,"LeanTail")
	tail.position=Vector3(0,-.023,-.235)
	_host._rod(Vector3.ZERO,Vector3(0,.04,-.167),.04,.008,sky,8)
	_host._egg(Vector3(0,.04,-.157),.015,.014,.026,trim,6)
	var tip:Node3D=_host._piece(tail,"Tip")
	tip.position=Vector3(0,.026,-.168)
	rump.visible=false
	# Serrated crest with the adult's pearl/chevron lineage pattern.
	_host._egg(Vector3(0,.042,-.067),.224,.168,.044,deep,18)
	_host._egg(Vector3(0,.044,-.047),.202,.154,.041,rose,18)
	_host._egg(Vector3(0,.044,-.032),.178,.141,.04,blue,16)
	for j in range(-4,5):
		var angle := j*.403
		var r := Vector3(sin(angle),cos(angle),0)
		var p := Vector3(.213*r.x,.042+.164*r.y,-.067)
		_host._rod(p-r*.016,p+r*.03,.027,.003,CREAM,6)
		if j%2==0:
			var spot := p-r*.036+Vector3.BACK*.041
			_host._egg(spot,.023,.023,.014,trim,8)
			if gene==0:
				_host._egg(spot+Vector3.BACK*.012,.013,.013,.007,WHITE,6)
			else:
				for s in [-1,1]:
					_host._rod(spot+Vector3(.0,.015,.013),spot+Vector3(.016*s,-.006,.013),.006,.005,deep,5)
	_host._egg(Vector3.ZERO,.168,.134,.137,blue,14)
	_host._egg(Vector3(0,.015,.043),.152,.107,.120,sky,12)
	for s in [-1,1]:
		_host._egg(Vector3(.105*s,-.023,.085),.059,.047,.049,blue,10)
		_host._egg(Vector3(.127*s,-.027,.121),.022,.014,.013,ORANGE)
		_host._rod(Vector3(.075*s,.085,.072),Vector3(.091*s,.156,.13),.04,.008,CREAM,8)
		_host._egg(Vector3(.09*s,.151,.127),.011,.013,.012,CREAM)
	_host._rod(Vector3(0,.081,.138),Vector3(0,.127,.148),.024,.004,trim,7)
	var head:Node3D = _host._piece(baby,"Lookout")
	# The nose, jaw, lids and pupils move separately during a sneeze.
	_host._egg(Vector3(0,-.049,-.003),.103,.026,.067,INK,10)
	_host._egg(Vector3.ZERO,.115,.069,.089,belly,12)
	for s in [-1,1]:
		_host._egg(Vector3(.046*s,.017,.077),.017,.012,.009,deep,7)
	_host._rod(Vector3(0,.055,.035),Vector3(0,.106,.065),.028,.006,CREAM,7)
	_host._piece(head,"Snout")
	_host._egg(Vector3(0,0,.052),.094,.031,.067,belly,10)
	_host._egg(Vector3(0,.021,.078),.066,.015,.046,Color("f55e7c"))
	_host._piece(head,"Jaw")
	for s in [-1,1]:
		var p := Vector3(.091*s,0,.11)
		_host._egg(p,.061,.071,.047,deep,10)
		_host._egg(p+Vector3.BACK*.007,.055,.065,.044,WHITE,10)
	var eyes:Node3D = _host._piece(head,"Eyes")
	eyes.position.y = .022
	for s in [-1,1]:
		var p := Vector3(.087*s,.0,.143)
		_host._egg(p,.043,.057,.029,INK,10)
		_host._egg(p+Vector3(0,-.012,.013),.038,.042,.022,trim)
		_host._egg(p+Vector3(0,.006,.02),.033,.043,.018,INK)
		_host._egg(p+Vector3(-.012,.025,.038),.014,.016,.006,WHITE,7)
		_host._egg(p+Vector3(.012,-.011,.038),.007,.007,.004,WHITE,6)
	_host._piece(eyes,"Pupils")
	for s in [-1,1]:
		var a := Vector3(.047*s,0,.145)
		_host._rod(a,a+Vector3(.035*s,.012,.0),.009,.013,deep,7)
		_host._rod(a+Vector3(.035*s,.012,.0),a+Vector3(.076*s,.004,-.027),.013,.006,deep,7)
	_host._piece(head,"BabyBrows")
	return baby

func _make_fruit() -> void:
	var brown := Color("883e24")
	_host._egg(Vector3.ZERO,.154,.17,.147,brown,12)
	_host._egg(Vector3(0,.024,0),.148,.154,.143,Color("a55725"),12)
	for i in 15:
		var a := i*TAU/15.0
		var side := Vector3(sin(a),0,cos(a))
		var color:=Color("d4934d") if i%2 else Color("632b20")
		var p := side*.148+Vector3.UP*.021
		_host._rod(side*.10+Vector3.DOWN*.122,p,.003,.008,color,5)
		_host._rod(p,side*.075+Vector3.UP*.146,.008,.003,color,5)
	for i in 3:
		var p:= Vector3(.05*sin(i*TAU/3.0),.03+.048*cos(i*TAU/3.0),.137)
		_host._egg(p,.033,.036,.014,Color("e1a358"),7)
		_host._egg(p+Vector3.BACK*.005,.024,.027,.017,Color("3d1921"),7)
	_host._rod(Vector3(0,.159,0),Vector3(.024,.20,.01),.032,.021,Color("61813b"))
	_fruit = _host._piece(self,"Coconut")
	# A short brass starburst at helmet contact, bound to the moving pilot.
	for i in 9:
		var a := i*TAU/9.0
		var x := Vector3(cos(a),sin(a)*.58,.08*sin(a*4.0))
		_host._rod(x*.21,x*(.44+.084*cos(a*3.0)),.034,.001,GOLD if i%2 else CREAM,5)
	_stars=_host._piece(self,"Bonk")
	_stars.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _make_drops() -> void:
	_host._egg(Vector3.ZERO,.021,.021,.039,Color("b8f5fb"),6)
	_host._egg(Vector3(.005,.012,.017),.008,.012,.014,WHITE,5)
	var first:MeshInstance3D = _host._piece(self,"Achoo")
	first.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in 12:
		var drop := first if i==0 else first.duplicate() as MeshInstance3D
		if i: add_child(drop)
		_drops.append(drop)

func _fruit_flight(seconds:float,dt:float,carried:bool) -> void:
	var pilot:Vector3 = _hat.to_global(Vector3(.0,.54,.016))
	var here:Vector3 = _host.global_position
	if dt>0.0:
		var v := ((here-_last)/dt).limit_length(9.0)
		_speed = _speed.lerp(v,1.0-exp(-dt*12.0))
	_last = here
	_stars.visible = false
	_fruit.visible = carried or (seconds<0 and palm!=Vector3.ZERO)
	if seconds<0:
		_fruit.global_position = palm
		_fruit.rotation = Vector3(.1,.4,.06)
		_previous = seconds
		return
	if _previous<0:
		_start = palm if palm!=Vector3.ZERO else pilot+Vector3.UP*3.1+_speed*.8
		_hit = pilot+_speed*.8
	if seconds<.8:
		# The crown stands beside the trail. Interpolate towards the actual
		# helmet just before arrival in case the player is steering or braking.
		var t:=clampf(seconds/.8,0,1)
		var aim:=_hit.lerp(pilot+_speed*(.8-seconds),smoothstep(.0,.88,t))
		_fruit.global_position=_start.lerp(aim,t)+Vector3.UP*(.5*9.81*.8*.8*t*(1.0-t))
		_fruit.rotation=Vector3(1.59*t*t,1.1*t,.49*t)
	elif carried:
		if _previous<.8:
			_contact = _host.to_local(pilot)
		var t:=clampf((seconds-.8)/.8,0,1)
		var bounce:=maxf(0,seconds-1.6)
		var settle:=exp(-7.3*bounce)
		var place:=_shell.to_global(Vector3(.333+.019*settle*sin(bounce*10.0),.044+.087*settle*absf(sin(bounce*18.0)),.194))
		var arc:=Vector3(.34*sin(PI*t),.5*9.81*.8*.8*t*(1-t),.07*sin(PI*t))
		_fruit.global_position=_host.to_global(_contact).lerp(place,t)+_host.global_basis*arc
		_fruit.global_basis=_host.global_basis*Basis.from_euler(Vector3(1.59+4.62*t+.24*settle*sin(bounce*11.0),1.1+4.62*t,.49+5.33*t))
		if t<.34:
			_stars.visible=true
			_stars.global_position=pilot+Vector3.DOWN*.117
			_stars.global_basis=_host.global_basis*Basis(Vector3.BACK,t*2.7).scaled(Vector3.ONE*maxf(.01,sin(PI*t/.34)))
	_previous = seconds

func _spritz(muzzle:Vector3,aim:Basis) -> void:
	for i in _drops.size():
		var t:=_spray-.011*(i%4)
		var part:=_drops[i]
		part.visible=t>0 and t<.39
		if not part.visible: continue
		var a:=i*2.4
		var scatter:=Vector3(sin(a)*1.62,cos(a)*1.15+.95,1.65+.19*(i%5))
		var dir:=aim*scatter
		var size:=.55+.21*(i%4)
		var radius:=size*(1.0-smoothstep(.18,.39,t))
		part.global_position=muzzle+dir*t+Vector3.DOWN*(4.905*t*t)
		var axis:=(dir-Vector3.UP*9.81*t).normalized()
		part.global_basis=Basis.looking_at(axis,Vector3.UP).scaled(Vector3.ONE*maxf(.01,radius))

func _peek(gene:int,reveal:float,sneeze:float,climb:float) -> void:
	var t:=_timer
	var g:=clampi(gene-1,0,1)
	_active=g
	var baby:=_babies[g]
	baby.get_node("Rump").visible=false
	baby.get_node("Reach").visible=false
	baby.visible=true
	_babies[1-g].visible=false
	var head:=baby.get_node("Lookout") as Node3D
	var nose:=head.get_node("Snout") as Node3D
	var mouth:=head.get_node("Jaw") as Node3D
	var eyes:=head.get_node("Eyes") as Node3D
	var brows:=head.get_node("BabyBrows") as Node3D
	var pupils:=eyes.get_node("Pupils") as Node3D
	# Lift the lid from the back hinge. Sniff first, then peek over the edge.
	var open:=smoothstep(.02,.74,reveal)
	var up:=smoothstep(.0,1.0,reveal)
	var sniff:=sin(14.7*t)
	var peep:=sin(4.0*t)
	var wiggle:=sin(t*8.6)
	var effort:=climb*(.5+.5*wiggle)
	var blow:=maxf(smoothstep(.03,.13,_spray)*(1.0-smoothstep(.14,.41,_spray)),sneeze*.36)
	var recoil:=sin(clampf((_spray-.21)/.39,0,1)*PI)
	var draw:=0.0 if _sneezed else inhale
	_pivot.rotation.x=-1.94*open-.092*open*peep+.14*blow
	var bob:=.014*peep+.013*sniff*(1.0-up)
	var jump:=.105*effort-.055*blow+.063*recoil+.046*draw
	baby.position=Vector3(.048*climb*wiggle,-.204+.357*up+bob+jump,.012+.077*climb)
	baby.scale=Vector3.ONE*(.77+.47*up)
	baby.rotation=Vector3(-.16*(1.0-up)+.17*effort,.094*peep,.12*wiggle*climb)
	var sniff_up:=.68*(1.0-up)+.095*sniff
	var angle:=-.147-sniff_up+.55*blow-.32*recoil-.41*draw
	head.position=Vector3(0,.141+.018*peep,.01)
	head.rotation=Vector3(angle,.22+.226*sin(t*2.7)+.18*effort,.12*sin(t*3.9)-.22*blow)
	nose.position=Vector3(0,-.038+.006*sniff,.157)
	nose.scale=Vector3(1.0+.12*blow+.2*draw,.98+.11*sniff+.095*blow,1.0+.098*blow)
	mouth.position=Vector3(0,-.105,.089)
	mouth.rotation.x=.12+.14*peep+.54*blow+.19*effort+.43*draw
	var blink:=smoothstep(.0,.073,absf(fposmod(t,2.4)-1.04))
	var aperture:=clampf(blink*(1.0-1.54*blow-.77*draw),.065,1.0)
	eyes.scale.y=aperture
	pupils.scale=Vector3.ONE
	pupils.position=Vector3(.012*cos(2.4*t),.011*sniff,0)
	brows.position.y=.045+.054*aperture-.022*blow
	for i in 2:
		var paw:=baby.get_node("LittlePaw%d"%i) as Node3D
		var s:float=-1.0 if i==0 else 1.0
		paw.position=Vector3(.105*s,.011,.036)
		paw.scale=Vector3.ONE
		paw.rotation=Vector3(.48*up-.58*effort-.66*climb*s*wiggle-.38*recoil,.23*s,-.38*s*effort)
	if at_nest==null and intensity>.0001:
		_act(baby,head,nose,smoothstep(.04,.82,reveal)*clampf(intensity,0,1))
	face_point=nose.to_global(Vector3(0,.011,.084))
	if _spray<.52 and at_nest==null: _spritz(face_point,head.global_basis.orthonormalized())

func update(dt:float,egg_genes:int,knock:float,peek:float,sneeze:float,climb:float,coconut:float) -> void:
	_timer+=dt
	if act!=_acting:
		if act=="wave":_return_five=friends
		else:_slap=-1
		_clock=0
		_acting=act
	_clock+=dt
	if _slap>=0:_slap+=dt
	if coconut>=1.6 and at_nest==null:_carried_nut=true
	_spray+=dt
	var tossed:bool=_host.fallen and stunt!=null and stunt.visible
	var carried:bool=_host.cargo and (not _host.fallen or tossed) and at_nest==null
	var anchor:MeshInstance3D=_shell
	var open:bool=carried and peek>.001
	_shell.visible=(not open or tossed) and at_nest==null
	if tossed:
		anchor=stunt._shell
		anchor.visible=not open
	elif at_nest!=null:
		anchor=at_nest
		peek=1.0
		climb=0.0
		open=true
	_frame.visible=open
	if carried and not tossed and knock>.0:
		# pose() restores the suspended shell on every frame.
		_shell.position.y+=knock*(.035+.023*sin(33*_timer))
		_shell.rotation.z+=knock*.16*sin(24*_timer)
		_shell.rotation.x+=knock*.069
	face_point=anchor.global_position
	if at_nest!=null:
		_fruit.visible=false
		_stars.visible=false
	else:
		_fruit_flight(coconut,dt,carried)
	if not open:
		for drop in _drops: drop.visible=false
		return
	_frame.global_transform=anchor.global_transform
	if sneeze>.1 and not _sneezed:
		_spray=0.0
		_sneezed=true
	_peek(egg_genes,clampf(peek,0,1),clampf(sneeze,0,1),clampf(climb,0,1))

# Moods are additive. A frightened youngster can still blink, breathe,
# shudder or sneeze. The gameplay clock pauses with the rider.
func _act(baby:Node3D,head:Node3D,nose:Node3D,a:float) -> void:
	var jaw:=head.get_node("Jaw") as Node3D
	var eyes:=head.get_node("Eyes") as Node3D
	var pupils:=eyes.get_node("Pupils") as Node3D
	var paw:=baby.get_node("LittlePaw1") as Node3D
	var other:=baby.get_node("LittlePaw0") as Node3D
	var curve:=clampf(tilt,-1,1)
	var phase:=_clock*(1.12 if _active==0 else .89)
	var aim:=a*curve
	match act:
		"check":
			# Raise both arms in protest, then look back towards Mira.
			var fuss:=.5+.5*sin(phase*29.0)
			head.rotation.y=lerp_angle(head.rotation.y,1.08,a)
			head.rotation.x-=.41*a
			baby.position.y+=a*(.052+.026*fuss)
			jaw.rotation.x+=a*(.24+.52*fuss)
			eyes.scale.y*=1-.47*a*fuss
			paw.rotation.x-=a*(1.17+.8*fuss)
			other.rotation.x-=a*(1.84-.8*fuss)
		"heights":
			var shy:=1-clampf(curve,0,1)
			var dive:=smoothstep(.42,.73,_clock)*shy
			baby.position.x+=a*(.16-.24*dive)
			baby.position.y+=a*(.062-.142*dive)
			baby.rotation.z-=a*(.43-.78*dive)
			head.rotation.x=lerp_angle(head.rotation.x,.82-1.11*dive,a)
			head.rotation.y=lerp_angle(head.rotation.y,.89-.78*dive,a)
			eyes.scale.y=lerpf(eyes.scale.y,1.14-.92*dive,a)
			pupils.position.y-=.016*a
			paw.rotation.y+=.49*a
			other.rotation.x-=a*.72
			_pivot.rotation.x+=.51*a*dive
		"wake":
			# One sleepy blink. Cross-eyed pupils follow the butterfly.
			var wake:=smoothstep(.04,.44,_clock)
			var twitch:=sin(27*_clock)*a
			eyes.scale.y=lerpf(eyes.scale.y,.05+1.06*wake,a)
			pupils.position.y-=a*.019
			pupils.scale.x=1-.19*a*wake
			head.rotation.x=lerp_angle(head.rotation.x,-.32+.027*twitch,a)
			head.rotation.z+=.17*a
			nose.position.y+=.012*twitch
			nose.scale.y+=.11*twitch
			jaw.rotation.x+=.33*a*wake
		"hiccup":
			var pulse:=a*pow(.5+.5*cos(phase*15.0),3.0)
			baby.position.y+=.083*pulse
			baby.rotation.x-=.23*pulse
			head.rotation.x+=.43*pulse
			jaw.rotation.x+=.36*pulse
			eyes.scale.y*=1.0-.82*pulse
		"bite","sit":
			var bite:=act=="bite"
			var snap:=.5+.5*cos(phase*11.4)
			var stretch:=a*(.74+.26*snap) if bite else a
			if _fruit.visible:
				# The nut rolls away from the first nip, then beneath
				# his rump. _fruit_flight restores its base pose each tick.
				_fruit.global_position+=_frame.global_basis*(Vector3(.067*snap,-.016,.028)*a if bite else Vector3(-.11,.02,-.026)*a)
				_fruit.rotate_object_local(Vector3.RIGHT,stretch*(.46 if bite else 1.5))
			head.rotation.y=lerp_angle(head.rotation.y,.89 if bite else -.62,a)
			head.rotation.x+=stretch*(.89 if bite else -.16)
			jaw.rotation.x+=a*(.11+.68*(1.0-snap) if bite else .32)
			baby.position.x+=stretch*(.098 if bite else .211)
			baby.position.y+=stretch*(-.077 if bite else .163-.022*absf(sin(phase*9.0)))
			baby.rotation.z-=stretch*(.25 if bite else .43)
			paw.rotation.y+=.67*a
			other.rotation.x-=.88*a
		"copy":
			var nod:=sin(phase*13.8)
			head.rotation.y+=a*.58*nod
			head.rotation.z+=a*.31*cos(phase*13.8)
			baby.rotation.y+=a*.19*sin(phase*13.8-.8)
			pupils.position.x-=a*.013*nod
		"hide":
			# Duck below the rim with a slit between the two shell halves.
			_pivot.rotation.x=lerpf(_pivot.rotation.x,-.52+.08*sin(phase*5),a)
			baby.position=baby.position.lerp(Vector3(0,.015+.007*cos(phase*28),.012),a)
			baby.scale=baby.scale.lerp(Vector3.ONE*.79,a)
			head.rotation.y=lerp_angle(head.rotation.y,.22*sin(phase*8),a)
			head.rotation.x=lerp_angle(head.rotation.x,.092,a)
			eyes.scale.y=lerpf(eyes.scale.y,1.1,a)
			pupils.position.x+=a*.019*sin(phase*6)
		"sleep":
			var nod:=a*(.5+.5*sin(phase*3.1))
			baby.position.y-=.036*a+.017*nod
			baby.rotation.z+=.16*a
			head.rotation.x+=.22*a+.32*nod+.17*absf(aim)
			head.rotation.z-=.23*a
			eyes.scale.y*=1.0-.964*a
			jaw.rotation.x-=.09*nod
			other.rotation.x+=.57*a
		"grip":
			baby.position.x=lerpf(baby.position.x,-.041*curve,a)
			baby.rotation.z+=.33*aim
			head.rotation.z-=.21*aim
			head.rotation.y+=.33*aim
			eyes.scale.y=lerpf(eyes.scale.y,1.11,a)
			for i in 2:
				var p:Node3D=other if i==0 else paw
				var side:=float(i*2-1)
				var get_hold:=baby.to_local(_frame.to_global(Vector3(.15*side,.123,.179)))-p.position
				var target:=Basis(Quaternion(Vector3(.048*side,-.025,.132).normalized(),get_hold.normalized()))
				p.quaternion=p.quaternion.slerp(target.get_rotation_quaternion(),a)
		"wave","kiss","look":
			var wave:=a if act=="wave" else 0.0
			var kiss:=a if act=="kiss" else 0.0
			var yaw:=.51*curve
			var pitch:=-.23
			if lens!=Vector3.ZERO and act!="look":
				var toward:=baby.to_local(lens)-head.position
				yaw=clampf(atan2(toward.x,toward.z),-1.11,1.11)
				pitch=clampf(-atan2(toward.y,Vector2(toward.x,toward.z).length()),-.88,.42)
			head.rotation.y=lerp_angle(head.rotation.y,yaw,a)
			head.rotation.x=lerp_angle(head.rotation.x,pitch,a)
			head.rotation.z+=.23*a-.27*kiss
			pupils.position.x=lerpf(pupils.position.x,.012*yaw,a)
			if wave>0:
				# Present the pads, reach on contact and bounce gently back.
				var hit:=0.0 if _slap<0 else smoothstep(0,.026,_slap)*(1-smoothstep(.03,.13,_slap))
				var invite:=maxf(hit,.81 if _return_five else .0)*wave
				var rising:=.33*sin(phase*26)*(1.0-invite)
				var pose:=Basis.from_euler(Vector3(-1.07-.22*invite,-.09,-.22+rising))
				paw.quaternion=paw.quaternion.slerp(pose.get_rotation_quaternion(),wave)
				paw.scale=Vector3.ONE*(1+.37*wave+.24*invite+.19*hit)
				paw.position.z+=.084*wave+.079*invite
				var arm:=baby.get_node("Reach") as Node3D
				var start:=Vector3(.1,.014,.028)
				var end:=paw.position-start+Vector3.UP*.021
				arm.visible=true
				arm.transform=Transform3D(Basis.looking_at(end,Vector3.UP,true).scaled_local(Vector3(1,1,end.length())),start)
				baby.position.x-=.042*wave
				head.rotation.z-=.36*hit
				jaw.rotation.x+=.45*hit
				eyes.scale.y*=1-.8*hit
				if lens!=Vector3.ZERO:baby.global_position+=(lens-nose.global_position).limit_length(.09)*hit
			other.rotation.x-=.81*kiss
			nose.scale+=Vector3(.16,.18,.22)*kiss
			if kiss>0 and lens!=Vector3.ZERO:
				baby.global_position+=(lens-nose.to_global(Vector3(0,.011,.084)))*kiss
		"roar":
			head.rotation.x-=.51*a
			jaw.rotation.x+=.84*a
			baby.position.y+=.103*a
			eyes.scale.y*=1.0-.82*a
			paw.rotation.x-=.82*a
			other.rotation.x-=.82*a

# Only the empty shell keeps its original anchor. The same baby unfolds
# its haunches, catches its balance and plants both feet in the straw.
func finale(time:float,egg_genes:int,nest:Vector3,touch:Vector3,dt:float) -> void:
	if at_nest==null or not _frame.visible: return
	var t:=time
	var baby:=_babies[clampi(egg_genes-1,0,1)]
	var head:=baby.get_node("Lookout") as Node3D
	var nose:=head.get_node("Snout") as Node3D
	var eyes:=head.get_node("Eyes") as Node3D
	var jaw:=head.get_node("Jaw") as Node3D
	var rump:=baby.get_node("Rump") as Node3D
	var tail:=rump.get_node("LeanTail") as Node3D
	var tip:=tail.get_node("Tip") as Node3D
	if not _start_pose.is_empty() and t<.69:
		var pieces:=_pose_parts(baby)
		for index in pieces.size():
			var node:=pieces[index]
			node.transform=_start_pose[index].interpolate_with(node.transform,smoothstep(0,.69,t))
	# Both front paws reach for the rider's gloves. Choose the closer
	# thumb for each side as the egg turns towards the village.
	var finger:=smoothstep(1.72,2.1,t)*(1.0-smoothstep(3.62,3.97,t))
	if finger>0:
		var left:Vector3=baby.to_local(_host._arms[2].to_global(Vector3(.063,.036,-.038)))
		var right_thumb:Vector3=baby.to_local(_host._arms[5].to_global(Vector3(-.063,.036,-.038)))
		for i in 2:
			var paw:=baby.get_node("LittlePaw%d"%i) as Node3D
			var thumb:=left if left.distance_squared_to(paw.position)<right_thumb.distance_squared_to(paw.position) else right_thumb
			var target_paw:=thumb-paw.position
			var reach:=finger*(1.0-smoothstep(.22,.34,target_paw.length()))
			if reach>.001 and target_paw.length_squared()>.0001:
				var line:=Vector3(.048*float(2*i-1),-.025,.132)
				paw.quaternion=paw.quaternion.slerp(Quaternion(line.normalized(),target_paw.normalized()),reach)
				paw.scale=Vector3.ONE*lerpf(1.0,clampf(target_paw.length()/line.length(),.74,1.4),reach)
		head.rotation.y=lerp_angle(head.rotation.y,.63,finger)
		head.rotation.x+=.42*finger
	face_point=nose.to_global(Vector3(0,.011,.084))
	if t<3.86: return
	var launch:=smoothstep(3.86,4.36,t)
	var unfold:=smoothstep(4.26,4.78,t)
	var air:=clampf((t-4.34)/.66,0,1)
	var flip:=clampf((t-10.12)/.56,0,1)
	var sit:=smoothstep(5.04,5.32,t)*(1.0-smoothstep(5.84,6.31,t))
	var return_sit:=smoothstep(10.59,10.81,t)*(1.0-smoothstep(11.13,11.63,t))
	var seat:=sit+return_sit
	var stride:=smoothstep(6.23,7.58,t)
	var nudge:=smoothstep(7.23,7.81,t)*(1.0-smoothstep(8.06,8.29,t))
	var cry:=smoothstep(8.11,8.31,t)*(1.0-smoothstep(8.36,8.57,t))
	var inhale_again:=smoothstep(8.53,8.96,t)*(1.0-smoothstep(8.96,9.09,t))
	var toss:=sin(PI*flip)
	var stomp:=smoothstep(4.99,5.09,t)*(1.0-smoothstep(5.09,5.21,t))
	var clumsy:=smoothstep(5.02,5.44,t)*(1.0-smoothstep(5.68,6.26,t))
	var joy:=smoothstep(11.32,11.72,t)
	var target:=touch-nest
	target.y=0
	var run:=nest-at_nest.global_position
	run.y=0
	run=run.normalized() if run.length_squared()>.004 else Vector3.FORWARD
	if not _landed and t>=5.96:
		_direction=target.normalized() if target.length_squared()>.01 else run
		_trail_end=nest+_direction*clampf(target.length()-.398,.0,1.35)
		_landed=true
	if _landed and t<7.57 and target.length_squared()>.02:
		var change:=1.0-exp(-maxf(0,dt)*10.0)
		_direction=_direction.slerp(target.normalized(),change).normalized()
		_trail_end=_trail_end.lerp(nest+_direction*clampf(target.length()-.398,.0,1.35),change)
	var course:=run.slerp(_direction,smoothstep(5.96,6.54,t)).normalized() if _landed else run
	if course.length_squared()<.2: course=run
	var right:=Vector3.UP.cross(course).normalized()
	var steps:=maxf(2,roundf(nest.distance_to(_trail_end)/.167)) if _landed else 2.0
	var step:=stride*steps*PI
	var walk:=sin(PI*stride)
	var sway:=sin(step)*walk
	# Two parabolas with fixed flight times and contact at both ends.
	# Launch against the rim, then recoil from the much bigger sneeze.
	var pos:=baby.global_position
	pos.y-=.077*sin(PI*launch)
	pos=pos.lerp(nest+Vector3.UP*.276,air)
	# The straw cap sits 18 cm above the nest root. Keep the feet on it.
	pos.y+=.168*air+4.905*.66*.66*air*(1-air)
	pos+=right*.077*sin(PI*air)
	if _landed: pos+=(_trail_end-nest)*stride*(1.0-flip)
	pos.y+=4.905*.56*.56*flip*(1.0-flip)
	pos+=right*(.036*sway+.069*clumsy-.069*toss+.04*joy*sin(t*3))
	pos.y+=.037*absf(sway)-.069*seat-.072*stomp+.012*sin(t*7.1)*air+.05*cry+.038*inhale_again
	var compress:=1.0-.17*stomp-.067*seat
	var posture:=Vector3(.048*sin(t*4.8)-.63*seat-.74*toss+.23*stomp-.07*cry,0,.112*sway+.24*clumsy-.43*toss-.27*return_sit+.05*joy*sin(t*3.1))
	var rotation:=Basis.looking_at(course,Vector3.UP,true)*Basis.from_euler(posture)
	var start:=baby.global_basis.orthonormalized()
	var spin:=start.slerp(rotation,smoothstep(4.05,4.83,t))
	var size:=baby.global_basis.get_scale().lerp(Vector3.ONE*1.24,air)
	baby.global_transform=Transform3D(spin.scaled_local(size*Vector3(1.0/sqrt(compress),compress,1.0)),pos)
	# Four feet on alternating diagonals. Rear legs unfold as the chest
	# clears the shell. The tail follows the hip sway a fraction later.
	rump.visible=unfold>.001
	rump.scale=Vector3.ONE*maxf(unfold,.001)
	rump.rotation.x=.21*seat+.18*toss-.1*walk
	tail.rotation=Vector3(.14+.27*seat+.16*sin(t*4.1),-.29*sway+.18*sin(t*6.1)+.46*joy*sin(t*9),0)
	tip.rotation=Vector3(.24*sin(t*3.6),.21*sin(t*6.1-.73)+.35*joy*sin(t*9-.77),0)
	for i in 2:
		var side:=float(i*2-1)
		var rear:=rump.get_node("Heel%d"%i) as Node3D
		var fore:=baby.get_node("LittlePaw%d"%i) as Node3D
		var kick:=side*cos(step)*walk
		var lift:=side*sin(step)*walk
		var flail:=sin(t*16.1)*side*(clumsy+toss+return_sit)
		rear.rotation.x=.35*kick-.25*seat+.42*flail
		rear.position.y=-.004+.052*maxf(-lift,0)+.039*seat
		fore.rotation=fore.rotation.lerp(Vector3(.08,-.13*side,-.13*side),launch)
		fore.rotation=fore.rotation.lerp(Vector3(1.41-.34*kick-1.11*seat-.85*toss+.6*flail,.24*side,.19*side*seat),unfold)
		fore.position.y=.011+.043*maxf(lift,0)
	# Snout contact uses the true tip and the adult's measured world pose.
	# A brief stretch of the neck covers the last few centimetres.
	head.rotation.x+=.41*seat-.47*cry-.54*inhale_again+.185*toss+.091*sway
	head.rotation.z+=.24*clumsy+.31*return_sit+.17*joy*sin(t*4.1)
	head.rotation.y=lerp_angle(head.rotation.y,.095*sin(t*4.6),unfold*(1.0-joy))
	jaw.rotation.x+=.83*cry+.45*inhale_again+.23*clumsy+.38*toss
	eyes.scale.y*=1.0-.67*cry-.71*inhale_again-.73*toss
	if nudge>0:
		# Flatten at the tip before solving the final coupled nose target.
		var pressure:=smoothstep(7.65,7.88,t)*(1-smoothstep(8.02,8.29,t))
		nose.scale*=Vector3(1+.12*pressure,1+.08*pressure,1-.23*pressure)
		var focus:=baby.to_local(touch)-head.position
		head.rotation.y=lerp_angle(head.rotation.y,clampf(atan2(focus.x,focus.z),-.57,.57),nudge)
		head.rotation.x=lerp_angle(head.rotation.x,clampf(-atan2(focus.y,Vector2(focus.x,focus.z).length())-.1,-1.23,.55),nudge)
		var delta:Vector3=(touch-nose.to_global(Vector3(0,.011,.084))).limit_length(.38)*nudge
		head.global_position+=delta.limit_length(.064)
		baby.global_position+=delta-delta.limit_length(.064)
		eyes.scale.y*=1.0-.88*nudge
	playmate.scene(t,baby,_fruit,nest,_host.global_basis.orthonormalized(),chase,_carried_nut,proud)
	face_point=nose.to_global(Vector3(0,.011,.084))
	if t>=9 and not _final_blow:
		_spray=0
		_final_blow=true
	if _final_blow and _spray<.52: _spritz(face_point,head.global_basis.orthonormalized())
