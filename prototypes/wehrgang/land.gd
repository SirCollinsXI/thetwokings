extends Node3D
# The land and all fixed masonry share a single coordinate system. The
# illustrator on the island batches each group into a vertex-coloured mesh.
const UP := Vector3.UP
const EAST := Vector3.RIGHT
const SOUTH := Vector3.BACK
const HULL := Vector3(3.8,-.83,5.5)
const TARGET := Vector3(-1,1.5,0)
var isle := preload("res://island.gd").new()
var boat: MeshInstance3D
var gun: MeshInstance3D
var banner: MeshInstance3D
var barrel_axis := Vector3.FORWARD
var tip := Vector3.ZERO
var muzzle: Vector3:
	get:
		return gun.to_global(tip) if is_instance_valid(gun) else HULL
var age := 0.0

func _box(p: Vector3, dims: Vector3, c: Color, b := Basis.IDENTITY) -> void:
	for i in 3:
		var j := (i+1)%3
		var k := (i+2)%3
		var a := b[j]*dims[j]*.5
		var h := b[k]*dims[k]*.5
		for side in [-1,1]:
			var q: Vector3 = p+b[i]*(dims[i]*.5*side)
			var u: Vector3 = a*side
			isle._quad(q-u-h,q-u+h,q+u+h,q+u-h,c)

func _plate(p: Vector3,w: float,d: float,c: Color) -> void:
	var a := EAST*w*.5
	var b := SOUTH*d*.5
	isle._quad(p-a-b,p+a-b,p+a+b,p-a+b,c)

func _pipe(a: Vector3,b: Vector3,r: float,s: float,c: Color,n: int = 9) -> void:
	var dir := (b-a).normalized()
	var x := dir.cross(UP if absf(dir.y)<.8 else SOUTH).normalized()
	var y := x.cross(dir)
	var base := PackedVector3Array()
	var top := PackedVector3Array()
	for i in n:
		var axis := x*cos(i*TAU/n)+y*sin(i*TAU/n)
		base.append(a+axis*r)
		top.append(b+axis*s)
	isle._strip(top,base,c,.015)
	isle._cap(b,top,c)
	base.reverse()
	isle._cap(a,base,c)

func _road() -> void:
	# Two shallow approaches connect the end of the asphalt to the beaches.
	_box(Vector3(0,-.071,0),Vector3(1.13,.159,9.12),Color("2c4354"))
	for i in [-1,1]:
		_plate(Vector3(i*.488,.020,0),.067,9.0,Color("ffc34e"))
		_plate(Vector3(i*.417,.021,0),.023,8.96,Color("ffe7a7"))
		for j in range(-4,5):
			_plate(Vector3(i*.345,.022,j+.18),.033,.32,Color("f1e9d7"))
	for j in range(-4,5):
		_plate(Vector3(0,.015,j),.90,.954,Color("495f72") if j%2==0 else Color("506579"))
		if j>-4:
			for i in [-1,1]:
				var p := Vector3(0,.023,j-.12)
				var d := Vector3(i*.214,0,.166)
				isle._quad(p,p+d,p+d+SOUTH*.084,p+SOUTH*.084,Color("fff3cf"))
	for i in range(-4,4):
		_plate(Vector3(.10*(i+.5),.024,-3.12),.10,.10,Color("fff8df") if i%2 else Color("1f3241"))
		_plate(Vector3(.10*(i+.5),.024,-3.22),.10,.10,Color("1f3241") if i%2 else Color("fff8df"))
	for x in [-2,-1,1,2]:
		for z in range(-2,3):
			if absi(x)==2 and z==0: continue
			var p := Vector3(x,.009,z)
			_plate(p,.975,.975,Color("2e7770"))
			_plate(p+UP*.006,.923,.923,Color("72ac7a") if (x+z)%2 else Color("7db681"))
			for dx in [-1,1]:
				for dz in [-1,1]:
					var corner := p+Vector3(.442*dx,.011,.442*dz)
					_plate(corner-EAST*.064*dx,.174,.046,Color("ffe795"))
					_plate(corner-SOUTH*.064*dz,.046,.174,Color("ffe795"))
			_plate(p+UP*.011,.21,.038,Color("eae9ae"))
			_plate(p+UP*.011,.038,.21,Color("eae9ae"))
	# Stone bollards outside the building zone.
	for side in [-1,1]:
		for z in [-4.06,-2.86,2.86,4.06]:
			var p := Vector3(.80*side,.0,z)
			_box(p+UP*.16,Vector3(.17,.32,.17),Color("f3d9ac"))
			_box(p+UP*.245,Vector3(.176,.096,.176),Color("394352"))
			_box(p+UP*.34,Vector3(.20,.045,.20),Color("efa738"))

func _arch(c: Vector3, normal: Vector3, w: float, h: float, paint: Color) -> void:
	var x := UP.cross(normal)
	var top := c+UP*(h-w)
	isle._quad(c-x*w,c-x*w+UP*(h-w),top+x*w,c+x*w,paint)
	for j in 8:
		var a := PI*j/8
		var b := a+PI/8
		isle._tri(top,top+(x*cos(b)+UP*sin(b))*w,top+(x*cos(a)+UP*sin(a))*w,paint)

