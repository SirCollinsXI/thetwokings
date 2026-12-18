extends Node3D
# A single 200 m trail. Scene and camera use the same height field as the feet.
const Island = preload("res://world.gd")
const Trike = preload("res://trike.gd")
const Ride = preload("res://ride.gd")
const STAGGER = [0.0, .5, .25, .75]
var dino = Trike.new()
var ride = Ride.new()
var camera := Camera3D.new()
var web
var mode := 0
var serial := 0
var show_card := 1.0
var age := 0.0
var hud_time := 0.0
var yaw := 0.0
var pitch := 0.0
var side := false
var mouse_anchor := Vector2.ZERO
var mouse_pull := Vector2.ZERO
var orbit := Vector2.ZERO
var heading := 0.0
var lean := 0.0
var mounted := true
var mount := 1.0
var last_travel := 0.0
var prints: Array[MeshInstance3D] = []
var next_print := 0
var contact := MeshInstance3D.new()
var native_label: Label
var reduce := false

func _ready():
	if OS.has_feature("web"):
		web = JavaScriptBridge.get_interface("Saddle3D")
		if web != null: reduce = bool(web.reduced)
	_light()
	add_child(Island.new())
	add_child(dino)
	add_child(camera)
	camera.current = true
	camera.near = .14
	camera.far = 370
	_traces()
	if web == null:
		var layer := CanvasLayer.new()
		native_label = Label.new()
		native_label.add_theme_font_size_override("font_size",19)
		native_label.add_theme_constant_override("outline_size",6)
		native_label.position = Vector2(18,18)
		layer.add_child(native_label)
		add_child(layer)
	_place(0.0)
	_view(0.0)
	if web != null: web.booted()
	print("SMARAGD READY")

func _light():
	var scene := WorldEnvironment.new()
	var env := Environment.new()
	var sky := Sky.new()
	var day := ProceduralSkyMaterial.new()
	day.sky_top_color = Color("#2184c4")
	day.sky_horizon_color = Color("#c2edf5")
	day.sky_curve = .20
	day.ground_horizon_color = day.sky_horizon_color
	day.ground_bottom_color = Color("#64c0c6")
	day.sun_angle_max = 8.0
	sky.sky_material = day
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#deeefa")
	env.ambient_light_energy = .48
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.fog_enabled = true
	env.fog_light_color = Color("#b2e3ed")
	env.fog_density = .0028
	env.fog_sky_affect = .06
	scene.environment = env
	add_child(scene)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48,56,0)
	sun.light_energy = .77
	sun.light_color = Color("#fff1d8")
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 31.0
	sun.shadow_opacity = .58
	sun.shadow_bias = .055
	add_child(sun)

func _contact_shadow():
	# Ground-hugging occlusion under the torso, even on a WebGL renderer
	# with no shadow maps. Each row samples the running surface separately.
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.vertex_color_use_as_albedo = true
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	contact.material_override = mat
	contact.mesh = ImmediateMesh.new()
	contact.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(contact)

func _shade(s:float,x:float):
	var patch := contact.mesh as ImmediateMesh
	patch.clear_surfaces()
	patch.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in 11:
		# Alternate direction, sharing the end point between adjacent strips.
		for col in 7:
			var u := (float(col if i%2==0 else 6-col)-3)/3
			for r in 2:
				var v := (i+r-5.5)/5.5
				var distance := s+v*1.98+.09
				var across := x+u*1.22-(distance-s)*sin(heading)
				var shade := pow(maxf(0,1.0-u*u-v*v),1.25)
				patch.surface_set_color(Color(.04,.053,.08,.42*shade))
				patch.surface_add_vertex(Vector3(across,Island.ground(distance,across)+.038,-distance))
	patch.surface_end()

func _traces():
	_contact_shadow()
	# One shared footprint mesh. Recycle the oldest imprint after each step.
	var mesh := CylinderMesh.new()
	mesh.top_radius = .14
	mesh.bottom_radius = .145
	mesh.radial_segments = 8
	mesh.rings = 0
	mesh.height = .018
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#915d3e")
	mat.roughness = 1.0
	mesh.material = mat
	for i in 28:
		var p := MeshInstance3D.new()
		p.mesh = mesh
		p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		p.visible = false
		add_child(p)
		prints.append(p)

