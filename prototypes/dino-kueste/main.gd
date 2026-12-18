extends Node3D
# A single 200 m trail. Scene and camera use the same height field as the feet.
const Island = preload("res://world.gd")
const Trike = preload("res://trike.gd")
const Expedition = preload("res://expedition.gd")
const Stunt = preload("res://stunt.gd")
const Elements = preload("res://elements.gd")
const STAGGER = [0.0, .5, .25, .75]
var dino = Trike.new()
var world := Island.new()
var stunt := Stunt.new()
var elements := Elements.new()
var journey := Expedition.new(world,dino,stunt)
var ride := journey.ride
var quality := 1
var sun := DirectionalLight3D.new()
var env := Environment.new()
var day := ProceduralSkyMaterial.new()
var hatchling
var shell: MeshInstance3D
var shards: Array[MeshInstance3D] = []
var nursery := Node3D.new()
var hatch_time := 0.0
var light_tick := 0.0
var rescue_camera := 0.0
var flank_camera := 0.0
var last_mode := -1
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
	add_child(world)
	world.set_process(false) # pause the bridge repair clock with the player
	add_child(elements)
	elements.reduced = reduce
	elements.setup(world,quality)
	_quality(int(web.quality) if web!=null else 1)
	add_child(stunt)
	stunt.surface = world.floor_at
	add_child(nursery)
	add_child(dino)
	add_child(camera)
	camera.current = true
	camera.near = .46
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
	restart()
	_place(0.0)
	_view(0.0)
	if web != null: web.booted()
	print("SMARAGD READY")

func _light():
	var scene := WorldEnvironment.new()
	var sky := Sky.new()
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
	sun.rotation_degrees = Vector3(-48,56,0)
	sun.light_energy = .77
	sun.light_color = Color("#fff1d8")
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 31.0
	sun.shadow_opacity = .58
	sun.shadow_bias = .055
	add_child(sun)

func _quality(tier:int):
	quality=clampi(tier,0,2)
	elements.set_quality(quality)
	sun.shadow_enabled=quality>0
	sun.directional_shadow_max_distance=43.0 if quality==2 else 29.0
	sun.directional_shadow_mode=DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if quality==2 else DirectionalLight3D.SHADOW_ORTHOGONAL

func _atmosphere(dt:float):
	var s:=ride.travel
	var eruption:=smoothstep(4,17,s)*(1.0-smoothstep(50,93,s))
	elements.heading=ride.heading
	elements.lift=ride.jump_height
	elements.update(dt,s,ride.x,ride.speed if mode==1 else 0.0,ride.mud,journey.energy*.01,eruption)
	light_tick-=dt
	if light_tick>0: return
	light_tick=.16
	var morning:=smoothstep(0,104,s)
	var rain:=smoothstep(76,88,s)*(1.0-smoothstep(105,124,s))
	var sunlit:=.82+.055*sin(age*.37)-rain*.26
	sun.light_energy=sunlit
	sun.rotation_degrees=Vector3(-32-22*morning,54-14*morning,0)
	sun.light_color=Color("#ffe3ba").lerp(Color("#fff6e2"),morning)
	day.sky_top_color=Color("#3385bc").lerp(Color("#107db5"),morning).lerp(Color("#466887"),rain)
	day.sky_horizon_color=Color("#ffdec3").lerp(Color("#bdeef4"),morning).lerp(Color("#bbd1df"),rain)
	day.ground_horizon_color=day.sky_horizon_color
	env.fog_light_color=day.sky_horizon_color
	env.fog_density=.0024+.0014*eruption+.0034*rain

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
				var distance := s+v*1.98*cos(heading)+u*1.22*sin(heading)
				var across := x+u*1.22*cos(heading)-v*1.98*sin(heading)
				var shade := pow(maxf(0,1.0-u*u-v*v),1.25)
				patch.surface_set_color(Color(.04,.053,.08,.42*shade/(1.0+ride.jump_height)))
				patch.surface_add_vertex(Vector3(across,world.floor_at(distance,across)+.038,-distance))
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
	at.y=world.floor_at(-at.z,at.x)
	elements.contact(at,ride.mud,ride.speed)
	if ride.mud>.05: world.dig(-at.z,at.x,ride.mud*(.7+ride.slip*.3))
	if ride.water>.1: return
	if -at.z >=122.0 and -at.z <=148.0: return
	var y:float = world.floor_at(-at.z,at.x)
	var dx:float = (world.floor_at(-at.z,at.x+.1)-world.floor_at(-at.z,at.x-.1)) * 5.0
	var ds:float = (world.floor_at(-at.z+.1,at.x)-world.floor_at(-at.z-.1,at.x)) * 5.0
	var p := prints[next_print]
	p.position = Vector3(at.x,y+.014,at.z)
	p.basis = Basis.from_euler(Vector3(atan(ds),0,atan(dx))) * Basis(Vector3.UP,heading)
	p.scale = Vector3(1+ride.mud*.2,1,1.3+ride.mud*.46)
	p.visible = true
	next_print = (next_print+1)%prints.size()

