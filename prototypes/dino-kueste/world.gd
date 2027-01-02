extends Node3D
## The headland. Local metres, travel follows -Z. The same cross sections
## define the deck mesh, the ride line and all four foot samples.

const UP := Vector3.UP
const R := Vector3.RIGHT
const F := Vector3.FORWARD
const TEAL := Color("117a7b")
const CORAL := Color("ed563a")
const IVORY := Color("fff3d4")
const NAVY := Color("273956")
const SUN := Color("ffbf30")
const WOOD := Color("8b503b")
const ROCK := Color("b76e54")
const PINE := Color("156a51")
const GREEN := Color("6ebb47")
const LAND_EDGE := [-41.0,-21.0,-12.0,-8.5,-6.8,-5.5,-4.3,-4.05,-2.5,0.0,1.8,4.05,4.3,5.5,7.0,10.0,14.0,19.5]
var _rng := RandomNumberGenerator.new()
var _v := PackedVector3Array()
var _n := PackedVector3Array()
var _c := PackedColorArray()
var _earth := StandardMaterial3D.new()
var _sky := StandardMaterial3D.new()
var _sea: MeshInstance3D
var _skiff: MeshInstance3D
var _foam: MeshInstance3D
var _gulls: MeshInstance3D
var _boat: MeshInstance3D
var _time := 0.0
const SUMMIT := Vector3(-23,17.4,-68)
var dangers: Array[Dictionary] = []
var palm_crowns := PackedVector3Array()
var coconut := Vector3.ZERO
var cradle: MeshInstance3D
var _egg: MeshInstance3D
var _lanterns := PackedVector3Array()
var _windows: Array[Vector3] = []
var _gold := StandardMaterial3D.new()
var _plumes: Array[MeshInstance3D] = []
var _sparks: Array[MeshInstance3D] = []
var _deck: Array[MeshInstance3D] = []
var _bend := 0.0
var _stress := 0.0
var _timber: MeshInstance3D
var _splinters: MeshInstance3D
var _repair: Node3D
var _crew: Array[MeshInstance3D] = []
var _fix := 0.0
var _drop := 0.0
var _impact := 0.0
# A 26 m pier bridge. All arrays are allocated once, with two load paths
# (lake/shore) per cross-section. Distances in m and forces in kN.
const BOARDS := 52
const BAYS := 13
var _boards:MultiMesh
var _pad := PackedVector2Array() # current pier settlement
var _pad_speed := PackedVector2Array()
var _reaction := PackedVector2Array()
var _bay := PackedVector2Array()
var _cable := PackedVector2Array()
var _board_load := PackedVector2Array()
var _board_flex := PackedFloat32Array()
var _board_speed := PackedFloat32Array()
var _fault := 25
var _fault_side := 0
var _failed := 0.0
var _bridge_idle := true
var _rock_rolling := false
var _debris: Array[Dictionary] = []
var _branch: Dictionary = {}
var _gravel: Dictionary = {}
var _trunk: Dictionary = {}
var rain := 0.0
var wind := 0.0

# Rain is held in the same footprint depressions that support the feet.
# Only disturbed areas participate in the slow water pass.
var _pool := MeshInstance3D.new()
var _liquid := ImmediateMesh.new()
var _water := PackedFloat32Array()
var _bed := PackedVector3Array()
var _wells: Dictionary = {}
var _cells: Dictionary = {}
var _tick := 0.0

var _mud: Array[MeshInstance3D] = []
var _ruts := PackedFloat32Array()
const COLUMNS := 27
const WIDTH := COLUMNS+1
const ROWS := 90
const STEP_X := 5.85/COLUMNS
const STEP_S := 18.0/ROWS

static func center(s: float) -> float:
	return 3.8*sin(s*.045)+.48*sin(s*.087)

static func material_at(s:float,x:float) -> String:
	var side := x-center(s)
	if s>=122.0 and s<=148.0: return "bridge"
	if s>=85.0 and s<103.0 and side<1.8: return "clay"
	if s>=58.0 and s<74.0 and side>6.6: return "water"
	if s>=37.0 and s<51.0: return "gravel"
	if s>=69.0 and s<84.0 and side<=6.6: return "rock"
	if s>=157.0 and s<174.0 and side< -1.8: return "ice"
	return "sand"

static func _height(s: float) -> float:
	var ridge := .16 if s==44 or s==92 or s==123 or s==146 or s==177 else 0.0
	if s >= 122.0 and s <= 148.0:
		return 2.8+ridge+.32*sin((s-122.0)*PI/26.0)
	var hill := 2.0+.54*sin(s*.064)+.21*sin(s*.21)
	hill += 1.65*smoothstep(29.0,54.0,s)*(1.0-smoothstep(67.0,87.0,s))
	hill += 1.8*smoothstep(157.0,192.0,s)
	return ridge+lerpf(hill,2.8,smoothstep(111.0,122.0,s)*(1.0-smoothstep(148.0,161.0,s)))

static func ground(s: float, _x: float) -> float:
	var a := floorf(s)
	return lerpf(_height(a),_height(a+1.0),s-a)

static func _waterline(s: float) -> float:
	return smoothstep(48.0,58.0,s)*(1.0-smoothstep(74.0,82.0,s))

static func _vista(s: float) -> float:
	return smoothstep(4,11,s)*(1.0-smoothstep(58,78,s))

static func _side_height(s: float, side: float) -> float:
	var h := ground(s,0)
	if side > 1.8:
		# A shallow ford runs beside the fallen log. The low bank starts
		# under the sand so that players can actually enter the water.
		var low := lerpf(h,-.29,smoothstep(1.8,7.2,side))
		h -= smoothstep(5.5,11.0+1.6*sin(s*.16),side)*(h-.22)
		h += .11*sin(s*.54+side)*smoothstep(4.3,7.0,side)
		h = lerpf(h,low,_waterline(s))
		h -= smoothstep(11.0,19.5,side)*1.3
	elif side < -4.3:
		h += smoothstep(5.5,22.0,-side)*(5.0+3.0*cos(s*.099))*(1.0-.71*_vista(s))
		h -= smoothstep(20.0,41.0,-side)*22.0
		var inlet := 1.0-smoothstep(2.0,11.0,s)
		h = lerpf(h,-.68,inlet*smoothstep(5.3,11.8,-side))
		h += .18*sin(s*.54+side)*smoothstep(4.3,7.0,-side)
	return h

static func surface(s: float, x: float) -> float:
	# Barycentric interpolation over the same diagonal used by _quad.
	# x is an absolute coordinate (not the offset from the centre line).
	var offset := x-center(s)
	if (offset >= -4.04 and (offset <= 1.75 or (offset <= 3.82 and (s<=48 or s>=82)))) or (s>=122 and s<=148):
		return ground(s,x)
	var t := floorf(s)
	var u := s-t
	var i := 9 if offset>0 else 0
	var left := _rim(int(t),i)
	var far_left := _rim(int(t+1),i)
	while i+1<LAND_EDGE.size():
		i += 1
		var right := _rim(int(t),i)
		var far_right := _rim(int(t+1),i)
		if x<=lerpf(right.x,far_right.x,u) or i+1==LAND_EDGE.size():
			var diag := left.lerp(far_right,u)
			if x<=diag.x:
				return diag.y+(x-diag.x)*(far_right.y-far_left.y)/(far_right.x-far_left.x)
			return diag.y+(x-diag.x)*(right.y-left.y)/(right.x-left.x)
		left = right
		far_left = far_right
	return ground(s,x)

static func _path(s: float, side: float = 0.0) -> Vector3:
	return Vector3(center(s)+side,ground(s,side),-s)

static func _site(s: float, side: float) -> Vector3:
	return Vector3(center(s)+side,_side_height(s,side),-s)

func _r(lo: float = 0.0, hi: float = 1.0) -> float:
	return _rng.randf_range(lo,hi)

func _dir(a: float) -> Vector3:
	return Vector3(cos(a),0,sin(a))

# Godot's front face is clockwise. Leaves and cloth are double sided.
func _tri(a: Vector3,b: Vector3,c: Vector3,tone: Color) -> void:
	var normal := (c-a).cross(b-a).normalized()
	_v.append(a); _v.append(b); _v.append(c)
	_c.append(tone); _c.append(tone); _c.append(tone)
	_n.append(normal); _n.append(normal); _n.append(normal)

func _quad(a: Vector3,b: Vector3,c: Vector3,d: Vector3,tone: Color) -> void:
	_tri(a,b,c,tone)
	_tri(a,c,d,tone)

func _batch(title: String, matte: bool = false) -> MeshInstance3D:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = _v
	arrays[Mesh.ARRAY_COLOR] = _c
	arrays[Mesh.ARRAY_NORMAL] = _n
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	mesh.surface_set_material(0,_sky if matte else _earth)
	var item := MeshInstance3D.new()
	item.mesh = mesh
	item.name = title
	item.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if title.begins_with("Canopy") or title == "Landmarks":
		item.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
	add_child(item)
	_v = PackedVector3Array()
	_n = PackedVector3Array()
	_c = PackedColorArray()
	return item

func _ring(o: Vector3, radius: float, k: int, angle: float) -> PackedVector3Array:
	var pts := PackedVector3Array()
	for i in k:
		pts.append(o+_dir(angle+TAU*i/k)*radius)
	return pts

func _join(bottom: PackedVector3Array, top: PackedVector3Array, col: Color, grain: float = .04) -> void:
	for i in bottom.size():
		var j := (i+1)%bottom.size()
		_quad(bottom[i],bottom[j],top[j],top[i],col.darkened(_r(-grain,grain)))

func _pillar(base: Vector3, top: Vector3, a: float, b: float, col: Color, sides: int = 6, cap: bool = false) -> void:
	var upper := _ring(top,b,sides,PI*.25)
	_join(_ring(base,a,sides,PI*.25),upper,col)
	if cap:
		for i in sides:
			_tri(top,upper[i],upper[(i+1)%sides],col.lightened(.11))

# Low-poly faceted boulders and foliage. Bottom edge lies slightly below base.
func _stone(o: Vector3, width: float, height: float, col: Color, k: int = 6) -> void:
	var angle := _r(0,TAU)
	var skew := _dir(angle)*.14*width
	var bottom := _ring(o-UP*.13*height,.85*width,k,angle)
	var belt := _ring(o+UP*.44*height,width,k,angle+.19)
	var top := _ring(o+skew+UP*.91*height,.50*width,k,angle+.3)
	for i in k:
		belt[i].y += _r(-.14,.11)*height
		top[i].y += _r(-.1,.07)*height
	_join(bottom,belt,col.darkened(.17),.12)
	_join(belt,top,col,.075)
	for i in k:
		_tri(o+UP*height+skew,top[i],top[(i+1)%k],col.lightened(.08))

func _dart(o: Vector3, w: float, h: float, col: Color) -> void:
	_quad(o-R*w,o-F*h,o+R*w,o+F*h,col)

func _land_tone(strip: int,s: float) -> Color:
	if strip>=6 and strip<=10:
		if s>=37 and s<51: return Color("c49c71")
		if s>=69 and s<84: return Color("908781").lerp(Color("b2a08c"),.5+.47*sin(s*.63+strip))
		if s>=157 and s<174 and strip<=7: return Color("92dae7")
	var forest := smoothstep(22,39,s)*(1.0-smoothstep(77,100,s))
	if strip <= 1:
		return Color("627761")
	if strip >= 14 or (strip>=11 and _waterline(s)>.35):
		return Color("f5cb81")
	if strip in [2,3,4,12,13]:
		if strip >= 12 and forest < .25:
			return Color("dbbe6f").lerp(Color("8eb746"),.54+.35*sin(s*.26))
		return Color("a6c64e").lerp(Color("41945c"),forest)
	if strip in [5,11]:
		return Color("d7ac62").lerp(Color("8ab447"),forest)
	var mud := smoothstep(83.0,85.0,s)*(1.0-smoothstep(103.0,105.0,s))
	if strip>=10:
		mud = .0
	var path := Color("edbc7d").lerp(Color("cb9657"),forest)
	if strip in [6,10]:
		path = path.darkened(.09)
	return path.lerp(Color("8b5244"),mud)

static func _rim(s: int, station: int) -> Vector3:
	var d: float = LAND_EDGE[station]
	if station==8 and s>=157 and s<=174:
		d=-1.8
	elif station == 10:
		var wet := smoothstep(44,48,s)*(1.0-smoothstep(103,106,s))
		d = lerpf(2.55+.33*sin(s*.27),1.8,wet)
	elif station == 6 or station == 11:
		if station!=6 or s<85 or s>103:
			d += .17*sin(s*.64+station)+.048*sin(s*2.43)
	elif station == 5 or station == 12:
		d += signf(d)*(.15+.18*sin(s*.74+station))
	elif station == 4 or station == 13:
		d += .35*cos(s*.81+station)+.23*sin(s*1.94)
	return _site(s,d)

