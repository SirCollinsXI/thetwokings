extends Node3D
# One batched mesh per material. Angles start on the positive X axis.
var rng := RandomNumberGenerator.new()
var pts := PackedVector3Array()
var ns := PackedVector3Array()
var cs := PackedColorArray()
var surf: MeshInstance3D
var smoke: Array[MeshInstance3D] = []
var trees: Array[MeshInstance3D] = []
var volcano: Array[MeshInstance3D] = []
var clock := 0.0
const CENTER := Vector3(-1.5, 0, 0)
const SEA := -.83
const PEAK := Vector3(-3.15, 0, -8.65)
const UP := Vector3.UP

func _tri(a: Vector3,b: Vector3,c: Vector3,col: Color) -> void:
	var n := (c-a).cross(b-a).normalized()
	pts.append(a); pts.append(b); pts.append(c)
	ns.append(n); ns.append(n); ns.append(n)
	cs.append(col); cs.append(col); cs.append(col)

func _quad(a: Vector3,b: Vector3,c: Vector3,d: Vector3,col: Color) -> void:
	_tri(a,b,c,col)
	_tri(a,c,d,col)

func _batch(title: String,lit: bool = true) -> MeshInstance3D:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = pts
	arrays[Mesh.ARRAY_NORMAL] = ns
	arrays[Mesh.ARRAY_COLOR] = cs
	var obj := MeshInstance3D.new()
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.vertex_color_is_srgb = true
	mat.roughness = 1.0
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	if not lit:
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		obj.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	mesh.surface_set_material(0,mat)
	obj.mesh = mesh
	obj.name = title
	add_child(obj)
	pts = PackedVector3Array(); ns = PackedVector3Array(); cs = PackedColorArray()
	return obj

func _dir(a: float) -> Vector3:
	return Vector3(cos(a),0,sin(a))

func _r(a: float,b: float) -> float:
	return rng.randf_range(a,b)

func _ring(o: Vector3,r: float,k: int,phase: float = 0.0) -> PackedVector3Array:
	var ring := PackedVector3Array()
	for i in k:
		ring.append(o + _dir(phase+TAU*i/k)*r)
	return ring

func _strip(inner: PackedVector3Array,outer: PackedVector3Array,c: Color,noise: float = .04) -> void:
	for i in inner.size():
		var j := (i+1)%inner.size()
		_quad(inner[i],outer[i],outer[j],inner[j],c.darkened(_r(-noise,noise)))

func _cap(o: Vector3,ring: PackedVector3Array,c: Color) -> void:
	for i in ring.size():
		_tri(o,ring[i],ring[(i+1)%ring.size()],c)

func _rock(o: Vector3,w: float,h: float,c: Color,k: int = 6) -> void:
	var phase := _r(0,TAU)
	var d := _dir(phase)*w*.16
	var r := _ring(o,w,k,phase)
	var mid := _ring(o+UP*h*.47+d,w*.86,k,phase+.2)
	var peak := _ring(o+UP*h*.91+d,w*.46,k,phase+.4)
	for i in k:
		mid[i].y += h*_r(-.19,.18)
		peak[i].y += h*_r(-.12,.08)
	_strip(mid,r,c.darkened(.16),.15)
	_strip(peak,mid,c,.09)
	_cap(o+UP*h+d,peak,c.lightened(.11))

