extends Node3D
## A small, persistent home cove. Its coordinates are outside the course and
## camera range. The ride never moves or photographs a second hatchling.
const Coast = preload("res://world.gd")
const Caravan = preload("res://caravan.gd")
const UP := Vector3.UP
const R := Vector3.RIGHT
const SEA := Vector3(0,-.64,0)
const STANDS := [Vector3.ZERO,Vector3(-2.12,0,-1.86),Vector3(2.35,0,-1.85)]
const YAW := [-2.26,-2.36,2.4]
var reduced := false
var _animals:Array[Node3D] = []
var _surf:MeshInstance3D
var _kite:MeshInstance3D
var _clock := 0.0
var _intro := 0.0
var _turn := 0.0
var _zoom := 1.0
var _pitch := 0.0
var _center := Vector2.ZERO
var _space := Vector2.ZERO
var _duo := false

# Normalised geometry of the portion of the WebGL canvas visible above
# or beside the movable sheet. No rebuild of the herd while dragging.
func frame(values:Array) -> void:
	if values.size()<7: return
	for i in 7:
		if typeof(values[i]) not in [TYPE_FLOAT,TYPE_INT] or not is_finite(float(values[i])): return
	_turn=wrapf(values[0],-PI,PI)
	_zoom=clampf(values[1],.75,1.55)
	_center=Vector2(clampf(values[2],.03,.97),clampf(values[3],.03,.97))
	_space=Vector2(clampf(values[4],.08,1.0),clampf(values[5],.08,1.0))
	_pitch=clampf(values[6],-.15,.66)
	if absf(_turn)+absf(_zoom-1.0)+absf(_pitch)>.001: _intro=2.0

func configure(list:Array) -> void:
	if _surf==null:
		position=Vector3(900,0,0)
		_build()
	for animal in _animals:
		animal.free()
	_animals.clear()
	_duo=list.size()==2 and list[0] is Dictionary and bool(list[0].get("duo",false))
	var known:Dictionary={}
	for row in list:
		if _animals.size()>=STANDS.size(): break
		if not row is Dictionary or not row.has("id"): continue
		var id:=int(row.id)
		if known.has(id): continue
		known[id]=true
		var member:=Caravan.make_member(row)
		member.position=Vector3(-1.43 if _animals.is_empty() else 1.43,0,0) if _duo else STANDS[_animals.size()]
		member.rotation.y=YAW[_animals.size()]
		_animals.append(member)
		add_child(member)

func tick(dt:float,camera:Camera3D,aspect:float) -> void:
	if _surf==null: return
	_clock+=dt
	_intro+=dt
	for i in _animals.size():
		var age:=_clock+3.173*i
		# Rotate the specimen over its own shadow so the meadow, parents,
		# and light stay still while comparing marks on opposite flanks.
		var facing:float=YAW[i+1] if _duo else YAW[i]
		_animals[i].rotation.y=facing+(_turn if i==0 or _duo else 0.0)
		# The herd looks towards the selected animal, then back at the player.
		var glance:float=.15*sin(age*1.14)-(.28 if i==0 else .13)*smoothstep(.0,.7,cos(age*.79))
		Caravan.pose_member(_animals[i],age,0.0,0.0,glance if not reduced else 0.0)
	if not reduced:
		_surf.scale=Vector3(1+.012*sin(_clock*1.2),1,1+.013*cos(_clock*1.1))
		_kite.position=Vector3(.34+3.05*sin(_clock*.28),2.42+.26*cos(_clock*.93),-5.0+.72*cos(_clock*.28))
		_kite.rotation.z=.24*sin(_clock*1.35)
	_kite.visible=not reduced
	# On first opening, descend from a brief view of the entire island.
	# Keep the selected dino centred in the unobstructed part of either HUD.
	var overview:=0.0 if reduced else 1.0-smoothstep(.04,1.52,_intro)
	var stacked:=aspect<=1.0
	var center:=_center if _space.y>0 else Vector2(.5,.325) if stacked else Vector2(.26,.5)
	var space:=_space if _space.y>0 else Vector2(.96,.41) if stacked else Vector2(.50,.83)
	var growth:float=1.0 if _animals.is_empty() else _animals[0].scale.x
	var family:=_animals.size()>1 and not _duo
	var focus:=global_position+UP*(.925 if family else .814 if _duo else (.796 if _space.y>0 else .83)*growth)
	if family: focus.z-=.62
	var width:=6.34 if family else 5.84 if _duo else 3.27*growth
	var height:=(2.91 if family else 2.41 if _duo else 2.28*growth)*(1.0+.29*maxf(0,_pitch))
	var span:=maxf(width/(space.x*aspect),height/space.y)/_zoom
	span=lerpf(span,maxf(span,13.4/minf(space.x*aspect,space.y)),overview)
	var elevation:=lerpf(.206+_pitch,.99,overview)
	var tan_y:=tan(deg_to_rad(24.0 if stacked else 19.0))
	var range_to_focus:=span/(2*tan_y)
	var bearing:=.24*overview
	var direction:=Vector3(0,sin(elevation),cos(elevation)).rotated(UP,bearing)
	camera.global_position=focus+direction*range_to_focus
	camera.look_at(focus,UP)
	camera.h_offset=0
	camera.v_offset=0
	# Shift the centre of projection instead of tilting the whole camera.
	# This preserves the same angle and scale left/right in a parent pair.
	var near_plane:=.20
	var near_h:=2*tan_y*near_plane
	var shift:=Vector2((.5-center.x)*aspect,center.y-.5)*near_h
	camera.set_frustum(near_h,shift,near_plane,370.0)