func _hillside(s: int) -> void:
	for j in LAND_EDGE.size()-1:
		if s>=85 and s<103 and j>=7 and j<10: continue
		var tone := _land_tone(j,s+.5).darkened(_r(-.027,.028))
		if s<4 and j<=3:
			tone = Color("efc379")
		_quad(_rim(s,j),_rim(s,j+1),_rim(s+1,j+1),_rim(s+1,j),tone)
	# Small stones, tireless footfalls and elongated glints in shallow puddles.
	for j in 3:
		var d := _r(-3.85,3.85)
		var t := s+_r(.18,.82)
		var in_mud := s>=85 and s<103 and d<1.80
		if not in_mud:
			var p := _site(t,d)+UP*.022
			var w := _r(.04,.21)
			_dart(p,w,w*.43,Color("f9d999").darkened(_r(-.07,.15)))
	if s == 121 or s == 148:
		var t := 122.0 if s==121 else 148.0
		for i in LAND_EDGE.size()-1:
			var a := _rim(int(t),i)
			var b := _rim(int(t),i+1)
			_quad(a,b,b-UP*14,a-UP*14,ROCK.darkened(.08))
		for sign_value:int in [-1,1]:
			for i in 4:
				_stone(_site(t,sign_value*(5.6+i*1.93))-UP*4.4,1.7,4.5,ROCK.darkened(_r(0,.35)),6)

func _board_surface() -> void:
	# A complete board (timber, end grain and bolt heads) is repeated by
	# one MultiMesh. Independent matrices preserve the mobile draw budget.
	const W := 4.52
	var a:=Vector3(-W,.009,.238)
	var b:=Vector3(W,.009,.238)
	var c:=Vector3(W,.009,-.238)
	var d:=Vector3(-W,.009,-.238)
	var down:=UP*.172
	_quad(a,b,c,d,Color("d9995d"))
	_quad(a-down,a,b,b-down,Color("6b4334"))
	_quad(d-down,d,c,c-down,Color("804937"))
	_quad(a,d,d-down,a-down,Color("ae6346"))
	_quad(c,b,b-down,c-down,Color("ae6346"))
	_quad(a-down,b-down,c-down,d-down,Color("75452e"))
	for hand:int in [-1,1]:
		var pin := R*hand*3.955
		_dart(pin+UP*.025,.058,.061,NAVY)
		_dart(pin+UP*.027,.025,.030,Color("fddca2"))
		_dart(pin*.59+UP*.014+F*hand*.082,1.05,.011,Color("b7774a"))
	_dart(-F*.016+UP*.014,.9,.025,Color("ab673f"))
	var part:=_batch("Board template")
	_boards=MultiMesh.new()
	_boards.transform_format=MultiMesh.TRANSFORM_3D
	_boards.use_colors=true
	_boards.mesh=part.mesh
	part.free()
	_boards.instance_count=BOARDS
	for n in BOARDS:
		var tint:=.86+.13*sin(n*77.1)
		if n==25 or n==26: tint=.53
		_boards.set_instance_color(n,Color(tint,tint,tint))
	var deck:=MultiMeshInstance3D.new()
	deck.name="Individual timbers"
	deck.multimesh=_boards
	deck.custom_aabb=AABB(Vector3(-11,1,-149),Vector3(22,4,28))
	deck.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(deck)

func _bridge(s:int) -> void:
	var a:=_path(s)
	var b:=_path(s+1)
	if s%2==0:
		_bar(a-R*4.48-UP*.33,a+R*4.48-UP*.33,.164,WOOD.darkened(.24))
	for k:int in [-1,1]:
		var here:=a+R*(k*4.32)
		var there:=b+R*(k*4.32)
		_bar(here-UP*.21,there-UP*.21,.156,WOOD)
		if s%2==0:
			_pillar(here-UP*.68,here+UP*1.08,.24,.22,WOOD,5,true)
			_pillar(here+UP*.78,here+UP*.94,.24,.24,IVORY,5)
			for y:float in [.58,.67,.99]:
				_pillar(here+UP*y,here+UP*(y+.057),.254,.25,Color("dc9d43"),7)
		var sag:=.19*(s%2)
		for height: float in [.99,.54]:
			var p:=here+UP*(height-sag)
			var q:=there+UP*(height-.19+sag)
			_quad(p,q,q-UP*.083,p-UP*.083,Color("f1ba76"))
			_quad(p-R*.043,p+R*.043,q+R*.043,q-R*.043,Color("e1ad62"))
		if s==134 or s==135:
			var mark:=a+R*k*2.7+UP*.03
			_quad(mark,mark+R*k*.32,mark+F*.87+R*k*.79,mark+F*.87+R*k*.47,SUN)

func _palm(o: Vector3,h: float,side: float) -> void:
	var bend := Vector3(side*_r(.05,.20),0,_r(-.10,.10))*h
	var p := o-UP*.2
	for i in 6:
		var u := (i+1)/6.0
		var q := o+UP*u*h+bend*(1.8*u-.8*u*u)
		var w := h*(.047-u*.022)
		_pillar(p,q,w,w-.04,Color("a45635").lightened(.025*i),5)
		p = q
	var phase := _r(0,TAU)
	palm_crowns.append(p)
	for i in 9:
		var d := _dir(phase+TAU*i/9.0)
		var wing := d.cross(UP)*h*.081
		var m := p+d*_r(.17,.28)*h+UP*h*(.13 if i%2 else .026)
		var edge := m-UP*h*.06
		var tip := p+d*_r(.37,.54)*h+UP*h*_r(-.30,-.04)
		var tint := Color("53ac47").lerp(Color("94cc46"),_r()).darkened(.13 if i%2==0 else .0)
		_tri(p,m,edge+wing,tint)
		_tri(p,m,edge-wing,tint.darkened(.16))
		_tri(m,tip,edge+wing,tint.darkened(.08))
		_tri(m,tip,edge-wing,tint.darkened(.25))
	for i in 3:
		_stone(p+_dir(i*TAU/3)*h*.05-UP*.064*h,.031*h,.063*h,Color("7d3928"),4)

func _tree(o: Vector3,h: float) -> void:
	_pillar(o-UP*.38,o+UP*.78*h,h*.061,h*.023,Color("663f35"),6)
	var tint := PINE.lerp(Color("85b935"),_r(.17,.75))
	for i in 3:
		var tip := o+UP*h*(.64+.12*i)+_dir(i*2.9)*(.17-.06*i)*h
		_pillar(o+UP*.32*h,tip,.029*h,.015*h,WOOD,4)
		_stone(tip-UP*h*.1,h*_r(.20,.29),h*.34,tint.lightened(.032*i),6)

func _fern(base: Vector3, h: float, bloom: bool) -> void:
	var o := base-UP*.071
	for i in 7:
		var d := _dir(_r(0,TAU))
		var p := o+d*h*.44+UP*h*_r(.33,.56)
		var q := p+d*h*_r(.24,.50)+UP*_r(-.24,.39)*h
		var w := d.cross(UP)*h*.14
		var tint := PINE.lerp(GREEN,_r(.18,1))
		_tri(o,p-w,p+w,tint.darkened(.14))
		_tri(p-w,p+w,q,tint)
	if bloom:
		var color := CORAL.lerp(SUN,_r())
		for j in 3:
			var p := o+Vector3(_r(-.33,.33),_r(.56,.88),_r(-.2,.2))*h
			_tri(o-R*.046,o+R*.046,p,PINE)
			_tri(p,p+Vector3(-.14,.28,0)*h,p+Vector3(.09,.23,.09)*h,color)
			_tri(p,p+Vector3(-.055,.36,.15)*h,p+Vector3(.12,.21,-.08)*h,color.lightened(.28))

func _vegetation(s: int) -> void:
	if s>=178 and s<=214:
		if s%3==0:
			_fern(_site(s,-6.1),1.2,true)
			_fern(_site(s,6.1),.7,true)
		return
	# The lava stream must be visible between the palms on the approach.
	var clearing := _vista(s)
	if s%3==0 and s>=9:
		var h := _r(3.0,8.0)*(1.0-.77*clearing)
		_stone(_site(s,-_r(12,19))-UP*2.0,_r(3,5.4),h+2.0,ROCK.darkened(_r(-.04,.23)))
		_tree(_site(s,-_r(9,15)),_r(4.7,8.8)*(1.0-.75*clearing))
	for k: int in [-1,1]:
		var side := float(k)
		var canopy := 1.0-.70*clearing if k<0 else 1.0
		if s%2==0:
			_fern(_site(s,side*_r(5.16,6.42)),_r(.6,1.18),s%4==0)
			if _r()<.65:
				var w := _r(.18,.8)
				_stone(_site(s+.45,side*_r(5.6,6.5))-UP*.12,w,w*_r(.17,.43),ROCK.darkened(_r(.11,.42)),5)
		var dense := (s>=31 and s<78) or (s>=90 and s<107)
		if k>0 and s>=48 and s<=81: continue
		if k<0 and s<7:
			if s==-29 or s==4:
				_palm(_site(s,-6.9),6.4,1.0)
			continue
		if k==1 and (s<15 or s>=189):
			continue
		if dense and s%4==0:
			_tree(_site(s,side*_r(10.0,11.8) if k>0 else -_r(7.7,8.4)),_r(6.6,9.3)*canopy)
		elif (s+2*k)%12==0 and s<198:
			_palm(_site(s,side*_r(9.8,10.6) if k>0 else -_r(6.6,8.5)),_r(6.15,8.55)*canopy,-side)
		if s%6==0 and (k<0 or dense):
			_stone(_site(s,side*(_r(10.2,10.8) if k>0 else _r(7.4,8.0)))-UP*.37,1.23,_r(1.46,2.36),PINE.lightened(_r(.02,.2)),6)
		if s%18==0 and s<200:
			_waymark(_site(s+.9,(9.86 if k>0 else -7.58)),side)

# The wind-bent palm leans over the road. Its lowest fruit stalk is
# shared by the mesh and the actual coconut before it falls.
func _coconut_palm() -> void:
	var base:=_site(31.5,6.22)-UP*.24
	coconut=_path(31.0)+UP*5.8
	var crown:=coconut+UP*.60+R*.12
	palm_crowns.append(crown)
	var p:=base
	for i in 12:
		var t:float=(i+1)/12.0
		var q:=base.lerp(crown,t)
		q.x+=1.55*sin(t*PI)
		q.y+=.49*sin(t*PI)
		var r:=.37-.185*t
		_bar(p,q,r,Color("9b5335").lightened(.011*i))
		_bar(q.lerp(p,.12),q,r+.025,Color("e8a465"))
		p=q
	for j in 11:
		var dir:=_dir(j*TAU/11.0)
		var right:=dir.cross(UP)
		var mid:=crown+dir*(1.12+.27*cos(j*4.77))+UP*(.56+.31*sin(j*2.88))
		var tip:=crown+dir*(2.63+.62*cos(j*2.85))-UP*(.61+.28*sin(j*2.38))
		var tint:=Color("278249").lerp(Color("aad136"),_r(.07,.84))
		for k in 6:
			var u:float=k/6.0
			var w:float=(k+1)/6.0
			var a:=crown.lerp(mid,u).lerp(mid.lerp(tip,u),u)
			var b:=crown.lerp(mid,w).lerp(mid.lerp(tip,w),w)
			var size:=.145+.46*sin(PI*(u+w)*.5)
			for sign_value:int in [-1,1]:
				var end:=a.lerp(b,.55)+dir*.28+right*(size*sign_value)-UP*.19
				_tri(a,b,end,tint.darkened(.06 if sign_value==-1 else .0))
				_tri(a,end,end-dir*.19,tint.lightened(.065))
	for i in 4:
		_stone(crown+_dir(i*1.35)*.34-UP*.42,.16,.34,Color("83412b"),6)
	_bar(crown,coconut+UP*.13,.066,Color("7e532d"))
	_batch("Canopy Coconut")

func _ground_point(s:float,side:float,raise:=.018) -> Vector3:
	var x:=center(s)+side
	return Vector3(x,surface(s,x)+raise,-s)

# Loose stones are indexed by metre. Include the width of the toe in
# the query so a prospective step can clear a stone even at its edge.
func foot_obstacle(s:float,x:float) -> float:
	if s<36.5 or s>51.5: return 0
	var peak:=0.0
	var bucket:int=floori(s)
	for i in range(bucket-1,bucket+2):
		if not _gravel.has(i): continue
		for stone:Vector4 in _gravel[i]:
			var r:=stone.z+.145
			var distance2:=(x-stone.x)*(x-stone.x)+(s-stone.y)*(s-stone.y)
			if distance2<r*r:
				peak=maxf(peak,stone.w*(1.0-distance2/(r*r)))
	return peak

