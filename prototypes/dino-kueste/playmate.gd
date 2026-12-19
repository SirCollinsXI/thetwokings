extends RefCounted
## A small shadow puppet on the straw. Project landmarks of the actual
## moving animal onto the nest, including its lifted paw, crest and tail.
## One draw call also works on phones with directional shadows disabled.
var shade:=MeshInstance3D.new()
var _mesh:=ImmediateMesh.new()
var _mat:=StandardMaterial3D.new()
var _space:=Transform3D.IDENTITY
const CAST:=Vector3(-.945,0,.156)
var _mist:=Color(.048,.019,.079,.68)
var _ring:=PackedVector3Array()
var _casters:Array[GeometryInstance3D]=[]
var _prepared:=false

func setup(parent:Node3D):
	parent.add_child(shade)
	shade.name="SunOnStraw"
	shade.mesh=_mesh
	shade.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	_mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	_mat.vertex_color_use_as_albedo=true
	_mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	shade.material_override=_mat
	for i in 13:
		var theta:=TAU*i/12.0
		_ring.append(Vector3(cos(theta),0,sin(theta)))
	reset()

func _restore():
	for m in _casters:
		if is_instance_valid(m):m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_casters.clear()

func reset():
	_restore()
	shade.visible=false
	_prepared=false

func _flat(at:Vector3)->Vector3:
	var p:=_space*at
	return Vector3(p.x,0,p.z)+CAST*maxf(0,p.y)

func _pt(v:Vector3):
	_mesh.surface_set_color(_mist)
	_mesh.surface_add_vertex(v.limit_length(.768))

func _round(p:Vector3,r:float,count:=6):
	var delta:=int(12.0/count)
	for i in count:
		_pt(p)
		_pt(p+_ring[delta*i]*r)
		_pt(p+_ring[delta*(i+1)]*r)

func _strip(start:Vector3,end:Vector3,r:float,q:=0.0):
	var across:=Vector3.UP.cross(end-start).normalized()
	_pt(start-r*across)
	_pt(start+r*across)
	_pt(end-q*across)
	if q>.0001:
		_pt(end+q*across)
		_pt(start+r*across)
		_pt(end-q*across)

func _project(baby:Node3D,head:Node3D,tail:Node3D,fruit:Node3D,alpha:float):
	shade.visible=alpha>.001
	if not shade.visible:
		if not _casters.is_empty():_restore()
		return
	if _casters.is_empty():
		for m in baby.find_children("*","MeshInstance3D",true,false):
			if m.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_ON:
				_casters.append(m)
				m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_mist.a=.67*alpha
	_space=shade.global_transform.affine_inverse()
	var center:=_flat(baby.global_position)
	var face:=_flat(head.global_position)
	var crest:=_flat(head.to_global(Vector3(0,.044,-.066)))
	var nose:=_flat(head.get_node("Snout").global_position)
	_mesh.clear_surfaces()
	_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	_round(center,.19,12)
	_strip(center,face,.17,.18)
	_round(face,.164,12)
	_round(nose,.115,12)
	var right:=head.global_basis.x
	var up:=head.global_basis.y
	for i in range(-4,5):
		var angle:=i*.403
		var point:=_flat(head.global_position-head.global_basis.z*.066+up*(.044+.265*cos(angle))+right*.31*sin(angle))
		_strip(crest,point,.086)
	for i in 2:
		var hand:=baby.get_node("LittlePaw%d"%i) as Node3D
		var paw:=_flat(hand.to_global(Vector3(.048*(i*2-1),-.025,.132)))
		_strip(_flat(hand.global_position),paw,.06,.044)
		_round(paw,.067)
		var rear:=baby.get_node("Rump/Heel%d"%i) as Node3D
		_strip(center,_flat(rear.to_global(Vector3(0,-.17,0))),.088,.053)
	var root:=_flat(tail.global_position)
	var tip:=_flat(tail.get_node("Tip").to_global(Vector3(0,.04,-.15)))
	_strip(center,root,.124,.08)
	_strip(root,tip,.08,0)
	if fruit.visible:_round(_flat(fruit.global_position),.148,12)
	_mesh.surface_end()

func _ease(t:float,a:float,b:float,c:float,d:float)->float:
	return smoothstep(a,b,t)*(1-smoothstep(c,d,t))