# Borrow the same low-poly primitives, materials and palette as the coast.
# The builder stays outside the tree, so it never creates another track.
func _take(m:Coast,title:String,flat:=false)->MeshInstance3D:
	var mesh:=m._batch(title,flat)
	m.remove_child(mesh)
	add_child(mesh)
	return mesh

func _oval(m:Coast,x:float,z:float,y:float) -> PackedVector3Array:
	var pts:=PackedVector3Array()
	for i in 48:
		var a:=i*TAU/48
		var r:=1.0+.046*sin(5*a)+.035*cos(7*a+.45)
		pts.append(Vector3(x*r*cos(a),y,z*r*sin(a)))
	return pts

func _water(m:Coast) -> void:
	var edge:=_oval(m,6.17,5.75,SEA.y)
	for band in 4:
		var radius:float=[6.65,7.36,9.3,18.0][band]
		var col:Color=[Color("a7f5d6"),Color("57ddc6"),Color("29babc"),Color("138eac")][band]
		var next:=_oval(m,radius,radius*.95,SEA.y-.018*(band+1))
		m._join(edge,next,col,.022)
		edge=next
	m._pillar(SEA-UP*.3,SEA-UP*.24,165.0,165.0,Color("236892"),32,true)
	for j in 128:
		var a:=m._dir(m._r(0,TAU))*m._r(7.5,31)
		m._dart(a+SEA+UP*.01,m._r(.14,.8),m._r(.02,.076),Color("8fe6dc") if j%3 else Color("50bcbc"))
	_take(m,"Lagoon",true)
	var first:=_oval(m,6.48,6.16,SEA.y+.025)
	var second:=_oval(m,6.62,6.32,SEA.y+.026)
	for i in 48:
		var j:=(i+1)%48
		if i%6!=2: m._quad(first[i],first[j],second[j],second[i],Color("dcfff5"))
		if i%3==0: m._dart(second[j]+m._dir(j*TAU/48)*.24,.17,.04,Coast.IVORY)
	_surf=_take(m,"Foam",true)
	for i in 13:
		var p:=SEA+Vector3((i-6)*5.5,0,m._r(-37,-24))
		var h:=m._r(1.2,4.0)
		if abs(i-6)<2: p.x+=12.2
		m._stone(p,3.5,h,Color("558497"),6)
		m._stone(p+UP*(h*.69),2.3,h*.42,Color("50a890"),7)
	_take(m,"Reef")
	# White seabirds follow a low arc over the little harbour.
	for i in 3:
		var p:=Vector3(i*.53,.22*abs(i-1),i*.36)
		for side:int in [-1,1]:
			var bend:=p+Vector3(side*.17,.094,0)
			m._tri(p,bend,p+Vector3(0,0,.19),Coast.IVORY)
			m._tri(bend,p+Vector3(side*.34,.02,.08),p+Vector3(0,0,.19),Coast.IVORY)
	_kite=_take(m,"Terns",true)

func _fence(m:Coast,side:int) -> void:
	var prev:=Vector3.ZERO
	for i in 9:
		var angle:float=(i-4)*.277
		var p:=Vector3(cos(angle)*4.02*side,0,sin(angle)*4.0)
		m._pillar(p-UP*.09,p+UP*.73,.084,.085,Coast.WOOD,5,true)
		m._pillar(p+UP*.59,p+UP*.665,.093,.092,Coast.IVORY,5)
		if i:
			for height:float in [.23,.48]:
				m._bar(prev+UP*height,p+UP*height,.044,Color("e59958"))
		if i%3==0:
			m._stone(p+UP*.71,.086,.106,Coast.SUN,5)
			m._fern(p-R*.21*side,.44,true)
		prev=p

# Shadows baked onto the grass for phones without dynamic light maps.
func _shadow(m:Coast,p:Vector3,w:float,d:float)->void:
	var o:=p+UP*.001
	var last:=o+R*w
	for i in 14:
		var a:=(i+1)*TAU/14
		var edge:=o+Vector3(w*cos(a),0,d*sin(a))
		m._tri(o,last,edge,Color(.02,.13,.16,0))
		m._c[m._c.size()-3]=Color(.02,.13,.16,.47)
		last=edge