func _details() -> void:
	# The main path is deliberately free of tall obstacles. Fine ridges
	# on dry sand, angular gravel, tree roots and frost are visual relief.
	for j in 235:
		var s:=_r(37,51)
		var d:=_r(-4.2,4.2)
		var width:=_r(.033,.128)
		var tone:=Color("644840").lerp(Color("cec39d"),_r(.13,.96))
		if j%12==1: width+=.137
		var p:=_ground_point(s,d,.009)
		var height:=width*(.69 if width>.13 else .52)
		var key:=floori(s)
		if not _gravel.has(key): _gravel[key]=[]
		_gravel[key].append(Vector4(p.x,s,width,height+.009))
		_stone(p,width,height,tone,4)
	for j in 14:
		var s:=_r(70,83)
		var d:=_r(-4.6,1.3)
		var p:=_ground_point(s,d)
		for k in 5:
			s+=_r(-.31,.31)
			d+=_r(.14,.72)
			var q:=_ground_point(s,d)
			_quad(p,p+F*.037,q+F*.019,q,Color("625756"))
			p=q
	for s in [35,39,47,51,80,83,114,164]:
		var hand:= -1 if s<=50 else 1
		var root:=_ground_point(s,hand*5.58)
		for j in 3:
			var p:=root
			for i in 5:
				var station:float=s+(j-1)*.84*(i+1)*.31+_r(-.08,.08)
				var side:=hand*(5.48-(i+1)*.489)
				var q:=_ground_point(station,side,.016)
				_bar(p,q,.117-i*.021,Color("84503c"))
				p=q
	for i in 54:
		var s:=_r(157.4,173.7)
		var side:=_r(-5.3,-1.92)
		var p:=_ground_point(s,side,.025)
		for j in 3:
			side-=_r(.13,.34)
			s+=_r(-.32,.19)
			var end:=_ground_point(s,side,.025)
			_tri(p,p+F*.04,end,Color("e0feff"))
			p=end
	_batch("Coast gravel and roots")

func _waymark(o: Vector3,side: float) -> void:
	var p := o+UP*2.35
	_pillar(o-UP*.24,p,.079,.063,WOOD,5)
	_pillar(p-UP*.92,p-UP*.76,.089,.089,SUN,5)
	_stone(p,.12,.19,SUN,5)
	var tint := TEAL if side>0.0 else CORAL
	var tip := p+R*1.17*side-UP*.38
	_tri(p,p-UP*.69,tip,tint)
	_tri(p+R*.15*side-UP*.11-F*.024,p+R*.15*side-UP*.57-F*.024,tip.lerp(p,.12)-F*.024,IVORY)

func _gate(s: float) -> void:
	var left := _path(s,-7.1)
	var right := _path(s,9.9)
	var finish := s==200.0
	for p: Vector3 in [left,right]:
		_pillar(p-UP*4.6,p+UP*5.93,.25,.19,WOOD,6)
		for y in [1.12,1.52,4.18,5.35]:
			_pillar(p+UP*y,p+UP*(y+.17),.25,.25,IVORY,6)
		_stone(p+UP*5.91,.24,.31,SUN,6)
		var d := R if p==right else -R
		_quad(p+UP*5.83,p+d*1.85+UP*5.59,p+d*1.72+UP*4.68,p+UP*4.82,TEAL)
		for side: int in [-1,1]:
			var m := p+UP*5.07+d*.4+F*.045*side
			_quad(m,m+d*.92,m+d*.92+UP*.11,m+UP*.11,SUN)
			_tri(m,m+UP*.48,m+d*.46,SUN)
			_tri(m+d*.21,m+d*.46+UP*.55,m+d*.71,SUN)
			_tri(m+d*.46,m+d*.92,m+d*.92+UP*.48,SUN)
	for j in 14:
		var a := left.lerp(right,j/14.0)+UP*(5.64-.68*sin(j*PI/14))
		var b := left.lerp(right,(j+1)/14.0)+UP*(5.64-.68*sin((j+1)*PI/14))
		_quad(a,b,b-UP*.045,a-UP*.045,WOOD)
		if finish:
			for i in 2:
				var p := UP*(.36*i)
				_quad(a-p,b-p,b-p-UP*.36,a-p-UP*.36,IVORY if (i+j)%2==0 else NAVY)
		else:
			var tone: Color = [CORAL,IVORY,TEAL,SUN][j%4]
			_tri(a,b,a.lerp(b,.5)-UP*.66+F*.18,tone)

func _springs() -> void:
	# Two chevrons precede each ripple in the track.
	for s in [44,92,123,146,177]:
		for i in 2:
			var t: float = s-4.9+i
			for side: int in [-1,1]:
				var p := _path(t+.56)+UP*.039
				var q := _path(t,1.25*side)+UP*.039
				_quad(p,q,q+F*.27,p+F*.27,IVORY)
		if s!=123 and s!=146: _ridge(s)

func _ridge(s:int) -> void:
	# A raised wooden strip across the path, embedded in the ridge.
	for i in 12:
		var a := -4.04+i*.67
		var b := a+.67
		var p := _path(s,a)+UP*.022
		var q := _path(s,b)+UP*.022
		var tone := WOOD.lightened(_r(.08,.27))
		var stroke := F*.18
		_quad(p-stroke,q-stroke,q,p,tone.darkened(.21))
		_quad(p,q,q+stroke,p+stroke,tone)
	for d in [-1,1]:
		var shore := s!=123 and s!=146
		var p := _path(s,(-6.96 if d<0 else 9.73) if shore else d*4.46)
		_pillar(p-UP*(4.3 if shore else .38),p+UP*1.95,.088,.071,NAVY,5)
		var m := p+UP*1.69
		_quad(m-UP*.51,m+R*.51,m+UP*.51,m-R*.51,SUN)
		m -= F*.021
		_tri(m-R*.27-UP*.10,m+R*.27-UP*.10,m+UP*.21,NAVY)

func _lighthouse() -> void:
	var base := _path(214,-2.0)-UP*.42
	var levels := [0,1.3,4.2,7.3,10.2,13.3,15.2]
	for i in levels.size()-1:
		var a: float = levels[i]
		var b: float = levels[i+1]
		var tint := NAVY if i==0 else IVORY if i%2 else CORAL
		_pillar(base+UP*a,base+UP*b,3.8-a*.13,3.8-b*.13,tint,16)
		if i>1:
			var offset := 3.8-a*.13
			_quad(base+UP*(a+.5)-F*offset-R*.37,base+UP*(a+.5)-F*offset+R*.37,
				base+UP*(a+1.54)-F*(offset-.14)+R*.37,base+UP*(a+1.54)-F*(offset-.14)-R*.37,NAVY)
	var cap := base+UP*15.2
	_pillar(cap,cap+UP*.55,2.4,2.61,NAVY,16,true)
	_pillar(cap+UP*.55,cap+UP*3.06,1.65,1.65,Color("ffcd39"),12)
	for i in 8:
		var p := cap+_dir(i*TAU/8)*1.66
		_pillar(p+UP*.55,p+UP*3.10,.092,.092,NAVY,4)
	_pillar(cap+UP*3.06,cap+UP*3.31,2.2,2.26,NAVY,12)
	_pillar(cap+UP*3.31,cap+UP*5.33,2.26,.11,CORAL,12,true)
	_stone(cap+UP*5.31,.27,.54,SUN,6)
	_quad(base-F*3.85-R*.73,base-F*3.85+R*.73,base-F*3.64+UP*3.63+R*.73,base-F*3.64+UP*3.63-R*.73,TEAL)

func _ocean() -> void:
	for s in range(-130,322,6):
		var mid := center(s)
		var channels := [-172.0,-35.0,-23.0,-15.0,12.0,18.0,22.0,29.0,44.0,73.0,192.0]
		for k in channels.size()-1:
			var tint: Color = [Color("2287b8"),Color("0dabc6"),Color("16b9c9"),Color("35c7c7"),Color("6fe0cc"),Color("38caca"),
				Color("16b9c9"),Color("0dabc6"),Color("129ac6"),Color("2e8fc6")][k]
			var a := Vector3(mid+channels[k],0,-s)
			var b := Vector3(mid+channels[k+1],0,-s)
			var delta_water := Vector3(center(s+6)-mid,0,-6)
			_quad(a,b,b+delta_water,a+delta_water,tint.darkened(_r(-.019,.02)))
	_sea = _batch("Lagoon",true)
	for i in 760:
		var x := _r(13.6,58.0)
		var s := _r(-30.0,240.0)
		if i%6==0:
			x = _r(-28.0,19.5)
			s = _r(122.0,148.0)
		var o := Vector3(center(s)+x,.047,-s)
		_dart(o,_r(.45,2.1),_r(.04,.19),Color("defff0").darkened(_r(.01,.27)))
	for i in 115:
		var p := Vector3(-12.0-fposmod(i*2.83,29),.052,fposmod(i*7.61,35.0)-1.0)
		_dart(p,.89+.56*cos(i*1.27),.096,Color("d6fff1").darkened(.1+.09*sin(i)))
	_foam = _batch("Sun glitter",true)
	for i in 9:
		var p := Vector3(_r(44.0,74.0),-.27,(-i)*35.0+25.0)
		var size := _r(7,14)
		_stone(p,size*1.24,2.3,Color("8eaed7"),8)
		for j in 3:
			var b := p+Vector3(_r(-.4,.4),0,_r(-.36,.42))*size
			_stone(b,size*_r(.31,.74),size*_r(.44,1.31),Color("727fb8").lightened(_r(0.0,.22)),6)
	for s in [0,250]:
		for j in 7:
			_stone(Vector3(_r(-56,24),-2,84-s*1.35),_r(14,32),_r(8,16),Color("8b9ac7"),7)
	for i in 25:
		var a := _r(0,TAU)
		var p := _dir(a)*_r(62,95)
		p.y = _r(14,26)
		p.z -= _r(-31,220)
		for j in 4:
			_stone(p+R*4.4*j,_r(4.5,8),_r(2.0,7.0),Color("fff9e7"),6)
	for j in 3:
		_stone(Vector3(-48-j*9.0,-1.0,12.0+j*7.0),9.0,6.0+j*1.5,Color("79aac9"),7)
	var before := _rng.state
	for i in 4:
		_stone(Vector3(-65.0+i*4.6,12.7,51.0),5.5,4.0+sin(i)*3.1,Color("fff9e7"),6)
	_rng.state = before
	_batch("Outer islands and trade winds",true)
	# A little red-sailed fishing boat and three gulls patrol the bay.
	var p := Vector3.ZERO
	_pillar(p-UP*.29,p+UP*.73,1.09,1.61,WOOD,8,true)
	_pillar(p,p+UP*6.86,.11,.08,NAVY,6)
	var d := Vector3(.38,0,1).normalized()
	_tri(p+UP*6.55,p+UP*1.42,p-d*3.23+UP*1.28,CORAL)
	_tri(p+UP*5.8,p+UP*1.26,p+d*2.12+UP*1.11,IVORY)
	_boat = _batch("Sloop")
	_boat.position = Vector3(22.0,0,-17.0)
	var skiff := _boat.duplicate() as MeshInstance3D
	skiff.name = "Skiff"
	skiff.position = Vector3(-24,0,1.8)
	skiff.scale = Vector3.ONE*.77
	add_child(skiff)
	_skiff=skiff
	for i in 4:
		var o := Vector3(i*2.34,_r(-.65,.94),sin(i*1.8)*3.2)
		for side: int in [-1,1]:
			var bend := o+R*side*.62+UP*.37
			_tri(o,bend,o+F*.29+R*side*.41+UP*.2,IVORY)
			_tri(bend,o+R*side*1.2+UP*.21,o+F*.27+R*side*.47+UP*.2,NAVY)
	_gulls = _batch("Gulls",true)
	_gulls.position = Vector3(6,9,-25)

func _process(delta: float) -> void:
	_time += delta
	_eruption()
	_flex(delta)
	_shake(delta)
	_pool_rain(delta)
	if _egg.visible: _egg.rotation.y = .36*sin(_time*1.1)
	_sea.position.y=tide
	_foam.position = Vector3(.34*sin(_time*.48),tide+.013*sin(_time*.74),.27*sin(_time*1.12))
	_skiff.position.y=tide+.039*sin(_time*1.37)
	_boat.rotation.z = .047*sin(_time*1.64)
	_boat.position.y = tide+.056*sin(_time*1.84)
	_gulls.position = Vector3(7+7.5*sin(_time*.29),9.2+sin(_time*.9),-25-_time*3.68)
	if _time>74:
		_time = 0

