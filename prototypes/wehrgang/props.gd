extends Node3D
var paint=StandardMaterial3D.new()
var blocks=[]
var tile=Node3D.new()
var v=PackedVector3Array()
var ns=PackedVector3Array()
var cs=PackedColorArray()
func _ready():
	paint.vertex_color_use_as_albedo=true
	paint.vertex_color_is_srgb=true
	paint.cull_mode=BaseMaterial3D.CULL_DISABLED
	paint.roughness=.86
	for k in 3: blocks.append(brick(k))
	for i in 3:
		slab(Vector3(0,0,(i-1)*.321),Vector3(.961,.963,.305),Color(["c67733","eb9e48","d98a40"][i]))
	for i in [-1,1]:
		slab(Vector3(.31*i,0,0),Vector3(.109,.997,.986),Color("66452e"))
		for j in [-1,1]:
			slab(Vector3(.31*i,.492,j*.32),Vector3(.072,.026,.067),Color("ffcd71"))
	blocks.append(bake())
	add_child(tile)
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

func make_block(p:Vector3,mat:int) -> MeshInstance3D:
	var b=MeshInstance3D.new()
	b.mesh=blocks[mat]
	b.position=p
	tile.add_child(b)
	return b