func _tower(side: int) -> void:
	var x := side*2.5
	var base := Vector3(x,0,0)
	var cream := Color("ffe6af")
	var chalk := Color("d7c6a5")
	var slate := Color("495568")
	_box(base+UP*1.485,Vector3(1.932,2.96,.955),Color("6d6c6e"))
	for row in 7:
		var y := .366+row*.346
		var gx: Array = [-.985,-.50,0.,.50,.985] if row%2 else [-.985,-.734,-.23,.25,.746,.985]
		for col in gx.size()-1:
			var width: float = gx[col+1]-gx[col]-.016
			var pos := Vector3(gx[col]+.008+width*.5,y,0)
			var stone := Color("b0a599").lerp(chalk,isle._r(.02,.94))
			_box(base+pos,Vector3(width,.329,.985),stone)
	for pair in [[.065,.13,slate],[.16,.06,chalk],[2.60,.118,slate],[2.701,.084,Color("bb8759")],[2.914,.172,cream]]:
		_box(base+UP*float(pair[0]),Vector3(1.998,pair[1],.998),pair[2])
	for i in 7:
		_box(base+Vector3((i-3)*.286,2.786,0),Vector3(.174,.121,.995),slate)
	for i in [-1,1]:
		var n: Vector3 = SOUTH*i
		# Arrow slits and a red or teal pennon bearing a gold crown.
		for dx in [-.617,.617]:
			var w := base+Vector3(dx,1.19,i*.5)
			_arch(w,n,.167,.83,cream)
			_arch(w+n*.006+UP*.05,n,.105,.718,slate)
			_arch(w+n*.013+UP*.08,n,.077,.63,Color("283542"))
			_box(w+n*.009,Vector3(.39,.074,.05),chalk)
		var shield := base+n*.515+UP*1.76
		var red := Color("d94c37") if side>0 else Color("147b87")
		_box(shield,Vector3(.554,1.12,.044),red)
		isle._tri(shield+n*.022+Vector3(-.278,-.55,0),shield+n*.022+Vector3(.278,-.55,0),shield+n*.022-UP*.81,red)
		_pipe(shield+Vector3(-.386,.58,0),shield+Vector3(.386,.58,0),.048,.048,Color("855132"))
		var icon := shield+n*.027+UP*.02
		var gold := Color("ffcd52")
		_box(icon-UP*.127,Vector3(.32,.048,.009),gold)
		for j in range(-1,2):
			var t := icon+EAST*j*.104
			isle._tri(t-EAST*.078-UP*.078,t+EAST*.078-UP*.078,t+EAST*.07*j+UP*(.24-.065*absf(j)),gold)
		var edge: Vector3 = base+EAST*i*.503
		_plate(edge+UP*3.003,.94,.927,Color("e9cf9c") if side<0 else Color("ffcb61"))
		for z in [-.382,.382]:
			_plate(edge+Vector3(0,3.007,z),.75,.043,Color("fff4d3"))
		var face: Vector3 = base+EAST*.50*i
		_arch(face+Vector3(.5*i,1.21,0),EAST*i,.17,.885,cream)
		_arch(face+Vector3(.508*i,1.25,0),EAST*i,.106,.735,slate)
		_arch(face+Vector3(.514*i,1.29,0),EAST*i,.072,.624,Color("283542"))

func _goal() -> void:
	var p := Vector3(3.45,3,.0)
	var brass := Color("ffba36")
	_pipe(p,p+UP*1.67,.045,.032,Color("824428"))
	_pipe(p+UP*1.66,p+UP*1.74,.092,.057,brass)
	_pipe(p,p+UP*.11,.125,.095,brass)
	isle._batch("Road, towers and stonework")
	var a := Vector3.ZERO
	var b := Vector3(.70,-.06,.16)
	var c := Vector3(.70,-.64,.16)
	var d := Vector3(.0,-.58,0)
	var e := Vector3(1.09,-.18,.025)
	var f := Vector3(1.09,-.765,.025)
	isle._quad(a-UP*.075,b-UP*.075,c+UP*.075,d+UP*.075,Color("f0472b"))
	isle._quad(b-UP*.075,e-UP*.075,f+UP*.075,c+UP*.075,Color("d43624"))
	isle._quad(a,b,b-UP*.075,a-UP*.075,brass)
	isle._quad(b,e,e-UP*.075,b-UP*.075,brass)
	isle._quad(c,d,d+UP*.075,c+UP*.075,brass)
	isle._quad(f,c,c+UP*.075,f+UP*.075,brass)
	var u := Vector3(.35,-.32,.08)
	var w := Vector3(.171,-.014,.039)
	for facing in [-1,1]:
		var offset: Vector3 = u+SOUTH*.008*facing
		isle._quad(offset+UP*.196,offset+w,offset-UP*.196,offset-w,Color("ffe074"))
	banner = isle._batch("Beacon")
	banner.position = p+UP*1.58