func _ready() -> void:
	_rng.seed = 30714
	for material in [_earth,_sky,_gold]:
		material.vertex_color_use_as_albedo = true
		material.vertex_color_is_srgb = true
		material.roughness = 1.0
		material.cull_mode = BaseMaterial3D.CULL_DISABLED
	_sky.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_gold.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_gold.emission_enabled = true
	_gold.emission = Color("7e380f")
	_gold.emission_energy_multiplier = .5
	_ocean()
	# Short sections keep the dense forest behind the camera out of the draw list.
	for start in range(-32,224,32):
		for s in range(start,start+32):
			if s<122 or s>=148:
				_hillside(s)
		_batch("Coast %d" % start)
		for s in range(start,start+32):
			if s<122 or s>=148:
				_vegetation(s)
		_batch("Canopy %d" % start)
	_gate(-9)
	_gate(12)
	_gate(200)
	_springs()
	_lighthouse()
	_batch("Landmarks")

	_mire()
	_span()
	_volcano()
	_sea_arch()
	_village()
	_nest(_path(12.0,.2))
	_batch("Rescue cradle")
	_egg_mesh()
	_hazard("log",60.0,0.0,1.30,.52)
	_hazard("tree",39.0,-4.95,.225,4.0)
	_hazard("rock",76.0,-3.4,1.1,1.42)
	_hazard("fence",108.0,3.8,1.25,1.05)
	_hazard("tree",159.0,6.7,.56,6.6)
	_hazard("bush",53.0,-2.36,.63,.94)
	_hazard("branch",159.0,1.86,.34,2.28)
	_coconut_palm()
	_details()
	_courses()


# Three six-metre patches share a depth array. A hoof updates only the one
# or two patches it touched. The same array displaces the feet and shadows.
func _mud_row(s:float,x:float) -> Vector2:
	var line := lerpf(center(floorf(s)),center(floorf(s)+1.0),s-floorf(s))
	return Vector2((x-line+4.05)/STEP_X,(s-85.0)/STEP_S)

func _depth(col:int,row:int) -> float:
	return _ruts[row*(COLUMNS+1)+col]

func floor_at(s:float,x:float) -> float:
	var y := surface(s,x)
	if s>=122 and s<=148:
		return y+_load_at(s,x-center(s))
	if s<85.0 or s>=103.0 or _ruts.is_empty(): return y
	var a := _mud_row(s,x)
	if a.x<0 or a.x>=COLUMNS or a.y<0 or a.y>=ROWS: return y
	var col := floori(a.x)
	var row := floori(a.y)
	return y-_sample(_ruts,row*WIDTH+col,a.x-col,a.y-row)

# Barycentric lookup follows the two triangles in _mesh_mud.
func _sample(field:PackedFloat32Array,p:int,u:float,v:float) -> float:
	var edge:=field[p+1] if u>v else field[p+WIDTH]
	return field[p]*(1.0-maxf(u,v))+field[p+WIDTH+1]*minf(u,v)+edge*absf(u-v)

func puddle_depth(s:float,x:float) -> float:
	if s<85.0 or s>=103.0 or _water.is_empty(): return 0.0
	var a:=_mud_row(s,x)
	if a.x<0 or a.x>=COLUMNS or a.y<0 or a.y>=ROWS: return 0.0
	var c:=floori(a.x)
	var r:=floori(a.y)
	return _sample(_water,r*WIDTH+c,a.x-c,a.y-r)

func dig(s:float,x:float,strength:float) -> void:
	if s<85 or s>103 or strength<=0 or _mud.is_empty(): return
	var a := _mud_row(s,x)
	if a.x<0 or a.x>COLUMNS: return
	var r := roundi(a.y)
	var c := roundi(a.x)
	var force:=minf(1.0,strength)
	var radius:=1.12+force*.84
	# A wider heel, compressed toe and raised collar of displaced clay.
	for row in range(maxi(1,r-3),mini(ROWS,r+4)):
		for col in range(maxi(1,c-3),mini(COLUMNS,c+4)):
			var dx:=(col-a.x)/radius
			var dy:=(row-a.y)/radius
			var d:=sqrt(dx*dx*(1.04-.17*dy)+dy*dy*.84)
			if d>1.63: continue
			var idx:=row*WIDTH+col
			var pad:=maxf(0,1.0-d*d)*(.055+.083*force)
			var rim:=maxf(0,1.0-absf(d-1.22)/.41)*(.003+.014*force)
			_ruts[idx]=clampf(_ruts[idx]+pad-rim,-.027,.17)
			_water[idx]=minf(_water[idx]*(1.0-6.0*pad),maxf(0,_ruts[idx]-.017))
			if _ruts[idx]>.017:
				_wells[idx]=true
				for key:int in [idx,idx-1,idx-WIDTH,idx-WIDTH-1]:
					_cells[key]=true
	for patch in 3:
		if r+3>=30*patch and r-3<=30+30*patch: _mesh_mud(patch)

func _pool_rain(dt:float) -> void:
	if _wells.is_empty() or (rain<=0 and not _pool.visible): return
	_tick+=dt
	if _tick<.125: return
	var step:=minf(_tick,.25)
	_tick=0
	var fall:=(clampf(rain,0,1)*.101-.009)*step
	var count:=0
	var level:=_water.duplicate()
	# Neighbouring wells share water according to their waterline, with a
	# cap below the surrounding soil. Overflow drains instead of floating.
	for i:int in _wells:
		var head:=_bed[i].y-_ruts[i]+_water[i]
		var exchange:=0.0
		for j:int in [i-1,i+1,i-WIDTH,i+WIDTH]:
			if _ruts[j]<=.017: continue
			var flow:=(_bed[j].y-_ruts[j]+_water[j]-head)*.15
			exchange+=clampf(flow,-_water[i]*.23,_water[j]*.23)
		level[i]=clampf(_water[i]+fall+exchange,0,maxf(0,_ruts[i]-.017))
		if rain<=0 and level[i]<.004: level[i]=0.0
		if level[i]>.004: count+=1
	_water=level
	_pool.visible=count>0
	_liquid.clear_surfaces()
	if count==0: return
	# Continue draining out of view, but stop mesh uploads once the entire
	# clay strip lies behind the camera or is far down the trail.
	var eye:=get_viewport().get_camera_3d()
	if eye!=null:
		if absf(eye.global_position.z+94.0)>33.0: return
		if eye.is_position_behind(Vector3(center(94),2,-94)) and absf(eye.global_position.z+94.0)>15.0: return
	# The dry edge sits below the mud. The clay clips the water at the
	# footprint contour, even where two hoofprints run into each other.
	_liquid.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	_liquid.surface_set_normal(UP)
	for p:int in _cells:
		var q:=p+WIDTH
		if maxf(maxf(level[p],level[q]),maxf(level[p+1],level[q+1]))<=.004: continue
		for i:int in [p,q+1,p+1,p,q,q+1]:
			var pt:=_bed[i]
			var glint:=.5+.5*sin(pt.x*8+pt.z*5+_time*(2+wind))
			var hue:=Color("604847").lerp(Color("65a3b6"),minf(1,level[i]*15))
			_liquid.surface_set_color(hue.lerp(Color("daeee8"),.11*glint+.35*pow(glint,10)))
			_liquid.surface_add_vertex(pt+UP*(level[i]-_ruts[i]-(.031 if level[i]<.004 else 0.0)))
	_liquid.surface_end()

func _mesh_mud(patch:int) -> void:
	var vertices := PackedVector3Array()
	var colors := PackedColorArray()
	var normals := PackedVector3Array()
	var faces := PackedInt32Array()
	for i in 31:
		var row := patch*30+i
		var s := 85.0+row*STEP_S
		var x := lerpf(center(floorf(s)),center(floorf(s)+1.0),s-floorf(s))-4.05
		var h := ground(s,x)
		for j in COLUMNS+1:
			var depth := _depth(j,row)
			var slope := _depth(mini(COLUMNS,j+1),row)-_depth(maxi(0,j-1),row)
			var rise := _depth(j,maxi(0,row-1))-_depth(j,mini(ROWS,row+1))
			var v := Vector3(x+j*STEP_X,h-depth,-s)
			_bed[row*WIDTH+j]=Vector3(v.x,h,v.z)
			vertices.append(v)
			normals.append(Vector3(slope,.38,rise).normalized())
			var grain := .04*sin(v.x*1.35+s*2.7)+.073*cos(v.x*5.2+s*.72)
			var seam := sin(v.x*2.1+s*.87)+cos(v.x*1.55-s*3.1)
			var tint := Color("754137").lerp(Color("ac6350"),.5+.25*seam)
			if seam>1.45: tint = Color("ab8571")
			if depth<0: tint=tint.lerp(Color("d08a54"),minf(.48,-depth*18))
			colors.append(tint.darkened(grain+clampf(depth*5.4,0,.63)))
			if i==30 or j==COLUMNS: continue
			var p := i*(COLUMNS+1)+j
			var q := p+COLUMNS+1
			faces.append_array(PackedInt32Array([p,q+1,p+1,p,q,q+1]))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_COLOR] = colors
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_INDEX] = faces
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	mesh.surface_set_material(0,_earth)
	_mud[patch].mesh = mesh

func _mire() -> void:
	_ruts.resize((ROWS+1)*WIDTH)
	_water.resize(_ruts.size())
	_bed.resize(_ruts.size())
	_pool.name="Rain in footprints"
	_pool.mesh=_liquid
	_pool.visible=false
	_pool.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var gloss:=_earth.duplicate() as StandardMaterial3D
	gloss.roughness=.17
	gloss.metallic=.06
	_pool.material_override=gloss
	add_child(_pool)
	_ruts.fill(0.0)
	for i in 3:
		var item := MeshInstance3D.new()
		item.name = "Wet road %d" % i
		item.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(item)
		_mud.append(item)
		_mesh_mud(i)

# End-capped beams along any axis (posts use _pillar instead).
func _bar(a:Vector3,b:Vector3,r:float,tone:Color,ends:Color=Color("f1bd76")) -> void:
	var across := (b-a).normalized().cross(UP)
	if across.length_squared()<.001: across = R
	across = across.normalized()*r
	var rise := across.cross((b-a).normalized())
	var prev := across
	for i in 8:
		var angle := (i+1)*PI/4
		var nxt := across*cos(angle)+rise*sin(angle)
		_quad(a+prev,b+prev,b+nxt,a+nxt,tone.darkened(.04*sin(i*7.0)))
		_tri(a,a+prev,a+nxt,ends)
		_tri(b,b+nxt,b+prev,ends)
		prev = nxt

func _hazard(kind:String,s:float,d:float,radius:float,height:float) -> void:
	var x := center(s)+d
	var p := Vector3(x,surface(s,x),-s)
	match kind:
		"bush":
			for j in 3:
				_fern(Vector3((j-1)*.26,.08,0),1.1,true)
			_stone(UP*.22,.54,.69,GREEN,6)
		"branch":
			var tip:=UP*2.23
			var elbow:=Vector3(1.11,2.90,0)
			_bar(elbow,_site(s,6.7)-p+UP*3.70,.117,WOOD)
			_bar(tip,elbow,.067,WOOD)
			_bar(tip-F*.19,tip+F*.3,.053,WOOD)
			for j in 4:
				var leaf:=elbow+R*(.56*j)+UP*.10*j
				_stone(leaf,.44,.47,GREEN.darkened(.07*j),6)
				_tri(leaf+UP*.08,leaf-F*.38,leaf-R*.31-UP*.47,PINE.lightened(.1))
		"tree":
			_tree(Vector3.ZERO,height)
			var band:=.063*height
			_pillar(UP*.76,UP*.91,band+.004,band,SUN,8)
			_pillar(UP*.91,UP*1.04,band,band-.002,CORAL,8)
		"basalt":
			_pillar(-UP*.27,UP*height,radius,.81*radius,Color("46384b"),6,true)
			_pillar(UP*height*.42,UP*height*.51,.98*radius,.96*radius,CORAL,6)
			_pillar(R*radius*.68-UP*.27,R*radius*.68+UP*.37*height,.58*radius,.33*radius,Color("5a4758"),5,true)
		"rock":
			_stone(Vector3.ZERO,radius,height,ROCK.darkened(.41),8)
			_stone(R*.53+UP*.04,radius*.61,height*.83,Color("755750"),6)
			_stone(-R*.49+UP*.14,radius*.47,height*.5,Color("6b635b"),5)
		"fence":
			for sign_value:int in [-1,1]:
				var root := R*radius*sign_value
				_pillar(root-UP*.32,root+UP*height,.14,.12,WOOD,5,true)
				_pillar(root+UP*.83,root+UP*.98,.155,.14,TEAL,5)
			for y in [.28,.76]:
				_bar(-R*radius+UP*y,R*radius+UP*y,.078,Color("af7550"))
			for j in 5:
				var a := R*((j-2.5)*.49)+UP*.8-F*.11
				_tri(a,a+R*.46,a+R*.23-UP*.29,IVORY if j%2 else CORAL)
		"log":
			_bar(-R*radius+UP*.235,R*radius+UP*.26,.26,Color("7d4438"))
			for k: int in [-1,1]:
				var a := R*k*(radius-.21)+UP*.25
				_bar(a-R*.074,a+R*.074,.274,SUN,SUN)
				_bar(a-R*.027,a+R*.027,.279,CORAL,CORAL)
				_bar(R*k*.64+UP*.24,R*k*.94+UP*.50-F*.23,.085,WOOD)
			for j in 6:
				_fern(Vector3(-1.06+j*.35,0,-.18),.24,false)
	var title:="Canopy" if kind in ["branch","bush","basalt"] else "Obstacle"
	var item:=_batch("%s %s %d" % [title,kind,int(s)])
	item.position = p
	item.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
	var e:={"x":x,"s":s,"radius":radius,"height":height,"kind":kind,"node":item,"home":p,"shake":0.0,"velocity":Vector3.ZERO,"spent":false,"parts":[]}
	# Effective mass at the contact, in kg. Fixed stone is anchored.
	e.mass={"tree":970.,"rock":920.,"basalt":6800.,"log":188.,"fence":46.,"bush":6.,"branch":28.}[kind]
	dangers.append(e)
	if kind in ["branch","bush","fence"]: _fragments(e)
	if kind in ["branch","tree"]:
		e.bend=Vector2.ZERO
		e.rate=Vector2.ZERO
		e.sapling=kind=="tree" and radius<.3
		e.fatigue=0.0
		if kind=="branch":
			_branch=e
			e.joint=_trunk.home+UP*3.7-p
		elif not e.sapling:
			_trunk=e