func restart(retry:=false):
	if web!=null:
		journey.genes=int(web.genes)
		journey.egg_genes=int(web.eggGenes)
		journey.assisted=bool(web.assisted)
		journey.trust=clampf(float(web.trust),0,100)
		journey.memory=clampi(int(web.memory),0,3)
	journey.reset(retry)
	ride=journey.ride
	elements.reset()
	nursery.visible=false
	hatch_time=0
	rescue_camera=0
	light_tick=0
	hud_time=0
	last_mode=-1
	heading = 0
	last_travel = ride.distance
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
				if mode==3:
					journey.genes=journey.egg_genes
					journey.egg_genes=3-journey.genes
					restart()
				elif mode==4: restart(true)
				mode = 1
			KEY_ESCAPE:
				if mode==1 or mode==2: mode = 2 if mode == 1 else 1
			KEY_G: journey.assisted = not journey.assisted
			KEY_R: restart(); mode = 0
			KEY_C: side = not side
			KEY_E:
				if stunt.phase=="" and not ride.airborne: mounted=not mounted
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
	if web!=null:
		if int(web.roundId)!=serial:
			serial=int(web.roundId)
			restart(bool(web.retry))
		mode=int(web.mode)
		if int(web.quality)!=quality: _quality(int(web.quality))
		journey.assisted=bool(web.assisted)
		if mode==0 and journey.genes!=int(web.genes):
			journey.genes=int(web.genes)
			dino.set_markings(journey.genes)
		mounted=bool(web.mounted) or stunt.phase!="" or ride.airborne or mode in [3,4]
		side=bool(web.side)
		orbit=Vector2(float(web.yaw),float(web.pitch))
	var forward:=0.0
	if mode==1:
		mount=move_toward(mount,1.0 if mounted else 0.0,dt*1.35)
		if mounted and mount>=1.0:
			if web!=null:
				forward=float(web.lean)
				journey.advance(dt,float(web.throttle),float(web.turn),float(web.weight),bool(web.rise),bool(web.sprint),bool(web.jump),bool(web.catching))
			else:
				var turn:=float(Input.is_physical_key_pressed(KEY_D))-float(Input.is_physical_key_pressed(KEY_A))
				var throttle:=float(Input.is_physical_key_pressed(KEY_W))-float(Input.is_physical_key_pressed(KEY_S))
				var jump:=Input.is_physical_key_pressed(KEY_J) or Input.is_physical_key_pressed(KEY_F)
				forward=-mouse_pull.y
				journey.advance(dt,throttle,turn,mouse_pull.x,Input.is_physical_key_pressed(KEY_SPACE),Input.is_physical_key_pressed(KEY_SHIFT),jump,jump)
			if journey.stage=="hatched": mode=3
			elif journey.stage=="lost": mode=4
	if mode!=2:
		age+=dt
		lean=lerpf(lean,forward,1.0-exp(-dt*8.0))
		world.bridge(ride.travel,0.0 if ride.airborne else .58+.25*ride.speed/8+.17*ride.compression)
		world._process(dt)
		_place(dt)
		if mode==3: _hatch(dt)
		_atmosphere(dt)
	_view(dt)
	hud_time-=dt
	if hud_time<=0 or last_mode!=mode:
		last_mode=mode
		hud_time=.09
		if web!=null:
			web.showRide(ride.travel,ride.speed,ride.warning,ride.saves,ride.landing,ride.saved,
				ride.balance,ride.mud,mode in [3,4],ride.elapsed,ride.offset,ride.stand,mount,
				journey.health,ride.loaded,journey.stage,journey.emotion,journey.energy,journey.trust,
				journey.memory,stunt.phase,journey.direction,journey.notice,ride.slip,ride.heading,ride.airborne)
		else:
			native_label.text="DAS LETZTE EI    %d / 200 m    ·    %d km/h    ·    %d abgefedert    ·    %s" % [ride.travel,ride.speed*3.6,ride.saves,journey.stage]
			if ride.loaded: native_label.text+="    ·    Ei %d %%"%journey.health
			if mode!=1: native_label.text+="\nEnter zum Reiten   ·   WASD + Maus   ·   Leertaste federt   ·   J springt oder fängt   ·   G Spurhilfe"

