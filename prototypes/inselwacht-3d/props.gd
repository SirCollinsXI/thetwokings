extends Node3D
var paint=StandardMaterial3D.new()
var mats={}
var blocks=[]
var grid=Node3D.new()
var egg=Node3D.new()
var tile=Node3D.new()
var v=PackedVector3Array()
var ns=PackedVector3Array()
var cs=PackedColorArray()
var route=Node3D.new()

func _ready():
	paint.vertex_color_use_as_albedo=true
	paint.vertex_color_is_srgb=true
	paint.cull_mode=BaseMaterial3D.CULL_DISABLED
	paint.roughness=.87
	for k in 3: blocks.append(brick(k))
	add_child(grid)
	add_child(tile)
	add_child(egg)
	add_child(route)
	egg.position=Vector3(3.64,0,0)
	build_egg()
	for x in range(-2,3):
		for z in range(-2,3):
			var c=Vector3(x,.015,z)
			var col=Color("82bc8a") if abs(z)>1 else Color("e5b969")
			slab(c,Vector3(.986,.025,.986),col)
			slab(c+Vector3.UP*.016,Vector3(.908,.03,.908),Color("488565") if abs(z)>1 else Color("a17645"))
			if abs(z)<=1:
				arrow(c+Vector3.UP*.047,.16,Color("ffdb83"))
	for z in range(-1,2): arrow(Vector3(-2.87,.05,z),.25,Color("ffba32"))
	flush(grid)
	for n in 5: arrow(Vector3(n-2,.06,0),.24,Color("fff1a0"))
	flush(route)
	route.hide()

func arrow(p:Vector3,s:float,c:Color):
	for d in [-1,1]:
		var a=p+Vector3(s,0,0)
		var b=p+Vector3(-s,0,d*s)
		var f=p+Vector3(-.06*s,0,0)
		var e=p+Vector3(-s,0,.4*d*s)
		if d==1: quad(f,e,b,a,c,Vector3.UP)
		else: quad(a,b,e,f,c,Vector3.UP)

func tri(a:Vector3,b:Vector3,d:Vector3,c:Color,normal:Vector3):
	v.append_array([a,b,d])
	for i in 3:
		ns.append(normal)
		cs.append(c)

func quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,col:Color,normal:Vector3):
	tri(a,b,c,col,normal)
	tri(c,d,a,col,normal)

func slab(p:Vector3,dim:Vector3,c:Color,turn:=0.0):
	var rot=Basis(Vector3.UP,turn)
	for j in 3:
		var r=rot[j]*dim[j]*.5
		var u=rot[(j+1)%3]*dim[(j+1)%3]*.5
		var w=rot[(j+2)%3]*dim[(j+2)%3]*.5
		for d in [-1,1]:
			var q=p+r*d
			quad(q-u-w*d,q-u+w*d,q+u+w*d,q+u-w*d,c,rot[j]*d)

func bake() -> ArrayMesh:
	var a=[]
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX]=v
	a[Mesh.ARRAY_NORMAL]=ns
	a[Mesh.ARRAY_COLOR]=cs
	var m=ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
	m.surface_set_material(0,paint)
	v.clear()
	ns.clear()
	cs.clear()
	return m

func flush(parent):
	var mi=MeshInstance3D.new()
	mi.mesh=bake()
	parent.add_child(mi)
	return mi

func brick(k:int):
	var main=Color(["ad5d37","8095a1","374d69"][k])
	var accent=Color(["d88948","b4c7c7","86adc7"][k])
	slab(Vector3.ZERO,Vector3(.952,.95,.952),main)
	slab(Vector3(0,.468,0),Vector3(.91,.044,.91),accent)
	if k==0:
		slab(Vector3(0,.32,0),Vector3(.962,.11,.962),Color("c97844"))
		for i in 4:
			var dir=Vector3.RIGHT.rotated(Vector3.UP,i*PI/2)
			for j in 4:
				slab(dir*.477+Vector3.UP*(.16-.38*(j%2))+dir.cross(Vector3.UP)*(-.31+j*.18),Vector3(.014,.093,.13),main.darkened(.19) if j==1 else accent,i*PI/2)
	if k==1:
		color_band(0,.043,main.darkened(.35))
		for i in 4:
			var dir=Vector3.RIGHT.rotated(Vector3.UP,i*PI/2)
			slab(dir*.473+Vector3.UP*.222+dir.cross(Vector3.UP)*.16,Vector3(.011,.427,.03),main.darkened(.33),i*PI/2)
			slab(dir*.476-Vector3.UP*.246-dir.cross(Vector3.UP)*.17,Vector3(.01,.44,.03),main.darkened(.33),i*PI/2)
	if k==2:
		for d in [-1,1]:
			color_band(.365*d,.105,accent)
			slab(Vector3(.30*d,.481,0),Vector3(.093,.027,.93),main.lightened(.1))
			for j in [-1,1]:
				slab(Vector3(.447*d,0,.447*j),Vector3(.078,.91,.078),Color("f7ad4c"))
	return bake()

func color_band(y,h,c):
	slab(Vector3(0,y,0),Vector3(.964,h,.964),c)

func shape(p:Vector3,dim:Vector3,c:Color,rot:=Vector3.ZERO):
	var mi=MeshInstance3D.new()
	var ball=SphereMesh.new()
	ball.radius=.5
	ball.height=1.0
	ball.radial_segments=12
	ball.rings=7
	mi.mesh=ball
	mi.scale=dim
	mi.rotation=rot
	mi.position=p
	if not mats.has(c):
		var m=StandardMaterial3D.new()
		m.albedo_color=c
		m.roughness=.74
		mats[c]=m
	mi.material_override=mats[c]
	egg.add_child(mi)

func build_egg():
	for j in 25:
		var a=j*TAU/25
		slab(Vector3(.69*cos(a),.13+.037*sin(j*4),.69*sin(a)),Vector3(.16,.18,.58),Color(["94441c","cd7931","ffbb4e"][j%3]),-a+.24)
	flush(egg)
	shape(Vector3(0,.23,0),Vector3(1.37,.38,1.37),Color("ffa629"))
	shape(Vector3(0,.9,0),Vector3(.99,1.43,.99),Color("fff5cb"))
	for i in 11:
		var a=i*TAU/11
		var dy=[-.29,.17,.41][i%3]
		var r=.485*sqrt(1-dy*dy/.511)
		var s=.15 if i%2 else .21
		shape(Vector3(cos(a)*r,.9+dy,sin(a)*r),Vector3(.047,s*1.14,s),Color("109d96"),Vector3(0,-a,dy*1.22))

func make_block(p:Vector3,mat:int) -> MeshInstance3D:
	var b=MeshInstance3D.new()
	b.mesh=blocks[mat]
	b.position=p
	tile.add_child(b)
	return b