func _island() -> void:
	var edge := PackedVector3Array()
	var k := 56
	for i in k:
		var v := _dir(i*TAU/k)
		var rad := pow(pow(absf(v.x),4.0)+pow(absf(v.z),4.0),-.25)
		edge.append(v*Vector3(7.5,1,4.35)*rad*_r(.963,1.03))
	var prev := PackedVector3Array()
	for band in [
		[.48,0.0,"8dbe59"],[.83,0.0,"8cbd56"],[.975,0.0,"7fb550"],
		[1.0,-.12,"77a94a"],[1.006,-.28,"516e48"],[1.02,-.52,"795c49"],
		[1.15,-.65,"f6ce83"],[1.19,-.76,"efb870"],[1.22,-.91,"c78151"]]:
		var next := PackedVector3Array()
		for i in k:
			var p := edge[i]
			if band[0] > 1.04:
				p *= 1.0+.026*sin(TAU*i/k*6.0)
			next.append(CENTER + p*float(band[0]) + UP*float(band[1]))
		if prev.is_empty():
			_cap(CENTER,next,Color(band[2]))
		else:
			_strip(prev,next,Color(band[2]),.023)
		prev = next
	# Sandy track from the western pass, tapered as it reaches the building site.
	var t := [Vector3(-8.39,.004,-.72),Vector3(-7.0,.004,-.21),Vector3(-5.4,.004,.1),Vector3(-4.42,.004,-.22),Vector3(-3.58,.004,0),Vector3(-2.54,.004,.1)]
	for i in t.size()-1:
		var l := Vector3.BACK*(.89-i*.105)
		var r := l-Vector3.BACK*.105
		_quad(t[i]-l,t[i+1]-r,t[i+1]+r,t[i]+l,Color("d7b160").lerp(Color("a3bc5c"),i*.18))
	# Blended shoulders mark the approach without a hard road edge.
	for i in t.size()-1:
		for side in [-1,1]:
			var p: Vector3 = t[i]+Vector3.BACK*side*(.89-i*.105)
			var q: Vector3 = t[i+1]+Vector3.BACK*side*(.89-(i+1)*.105)
			var m: Vector3 = p.lerp(q,.35+.12*sin(2.4*i))+Vector3.BACK*side*(.15+.09*sin(i*1.1))
			_tri(p,m,q,Color("c9b562").lerp(Color("a3bc5c"),i*.16))
	for i in 145:
		var p := CENTER+Vector3(_r(-6.6,6.6),.007,_r(-3.9,3.9))
		if absf(p.z) < 2.7 and p.x > -2.72 and p.x < 2.72: continue
		var d := _dir(_r(0,TAU))*_r(.045,.15)
		var s := Vector3(-d.z,0,d.x)*.53
		_quad(p-d,p-s,p+d,p+s,Color("d2d472") if i%2 else Color("75a649"))
	for i in k:
		var root := CENTER+edge[i]*.925
		if absf(root.z)<2.9 and absf(root.x+1.5)<6.6: continue
		if i%6 < 3 or root.z < -2.8:
			var s := _r(.31,.78)
			_rock(CENTER+edge[i]*1.07-UP*.76,s,s*_r(1.05,2.1),Color("5a6370"))
			_rock(CENTER+edge[i]*1.16-UP*.79,s*.61,s*.78,Color("75808a"),5)
		if i%3 > 0 and absf(root.z) > 3.08:
			_bush(root,_r(.32,.68))
		if i%2 == 0:
			_rock(CENTER+edge[i]*1.09-UP*.64,_r(.09,.16),.13,Color("ae8165"),5)
	# Outlying volcanic stacks in the distance.
	for i in 12:
		var a := i*TAU/12.0
		var p := _dir(a)*_r(19,31)+UP*(SEA-.04)
		var h := _r(1.2,3.35)
		_rock(p,2.4,h,Color("517980"),7)
		_rock(p+_dir(a+1.5)*1.7,1.6,h*.66,Color("46707b"))
		_rock(p+UP*(h*.89),1,.38,Color("6fa16b"))

func _bush(o: Vector3,s: float) -> void:
	for j in 9:
		var d := _dir(j*2.39)
		var w := Vector3(d.z,0,-d.x)*s*.18
		var tip := o+(d*_r(.43,1.0)+UP*_r(.38,1.0))*s
		var m := o.lerp(tip,.51)+UP*s*.14
		var c := Color("21875b").lerp(Color("aad644"),_r(0,.82))
		_quad(o,m+w,tip,m-w,c)
	if rng.randf() < .36:
		_rock(o+UP*s*.39,s*.2,s*.32,Color("ff7c37"),5)

func _palm(o: Vector3,height: float,sway: float) -> void:
	var d := _dir(sway)
	var ring := _ring(Vector3.ZERO,height*.065,7)
	var p := Vector3.ZERO
	for i in 8:
		var k := (i+1)/8.0
		p = (d*(.32*k-.125*k*k)+UP*k)*height
		var r := _ring(p,height*(.064-.033*k),7)
		_strip(r,ring,Color("855338") if i%2 else Color("a96d40"))
		ring = r
	for i in 10:
		var a := i*2.4
		var dir := _dir(a)
		var crosswise := _dir(a+PI*.5)
		var length := _r(.42,.58)*height
		var c := Color("23855a").lerp(Color("97d834"),.08+i*.083)
		var tilt := i*.066-.35
		var last := p
		var l := p
		var r := p
		for j in 7:
			var k := (j+1.0)/7.0
			var mid := p+(dir*k+UP*(tilt*k+.29*sin(PI*k)))*length
			var w := length*.205*sin(PI*k)*(.71 if j%2 else 1.0)
			var left := mid-crosswise*w-UP*w*.55
			var right := mid+crosswise*w-UP*w*.55
			_quad(last,mid,right,r,c.darkened(.10))
			_quad(l,left,mid,last,c)
			l = left; r = right; last = mid
	for i in 3:
		_rock(p+_dir(i*2.1)*.16-UP*.27,.13,.25,Color("8a5329"),5)
	var tree := _batch("Coconut")
	tree.position = o
	trees.append(tree)