func _place(dt:float):
	var s:=ride.travel
	var x:=ride.x
	var h:float=world.floor_at(s,x)
	var moving:bool=mounted and mount>=1 and mode==1 and stunt.phase==""
	var speed:=ride.speed if moving else 0.0
	heading=-ride.heading
	dino.position=Vector3(x,h+ride.jump_height,-s)
	dino.rotation.y=heading
	dino.forward_lean=lean
	dino.bank=ride.roll
	dino.cargo=ride.loaded
	dino.egg_health=journey.health
	dino.swing=ride.sway
	dino.traction=ride.traction
	dino.air=ride.jump_height
	dino.emotion=journey.emotion
	dino.focus=journey.focus
	dino.fallen=stunt.phase!=""
	dino.mount=mount
	if ride.distance!=last_travel or dt==0 or (s>=122 and s<=148) or s==0: _shade(s,x)
	var ground:=Vector4.ZERO
	for i in 4:
		var at:Vector3=dino.to_global(dino.foot_probe(i,dt,ride.distance,speed))
		ground[i]=clampf(world.floor_at(-at.z,at.x)-h,-.65,.65)
	dino.pose(dt,ride.distance,speed,ride.balance,ride.stand,ride.compression,ride.steer,ground)
	if moving and not ride.airborne:
		for i in 4:
			if floor(ride.distance/Trike.STRIDE+STAGGER[i])>floor(last_travel/Trike.STRIDE+STAGGER[i]):
				_imprint(i)
	last_travel=ride.distance

func _hatch(dt:float):
	# A physical stage in the village in front of Mira. Build the second
	# skeleton only after the first successful delivery, and reuse on replay.
	if hatchling==null:
		hatchling=Trike.new()
		nursery.add_child(hatchling)
		hatchling.set_hatchling(true)
		hatchling.emotion="curious"
		shell=dino._shell.duplicate() as MeshInstance3D
		nursery.add_child(shell)
		for crack in shell.get_children(): crack.visible=true
		var mesh:=PrismMesh.new()
		mesh.size=Vector3(.19,.24,.125)
		var gold:=StandardMaterial3D.new()
		gold.albedo_color=Color("f9d382")
		mesh.material=gold
		for i in 14:
			var piece:=MeshInstance3D.new()
			piece.mesh=mesh
			nursery.add_child(piece)
			shards.append(piece)
	if hatch_time==0:
		nursery.visible=true
		hatchling.set_markings(journey.egg_genes)
		nursery.position=dino.to_global(Vector3(1.46,0,-1.47))
		nursery.position.y=world.floor_at(-nursery.position.z,nursery.position.x)+.18
		world.cradle.position=nursery.position-Vector3.UP*.18
		nursery.rotation.y=heading
	hatch_time+=dt
	var t:=hatch_time
	shell.visible=t<.86
	shell.position=Vector3(0,.39+.06*absf(sin(t*16.0)),0)
	shell.rotation.z=.22*sin(t*21.0)
	var u:=clampf((t-.86)/.84,0,1)
	for i in shards.size():
		var piece:=shards[i]
		piece.visible=t>=.86
		var radial:=Vector3(sin(i*2.4),0,cos(i*2.4))
		piece.position=radial*(.2+(.47+i*.022)*u)+Vector3.UP*(.076+.28*(1-u)+sin(u*PI)*(.3+i*.038))
		piece.rotation=Vector3(i+u*5,2*i,u*7)
	hatchling.visible=t>=.86
	hatchling.scale=Vector3.ONE*(.11+.31*smoothstep(.0,.48,u))
	hatchling.rotation.y=-.83+.28*sin(t*1.7)
	hatchling.position.y=.24*sin(PI*u)
	hatchling.focus=sin(t*2.7)
	hatchling.pose(dt,0,0,0,0,0,0,Vector4.ZERO)