func _hull_outline(y: float,factor: float) -> PackedVector3Array:
	var outline := PackedVector3Array()
	for point in [Vector2(1.36,.00),Vector2(.94,.44),Vector2(.3,.57),Vector2(-.76,.57),Vector2(-1.16,.38),Vector2(-1.16,-.38),Vector2(-.76,-.57),Vector2(.30,-.57),Vector2(.94,-.44)]:
		var sheer := maxf(absf(point.x)-.78,0.)*.29
		outline.append(Vector3(point.x*factor,y+sheer,point.y*factor))
	return outline

func _privateer() -> void:
	var dark := Color("392839")
	var oak := Color("a9562e")
	var brass := Color("ffc458")
	var bone := Color("fff3d4")
	var navy := Color("233249")
	var prev := _hull_outline(-.31,.60)
	for band in [[.02,.85,Color("652c34")],[.29,.98,oak],[.36,1.00,brass],[.52,1.016,Color("64362c")],[.58,1.01,brass],[.60,.91,Color("a86533")]]:
		var ring := _hull_outline(band[0],band[1])
		isle._strip(ring,prev,band[2])
		prev = ring
	isle._cap(UP*.6,prev,Color("b77743"))
	for i in [-1,1]:
		for j in 3:
			var p := Vector3(-.60+j*.37,.195,i*.56)
			_pipe(p,p+SOUTH*.036*i,.107,.116,brass,8)
			_pipe(p+SOUTH*.036*i,p+SOUTH*.041*i,.072,.072,navy,8)
		for j in [-1,0,1]:
			var p := Vector3(j*.75,.58,i*.546)
			_box(p+UP*.09,Vector3(.095,.23,.095),dark)
			_box(p+UP*.22,Vector3(.11,.06,.11),brass)
		_pipe(Vector3(-.75,.738,i*.55),Vector3(.75,.738,i*.55),.038,.036,oak,7)
	# Mast, rigging and a black square sail with crossed bones.
	var mast := Vector3(-.616,.625,.245)
	_pipe(mast,mast+UP*1.7,.062,.032,oak)
	_pipe(mast+UP*1.65,mast+UP*1.76,.092,.055,brass)
	_pipe(mast+UP*1.57-EAST*.62,mast+UP*1.57+EAST*.62,.048,.036,oak)
	for i in [-1,1]:
		_pipe(mast+UP*1.41,Vector3(i*.93,.70,.47),.013,.014,Color("d5ab76"),4)
	var sail := mast+UP*1.10+SOUTH*.068
	_box(sail,Vector3(1.02,.86,.036),navy)
	for i in [-1,1]:
		_box(sail+UP*.39*i,Vector3(1.03,.073,.04),Color("e44332"))
		var line := sail+SOUTH*.036-UP*.129
		var d := Vector3(.247,.105*i,0)
		_pipe(line-d,line+d,.025,.025,bone,5)
		for sign_ in [-1,1]:
			_pipe(line+d*sign_,line+d*sign_+SOUTH*.019,.046,.048,bone,6)
	_pipe(sail+UP*.112,sail+UP*.112+SOUTH*.043,.168,.168,bone,10)
	for i in [-1,1]:
		var eye := sail+Vector3(i*.064,.106,.045)
		_pipe(eye,eye+SOUTH*.01,.045,.046,navy,7)
	_box(sail+Vector3(0,-.041,.033),Vector3(.15,.077,.034),bone)
	_box(Vector3(.43,.746,-.23),Vector3(.618,.28,.59),oak)
	for i in [-1,1]:
		_box(Vector3(.43+.29*i,.853,-.24),Vector3(.102,.466,.64),Color("894535"))
		_pipe(Vector3(.43+i*.337,.953,-.28),Vector3(.43+i*.363,.953,-.28),.085,.085,brass)
	boat = isle._batch("The copper gull")
	boat.position = HULL
	boat.rotation.y = atan2(HULL.x-TARGET.x,HULL.z-TARGET.z)+.23
	var origin := Vector3(.43,.978,-.27)
	barrel_axis = (boat.to_local(TARGET)-origin).normalized()
	var back := origin-barrel_axis*.29
	tip = origin+barrel_axis*.82
	_pipe(back,tip,.217,.151,navy,11)
	_pipe(back-barrel_axis*.04,back+barrel_axis*.09,.213,.231,dark,11)
	_pipe(origin+barrel_axis*.17,origin+barrel_axis*.232,.21,.206,brass,11)
	_pipe(tip-barrel_axis*.15,tip,.20,.197,brass,11)
	_pipe(tip,tip+barrel_axis*.012,.127,.123,Color("111322"),11)
	gun = isle._batch("Culverin")
	gun.reparent(boat,false)

func _ready() -> void:
	add_child(isle)
	_road()
	_tower(-1)
	_tower(1)
	_goal()
	_privateer()
	_process(0.0)

func _process(dt: float) -> void:
	age += dt
	banner.rotation.y = .16*sin(age*2.7)+.035*sin(age*5.7)-.16
	boat.position = HULL+UP*.057*sin(age*1.84)
	boat.rotation.z = .04*sin(age*1.47)
	boat.rotation.x = .024*sin(age*2.16)