func branch_at(s:float,x:float) -> Vector3:
	if _branch.is_empty() or _branch.spent: return Vector3.ZERO
	var tip:Vector3=_branch.node.to_global(UP*2.23)
	if absf(s+tip.z)<1.07 and absf(x-tip.x)<.94: return tip
	return Vector3.ZERO

func _fragments(e:Dictionary) -> void:
	var count:=5 if e.kind=="fence" else 7
	for j in count:
		var wooden:bool=e.kind=="fence" or (j<3 and e.kind=="branch")
		if wooden:
			var width:=.58 if e.kind=="fence" else .28
			_bar(-R*width,R*width,.077,WOOD)
			_tri(R*width+UP*.065,R*(width+.23),R*width-UP*.028,Color("fcc884"))
			_bar(-R*.17,-R*.11,.08,TEAL)
		else:
			var col:=GREEN.lightened(.043*j)
			_tri(-R*.22,R*.18,F*.116,col)
			_tri(-R*.22,R*.18,-F*.128,col.darkened(.13))
		var item:=_batch("Splinter")
		item.visible=false
		var point:=Vector3(.34*(j-2),.34+.48*(j%2),0) if e.kind=="fence" else Vector3(.16*j-.36,2.25 if e.kind=="branch" else .46,0)
		e.parts.append({"node":item,"point":point,"radius":.07 if wooden else .018,"velocity":Vector3.ZERO,"spin":Vector3.ZERO})

func _scatter(e:Dictionary,speed:float,direction:Vector3) -> void:
	e.spent=true
	e.node.visible=false
	for j in e.parts.size():
		var piece:Dictionary=e.parts[j]
		var item:MeshInstance3D=piece.node
		item.visible=true
		item.rotation=Vector3.ZERO
		item.position=e.node.to_global(piece.point)
		piece.velocity=direction*speed*(.31+.073*j)+Vector3(cos(j*2.4)*1.75,1.3+.43*(j%4),.84*sin(j*2.4))
		piece.spin=Vector3(-1.3+1.6*j,4.0*cos(j*2.4),9.0*sin(1+j))
		_debris.append(piece)

func _fall(dt:float) -> void:
	for i in range(_debris.size()-1,-1,-1):
		var piece:Dictionary=_debris[i]
		var item:MeshInstance3D=piece.node
		var v:Vector3=piece.velocity+Vector3.DOWN*9.81*dt
		if piece.radius<.02:
			v.x+=dt*(wind*4.5-v.x)*2.1
			v.z+=dt*sin(_time*7+piece.spin.z)*1.5
		item.position+=v*dt
		item.rotation+=piece.spin*dt
		var h:float=floor_at(-item.position.z,item.position.x)+piece.radius
		if item.position.y<h:
			item.position.y=h
			v=Vector3(v.x*.49,absf(v.y)*.25,v.z*.49)
			piece.spin*=.48
			if v.length()<.45:
				item.rotation=Vector3(0,item.rotation.y,0)
				_debris.remove_at(i)
		piece.velocity=v

func strike(index:int,speed:=4.6,heading:=0.0) -> void:
	if index<0 or index>=dangers.size(): return
	var e:=dangers[index]
	if e.spent: return
	var push:=Vector3(sin(heading),0,-cos(heading))
	if e.kind=="tree":
		# Impact direction matters. The young, narrow trunk yields; the
		# older wood by the cape absorbs the hit with little displacement.
		var compliance:=1.57 if e.sapling else .21
		e.rate+=Vector2(push.x,push.z)*minf(speed,9)*compliance
		return
	if e.kind=="branch":
		# A hard impact or repeated loading at the joint snaps the bough.
		var leverage:=absf(push.z)+.48*absf(push.x)
		var stress:=speed*leverage/3.90
		if stress+e.fatigue>1.0:
			_scatter(e,speed,push)
		else:
			e.rate+=Vector2(.16+.48*push.x,push.z)*speed*.41
			e.fatigue=minf(.59,e.fatigue+.39*stress*stress)
		return
	e.shake=.72
	# Relative energy and momentum of a glancing strike. A heavy loose
	# trunk slides on sand. A rooted basalt column cannot be displaced.
	var mass:float=e.mass
	var contact_mass:=.70*2350. # An oblique blow transfers part of the mount’s mass.
	var ratio:=contact_mass/(contact_mass+mass)
	var energy:=.5*mass*ratio*speed*speed
	if e.kind=="basalt" or e.get("fallen",false):
		e.shake=0
	elif e.kind=="log" and energy>325.:
		e.velocity=push*minf(speed,9)*ratio*.78
		e.shake=0
	elif e.kind=="rock" and energy>2650.:
		# Impulse to a freely rolling boulder. Its centre sits one radius
		# above the contact patch. Gravity adds speed down the gradient.
		e.spent=true
		e.velocity=(push+R*.67)*minf(speed,9)*ratio*1.12
		e.shake=0.0
		_rock_rolling=true
	elif e.kind=="bush" or (e.kind=="fence" and energy>155.):
		_scatter(e,speed,push)

func _roll(e:Dictionary,dt:float) -> void:
	var rock:Node3D=e.node
	var centre:=rock.position+rock.basis*UP*.64
	var x:=centre.x
	var s:float=-centre.z
	var dx:=surface(s,x+.12)-surface(s,x-.12)
	var dz:=surface(s-.12,x)-surface(s+.12,x)
	var slope:=Vector3(dx,0,dz)/.24
	var v:Vector3=e.velocity-slope.limit_length(.85)*7.0*dt
	v=v.move_toward(Vector3.ZERO,dt*(1.9+.3*v.length()))
	if v.length()<.04 or absf(s-e.s)>7.55 or absf(x-center(s))>8.85:
		_rock_rolling=false
		e.velocity=Vector3.ZERO
		return
	e.velocity=v
	centre+=v*dt
	centre.y=surface(-centre.z,centre.x)+.64
	var axis:=UP.cross(v).normalized()
	rock.basis=Basis(axis,v.length()*dt/.89)*rock.basis
	# Rock geometry is centred around its original 0.64 m centre of mass.
	rock.position=centre-rock.basis*UP*.64

# Two angular spring axes. The bough is attached to the moving trunk,
# so its grasp target and collision sample follow its visible tip.
func _flex_wood(e:Dictionary,dt:float) -> void:
	var branch:bool=e.kind=="branch"
	var flexible:bool=e.sapling
	var k:=76.0 if flexible else (106.0 if branch else 190.0)
	var gain:=.076 if flexible else (.032 if branch else .014)
	var neutral:=Vector2(1.0,.22)*wind*gain
	var damp:=6.0 if flexible else 8.0
	var rate:Vector2=e.rate
	var bend:Vector2=e.bend
	var left:=minf(dt,.15)
	while left>.00001:
		var step:=minf(left,1.0/60)
		rate+=((neutral-bend)*k-rate*damp)*step
		bend=(bend+rate*step).limit_length(1.08 if flexible else .27)
		left-=step
	if (bend-neutral).length_squared()<.00000001 and rate.length_squared()<.000001:
		bend=neutral
		rate=Vector2.ZERO
	e.rate=rate
	e.bend=bend
	var node:Node3D=e.node
	if branch:
		var wrist:Basis=_trunk.node.basis*Basis(UP,bend.y)*Basis(F,bend.x)
		node.transform=Transform3D(wrist,_trunk.node.to_global(UP*3.7)-wrist*e.joint)
		e.x=node.position.x
		e.s=-node.position.z
	else:
		node.basis=Basis(R,bend.y)*Basis(F,bend.x)
		var hit:=node.to_global(UP*.76)
		e.x=hit.x
		e.s=-hit.z

func _shake(dt:float) -> void:
	_fall(dt)
	for e in dangers:
		if not e.spent and (e.kind=="tree" or e.kind=="branch"):
			_flex_wood(e,dt)
			continue
		if e.kind=="log" and e.velocity!=Vector3.ZERO:
			var velocity:Vector3=e.velocity
			var dx:float=clampf(e.x+velocity.x*dt,e.home.x-1.6,e.home.x+1.6)
			var dz:float=clampf(e.s-velocity.z*dt,-e.home.z-2.8,-e.home.z+2.8)
			e.node.position=Vector3(dx,surface(dz,dx),-dz)
			e.x=dx
			e.s=dz
			e.velocity=velocity.move_toward(Vector3.ZERO,dt*7.8)
			continue
		if e.kind=="rock" and _rock_rolling:
			_roll(e,dt)
			continue
		if e.shake<=0 or e.spent: continue
		var node:Node3D=e.node
		e.shake=maxf(0,e.shake-dt)
		var u:float=e.shake/.72
		var wobble:=u*sin((1.0-u)*PI*3.0)
		match e.kind:
			"rock": node.position=e.home+UP*.085*absf(wobble)
			"fence": node.rotation.x=-.24*wobble
			"log":
				node.position=e.home+(F*.46+UP*.15)*absf(wobble)
				node.rotation.x=-1.65*wobble

func _reset_obstacles() -> void:
	_rock_rolling=false
	_debris.clear()
	for e in dangers:
		e.node.transform=Transform3D(Basis.IDENTITY,e.home)
		e.node.visible=true
		e.shake=0.0
		e.spent=false
		e.velocity=Vector3.ZERO
		e.x=e.home.x
		e.s=-e.home.z
		if e.kind=="tree" or e.kind=="branch":
			e.fatigue=0.0
			e.bend=Vector2.ZERO
			e.rate=Vector2.ZERO
		for part in e.parts: part.node.visible=false

# Contact force -> planks -> stringers -> bolted joints and cables -> piles.
# The same displaced section is queried by feet, shadows and the repair team.
func _load_at(s:float,side:=0.0) -> float:
	if _bridge_idle: return 0.0
	var station:=clampf((s-122.0)*.5,0,BAYS)
	var j:=mini(floori(station),BAYS-1)
	var t:=station-j
	var bank:=clampf(.5+side/8.64,0,1)
	var sinks:=_pad[j].lerp(_pad[j+1],t)+_bay[j]*(4*t*(1-t))
	var board:=clampf(station*4-.5,0,BOARDS-1)
	var n:=mini(floori(board),BOARDS-2)
	var spring:=lerpf(_board_flex[n],_board_flex[n+1],board-n)
	var edge:=1.0-absf(side)/5.5
	var defect:=maxf(0,1.0-absf(s-135.0))*(1.0+(.5-bank)*(.30 if _fault_side==0 else -.30))
	return -lerpf(sinks.x,sinks.y,bank)-spring*maxf(0,edge)-defect*_drop