func _view(dt:float):
	var size:=get_viewport().get_visible_rect().size
	var aspect:=size.x/maxf(1,size.y)
	var tall:=aspect<.88
	var showcase:bool=mode in [0,3,4] or not mounted
	show_card=move_toward(show_card,1.0 if showcase else 0.0,dt*(4.0 if reduce else .95))
	var show_t:=smoothstep(0.0,1.0,show_card)
	rescue_camera=move_toward(rescue_camera,1.0 if stunt.phase!="" else 0.0,dt*2.3)
	var presentation:=2.19 if mounted else -2.05
	if mode==3: presentation=2.52 if tall else 1.81
	var photo:float=heading+presentation+(.0 if reduce else .095*sin(age*.47))
	var chase:float=heading+(1.29 if side else .105)+rescue_camera*stunt.side*.49
	var target_yaw:float=lerp_angle(chase,photo,show_t)+orbit.x
	var k:=1.0 if dt==0 or reduce else 1.0-exp(-dt*8.2)
	yaw=lerp_angle(yaw,target_yaw,k)
	pitch=lerpf(pitch,orbit.y,k)
	var span:=minf(1.0,aspect)
	var fov:float=58.0 if tall else clampf(76.0/aspect,42.0,55.0)
	var closer:bool=not mounted or side or mode==3
	flank_camera=move_toward(flank_camera,1.0 if closer else 0.0,1.0 if dt==0 or reduce else dt*3.0)
	if flank_camera>0:
		var angle:=rad_to_deg(2.0*atan(2.95/(7.12*span)))
		fov=lerpf(fov,maxf(fov,angle),flank_camera)
	var dist:=maxf(5.5,2.95/(tan(deg_to_rad(fov*.5))*span))
	var radius:=lerpf(7.7 if tall else 7.0,dist,show_t)
	if side: radius=maxf(radius,dist)
	radius+=rescue_camera*(3.4 if tall else 1.8)
	var ahead:=Vector3.FORWARD.rotated(Vector3.UP,heading)
	var target:Vector3=dino.position+Vector3.UP*1.26+ahead*1.95*(1.0-show_t)*(0.0 if side else 1.0)
	if mode==3: target=target.lerp(nursery.position+Vector3.UP*.47,show_t*.39)
	if stunt.phase!="": target=target.lerp(dino.to_global(stunt.focus_point),rescue_camera*.46)
	var offset:=Vector3(sin(yaw),0,cos(yaw))*radius*cos(pitch)
	var eye:=1.9 if tall else 1.19
	if not mounted or mode==3: eye=2.58
	offset.y=lerpf(3.18,eye,show_t)+radius*sin(pitch)-ride.jump_height*.6
	if not reduce and mode==1:
		offset.y+=sin(ride.distance*6.48)*.031-ride.compression*.065
	var at:Vector3=dino.position+offset
	at.y=maxf(at.y,world.floor_at(-at.z,at.x)+.62)
	camera.fov=fov
	camera.position=at
	var framed:=show_t if mounted else 0.0
	var compact:=bool(web.compact) if web!=null else false
	var half_height:=radius*tan(deg_to_rad(fov*.5))
	camera.h_offset=-half_height*aspect*.30*framed if compact else 0.0
	camera.v_offset=-half_height*(.04 if compact else .15 if not tall else .065)*framed
	camera.look_at(target,Vector3.UP)
	# Clip only close foreground vegetation. A wide near plane would cut
	# through the road and remove the dinosaur's tail in portrait mode.
	var depth:float=(at-dino.position-Vector3.UP*1.25).dot(camera.basis.z)
	elements.clear_view(maxf(1.0,depth-2.85))
	if not reduce: camera.rotate_object_local(Vector3.FORWARD,ride.roll*.035)