func _volcano() -> void:
	var k := 17
	var bands := []
	for band in [[3.68,-1.03],[2.67,.54],[1.94,1.37],[1.04,3.02],[.74,2.86]]:
		var ring := _ring(PEAK+UP*float(band[1]),band[0],k)
		for j in k:
			ring[j].y += _r(-.14,.16)
			ring[j] += _dir(TAU*j/k)*_r(-.1,.1)
		bands.append(ring)
	for j in 4:
		_strip(bands[j+1],bands[j],Color(["484755","514450","463845","a83c31"][j]),.13)
	volcano.append(_batch("Lava rock"))
	_cap(PEAK+UP*2.93,bands[4],Color("ffbb3c"))
	for j in [1,3,6,9,13,16]:
		var p: Vector3 = bands[4][j]
		var side := _dir(TAU*j/k+PI*.5)
		var out := _dir(TAU*j/k)
		var w := side*.09
		for r in [3,2,1,0]:
			var q: Vector3 = bands[r][j]+out*.037+UP*.036
			var halfway := p.lerp(q,.47)+side*_r(-.17,.17)+out*.015
			var w2 := side*_r(.063,.15)
			for s in [1.0,.42]:
				var c := Color("ff591e") if s == 1.0 else Color("ffb537")
				var off := (UP+out)*(.019 if s < .5 else 0.0)
				_quad(p-w*s+off,p+w*s+off,halfway+w2*s+off,halfway-w2*s+off,c)
				_quad(halfway-w2*s+off,halfway+w2*s+off,q+w2*s+off,q-w2*s+off,c)
			w = w2; p = q
			if r == 1 and j%2 == 0: break
	volcano.append(_batch("Molten lava",false))
	for i in 6:
		_rock(-UP*.68,.83,1.42,Color("716372").lerp(Color("c6bbc0"),i*.12))
		var puff := _batch("Steam")
		puff.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		smoke.append(puff)
		volcano.append(puff)

func _sea() -> void:
	var o := CENTER+UP*SEA
	var prev := PackedVector3Array()
	for band in [[1.155,"7af3da"],[1.23,"70e7cc"],[1.37,"41d7ca"],[1.58,"29c6c7"],[2.15,"12acbb"],[4.9,"0789a8"],[22.0,"107b9e"]]:
		var next := PackedVector3Array()
		for i in 64:
			var v := _dir(i*TAU/64)
			var rad := pow(pow(absf(v.x),4.0)+pow(absf(v.z),4.0),-.25)
			next.append(o+v*Vector3(7.5,1,4.35)*rad*(float(band[0])+.029*sin(TAU*i/64*6.0)))
		if prev.is_empty():
			_cap(o,next,Color(band[1]))
		else:
			_strip(prev,next,Color(band[1]),.02)
		prev = next
	_batch("Lagoon",false)
	for i in 98:
		var a := i*TAU/98
		var d := _dir(a)
		var rad := pow(pow(absf(d.x),4.0)+pow(absf(d.z),4.0),-.25)
		var p := o+d*Vector3(7.5,1,4.35)*rad*(_r(1.185,1.235)+.035*sin(a*6.0))+UP*.042
		var span := Vector3(-d.z,0,d.x)*_r(.18,.5)
		_quad(p-span,p+d*.11,p+span,p-d*.13,Color("d1fff0"))
	for i in 230:
		var p := o+_dir(_r(0,TAU))*_r(5.4,22)+UP*.049
		var span := Vector3.RIGHT*_r(.15,.64)
		_quad(p-span,p+Vector3.FORWARD*.05,p+span,p+Vector3.BACK*.05,Color("97f7ea") if i%4 == 0 else Color("4ccdd6"))
	surf = _batch("Surf",false)

func _ready() -> void:
	rng.seed = 749823
	_island()
	_batch("Caldera")
	_palm(Vector3(-7.09,-.03,-2.61),2.93,2.1)
	_palm(Vector3(-5.45,0,-3.6),2.15,3.8)
	_palm(Vector3(3.35,0,-3.47),2.82,-.5)
	_palm(Vector3(5.45,0,-1.24),2.06,1.9)
	_palm(Vector3(-7.42,0,2.73),1.82,3.1)
	_volcano()
	_sea()
	_process(0.0)

func _process(dt: float) -> void:
	clock += dt
	surf.position = Vector3(sin(clock*.72)*.08,sin(clock*1.35)*.028,cos(clock)*.115)
	for i in smoke.size():
		var t := fposmod(clock*.155+i/6.0,1.0)
		var s := .035+.88*pow(maxf(sin(t*PI),.0),.64)
		smoke[i].scale = Vector3.ONE*s
		smoke[i].position = PEAK+Vector3(1.82*t*t+.115*sin(clock+t*7.0),3.0+3.75*t,-t)
	var cam := get_viewport().get_camera_3d()
	if cam:
		var front := cam.global_position-CENTER
		front.y = 0.0
		front = front.normalized()
		var clear := front.dot((PEAK-CENTER).normalized()) < .80 or cam.global_position.y > 7.5
		for part in volcano:
			part.visible = clear
		for tree in trees:
			tree.visible = front.dot((tree.position-CENTER).normalized()) < .86