func _imprint(i:int):
	var at:Vector3 = dino.to_global(dino.foot_position(i))
	if -at.z >=122.0 and -at.z <=148.0: return
	var y:float = Island.ground(-at.z,at.x)
	var dx:float = (Island.ground(-at.z,at.x+.1)-Island.ground(-at.z,at.x-.1)) * 5.0
	var ds:float = (Island.ground(-at.z+.1,at.x)-Island.ground(-at.z-.1,at.x)) * 5.0
	var p := prints[next_print]
	p.position = Vector3(at.x,y+.014,at.z)
	p.rotation = Vector3(atan(ds),0,atan(dx))
	p.scale = Vector3(1+ride.mud*.2,1,1.3+ride.mud*.46)
	p.visible = true
	next_print = (next_print+1)%prints.size()

func restart():
	ride = Ride.new()
	heading = 0
	last_travel = 0
	lean = 0
	yaw = 0
	pitch = 0
	mount = 1
	mounted = true
	show_card = 1
	for item in prints: item.visible = false

func _input(e):
	if web != null: return
	if e is InputEventKey and e.pressed and not e.echo:
		match e.keycode:
			KEY_ENTER:
				if ride.done: restart()
				mode = 1
			KEY_ESCAPE: mode = 2 if mode == 1 else 1
			KEY_R: restart(); mode = 0
			KEY_C: side = not side
			KEY_E: mounted = not mounted
	if e is InputEventMouseButton:
		mouse_anchor = e.position
		mouse_pull = Vector2.ZERO
		orbit = Vector2.ZERO
	if e is InputEventMouseMotion:
		var v:Vector2 = e.position - mouse_anchor
		if Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
			orbit = Vector2(clampf(v.x*.008,-PI,PI),clampf(v.y*.004,-.18,.5))
		elif Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
			mouse_pull = (v/96.0).limit_length()

func _notification(what):
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT and web == null and mode == 1:
		mode = 2
		mouse_pull = Vector2.ZERO
		orbit = Vector2.ZERO

func _physics_process(dt:float):
	if web != null:
		if int(web.roundId) != serial:
			serial = int(web.roundId)
			restart()
		mode = int(web.mode)
		mounted = bool(web.mounted)
		side = bool(web.side)
		orbit = Vector2(float(web.yaw),float(web.pitch))
	var active:bool = mode == 1 and not ride.done
	var weight := 0.0
	var forward := 0.0
	var throttle := 0.0
	var turn := 0.0
	var rise := false
	var sprint := false
	if active:
		mount = move_toward(mount,1.0 if mounted else 0.0,dt*1.35)
		if web != null:
			weight = float(web.weight)
			forward = float(web.lean)
			turn = float(web.turn)
			throttle = float(web.throttle)
			sprint = bool(web.sprint)
			rise = bool(web.rise)
		else:
			turn = float(Input.is_physical_key_pressed(KEY_D))-float(Input.is_physical_key_pressed(KEY_A))
			throttle = float(Input.is_physical_key_pressed(KEY_W))-float(Input.is_physical_key_pressed(KEY_S))
			sprint = Input.is_physical_key_pressed(KEY_SHIFT)
			rise = Input.is_physical_key_pressed(KEY_SPACE)
			weight = mouse_pull.x
			forward = -mouse_pull.y
		if mounted and mount >= 1.0:
			ride.advance(dt,throttle,turn,weight,rise,sprint)
			if ride.done: mode = 3
	lean = lerpf(lean,forward,1.0-exp(-dt*8.0))
	if mode != 2:
		age += dt
		_place(dt)
	_view(dt)
	hud_time -= dt
	if hud_time <= 0 or (mode == 3 and web != null and int(web.mode) != 3):
		hud_time = .09
		if web != null:
			web.showRide(ride.travel,ride.speed,ride.warning,ride.saves,ride.landing,ride.saved,ride.balance,ride.mud,ride.done,ride.elapsed,ride.offset,ride.stand,mount)
		else:
			native_label.text = "SMARAGDKÜSTE    %d / 200 m    ·    %d km/h    ·    %d abgefedert" % [ride.travel,ride.speed*3.6,ride.saves]
			if mode != 1: native_label.text += "\nEnter zum Reiten   ·   WASD + Maus   ·   Leertaste federt   ·   C Kamera   ·   E Sattel"