func bridge(s:float,load:float,side:=0.0,pressure:=Vector4.ONE,heading:=0.0) -> void:
	if s<121 or s>149 or load<=0:
		_stress=0
		if not _bridge_idle: _board_load.fill(Vector2.ZERO)
		return
	_bridge_idle=false
	_stress=clampf(load,0,1.2)
	_board_load.fill(Vector2.ZERO)
	var total:=maxf(.001,pressure.dot(Vector4.ONE))
	var ahead:=cos(heading)
	var lateral:=sin(heading)
	for i in 4:
		var fore:=.76 if i<2 else -.73
		var foot:= -.46 if i%2==0 else .46
		var station:=s+fore*ahead-foot*lateral
		if station<=122 or station>=148: continue
		var offset:=side+center(s)-center(station)+foot*ahead+fore*lateral
		var scale:=clampf(.5+offset/8.64,0,1)
		var force:=Vector2(1.0-scale,scale)*(31.0*_stress*maxf(pressure[i],0)/total)
		var p:=clampf((station-122.0)*2-.5,0,BOARDS-1)
		var n:=mini(floori(p),BOARDS-2)
		_board_load[n]+=force*(1.0-(p-n))
		_board_load[n+1]+=force*(p-n)
	# Charred planks around the splice have a lower impulse limit.
	for n in [25,26]:
		if _fix<=0 and _stress>.9 and _board_load[n].dot(Vector2.ONE)>14:
			_fault=n
			break_board()

func _solve_structure(dt:float) -> void:
	_reaction.fill(Vector2.ZERO)
	_bay.fill(Vector2.ZERO)
	# The cracked board transfers its share to the two neighbouring
	# planks through the diagonal braces. No reaction force is lost.
	var transferred:=_board_load[_fault]*(.93*_failed)
	for n in BOARDS:
		var f:=_board_load[n]
		if n==_fault: f-=transferred
		elif absi(n-_fault)==1: f+=transferred*.5
		var bay:=n>>2
		var u:float=(float(n%4)+.5)*.25
		var old:=_board_flex[n]
		_board_flex[n]=lerpf(_board_flex[n],minf(.084,f.dot(Vector2.ONE)/210.0),1.0-exp(-dt*29))
		_board_speed[n]=(old-_board_flex[n])/maxf(.001,dt)
		_bay[bay]+=f*(4.0*u*(1-u)/315.0)
		_reaction[bay]+=f*(1-u)
		_reaction[bay+1]+=f*u
	# A torn joint redistributes load across a surviving diagonal and
	# its two adjoining piers. The opposite stringer remains intact.
	var joint:=6 if _fault==25 else 7
	var lost:=_reaction[joint][_fault_side]*.77*_failed
	_reaction[joint][_fault_side]-=lost
	_reaction[joint][1-_fault_side]+=lost*.4
	_reaction[joint-1][_fault_side]+=lost*.3
	_reaction[joint+1][_fault_side]+=lost*.3
	# Adjacent supports are coupled by ties. Crossbeam shear and rope
	# tension sum to zero. End abutments clamp the bridge to the shore.
	for i in BAYS:
		var extension:=_pad[i+1]-_pad[i]
		var tautness:=Vector2.ONE
		if i==6: tautness[_fault_side]-=.85*_failed
		_cable[i]=extension*37.0*tautness
		_reaction[i]+=_cable[i]
		_reaction[i+1]-=_cable[i]
	_bend=0.0
	var decay:=exp(-dt*17)
	for i in range(1,BAYS):
		var shear:=(_pad[i].x-_pad[i].y)*20
		var load:=_reaction[i]+Vector2(-shear,shear)
		var stiffness:=68.0+35.0*absf(2.0*i/BAYS-1)
		var v:=_pad_speed[i]+(load-_pad[i]*stiffness)*dt*3.8
		_pad_speed[i]=v*decay
		_pad[i]=(_pad[i]+_pad_speed[i]*dt).clamp(Vector2.ONE*(-.045),Vector2.ONE*.28)
		_bend=maxf(_bend,maxf(_pad[i].x,_pad[i].y))

func _board_pose(n:int) -> Transform3D:
	var s:=122.0+n*.5
	var p:=_path(s)
	var q:=_path(s+.5)
	p.y+=_load_at(s)
	q.y+=_load_at(s+.5)
	var across:=(_load_at(s+.25,4.32)-_load_at(s+.25,-4.32))/8.64
	var basis:=Basis(R+UP*across,UP,(p-q)*2.0)
	return Transform3D(basis,(p+q)*.5)

func _display_boards() -> void:
	for n in BOARDS:
		_boards.set_instance_transform(n,_board_pose(n))

func break_board() -> void:
	if _fix>0: return
	_fault_side=0 if _board_load[_fault].x>=_board_load[_fault].y else 1
	_fix=6.2
	_impact=.8
	_repair.visible=true
	_splinters.visible=true
	_timber.visible=true

func _crewman(tint:Color) -> void:
	for d: int in [-1,1]:
		var step := R*d*.105
		_pillar(step,step+UP*.34,.089,.073,NAVY,5)
		var q := step*1.52+UP*.52
		_bar(q,q-F*.27,.079,tint)
	_pillar(UP*.29,UP*.66,.215,.246,tint,6)
	_stone(UP*.64,.21,.34,Color("c2784a"),8)
	_pillar(UP*.898,UP*.954,.326,.276,SUN,8)
	_pillar(UP*.954,UP*1.07,.227,.167,SUN,8,true)
	for d: int in [-1,1]:
		_stone(UP*.78-F*.182+R*.072*d,.028,.052,NAVY)
	var hand := _batch("Bridge builder")
	hand.reparent(_repair,false)
	_crew.append(hand)

func _bridge_crew() -> void:
	_repair = Node3D.new()
	_repair.name = "Bridge repair"
	add_child(_repair)
	_crewman(TEAL)
	_crewman(CORAL)
	_bar(-R*3.86,R*3.86,.158,Color("edb567"))
	for d: int in [-1,1]:
		_bar(R*2.7*d,R*2.93*d,.172,NAVY,NAVY)
	_timber = _batch("Replacement beam")
	_timber.scale.y = .55
	_timber.reparent(_repair,false)
	_repair.visible = false

func _flex(delta:float) -> void:
	if _bridge_idle and _fix<=0: return
	_impact=maxf(0.0,_impact-delta)
	_failed=0.0
	_drop=0.0
	if _fix>0:
		_fix = maxf(0.0,_fix-delta)
		var elapsed := 6.2-_fix
		_failed=smoothstep(0,.27,elapsed)*smoothstep(1.50,2.4,_fix)
		_drop=(.35+.07*sin(_time*11.7)*_impact)*_failed
		var entry := smoothstep(.1,3.8,elapsed)
		var exit := smoothstep(0,1.6,_fix)
		var s := lerpf(148.0,135.02,entry*exit)
		var at := _path(s)
		_repair.position = at+UP*_load_at(s)
		_repair.visible = _fix>0
		for i in 2:
			var bob := absf(sin(elapsed*10+i))*.085
			_crew[i].position = Vector3((i*2-1)*3.54,.04+bob,-.16)
			_crew[i].rotation.y = PI if _fix<1.6 else 0
		_timber.visible = _fix>1.55
		_splinters.visible = _fix>1.55
		_timber.position = -F*.11+UP*(.08+.5*smoothstep(1.55,2.52,_fix))
	_solve_structure(minf(.033,delta))
	if _stress==0 and _fix<=0 and _bend<.00015:
		_reset_bridge()
		return
	_display_boards()
	# Rotate each section about its first cross-section. The next one
	# meets it at the displaced height despite the moving pivot.
	for item in _deck:
		var s:float = item.get_meta("start")
		var n:float = item.get_meta("length")
		var y := _load_at(s)
		var p := _path(s)
		var crossfall:=(_load_at(s,4.32)-_load_at(s,-4.32))/8.64
		var b:=Basis(R+UP*crossfall,UP,Vector3(0,(y-_load_at(s+n))/n,1))
		item.transform = Transform3D(b,p+UP*y-b*p)

func _reset_bridge() -> void:
	_bridge_idle=true
	_fix=0.0
	_drop=0.0
	_stress=0.0
	_bend=0.0
	_failed=0.0
	_fault=25
	for field in [_pad,_pad_speed,_reaction,_cable,_bay,_board_load]:
		field.fill(Vector2.ZERO)
	_board_flex.fill(0.0)
	_board_speed.fill(0.0)
	_repair.visible=false
	_splinters.visible=false
	for section in _deck: section.transform=Transform3D.IDENTITY
	_display_boards()

func _span() -> void:
	_pad.resize(BAYS+1)
	_pad_speed.resize(BAYS+1)
	_reaction.resize(BAYS+1)
	_cable.resize(BAYS)
	_bay.resize(BAYS)
	_board_load.resize(BOARDS)
	_board_flex.resize(BOARDS)
	_board_speed.resize(BOARDS)
	_board_surface()
	for i in BAYS+1:
		for d:int in [-1,1]:
			var p:=_path(122+i*2,4.32*d)
			_pillar(p-UP*4.4,p-UP*.36,.29,.238,WOOD,6)
			_pillar(p-UP*4.45,p-UP*2.33,.68,.49,Color("524b55"),7,true)
			_pillar(p-UP*.82,p-UP*.73,.315,.313,NAVY,6)
			if i<BAYS: _bar(p-UP*1.25,_path(124+i*2,4.32*d)-UP*.4,.116,WOOD)
	_batch("Fixed piles")
	var t := 122
	while t<148:
		var n := 1 if t==134 or t==135 else 2
		for i in range(t,t+n):
			_bridge(i)
			if i==123 or i==146: _ridge(i)
		var section := _batch("Planks %d" % t)
		section.set_meta("start",t)
		section.set_meta("length",n)
		_deck.append(section)
		if t==134:
			# Hand-split wood follows the same transform as the failing board.
			for i in 12:
				var p := _path(134.87,-4.2+i*.71)+UP*.024
				var tip := p+R*.52+UP*(.08+.22*absf(sin(i*13.72)))+F*.18
				_tri(p,p+R*.61,tip,Color("f6c278"))
				_tri(p,p+R*.61,p+R*.43-F*.22,Color("462827"))
			_splinters = _batch("Splinters")
			_splinters.reparent(section,false)
			_splinters.visible = false
		t += n
	_bridge_crew()
	_reset_bridge()

# Facets align across rings so that each strand of molten rock follows an
# actual ridge. The cooled crust and fresh lava have independent lighting.
func _volcano() -> void:
	var rings := []
	var shades := [Color("423a54"),Color("594151"),Color("733e48"),Color("952f31")]
	for i in 5:
		var h:float = [-19.0,-9.6,-5.7,-1.4,0][i]
		var r:float = [21.0,12,7.5,4.2,3.75][i]
		var belt := _ring(SUMMIT+UP*h,r,24,.04*i)
		for j in belt.size():
			belt[j] += _dir(.04*i+j*TAU/24)*_r(-.047,.047)*r
			belt[j].y += _r(-.71,.41)
		if i: _join(rings[i-1],belt,shades[i-1],.17)
		rings.append(belt)
	_batch("Caldera")
	for j in 24:
		var p:Vector3 = rings[4][j]
		var q:Vector3 = rings[4][(j+1)%24]
		_tri(SUMMIT+UP*.22,p,q,Color("ff7422"))
		_quad(p,q,q-UP*.51,p-UP*.51,Color("f94e18"))
	for j in [0,2,4,7,10,14,18,22]:
		# Continuous tapering channels along the cone's actual ridges. Both
		# edges are carried forward so turns at belt seams don't leave gaps.
		var p:Vector3=rings[4][j]+UP*.18
		var cross:=_dir(.16+j*TAU/24).cross(UP)
		var radius:=.61
		var lift:=UP*.067
		for i in range(4,0,-1):
			var a:Vector3=rings[i][j]
			var b:Vector3=rings[i-1][j]
			for part in range(1,6):
				var u:=part*.2
				var t:float=4.0-i+u
				var angle:float=j*TAU/24+.04*(4.0-t)
				var radial:=_dir(angle)
				var tangent:=radial.cross(UP)
				var q:=a.lerp(b,u)+radial*.34+tangent*(.20*sin(t*4.6+j)+.08*cos(t*9.1))
				var w:=.48-.057*t+.084*cos(7.5*t+j)
				var hot:=radial*.06+UP*.039
				_quad(p-cross*radius,q-tangent*w,q+tangent*w,p+cross*radius,Color("fd4212"))
				_quad(p+lift-cross*radius*.41,q+hot-tangent*w*.41,q+hot+tangent*w*.41,p+lift+cross*radius*.41,Color("ffbb34"))
				if (part+j+i)%5==0:
					var d:=1.0 if (i+j)%2==0 else -1.0
					var split:=p+cross*radius*d*.88
					var spur:=q+tangent*d*w*2.35
					_tri(split,split-cross*d*.24,spur,Color("ff8b1e"))
				cross=tangent
				radius=w
				p=q
				lift=hot
	var lava := _batch("Lava",true)
	lava.material_override = _gold
	for i in 5:
		for j in 3:
			var p := _dir(2*j)*_r(.6,1.16)
			_stone(p,1.38,1.74,Color("655267").lightened(.047*i),7)
		_plumes.append(_batch("Ash"))
	for i in 7:
		_stone(Vector3.ZERO,.32,.71,Color("ff9826"))
		var spark := _batch("Eruption",true)
		spark.material_override = _gold
		_sparks.append(spark)

