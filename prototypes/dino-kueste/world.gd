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
var _foam: MeshInstance3D
var _gulls: MeshInstance3D
var _boat: MeshInstance3D
var _time := 0.0

static func center(s: float) -> float:
	return 3.8*sin(s*.045)+.48*sin(s*.087)

static func _height(s: float) -> float:
	var ridge := .18 if s==44 or s==92 or s==123 or s==146 or s==177 else 0.0
	if s >= 122.0 and s <= 148.0:
		return 2.8+ridge+.32*sin((s-122.0)*PI/26.0)
	var hill := 2.0+.54*sin(s*.064)+.21*sin(s*.21)
	hill += 1.65*smoothstep(29.0,54.0,s)*(1.0-smoothstep(67.0,87.0,s))
	hill += 1.8*smoothstep(157.0,192.0,s)
	return ridge+lerpf(hill,2.8,smoothstep(111.0,122.0,s)*(1.0-smoothstep(148.0,161.0,s)))

static func ground(s: float, _x: float) -> float:
	var a := floorf(s)
	return lerpf(_height(a),_height(a+1.0),s-a)

static func _side_height(s: float, side: float) -> float:
	var h := ground(s,0)
	if absf(side) <= 4.3:
		return h
	if side > 0.0:
		h -= smoothstep(5.5,11.0+1.6*sin(s*.16),side)*(h-.22)
		h -= smoothstep(11.0,19.5,side)*1.3
	else:
		h += smoothstep(5.5,22.0,-side)*(5.0+3.0*cos(s*.099))
		h -= smoothstep(20.0,41.0,-side)*22.0
		# Open an inlet behind the starting line. Keep the rider's outline
		# legible from the low introductory camera.
		var inlet := 1.0-smoothstep(2.0,11.0,s)
		h = lerpf(h,-.68,inlet*smoothstep(5.3,11.8,-side))
	return h+.18*sin(s*.54+side)*smoothstep(4.3,7.0,absf(side))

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
	var forest := smoothstep(22,39,s)*(1.0-smoothstep(77,100,s))
	if strip <= 1:
		return Color("627761")
	if strip >= 14:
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

func _rim(s: int, station: int) -> Vector3:
	var d: float = LAND_EDGE[station]
	if station == 10:
		var wet := smoothstep(81,85,s)*(1.0-smoothstep(103,106,s))
		d = lerpf(2.55+.33*sin(s*.27),1.51+.16*sin(s*.84)+.10*sin(s*2.7),wet)
	elif station == 6 or station == 11:
		d += .17*sin(s*.64+station)+.048*sin(s*2.43)
	elif station == 5 or station == 12:
		d += signf(d)*(.15+.18*sin(s*.74+station))
	elif station == 4 or station == 13:
		d += .35*cos(s*.81+station)+.23*sin(s*1.94)
	return _site(s,d)

func _hillside(s: int) -> void:
	for j in LAND_EDGE.size()-1:
		var tone := _land_tone(j,s+.5).darkened(_r(-.027,.028))
		if s<4 and j<=3:
			tone = Color("efc379")
		_quad(_rim(s,j),_rim(s,j+1),_rim(s+1,j+1),_rim(s+1,j),tone)
	# Small stones, tireless footfalls and elongated glints in shallow puddles.
	for j in 3:
		var d := _r(-3.85,3.85)
		var t := s+_r(.18,.82)
		var in_mud := s>=85 and s<103 and d<1.46
		var tint := Color("bd7962") if in_mud else Color("f9d999")
		var w := _r(.04,.21)
		if in_mud and j == 0:
			w = _r(.46,1.05)
			d = clampf(d,-3.0,.62)
			tint = Color("6e4240")
		var p := _path(t,d)+UP*.022
		_dart(p,w,w*.43,tint.darkened(_r(-.07,.15)))
		if w>.45:
			_dart(p+UP*.011+R*w*.22,w*.38,w*.069,Color("d9a377"))
	if s == 121 or s == 148:
		var t := 122.0 if s==121 else 148.0
		for i in LAND_EDGE.size()-1:
			var a := _rim(int(t),i)
			var b := _rim(int(t),i+1)
			_quad(a,b,b-UP*14,a-UP*14,ROCK.darkened(.08))
		for sign_value in [-1,1]:
			for i in 4:
				_stone(_site(t,sign_value*(5.6+i*1.93))-UP*4.4,1.7,4.5,ROCK.darkened(_r(0,.35)),6)