func _shadows(m:Coast)->void:
	for side:int in [-1,1]:
		for i in 9:
			var a:float=(i-4)*.277
			_shadow(m,Vector3(cos(a)*4.02*side,0,sin(a)*4.0),.46,.74)
		_shadow(m,Vector3(3.43*side,0,-2.14),1.35,1.37)
		_shadow(m,Vector3(3.22*side,0,2.52),.76,.86)
		_shadow(m,Vector3(2.18*side,0,.98),1.21,.86)
	_shadow(m,Vector3(1.40,0,1.58),.97,.92)
	_shadow(m,Vector3(-2.36,0,-3.31),1.88,1.81)
	var shade:=_take(m,"Shade")
	var matte:=StandardMaterial3D.new()
	matte.vertex_color_use_as_albedo=true
	matte.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	matte.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	shade.material_override=matte

func _build() -> void:
	var m:=Coast.new()
	m._rng.seed=309
	for shader in [m._earth,m._sky]:
		shader.vertex_color_use_as_albedo=true
		shader.vertex_color_is_srgb=true
		shader.cull_mode=BaseMaterial3D.CULL_DISABLED
		shader.roughness=1
	m._sky.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	_water(m)
	var meadow:=_oval(m,4.92,4.66,-.012)
	var coast:=_oval(m,5.28,5.02,-.16)
	var sand:=_oval(m,6.43,6.1,-.8)
	# Outward winding keeps the top normals facing the sun on WebGL.
	m._join(meadow,coast,Color("8fbd60"))
	m._join(coast,sand,Color("ffc87a"))
	for i in meadow.size():
		m._tri(UP*(-.012),meadow[i],meadow[(i+1)%48],Color("97c857").darkened(m._r(0,.034)))
	for i in 92:
		var a:=m._dir(m._r(0,TAU))*m._r(.91,4.51)-UP*.009
		m._dart(a,m._r(.038,.19),m._r(.024,.09),Color("72b453") if i%2 else Color("bacc63"))
	var last_foot:=Vector3(0,-.007,4.4)
	var edge:=R*.49
	for i in 32:
		var t:=(i+1)*.243
		var p:=Vector3(-.78*sin(t*.89)-t*.40,-.007,4.4-t)
		var wide:=R*(.50+.053*sin(t*4.5))
		m._quad(last_foot-edge,last_foot+edge,p+wide,p-wide,Color("e2be75").darkened(.013*(i%4)))
		if i<18 and i%2==1:
			var o:=p+R*(.136*sin(i*1.72))+UP*.005
			m._dart(o,.072,.089,Color("c39358"))
			for j in 3: m._dart(o+Vector3((j-1)*.055,0,-.082),.025,.046,Color("c39358"))
		last_foot=p
		edge=wide
	_take(m,"Meadow")
	_shadows(m)
	for side:int in [-1,1]:
		_fence(m,side)
		m._palm(Vector3(3.79*side,0,-2.22),3.7 if side==1 else 3.08,-side)
		m._palm(Vector3(3.22*side,0,2.85),2.40,side)
		for j in 14:
			var a:=m._dir(j*.43)*m._r(4.93,5.39)
			if side==1: m._stone(a-UP*.23,m._r(.18,.61),m._r(.28,.65),Color("887775"),5)
			else: m._fern(a*.92-UP*.1,m._r(.4,.96),j%3==0)
		for j in 6:
			var p:=Vector3(m._r(1.48,2.87)*side,0,m._r(.42,1.83))
			m._fern(p,m._r(.28,.66),j%2==0)
	for i in 7:
		var p:=Vector3(-.92+1.79*i/6.0,0,-4.13)
		m._fern(p,m._r(.36,.78),true)
	_take(m,"Canopy home")
	# Reuse the stilt hut at village scale, with a bright pennant trail.
	m._hut(0,1.0,Coast.CORAL)
	var hut:=_take(m,"Lookout")
	hut.scale=Vector3.ONE*.51
	hut.rotation.y=1.88
	hut.position=Vector3(-2.44,.0,-3.72)-hut.basis*Coast._path(0,1.0)
	var last:=Vector3(-2.43,2.47,-3.7)
	for i in 11:
		var t:=(i+1)/11.0
		var p:=Vector3(-2.43+5.73*t,2.47+.3*t-.48*sin(PI*t),-3.7+1.52*t)
		m._quad(last,p,p-UP*.018,last-UP*.018,Coast.WOOD)
		m._tri(last,p,p.lerp(last,.5)-UP*.27,[Coast.TEAL,Coast.SUN,Coast.CORAL,Coast.IVORY][i%4])
		last=p
	m._pillar(Vector3(last.x,0,last.z),last,.055,.038,Coast.WOOD,5)
	m._stone(last,.074,.11,Coast.SUN,5)
	_take(m,"Pennants")
	m._nest(Vector3.ZERO)
	var nest:=_take(m,"Nursery")
	nest.scale=Vector3.ONE*.68
	nest.position=Vector3(1.40,0,1.58)
	# The off-tree builder never calls _ready() to parent its rain pool.
	m._pool.free()
	m.free()