func _eruption() -> void:
	for i in _plumes.size():
		var f := fposmod(_time*.112+i*.2,1.0)
		var scale_factor := .87+f*1.18
		_plumes[i].position = SUMMIT+UP*(f*14.0)+R*(cos(_time*.5+i)+f*f*(10+wind*3.4))-F*f*1.92
		_plumes[i].scale = Vector3.ONE*scale_factor*(1.0-smoothstep(.71,1.0,f))+.0005*Vector3.ONE
	for i in _sparks.size():
		var f := fposmod(_time*(.32+.027*i)+i*.184,1.0)
		_sparks[i].position = SUMMIT+UP*((19+i)*f*(1.0-f)-1)+_dir(i*1.79)*f*6.4+R*wind*f*f*2.7
		_sparks[i].rotation.z = 3.0*f

# Back across the bay, a basalt arch frames the sailing skiff.
func _sea_arch() -> void:
	var o := Vector3(-38.0,-.8,11.0)
	var across := Vector3(-.57,0,-.82).normalized()
	var normal := across.cross(UP)
	for j in 12:
		var a := PI*j/12.0
		var b := PI*(j+1)/12.0
		var inner_a := o+across*(cos(a)*4.29)+UP*(sin(a)*6.92)
		var inner_b := o+across*(cos(b)*4.29)+UP*(sin(b)*6.92)
		var outer_a := o+across*(cos(a)*9.1)+UP*(sin(a)*10.18)
		var outer_b := o+across*(cos(b)*9.1)+UP*(sin(b)*10.18)
		var stone := Color("bd7152").darkened(_r(-.19,.21))
		_quad(inner_a,inner_b,outer_b,outer_a,stone)
		_quad(inner_a-normal*3,inner_b-normal*3,inner_b,inner_a,stone.darkened(.41))
		_quad(outer_a-normal*3,outer_b-normal*3,outer_b,outer_a,stone.lightened(.18))
		_stone(outer_a-normal*1.68-UP*.84,1.9,1.87,Color("98bf42"),6)
	for i in 2:
		var p := o+across*(-5.9 if i==0 else 5.9)-normal
		_stone(p,3.54,8.52,Color("a36156"),8)
		_stone(p+UP*7.61,3.24,2.4,PINE.lightened(.19),7)
		_palm(p+UP*9.27,5.27+1.65*i,-1 if i else 1)
	for i in 5:
		_stone(o-across*(8.92+i)+normal*2.03,_r(1.0,2.67),_r(1.17,4.52),Color("78485a"))
	_batch("Twin palms")

func _nest(o:Vector3) -> void:
	_pillar(o-UP*.06,o+UP*.18,.62,.80,WOOD,12,true)
	for j in 17:
		var radial := _dir(j*TAU/17)
		var d := radial.cross(UP)
		var stick := o+UP*(.24+.043*cos(4.0*j))+radial*.71
		var twig := d*.315+UP*.11
		_bar(stick-twig,stick+twig,.065,Color("d9873d").lightened(_r(-.31,.27)))
		var p := stick+radial*.07
		_tri(p-d*.095,p+d*.095,p+radial*.37+UP*_r(.21,.41),GREEN if j%2 else PINE)
	for k in 5:
		var p := o+_dir(k*1.28)*.93
		_fern(p,.54,k%2==0)

func _egg_mesh() -> void:
	var bands := [Color("ef8522"),Color("faaf38"),Color("ffd359"),Color("ffe39d"),Color("ffeed1")]
	var stack := []
	for i in 6:
		var h:float = [0,.117,.274,.486,.623,.73][i]
		var r:float = [.012,.206,.275,.232,.157,.008][i]
		var belt := _ring(UP*h,r,14,.0)
		if i: _join(stack[i-1],belt,bands[i-1],.032)
		stack.append(belt)
	for i in 19:
		var t := i*2.39
		var d := _dir(t)
		var k := 1+i%3
		var pos:Vector3 = stack[k][0].lerp(stack[k+1][0],_r(.25,.78))
		var r := _r(.030,.064)
		_stone(UP*(pos.y-r)+d*(pos.x-.006),r*.9,r*2.0,TEAL if i%4 else CORAL,7)
	_egg = _batch("Sunstone Egg")
	_egg.material_override = _gold
	_egg.position = _path(12.0,.2)+UP*.225
	_egg.scale = Vector3.ONE*1.37

func _lantern(o:Vector3) -> void:
	_pillar(o-UP*.19,o-UP*.136,.13,.166,NAVY,6)
	_pillar(o+UP*.136,o+UP*.223,.20,.092,NAVY,6,true)
	_lanterns.append(o)
	for d in 3:
		var pin := o+_dir(d*TAU/3+.78)*.158
		_pillar(pin-UP*.16,pin+UP*.146,.017,.017,WOOD,4)

func _hut(s:float,side:float,tone:Color) -> void:
	var sign_x := signf(side)
	var o := _path(s,side)
	var inwards := -R*sign_x
	var across := F*sign_x
	var w := 2.26
	# Octagonal bamboo hut on stilts with projecting porch, shaded
	# windows and three overlapping rows of coloured roof shingles.
	for j in 8:
		var d := _dir(PI*.125+j*PI/4)
		var post := o+d*w
		_pillar(post-UP*5,post+UP*2.24,.146,.1,WOOD,5)
		_pillar(post+UP*1.47,post+UP*1.57,.12,.12,IVORY,5)
		var n := _dir(j*PI/4)
		if absf(n.z)>.1:
			var pane := o+n*2.087+UP*1.48
			var h := n.cross(UP)*.44
			_quad(pane-h-UP*.4,pane+h-UP*.4,pane+h+UP*.4,pane-h+UP*.4,NAVY)
			_windows.append(pane+n*.016)
			_windows.append(h*.77)
			_bar(pane-h+n*.04,pane+h+n*.04,.036,WOOD)
	_pillar(o-UP*.17,o+UP*.2,2.54,2.54,WOOD,8,true)
	_pillar(o+UP*.2,o+UP*2.4,2.03,2.06,IVORY.lerp(Color("eeb373"),.48),8)
	for i in 3:
		var eave := 2.39+.65*i
		_pillar(o+UP*eave,o+UP*(eave+.084),2.88-.86*i,2.87-.86*i,tone.darkened(.4),12)
		_pillar(o+UP*(eave+.085),o+UP*(eave+.89),2.87-.86*i,1.66-.82*i,tone.darkened(.06*i),12,true)
	_pillar(o+UP*4.48,o+UP*5.2,.27,.078,WOOD,6)
	_tri(o+UP*5.14,o+UP*4.68,o+UP*4.97+across*.89,SUN)
	var door := o+inwards*2.087+UP*.2
	_quad(door-across*.61,door+across*.61,door+across*.61+UP*1.87,door-across*.61+UP*1.87,NAVY)
	door += inwards*.036
	_quad(door-across*.45,door+across*.45,door+across*.45+UP*1.71,door-across*.45+UP*1.71,tone)
	_stone(door+across*.28+UP*.77+inwards*.032,.079,.12,SUN,6)
	for i in 3:
		var p := o+inwards*(2.18+.32*i)+UP*(.085-.12*i)
		_bar(p-across*.73,p+across*.73,.148,Color("ac663e"))
	for k:int in [-1,1]:
		var p := door+inwards*.35+UP*1.45+across*k*.86
		_pillar(p,p+UP*.86,.019,.018,NAVY,4)
		_lantern(p)

func _village() -> void:
	for i in 4:
		var s := 181.0+9.0*i
		_hut(s,-9.6,CORAL if i%2 else TEAL)
		_hut(s+2,12.35,TEAL if i%2 else Color("da5939"))
	for i in 6:
		for k:int in [-1,1]:
			var p := _site(177.0+5.0*i,9.33 if k==1 else -6.94)
			_pillar(p,p+UP*1.96,.07,.07,WOOD,5)
			_lantern(p+UP*2.1)
	# Empty cradle at the end of the run. The game places the hatchling.
	var homes := _batch("Landmarks Village")
	homes.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_DOUBLE_SIDED
	for o in _lanterns:
		_pillar(o-UP*.136,o+UP*.136,.141,.161,Color("ffe678"),6,true)
	for j in range(0,_windows.size(),2):
		var pane := _windows[j]
		var w := _windows[j+1]
		_quad(pane-w-UP*.33,pane+w-UP*.33,pane+w+UP*.33,pane-w+UP*.33,Color("ffcf64"))
	_batch("Lanterns",true).material_override = _gold
	_nest(Vector3.ZERO)
	cradle=_batch("Village nest")
	cradle.position=_path(201.8,.7)

func set_cargo(taken:bool) -> void:
	if _egg: _egg.visible = not taken
	if not taken and _repair:
		_reset_obstacles()
		cradle.position=_path(201.8,.7)
		_reset_bridge()
		_tick=0
		_pool.visible=false
		_liquid.clear_surfaces()
		_water.fill(0.0)
		_wells.clear()
		_cells.clear()
		if _ruts.count(0.0) != _ruts.size():
			_ruts.fill(0.0)
			for patch in 3: _mesh_mud(patch)

# Movement probes. All use absolute x, as does floor_at. The contact patch
# and the moving deck read the same spring and pier state.
func bridge_motion(s:float,x:float) -> Vector2:
	if _bridge_idle or s<122 or s>148: return Vector2.ZERO
	var side:=x-center(s)
	var u:=(s-122.0)*.5
	var j:=mini(floori(u),BAYS-1)
	var rate:=_pad_speed[j].lerp(_pad_speed[j+1],u-j)
	var speed:float=-lerpf(rate.x,rate.y,clampf(.5+side/8.64,0,1))
	var b:=clampf(4.0*u-.5,0,BOARDS-1)
	var n:=mini(floori(b),BOARDS-2)
	speed+=lerpf(_board_speed[n],_board_speed[n+1],b-n)*maxf(0,1.-absf(side)/5.5)
	return Vector2(_load_at(s,side),speed)

func water_at(s:float,x:float) -> float:
	if s<=56 or s>=76 or x-center(s)<5.5: return 0.
	return clampf((tide-surface(s,x))/.30,0.,1.)

func track_at(s:float,x:float) -> Vector2:
	if s<85. or s>=103. or _ruts.is_empty(): return Vector2.ZERO
	var uv:=_mud_row(s,x)
	if uv.x<0 or uv.x>=COLUMNS or uv.y<0 or uv.y>=ROWS: return Vector2.ZERO
	var index:=floori(uv.y)*WIDTH+floori(uv.x)
	var depth:=_sample(_ruts,index,uv.x-floorf(uv.x),uv.y-floorf(uv.y))
	return Vector2(depth,clampf(puddle_depth(s,x)/maxf(depth,.03),0.,1.))

# Signed millimetres encoded as bytes, no object decoding from local storage.
# Only interior cells settle. Leave borders intact to keep the shore watertight.
func track_data() -> String:
	if _ruts.is_empty() or _ruts.count(0.)==_ruts.size(): return ""
	var raw:=PackedByteArray()
	raw.resize((ROWS-1)*(COLUMNS-1))
	var n:=0
	for r in range(1,ROWS):
		for c in range(1,COLUMNS):
			raw[n]=27+roundi(1000.*_ruts[r*WIDTH+c])
			n+=1
	return Marshalls.raw_to_base64(raw)

func _weather_tracks(tracks:String) -> void:
	var size:=(ROWS-1)*(COLUMNS-1)
	if tracks.length()!=ceili(float(size)/3.)*4: return
	for i in tracks.length():
		var c:=tracks.unicode_at(i)
		if (c>=48 and c<=57) or (c>=65 and c<=90) or (c>=97 and c<=122) or c==43 or c==47: continue
		if c!=61 or i<tracks.length()-2: return
	var bytes:=Marshalls.base64_to_raw(tracks)
	if bytes.size()!=size: return
	# Wind and foot traffic erode old impressions between rides.
	var n:=0
	for r in range(1,ROWS):
		for c in range(1,COLUMNS):
			var idx:=r*WIDTH+c
			var level:float=(mini(bytes[n],197)-27)*.00068
			n+=1
			_ruts[idx]=0. if absf(level)<.0015 else level
			if _ruts[idx]>.017:
				_wells[idx]=true
				for key:int in [idx,idx-1,idx-WIDTH,idx-WIDTH-1]: _cells[key]=true
	for patch in 3: _mesh_mud(patch)