func _bridge(s: int) -> void:
	var a := _path(s)
	var b := _path(s+1)
	_quad(a-R*4.6,a+R*4.6,b+R*4.6,b-R*4.6,WOOD.darkened(.4))
	for j in 2:
		var p := _path(s+.5*j+.012)+UP*.009
		var q := _path(s+.5*j+.488)+UP*.009
		var w := _r(4.42,4.6)
		var tint := Color("d58d54").darkened(_r(-.12,.15))
		_quad(p-R*w,p+R*w,q+R*w,q-R*w,tint)
		var mark := p.lerp(q,.5)
		_dart(mark+UP*.012+R*_r(-1,1),_r(.42,2.8),.025,tint.darkened(.19))
		for k: int in [-1,1]:
			_dart(mark+UP*.018+R*(k*3.92),.055,.052,NAVY)
			_quad(p+R*(k*w),p+R*(k*w)-UP*.24,q+R*(k*w)-UP*.24,q+R*(k*w),WOOD)
	for k: int in [-1,1]:
		var here := a+R*(k*4.32)
		if s%2==0:
			_pillar(here-UP*4.4,here+UP*1.08,.24,.22,WOOD,5,true)
			_pillar(here+UP*.78,here+UP*.94,.24,.24,IVORY,5)
		var sag := 0.19*(s%2)
		for height: float in [.99,.54]:
			var p := here+UP*(height-sag)
			var q := b+R*(k*4.32)+UP*(height-.19+sag)
			_quad(p,q,q-UP*.083,p-UP*.083,Color("f1ba76"))
			_quad(p-R*.043,p+R*.043,q+R*.043,q-R*.043,Color("e1ad62"))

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
	if s%3==0 and s>=9:
		var h := _r(3.0,8.0)
		_stone(_site(s,-_r(12,19))-UP*2.0,_r(3,5.4),h+2.0,ROCK.darkened(_r(-.04,.23)))
		_tree(_site(s,-_r(9,15)),_r(4.7,8.8))
	for k: int in [-1,1]:
		var side := float(k)
		if s%2==0:
			_fern(_site(s,side*_r(5.16,6.42)),_r(.6,1.18),s%4==0)
			if _r()<.65:
				var w := _r(.18,.8)
				_stone(_site(s+.45,side*_r(5.6,6.5))-UP*.12,w,w*_r(.63,1.64),ROCK.darkened(_r(.11,.42)),5)
		var dense := (s>=31 and s<78) or (s>=90 and s<107)
		if k<0 and s<7:
			if s==-29 or s==4:
				_palm(_site(s,-6.9),6.4,1.0)
			continue
		if k==1 and (s<15 or s>=189):
			continue
		if dense and s%4==0:
			_tree(_site(s,side*_r(10.0,11.8) if k>0 else -_r(6.6,8.2)),_r(6.6,9.3))
		elif (s+2*k)%12==0 and s<198:
			_palm(_site(s,side*_r(9.8,10.6) if k>0 else -_r(6.6,8.5)),_r(6.15,8.55),-side)
		if s%6==0 and (k<0 or dense):
			_stone(_site(s,side*_r(6.7,8.0))-UP*.37,1.23,_r(1.46,2.36),PINE.lightened(_r(.02,.2)),6)
		if s%18==0 and s<200:
			_waymark(_site(s+.9,side*5.58),side)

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
	var left := _path(s,-4.86)
	var right := _path(s,4.86)
	var finish := s==200.0
	for p: Vector3 in [left,right]:
		_pillar(p-UP*.35,p+UP*5.93,.25,.19,WOOD,6)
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
			var p := _path(s,d*4.46)
			_pillar(p-UP*.38,p+UP*1.95,.088,.071,NAVY,5)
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
	_batch("Lagoon",true)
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
	_foam.position = Vector3(.34*sin(_time*.48),.013*sin(_time*.74),.27*sin(_time*1.12))
	_boat.rotation.z = .047*sin(_time*1.64)
	_boat.position.y = .056*sin(_time*1.84)
	_gulls.position = Vector3(7+7.5*sin(_time*.29),9.2+sin(_time*.9),-25-_time*3.68)
	if _time>74:
		_time = 0

func _ready() -> void:
	_rng.seed = 30714
	for material in [_earth,_sky]:
		material.vertex_color_use_as_albedo = true
		material.vertex_color_is_srgb = true
		material.roughness = 1.0
		material.cull_mode = BaseMaterial3D.CULL_DISABLED
	_sky.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_ocean()
	# Short sections keep the dense forest behind the camera out of the draw list.
	for start in range(-32,224,32):
		for s in range(start,start+32):
			if s>=122 and s<148:
				_bridge(s)
			else:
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