func _place(dt:float):
	var s:float = ride.travel
	var x:float = Island.center(s)+ride.offset
	var h:float = Island.ground(s,x)
	var angle:float = -atan((Island.center(s+1.0)-Island.center(s-1.0))*.5)
	var moving:bool = mounted and mount >= 1 and mode == 1
	if moving: angle -= .31*ride.steer
	heading = lerp_angle(heading,angle,1.0-exp(-dt*7.0))
	dino.position = Vector3(x,h,-s)
	dino.rotation.y = heading
	dino.forward_lean = lean
	dino.bank = ride.roll
	if s != last_travel or dt == 0.0 or s == 0.0: _shade(s,x)
	dino.mount = mount
	var ground := Vector4.ZERO
	for i in 4:
		var at:Vector3 = dino.to_global(dino.foot_probe(i,dt,s,ride.speed if moving else 0.0))
		ground[i] = Island.ground(-at.z,at.x)-h
	dino.pose(dt,s,ride.speed if moving else 0.0,ride.balance,ride.stand,ride.compression,ride.steer,ground)
	for i in 4:
		if floor(s/Trike.STRIDE+STAGGER[i])>floor(last_travel/Trike.STRIDE+STAGGER[i]):
			_imprint(i)
	last_travel = s

func _view(dt:float):
	var size := get_viewport().get_visible_rect().size
	var aspect := size.x/maxf(1,size.y)
	var tall := aspect < .88
	var showcase:bool = mode == 0 or ride.done or not mounted
	show_card = move_toward(show_card,1.0 if showcase else 0.0,dt*(4.0 if reduce else .95))
	var show_t := smoothstep(0.0,1.0,show_card)
	var photo := (2.19 if mounted else -1.32) + (.0 if reduce else .095*sin(age*.47))
	var chase:float = (1.29 if side else .16) + heading*.65
	var target_yaw:float = lerpf(chase,photo,show_t)+orbit.x
	var k := 1.0 if dt == 0 or reduce else 1.0-exp(-dt*6.2)
	yaw = lerpf(yaw,target_yaw,k)
	pitch = lerpf(pitch,orbit.y,k)
	var span := minf(1.0,aspect)
	var fov := (58.0 if tall else clampf(76.0/aspect,42.0,55.0))
	var dist := maxf(5.5,2.95/(tan(deg_to_rad(fov*.5))*span))
	var radius := lerpf(7.7 if tall else 7.0,dist,show_t)
	if side: radius = maxf(radius,dist)
	var target:Vector3 = dino.position + Vector3(0,1.26,-1.85*(1.0-show_t)*(0.0 if side else 1.0))
	var offset := Vector3(sin(yaw),0,cos(yaw))*radius*cos(pitch)
	offset.y = lerpf(2.77,1.9 if tall else 1.19,show_t)+radius*sin(pitch)
	if not reduce and mode == 1:
		offset.y += sin(ride.travel*6.48)*.031-ride.compression*.065
	var at:Vector3 = dino.position+offset
	at.y = maxf(at.y, Island.ground(-at.z,at.x)+.62)
	camera.fov = fov
	camera.position = at
	var framed := show_t if mounted else 0.0
	var compact := bool(web.compact) if web != null else false
	var half_height := radius*tan(deg_to_rad(fov*.5))
	camera.h_offset = -half_height*aspect*.30*framed if compact else 0.0
	camera.v_offset = -half_height*(.04 if compact else .15 if not tall else .065)*framed
	camera.look_at(target,Vector3.UP)
	if not reduce: camera.rotate_object_local(Vector3.FORWARD,ride.roll*.035)