# Three lines traverse the same island. Guide steering follows the markers;
# the rider remains free to leave the line. The beach is the original course.
var route:=0
var tide:=0.0
var fast_line:=false
var tree_falling:=false
var _phase:=0.
var _course_meshes:Array=[[],[],[]]
var _extras:Array=[[],[],[]]
var _base_count:=0
var _windfall:Dictionary
var _timber_time:=-1.
var _direction:=1.
var _shortcut:MeshInstance3D
var _moved:=false
var _wake:MeshInstance3D
var _wash:=0.

func route_ideal(s:float) -> float:
	if route==0: return 0.
	var early:=smoothstep(12.,20.,s)*(1.-smoothstep(20.,31.,s))
	early-=.78*smoothstep(31.,37.,s)*(1.-smoothstep(37.,44.,s))
	var turn:=smoothstep(61.,72.,s)*(1.-smoothstep(79.,91.,s))
	var bend:=smoothstep(91.,99.,s)*(1.-smoothstep(102.,114.,s))
	var exit:=smoothstep(161.,170.,s)*(1.-smoothstep(170.,182.,s))
	if route==1: return .9*early-1.23*turn+2.1*bend+1.5*exit
	return -.86*early+1.66*turn-1.74*bend-1.38*exit

func configure_route(id:int,course_seed:int,tracks:String="") -> void:
	route=clampi(id,0,2)
	_phase=float(posmod(course_seed,8191))*.847+route*1.7
	tide=.13*sin(_phase)
	_timber_time=-1.
	_moved=false
	fast_line=false
	tree_falling=false
	_shortcut.visible=false
	_wash=0.
	_wake.visible=false
	# Keep the array object referenced by the stunt simulation.
	dangers.resize(_base_count)
	for i in 3:
		for item in _course_meshes[i]: item.visible=i==route
		for e in _extras[i]:
			e.node.visible=i==route
			for part in e.parts: part.node.visible=false
			if i==route: dangers.append(e)
	# Choose a bank and a station outside the marked riding line and pickups.
	var n:=posmod(course_seed+2*route,4)
	var station:float=[25.,36.,105.,166.][n]
	_direction=1. if n==0 or (n>1 and route==1) else -1.
	var anchor:=_ground_point(station,-5.84*_direction,.18)
	_windfall.home=anchor
	_windfall.radius=.21
	_windfall.height=3.96
	dangers.append(_windfall)
	_reset_obstacles()
	if not tracks.is_empty(): _weather_tracks(tracks)

func follow(ride,shortcut_active:bool,dt:float) -> void:
	# Active ride time only. Waiting on the title screen doesn't change a run.
	tide=.125*sin(_phase+ride.elapsed*.51)+.035*rain
	var s:float=ride.travel
	_shortcut.visible=shortcut_active and s<85.
	fast_line=shortcut_active and s>52. and s<82. and ride.offset< -1.98 and ride.offset> -4.85
	ride.fast_line=fast_line
	if shortcut_active and not _moved:
		_moved=true
		# The loose boulder tumbles down the shoulder, clearing the line.
		for e in dangers:
			if e.kind=="rock" and not e.spent:
				e.spent=true
				e.shake=0.
				e.velocity=Vector3(-6.9,0,-.7)
				_rock_rolling=true
			if e.kind=="bush" and e.s<60 and not e.spent: _scatter(e,2.4,-R)
	_topple(s,dt)
	_bow(ride,dt)

func _topple(s:float,dt:float) -> void:
	if not _windfall.has("s"): return
	if _timber_time<0 and s+14.>=_windfall.s: _timber_time=0.
	if _timber_time<0 or _timber_time>=1.8: return
	_timber_time+=dt
	var t:=_timber_time
	tree_falling=t<1.8
	var swing:=clampf((t-.18)/1.07,0.,1.)
	var angle:=swing*swing*1.57+.046*sin(minf(t,.25)*PI*4.)
	# Small rebound, then settle the tip on the far edge of the bank.
	var root:Vector3=_windfall.home
	var tip:=root.x+3.89*_direction
	var bed:=surface(-root.z,tip)
	angle+=(root.y-bed-.19)/3.89*swing*swing
	if t>1.25: angle-=.14*absf(sin((t-1.25)*PI/.275))*maxf(0,1.-(t-1.25)/.55)
	_windfall.node.basis=Basis(F,angle*_direction)
	var reach:=sin(angle)*3.89
	_windfall.x=root.x+reach*.5*_direction
	_windfall.radius=maxf(.21,.5*reach+.04)
	_windfall.height=maxf(.4,.42+cos(angle)*3.89)

func _jungle(s:int,bank:int) -> void:
	var p:=_ground_point(s,bank*(6.35+.24*sin(s)))
	var h:=_r(6.8,9.3)
	var b:=p+UP*h*.68-R*bank*1.72
	_bar(p-.34*UP,p+UP*2,.54,Color("633b33"))
	_bar(p+UP*2,b,.36,Color("7e4437"))
	# Fan roots, a dark layered crown and long, curling hanging vines.
	for i in 4:
		var arm:=p+_dir(i*1.45+.35)*1.36
		arm.y=surface(-arm.z,arm.x)-.08
		_tri(arm+F*.16,arm-F*.16,p+UP*1.8,Color("765235"))
		_tri(arm,p+UP*1.8,p,Color("623b2b"))
	for j in 3:
		var end:=b+UP*_r(.74,1.42)-R*(bank*(.48+j*.97))+F*_r(-1.,1.)
		_bar(b,end,.18,Color("634136"))
		_stone(end-UP*.33,2.1-.22*j,h*.24,Color("136445").lightened(.061*j),6)
		var prev:=end
		var hue:=PINE.lerp(GREEN,_r(.2,.8))
		var length:=minf(_r(1.7,3.8),end.y-ground(s,0)-4.5)
		for k in range(1,6):
			var q:=end-UP*k*length*.2+R*sin(1.25*k+j)*.11
			_quad(prev-R*.026,prev+R*.026,q+R*.026,q-R*.026,hue)
			_tri(q,prev.lerp(q,.56),q+R*(.19 if k%2 else -.19)-UP*.11,hue.lightened(.18))
			if k==4 and j==2: _stone(q,.11,.25,Color("fd6d70"),4)
			prev=q
	for j in 2: _fern(p-R*bank*1.2+F*j,1.5,true)

func _chimneys(s:int,bank:int) -> void:
	var depth:=_r(5.8,7.65)
	for j in 4:
		var p:=_ground_point(s+j*.89,bank*(depth+_r(-.31,.31)))
		var h:=_r(1.35,5.75)
		if bank>0 and s>=48 and s<80: h*=.28
		var tint:=Color("362d45").lerp(Color("764045"),_r(.0,.84))
		var q:=p+UP*h
		var r:=_r(.52,.89)
		_pillar(p-UP*1.7,q,r,r*.79,tint,6,true)
		var side:=R*(-bank)
		var hot:=Color("f63c15").lerp(SUN,_r(.12,.58))
		var from:=p+side*(r*.95)
		for i in 4:
			var u:float=(i+1)*.178
			var to:=p+UP*u*h+side*r*(.91-.125*u)+F*.2*sin(i*1.91)
			_quad(from-F*.061,from+F*.061,to+F*.047,to-F*.047,hot)
			from=to
		_pillar(q-.069*UP,q+.039*UP,r*.83,r*.71,Color("d86532"),6,true)
		_stone(p+side*.69-UP*.22,.43,.68,tint.lightened(.07),5)

func _markers(start:int,stop:int,accent:Color,quick:bool) -> void:
	# Two small chevrons per section follow the changing tangent.
	for k in range(start,stop,2 if quick else 5):
		var s:=float(k)
		if not quick and (k>=117 and k<=152 or k>=85 and k<=103): continue
		var d:=route_ideal(s) if not quick else -3.25*smoothstep(44.,53.,s)
		var next:=route_ideal(s+1.) if not quick else -3.25*smoothstep(44.,53.,s+1.)
		var p:=_ground_point(s,d,.047)
		var edge:=_ground_point(s+.34,lerpf(d,next,.34),.047)
		for j in [-1,1]:
			var arm:=p+R*float(j)*.42
			_quad(arm,edge,edge-F*.115,arm-F*.115,accent)
			if quick: _quad(arm-F*.2,edge-F*.2,edge-F*.28,arm-F*.28,IVORY)

func _courses() -> void:
	_base_count=dangers.size()
	for i in range(1,3):
		route=i
		for start in [9,49,85,151]:
			var finish:int=84 if start==49 else (106 if start==85 else (185 if start==151 else 49))
			for s in range(start,finish,7):
				for bank in [-1,1]:
					if bank>0 and (s>=45 and s<=83 or s==30): continue
					if i==1: _jungle(s,bank)
					else: _chimneys(s,bank)
			var batch:=_batch("Canopy route %d %d"%[i,start])
			batch.visible=false
			_course_meshes[i].append(batch)
		_markers(15,182,Color("b1ef71") if i==1 else Color("fe9a61"),false)
		var line:=_batch("Route %d"%i,true)
		line.visible=false
		_course_meshes[i].append(line)
		if i==1:
			_hazard("tree",70.,1.16,.22,4.)
			_hazard("bush",80.,2.46,.78,.85)
			_hazard("tree",100.,-1.42,.25,4.6)
			_hazard("fence",171.,-1.34,.9,1.)
		else:
			_hazard("basalt",84.,-1.49,.62,1.16)
			_hazard("basalt",102.,2.86,.81,2.07)
			_hazard("basalt",171.,3.16,.74,1.66)
			_hazard("fence",39.,-3.1,.84,1.)
		while dangers.size()>_base_count:
			var e:Dictionary=dangers.pop_back()
			e.node.visible=false
			_extras[i].append(e)
	route=0
	_markers(46,83,SUN,true)
	_shortcut=_batch("Golden shortcut",true)
	_shortcut.material_override=_gold
	_shortcut.visible=false
	# Standing deadwood falls from a hinged root. Contact follows the
	# moving segment and never blocks the guided centre of the trail.
	_bar(-UP*.27,UP*3.89,.20,Color("654037"))
	for j in 4:
		var joint:=UP*(1.55+j*.61)
		_bar(joint,joint+F*(.61 if j%2 else -.55)+UP*.42,.072,WOOD)
		_pillar(joint,joint+UP*.11,.214,.214,SUN if j%2 else CORAL,7)
	var trunk:=_batch("Canopy windfall")
	trunk.visible=false
	_windfall={"node":trunk,"mass":276.,"kind":"log","fallen":true,"parts":[]}
	_build_wake()

func _build_wake() -> void:
	# Two curling, tapering ribbons. The wake is stretched by speed and
	# pitched around the keel; one draw call only while wading.
	for bank in [-1,1]:
		var ahead:=Vector3(0.,-.13,-1.7)
		var lip:=ahead
		var inner:=ahead
		var back:=ahead
		for j in range(1,21):
			var u:=float(j)/20.
			var ridge:=sin(u*PI)*(.49+.51*(1.-u))
			var outer:=R*float(bank)
			var p:=outer*(.37+u*1.92)+F*(1.58-4.45*u)
			var a:=p+outer*.35-UP*.16
			var b:=p+outer*.07+UP*(ridge*.53-.08)
			var c:=p-outer*.06+UP*(ridge*.45-.08)
			var d:=p-outer*.39-UP*.195
			_quad(ahead,lip,b,a,Color("56d4c8").lightened(.16*sin(17.*u)))
			_quad(lip,inner,c,b,Color("cdfff3").lightened(.15*cos(33.*u)))
			_quad(inner,back,d,c,Color("30bbb8"))
			if j%3==1:
				_tri(b,b+F*.24,c+UP*.09+outer*.16,Color("e9fffc"))
			ahead=a
			lip=b
			inner=c
			back=d
	_wake=_batch("Water rolling from breast")
	_wake.visible=false

func _bow(ride,dt:float) -> void:
	var entry:=0.
	if not ride.airborne and ride.travel>55 and ride.travel<77:
		entry=clampf(water_at(ride.travel,ride.x)*ride.speed*.24,0.,1.30)
	_wash=lerpf(_wash,entry,1.-exp(-dt*(9.5 if entry>_wash else 4.1)))
	_wake.visible=_wash>.04
	if not _wake.visible: return
	if entry>0:
		_wake.position=Vector3(ride.x,tide-.018,-ride.travel)
		_wake.rotation.y=-ride.heading
	_wake.scale=Vector3(.61+.45*_wash,_wash*(1.+.081*sin(_time*9.)),.75+.29*_wash)