# The same coconut rolls out from behind the shell on the adult's sneeze.
# When the palm was avoided, the youngster ducks behind the empty shell.
func scene(t:float,baby:Node3D,fruit:Node3D,nest:Vector3,axes:Basis,chase:bool,carried:bool,proud:bool):
	if t<10.09:return
	var head:=baby.get_node("Lookout") as Node3D
	var tail:=baby.get_node("Rump/LeanTail") as Node3D
	var eyes:=head.get_node("Eyes") as Node3D
	var jaw:=head.get_node("Jaw") as Node3D
	var paw:=baby.get_node("LittlePaw1") as Node3D
	if not _prepared:
		shade.global_transform=Transform3D(axes,nest+Vector3.UP*.186)
		_prepared=true
	var roll:=1.0-pow(1.0-clampf((t-10.12)/1.58,0,1),2.7)
	var roll_out:=smoothstep(14.03,14.61,t)
	var turn:=smoothstep(11.62,12.19,t)*(1.0-smoothstep(15.91,16.56,t))
	if carried:
		fruit.visible=true
		var origin:=Vector3(.155,.325,.56)
		var nut:=origin.lerp(Vector3(.43,.34,-.23),roll)
		nut+=Vector3(.084*roll_out,.064*absf(sin(roll*PI*2.7))*(1.0-roll),.298*roll_out)
		fruit.global_transform=Transform3D(axes*Basis.from_euler(Vector3(-4.6*roll+1.79*roll_out,.69,-roll-1.11*roll_out)),nest+axes*nut)
	if t>11.6 and t<=16.61:
		var glance:=_ease(t,11.67,12.22,13.2,13.45)
		var listen:=_ease(t,12.14,12.41,12.56,12.8)
		var lift:=_ease(t,12.57,12.84,13.15,13.39)
		var startle:=_ease(t,13.25,13.4,13.42,13.58)
		var duck:=_ease(t,13.4,13.65,13.88,14.24)
		var peek:=_ease(t,13.7,14.0,14.18,14.36)
		var windup:=_ease(t,14.09,14.51,14.55,14.69)
		var chirp:=_ease(t,14.56,14.67,14.8,14.96)
		var watch:=_ease(t,14.87,15.23,15.44,15.64)
		var jolt:=_ease(t,15.43,15.5,15.54,15.69)
		var cheer:=_ease(t,15.6,15.84,16.05,16.38)
		var hop:=clampf((t-15.67)/.35,0,1)
		var chase_arc:=clampf((t-13.25)/.44,0,1)
		var chase_at:=_ease(t,13.24,13.68,13.87,14.31) if chase else 0.0
		if chase:
			startle=0
			duck=.17*chase_at
		var aim:=Vector3(-.79,0,-.58)
		var conceal:=Vector3(.387,0,.128) if carried else Vector3(.195,0,.35)
		var off:=Vector3(.157,0,.016)*turn+conceal*duck+Vector3(-.351,0,.019)*chase_at
		off.y+=4.905*.35*.35*hop*(1-hop)+.084*startle-.127*duck-.048*windup+.062*chirp-.047*jolt
		if chase:off.y+=4.905*.44*.44*chase_arc*(1-chase_arc)
		baby.global_position+=axes*off
		var pose:=Basis.looking_at(aim,Vector3.UP,true)*Basis.from_euler(Vector3(-.20*lift+.24*duck+.13*chase_at-.22*windup+.089*chirp-.29*cheer,0,.11*glance+.29*duck-.06*cheer))
		baby.global_basis=baby.global_basis.orthonormalized().slerp(axes*pose,turn).scaled(Vector3.ONE*1.24)
		head.rotation.x=lerp_angle(head.rotation.x,.54*glance+.19*lift-.31*startle+.3*duck-.39*windup+.39*chirp+.56*watch-.38*cheer,turn)
		head.rotation.y=lerp_angle(head.rotation.y,.24-.13*peek+.17*watch+.18*cheer-.49*duck,turn)
		head.rotation.z=lerp_angle(head.rotation.z,.41*listen-.33*lift+.22*peek+.25*cheer,turn)
		eyes.scale.y=lerpf(eyes.scale.y,clampf(1+.15*startle+.09*peek-.55*duck-.82*chirp-.8*jolt-.95*cheer,.06,1.2),turn)
		eyes.get_node("Pupils").position=Vector3(-.013,-.012*glance+.012*watch,.002)*turn
		jaw.rotation.x+=.24*lift+.31*startle+.089*peek+.97*chirp+.64*cheer
		paw.rotation.x-=.8*startle+1.96*cheer
		paw.rotation.y-=.67*cheer
		var other:=baby.get_node("LittlePaw0") as Node3D
		var raised:=Quaternion(Vector3(-.048,-.025,.132).normalized(),Vector3(-.165,.094,.084).normalized())
		other.quaternion=other.quaternion.slerp(raised,lift)
		other.scale=Vector3.ONE*(1+.46*lift)
		other.rotation.x-=1.73*cheer+1.17*startle
		if chase_at>0:
			# Put both hands where the shadow was, a fraction too late.
			paw.rotation.x-=.67*chase_at
			other.rotation.x-=.71*chase_at
			other.scale+=Vector3.ONE*.32*chase_at
			paw.scale+=Vector3.ONE*.3*chase_at
			tail.rotation.x+=.68*chase_at
			head.rotation.x+=.29*chase_at
		tail.rotation.y+=.31*sin((t-11.6)*11.0)*turn+.36*startle
	if t>16.6:
		# Come to rest in the same nest. A champion gets two extra bounces.
		var age:=t-16.6
		if proud:
			var crouch:=_ease(age,0,.13,.14,.23)+_ease(age,.52,.62,.65,.76)
			var leap:=clampf(age-.18,0,.41)
			var second:=clampf(age-.7,0,.33)
			var height:=4.905*(leap*(.41-leap)+second*(.33-second))
			var perk:=smoothstep(0,.35,age)
			baby.global_position.y+=height-.052*crouch
			head.rotation.x-=.2*perk+.84*height
			tail.rotation.x+=.7*perk
			paw.rotation.x-=7.4*height
			baby.get_node("LittlePaw0").rotation.x-=7.4*height
			jaw.rotation.x+=3.8*height
		else:
			var curl:=smoothstep(0,.73,age)
			baby.global_position.y-=.073*curl
			baby.rotate_object_local(Vector3.RIGHT,-.39*curl)
			head.rotation.x+=.60*curl
			head.rotation.z+=.24*curl
			tail.rotation.y+=.87*curl
			eyes.scale.y*=1-.88*curl
			jaw.rotation.x*=1-.79*curl
	_project(baby,head,tail,fruit,_ease(t,11.32,12.14,16.04,16.56))
