extends Node3D
# Three rides on a shared 200 m coast. Scene and camera use the same height field as the feet.
const Caravan = preload("res://caravan.gd")
const Sanctuary = preload("res://sanctuary.gd")
const Gauntlet = preload("res://gauntlet.gd")
var caravan := Caravan.new()
var gauntlet := Gauntlet.new()
var sanctuary: Sanctuary
var island_revision := -1
var island_view := ""
var island_open := false
const Island = preload("res://world.gd")
const Trike = preload("res://trike.gd")
const Expedition = preload("res://expedition.gd")
const Stunt = preload("res://stunt.gd")
const Elements = preload("res://elements.gd")
const Chick = preload("res://chick.gd")
var chick := Chick.new()
var pat_id := 0
var close_up := 0.0
var bonk_cam := 0.0
var stepped := 0
var soil := "sand"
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
# Empty coordinate frame for the hand-off. The open shell and baby are
# never duplicated. They follow the same anchor from the saddle to the sand.
var hand := MeshInstance3D.new()
var lift := Transform3D.IDENTITY
var lens_at := Vector3.ZERO
var inspect := false
var impact_seen := 0
var arrival_eye := Vector3.ZERO
var arrival_look := Vector3.ZERO
var last_target := Vector3.ZERO
var drift := Vector3.ZERO
var speed_up := false
var rim := DirectionalLight3D.new()
const END := 16.60
const Excursion=preload("res://excursion.gd")
var outing:=Excursion.new()
var route:=0
var period:=0
var seed_id:=0
var high:=0.0
var _beat:=-1.0
var _sent:=false
var _paw:=Vector2(.5,.5)
var _photo:=0
var _echo:=0
var _reply:=0.0
var _photo_queued:=false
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
	stunt.terrain_type = Island.material_at
	stunt.hazards=world.dangers
	add_child(caravan)
	caravan.visible=false
	add_child(gauntlet)
	add_child(outing)
	add_child(nursery)
	nursery.add_child(hand)
	hand.layers=0
	add_child(dino)
	dino.floor_query=world.floor_at
	add_child(chick)
	chick.setup(dino)
	chick.stunt=stunt
	chick.palm=world.coconut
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
	rim.rotation_degrees=Vector3(-19,-127,0)
	rim.light_color=Color("#ffbe87")
	rim.light_energy=.24
	rim.shadow_enabled=false
	add_child(rim)

func _quality(tier:int):
	quality=clampi(tier,0,2)
	elements.set_quality(quality)
	sun.shadow_enabled=quality>0
	rim.visible=quality>0 or journey.arrived
	sun.directional_shadow_max_distance=43.0 if quality==2 else 29.0
	sun.directional_shadow_mode=DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if quality==2 else DirectionalLight3D.SHADOW_ORTHOGONAL

func _atmosphere(dt:float):
	var s:=ride.travel
	var eruption:=smoothstep(4,17,s)*(1.0-smoothstep(50,93,s))
	elements.storm=journey.egg.storm
	elements.dirt=journey.egg.dirt
	elements.shake=journey.egg.shake
	elements.heading=ride.heading
	elements.lift=ride.jump_height
	elements.update(dt,s,ride.x,ride.speed if mode==1 else 0.0,ride.mud,journey.energy*.01,eruption)
	light_tick-=dt
	if light_tick>0: return
	light_tick=.16
	elements.light(env,day,sun,rim,ride.travel,eruption)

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
	var pressure:=clampf(ride.pressure[i]/150.0,.2,1.0)
	stepped+=1
	soil=Island.material_at(-at.z,at.x)
	elements.contact(at,ride.mud,ride.stride_speed,pressure)
	if ride.mud>.05: world.dig(-at.z,at.x,ride.mud*pressure)
	if ride.water>.1: return
	if -at.z >=122.0 and -at.z <=148.0: return
	var y:float = world.floor_at(-at.z,at.x)
	var dx:float = (world.floor_at(-at.z,at.x+.1)-world.floor_at(-at.z,at.x-.1)) * 5.0
	var ds:float = (world.floor_at(-at.z+.1,at.x)-world.floor_at(-at.z-.1,at.x)) * 5.0
	var p := prints[next_print]
	p.position = Vector3(at.x,y+.014,at.z)
	p.basis = Basis.from_euler(Vector3(atan(ds),0,atan(dx))) * Basis(Vector3.UP,heading)
	p.scale = Vector3(.86+pressure*.24+ride.mud*.2,1,1.17+pressure*.26+ride.mud*.46)
	p.visible = true
	next_print = (next_print+1)%prints.size()

# Only read compact JSON when a selection changes. Never send the full family
# registry over the web bridge or regenerate companions on a physics tick.
func _visit_island(dt:float) -> bool:
	if not bool(web.onIsland):
		if island_open:
			island_open=false
			sanctuary.visible=false
			camera.projection=Camera3D.PROJECTION_PERSPECTIVE
			camera.frustum_offset=Vector2.ZERO
			light_tick=0
			_view(0.0)
		return false
	if not island_open:
		island_open=true
		if sanctuary==null:
			sanctuary=Sanctuary.new()
			add_child(sanctuary)
			sanctuary.reduced=reduce
		sanctuary.visible=true
		caravan.visible=false
		# A storm during the expedition must not darken the island portraits.
		sun.light_energy=.78
		sun.light_color=Color("#fff1d8")
		env.ambient_light_color=Color("#deeefa")
		env.ambient_light_energy=.55
		env.fog_density=.003
		day.sky_top_color=Color("#2184c4")
		day.sky_horizon_color=Color("#c2edf5")
	if island_revision!=int(web.islandRevision):
		island_revision=int(web.islandRevision)
		var family:Array=JSON.parse_string(str(web.islandData))
		sanctuary.configure(family)
	if OS.has_feature("web") or "islandView" in web:
		var encoded:=str(web.islandView)
		if encoded!=island_view and not encoded.is_empty():
			island_view=encoded
			var rect=JSON.parse_string(encoded)
			if rect is Array: sanctuary.frame(rect)
	var size:=get_viewport().get_visible_rect().size
	sanctuary.tick(dt,camera,size.x/maxf(1.0,size.y))
	return true

func restart(retry:=false):
	if web!=null:
		journey.genes=int(web.genes)
		journey.egg_genes=int(web.eggGenes)
		journey.assisted=bool(web.assisted)
		journey.trust=clampf(float(web.trust),0,100)
		journey.memory=clampi(int(web.memory),0,3)
		pat_id=int(web.patId)
		_echo=int(web.echo)
		journey.egg.padding=int(web.padding)
		journey.bond.history=Vector2(float(web.sapphire),float(web.amber))
		route=clampi(int(web.route),0,2)
		period=clampi(int(web.period),0,3)
		seed_id=clampi(int(web.weather),0,8100)
		journey.bond.height_practice=int(web.courage)
		var animal:Dictionary=JSON.parse_string(str(web.mountData))
		dino.apply_coat(animal)
		journey.stamina_rating=float(animal.stamina)
		journey.balance_rating=float(animal.balance)
	journey.reset(retry)
	if not retry:
		world.configure_route(route,seed_id,str(web.tracks) if web!=null else "")
	outing.start(route,str(web.ghostData) if web!=null else "",retry,web!=null and bool(web.ghost))
	journey.egg.sneeze_at=180.0 if seed_id==0 else 178.0+posmod(seed_id*5,7)
	journey.bond.thunder_at=86 if seed_id==0 else 83+posmod(seed_id*3,8)
	journey.bond.shake_at=103 if seed_id==0 else 100+posmod(seed_id*5,9)
	high=0
	_sent=false
	_beat=-1
	_photo=0
	_reply=0
	dino.finale_reset()
	inspect=false
	impact_seen=stunt.impact_id
	speed_up=false
	drift=Vector3.ZERO
	elements.puff=0
	elements.butterfly=Vector3.ZERO
	dino.clear_motion()
	chick.reset()
	close_up=0
	bonk_cam=0
	stepped=0
	soil="sand"
	ride=journey.ride
	caravan.visible=false
	if web!=null:
		var egg_coat:Dictionary=JSON.parse_string(str(web.eggData))
		chick.apply_coat(egg_coat)
		var companions:Array=JSON.parse_string(str(web.caravanData))
		caravan.configure(companions)
	gauntlet.configure(web!=null and bool(web.challenge),route,journey,retry)
	elements.reset()
	elements.configure(route,period,seed_id)
	if web!=null:
		chick.friends=bool(web.highFiveKnown)
		chick.chase=bool(web.hasSeen)
		ride.expertise=clampf(float(web.hatches)*.125,0,1)
		dino.tap_gap=clampf(float(web.beat),.16,.85)
		_beat=float(web.beat) if journey.genes>0 else -1.0
	dino.tap_time=-1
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
			KEY_C:
				if journey.egg.peek>.3: inspect=not inspect; side=false
				else: side=not side
			KEY_B: _tap()
			KEY_E:
				if not journey.arrived and stunt.phase=="" and not ride.airborne: mounted=not mounted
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

func _tap():
	var b:=journey.bond
	if b.looking and b.watch_time<2.58 and b.watch_time>.02 and mounted:
		var sz:=get_viewport().get_visible_rect().size
		var point:=camera.unproject_position(chick.paw_world())
		var hit:=true
		if web!=null and float(web.tapX)>=0:
			var where:=Vector2(float(web.tapX),float(web.tapY))*sz
			hit=point.distance_to(where)<minf(sz.x,sz.y)*.39 or (where/sz).distance_to(Vector2(.5,.5))<.32
		if hit and chick.high_five():
			high=2.86
			_paw=(point/sz).clamp(Vector2(.18,.19),Vector2(.82,.74))
			if web!=null: web.rememberPaw(_paw.x,_paw.y)
			return
	journey.pat(mounted)

func _take_photo(rank:int):
	if web==null or rank<=_photo or _photo_queued or not bool(web.photos): return
	_photo_queued=true
	var snap_serial:=serial
	await RenderingServer.frame_post_draw
	_photo_queued=false
	if snap_serial!=serial or web==null: return
	var image:=get_viewport().get_texture().get_image()
	if image==null or image.is_empty(): return
	var span:=maxi(image.get_width(),image.get_height())
	if span>880:
		image.resize(roundi(880.0*image.get_width()/span),roundi(880.0*image.get_height()/span),Image.INTERPOLATE_BILINEAR)
	var buf:=image.save_jpg_to_buffer(.84)
	if buf.size()>0:
		_photo=rank
		web.souvenir(Marshalls.raw_to_base64(buf))

func _physics_process(dt:float):
	if web!=null:
		if _visit_island(dt): return
		if int(web.roundId)!=serial:
			serial=int(web.roundId)
			restart(bool(web.retry))
		mode=int(web.mode)
		if int(web.renderTier)!=quality: _quality(int(web.renderTier))
		if mode==0: journey.egg.padding=int(web.padding)
		outing.ghost_enabled=bool(web.ghost)
		if _echo!=int(web.echo):
			_echo=int(web.echo)
			_reply=.29
		if int(web.patId)!=pat_id:
			pat_id=int(web.patId)
			if mode==1 and not journey.arrived: _tap()
		journey.assisted=bool(web.assisted)
		if mode==0 and journey.genes!=int(web.genes):
			journey.genes=int(web.genes)
			dino.set_markings(journey.genes)
		mounted=bool(web.mounted) or stunt.phase!="" or ride.airborne or ride.windup>0 or mode in [3,4]
		side=bool(web.side)
		inspect=bool(web.inspectBaby)
		speed_up=bool(web.fast)
		orbit=Vector2(float(web.yaw),float(web.pitch))
	var forward:=0.0
	var bond:=journey.bond
	var real_delta:=dt
	if mode==1 and not journey.arrived:
		_reply=maxf(0,_reply-dt)
		high=maxf(0,high-dt)
		bond.observer(dt,inspect,mounted and journey.egg.peek>.3 and not ride.airborne and stunt.phase=="" and ride.travel<198)
		if bond._lock:
			inspect=false
			if web!=null: web.leaveCloseup()
		# A close-up is voluntary. Give the player time to watch it.
		dt*=1.0-.83*bond.watch_mix
		if outing.slow>0 and not reduce: dt*=.53
		journey.affection=maxf(0,journey.affection-dt)
		mount=move_toward(mount,1.0 if mounted else 0.0,dt*1.35)
		if mounted and mount>=1.0:
			journey.parcel_mass=3.8*outing._pickup if outing.route==0 and outing.job==1 else 0.0
			if web!=null:
				forward=float(web.lean)
				ride.forward_lean=forward
				var turn:=clampf(float(web.turn),-1,1)
				var weight:=clampf(float(web.weight),-1,1)
				ride.lane_input=journey.assisted and (OS.has_feature("web") or "laneInput" in web) and bool(web.laneInput)
				ride.auto_lean=(OS.has_feature("web") or "autoLean" in web) and bool(web.autoLean)
				journey.advance(dt,float(web.throttle),turn,weight,bool(web.rise),bool(web.sprint),bool(web.jump),bool(web.catching))
			else:
				var turn:=float(Input.is_physical_key_pressed(KEY_D))-float(Input.is_physical_key_pressed(KEY_A))
				var throttle:=float(Input.is_physical_key_pressed(KEY_W))-float(Input.is_physical_key_pressed(KEY_S))
				var jump:=Input.is_physical_key_pressed(KEY_J) or Input.is_physical_key_pressed(KEY_F)
				forward=-mouse_pull.y
				ride.forward_lean=forward
				journey.advance(dt,throttle,turn,mouse_pull.x,Input.is_physical_key_pressed(KEY_SPACE),Input.is_physical_key_pressed(KEY_SHIFT),jump,jump)
			if gauntlet.active: gauntlet.tick(dt,journey)
			if journey.arrived: mode=3
			elif journey.stage=="lost": mode=4
	if mode!=2:
		if journey.arrived:
			mode=3
			mounted=true
			mount=1
			side=false
			orbit=Vector2.ZERO
			if speed_up and journey.stage=="arrival": dt*=3.0
		age+=dt
		lean=lerpf(lean,forward,1.0-exp(-dt*8.0))
		world.bridge(ride.travel,0.0 if ride.airborne else .58+.25*ride.speed/8+.17*ride.compression,ride.offset,ride.pressure,ride.heading)
		world.rain=journey.egg.storm
		world.wind=bond.wind
		elements.wind=bond.wind
		elements.thunder=0.0 if reduce else bond.thunder
		if impact_seen!=stunt.impact_id:
			impact_seen=stunt.impact_id
			elements.contact(stunt.impact_point,1.0 if stunt.medium=="mud" else 0.0,4.0+2.0*stunt.ground_impact,1.0)
		if mode==1 and mounted: world.follow(ride,outing.shortcut,dt)
		world._process(dt)
		_place(dt)
		if mode==1 and not mounted and outing.route==0 and outing.job==1:
			outing._carry_parcel(dt,dino,ride,outing.spot(world,97.0,3.5),not reduce)
		if (mode==1 and mounted) or (journey.arrived and hatch_time==0.0):
			outing.update(dt,journey,dino,not reduce)
			if journey.stage=="ride":
				if outing.near>.28: _take_photo(5)
				elif high>1.8 and high<2.54: _take_photo(6)
				elif bond.watch_time>1.25: _take_photo(3)
		if journey.arrived: _hatch(dt)
		_atmosphere(dt)
	if mode!=2:
		_view(real_delta)
		caravan.visible=mode==1 and mounted and show_card<.42 and not inspect and not journey.arrived
		if caravan.visible: caravan.tick(dt,world,ride,quality)
	hud_time-=real_delta
	if hud_time<=0 or last_mode!=mode:
		last_mode=mode
		hud_time=.09
		if web!=null:
			if gauntlet.active:
				web.gates(gauntlet.hits,gauntlet.passed,gauntlet.distance,gauntlet.lane,gauntlet.flash,gauntlet.cue,gauntlet.target)
			var egg:=journey.egg
			var straps:=ride.tension
			var strain:=clampf((maxf(maxf(straps.x,straps.y),maxf(straps.z,straps.w))-1)*.8,0,1)
			if not _sent and journey.stage in ["hatched","lost"]:
				_sent=true
				web.logRide(outing.record(ride.elapsed) if journey.stage=="hatched" else "",world.track_data(),not journey._damaged and journey._crossed,ride.elapsed,outing.record_ok)
			web.events(outing.job,outing.shortcut,outing.used,ride.streak,ride.spring,ride.rebound,outing.near,high,bond.quiet_crossing,world._stress,strain,egg.sneeze_at,ride.windup,ride.perfect,journey.care)
			web.showRide(ride.travel,ride.speed,ride.warning,ride.saves,ride.landing,ride.saved,
				ride.balance,ride.mud,mode in [3,4],ride.elapsed,ride.offset,ride.stand,mount,
				journey.health,ride.loaded,journey.stage,journey.emotion,journey.energy,journey.trust,
				journey.memory,stunt.phase,journey.direction,journey.notice,ride.slip,ride.heading,ride.airborne,
				egg.coconut,egg.peek,egg.tickle,egg.soothed,egg.tapped,stepped,soil,ride.gait_name,
				egg.storm,egg.dirt,journey.affection,stunt.recovery,
				bond.act,bond.intensity,bond.stamp,bond.history.x,bond.history.y,hatch_time,bond.thunder,bond.watch_time)
		else:
			native_label.text="DAS LETZTE EI    %d / 200 m    ·    %d km/h    ·    %d abgefedert    ·    %s" % [ride.travel,ride.speed*3.6,ride.saves,journey.stage]
			if ride.loaded: native_label.text+="    ·    Ei %d %%"%journey.health
			if mode!=1: native_label.text+="\nEnter zum Reiten   ·   WASD + Maus   ·   Leertaste federt   ·   J springt oder fängt   ·   G Spurhilfe"

func _place(dt:float):
	var s:=ride.travel
	var x:=ride.x
	var h:float=world.floor_at(s,x)
	var moving:bool=mounted and mount>=1 and mode==1
	var speed:=ride.stride_speed if moving else 0.0
	heading=-ride.heading
	dino.position=Vector3(x,h+ride.jump_height,-s)
	dino.rotation.y=heading
	var egg:=journey.egg
	var bond:=journey.bond
	dino.windup=ride.windup
	dino.spring=ride.spring
	dino.expertise=ride.expertise
	dino.suspension=ride.suspension
	dino.care=clampf(journey.care*1.6,0,1) if not journey.arrived else 0
	if _beat>0 and moving and s>=15.8:
		_beat=-1
		dino.tap_time=0
	if dino.tap_time>=0 and moving:
		var before:float=dino.tap_time
		dino.tap_time+=dt
		for at in [.13,.13+dino.tap_gap]:
			if before<at and dino.tap_time>=at and web!=null: web.foot()
		if dino.tap_time>1.4: dino.tap_time=-1
	dino.footholds=ride.footholds
	dino.tension=ride.tension
	dino.saddle_slide=ride.saddle_slide
	dino.wind=bond.wind
	dino.intent="" if journey.arrived else bond.intent
	if not mounted or mode==0:
		dino.intent="rub" if journey.affection>0 else ["sniff","flies","rest","rub"][int(age/4.0)%4]
	dino.wetness=egg.wetness
	dino.dirt=egg.dirt
	dino.fright=maxf(egg.startle,.54*ride.slip)
	dino.attend=egg.attend if ride.loaded else 0.0
	dino.shake=egg.shake
	dino.helmet=egg.helmet
	dino.reaching=egg.reaching if ride.loaded else 0.0
	dino.gait_name=ride.gait_name if moving else "idle"
	dino.rope=ride.rope if moving else Vector2.ZERO
	dino.pitch_body=ride.pitch_body
	dino.tail_force=ride.tail_force
	dino.strafe=ride.strafe if moving else 0
	dino.backpedal=ride.backpedal if moving else 0
	dino.rig_angles=ride.rig_angles
	dino.pressure=ride.pressure
	dino.stagger=ride.stagger
	dino.trust=clampf(journey.trust*.01+journey.affection*.33,0,1)
	dino.branch_grip=world.branch_at(s,x) if moving else Vector3.ZERO
	dino.cracks=egg.cracks
	dino.forward_lean=lean
	dino.bank=ride.roll
	dino.cargo=ride.loaded or journey.arrived
	dino.egg_health=journey.health
	dino.swing=clampf(ride.sway+.38*egg.shift,-1.0,1.0)
	dino.traction=ride.traction
	dino.air=ride.jump_height
	dino.emotion="happy" if journey.affection>0 else journey.emotion
	dino.focus=-1 if journey.affection>0 else journey.focus
	dino.fallen=stunt.phase!=""
	dino.mount=mount
	if ride.distance!=last_travel or dt==0 or (s>=122 and s<=148) or s==0: _shade(s,x)
	var ground:=Vector4.ZERO
	for i in 4:
		var at:Vector3=dino.to_global(dino.foot_probe(i,dt,ride.distance,speed))
		ground[i]=clampf(world.floor_at(-at.z,at.x)-h,-.65,.65)
	dino.pose(dt,ride.distance,speed,ride.balance,ride.stand,ride.compression,ride.steer,ground)
	var nose_t:=ride.travel-egg.sneeze_at
	chick.inhale=smoothstep(-4.5,-.4,nose_t)*(1.0-smoothstep(-.3,.7,nose_t))
	var socket:Transform3D=dino._shell.global_transform
	lens_at=socket*Vector3(0,.40,.77)
	chick.lens=lens_at
	chick.act="normal" if journey.arrived else bond.act
	chick.intensity=0.0 if journey.arrived else bond.intensity
	chick.tilt=bond.tilt
	elements.butterfly=socket*Vector3(-.72-.11*sin(age*4),.49+.12*cos(age*6.4),.23*cos(age*1.4)) if bond.butterfly>.04 and not journey.arrived else Vector3.ZERO
	if not journey.arrived: chick.update(dt,journey.egg_genes,maxf(egg.knock,sin(PI*_reply/.29)),egg.peek,egg.sneeze,egg.climb,egg.coconut)
	if bond.act=="wake" and not journey.arrived:
		elements.butterfly=chick.face_point+Vector3.UP*.055
	if moving and not ride.airborne:
		for i in 4:
			if dino.touchdown[i]:
				_imprint(i)
	last_travel=ride.distance

func _hatch(dt:float):
	if hatch_time==0.0:
		chick.proud=outing.job==2 or ride.best_streak>=2 or (journey.bond.quiet_crossing and journey.egg.soothed)
		nursery.visible=true
		nursery.position=dino.to_global(Vector3(1.34,0,-1.87))
		nursery.position.y=world.floor_at(-nursery.position.z,nursery.position.x)+.025
		nursery.rotation.y=heading
		world.cradle.position=nursery.position
		hand.global_transform=dino._shell.global_transform
		chick.at_nest=hand
		lift=hand.global_transform
		arrival_eye=camera.position
		arrival_look=last_target
	hatch_time+=dt
	var t:=hatch_time
	var nest:=nursery.position
	var root_basis:Basis=dino.global_basis.orthonormalized()
	var land:Vector3=nest+root_basis*Vector3(0,.39,.68)
	if t>1.90:
		var up:=lift.origin+Vector3.UP*.27
		var carry:Vector3=dino.to_global(Vector3(1.11,1.22,.47))
		var low:Vector3=dino.to_global(Vector3(1.35,1.08,-1.34))
		hand.position=nursery.to_local(lift.origin.lerp(up,smoothstep(1.9,2.31,t))
			.lerp(carry,smoothstep(2.28,2.80,t)).lerp(low,smoothstep(2.78,3.65,t))
			.lerp(land,smoothstep(3.62,4.0,t)))
		var turn:Basis=root_basis*Basis(Vector3.UP,PI)
		hand.global_basis=lift.basis.orthonormalized().slerp(turn,smoothstep(2.35,3.98,t))
	dino.finale(t,hand.global_position,nest,dt)
	if t<=1.9:
		hand.global_transform=dino._shell.global_transform
		lift=hand.global_transform
	chick.update(dt,journey.egg_genes,0,1,0,0,journey.egg.coconut)
	dino._shell.visible=false
	var tip:Vector3=dino.snout_world()
	chick.finale(t,journey.egg_genes,nest,tip,dt)
	elements.puff=smoothstep(10.03,10.15,t)*(1.0-smoothstep(10.21,10.69,t))
	elements.puff_at=tip
	elements.puff_toward=chick.face_point
	if t>12.85 and t<15.5 and _photo<4: _take_photo(4)
	if t>=END: journey.complete()

func _home_view(aspect:float,tall:bool):
	var t:=hatch_time
	var unveil:=smoothstep(0,.96,t)
	var lift_shot:=smoothstep(1.4,2.8,t)
	var meet:=smoothstep(3.3,5.0,t)
	var contact:=smoothstep(6.7,7.9,t)*(1.0-smoothstep(9.25,10.05,t))
	var settle:=smoothstep(10.35,11.65,t)
	var nest:=nursery.position
	var nose:Vector3=dino.snout_world()
	var aim:Vector3=hand.global_position
	aim=aim.lerp(dino.to_global(Vector3(.60,1.35,.35)),.45*(1.0-lift_shot))
	aim=aim.lerp(nest+Vector3.UP*.53,meet)
	aim=aim.lerp((nose+chick.face_point)*.5,.70*contact)
	aim=aim.lerp(nest.lerp(dino.position,.25)+Vector3.UP*.55,settle)
	var dist:=maxf(1.0,.62/aspect)
	var delta:=Vector3(3.72,1.32,2.92).lerp(Vector3(1.69,1.31,-3.38),lift_shot)
	delta=delta.lerp(Vector3(1.17,.82,-3.6),meet)
	delta=delta.lerp(Vector3(-1.60,.55,-2.61),contact)
	delta=delta.lerp(Vector3(1.01,1.3,-4.6),settle)
	if reduce:
		# A single fixed three-quarter shot keeps both the basket and
		# the nest in frame, even on a narrow phone. No rotating pan.
		unveil=1.0
		delta=Vector3(4.8,1.57,-3.95)
		aim=dino.to_global(Vector3(.80,1.08,-.52))
	var shadow:=smoothstep(11.60,12.25,t)*(1.0-smoothstep(16.0,16.60,t))
	if not reduce:
		delta=delta.lerp(Vector3(-.72,1.95,-1.94),shadow)
		aim=aim.lerp(nest+Vector3.UP*.31+dino.global_basis*Vector3(-.04,0,.03),shadow)
	settle=smoothstep(16.55,17.1,t) if reduce else settle*(1.0-shadow)
	var goal:Vector3=aim+dino.global_basis*delta*dist
	camera.position=arrival_eye.lerp(goal,unveil)
	camera.near=.11
	camera.fov=lerpf(58 if tall else 48,52.0 if tall else 43.0,unveil)
	camera.v_offset=-.17*settle*dist*delta.length()
	camera.h_offset=-.33*settle*delta.length() if web!=null and bool(web.compact) else 0
	camera.look_at(arrival_look.lerp(aim,unveil),Vector3.UP)
	elements.clear_view(maxf(.9,delta.length()*dist-1.6))

func _view(dt:float):
	var size:=get_viewport().get_visible_rect().size
	var aspect:=size.x/maxf(1,size.y)
	var tall:=aspect<.88
	if journey.arrived and hatch_time>0.0:
		_home_view(aspect,tall)
		return
	camera.near=.46
	var showcase:bool=mode in [0,3,4] or not mounted
	show_card=move_toward(show_card,1.0 if showcase else 0.0,dt*(4.0 if reduce else .95))
	var show_t:=smoothstep(0.0,1.0,show_card)
	rescue_camera=move_toward(rescue_camera,1.0 if stunt.phase!="" else 0.0,dt*2.3)
	# Keep manual views and the accessibility preference in control.
	var egg:=journey.egg
	# During a rise frame the stirrups and seat beside the egg. The rider's
	# hand-controlled orbit and reduced-motion setting always take priority.
	var follow:=mounted and mode==1 and not side and not reduce and orbit.length()<.05 and stunt.phase==""
	var standing:=smoothstep(.06,.91,ride.stand) if follow else 0.0
	var cinema:=follow and standing<.1 and absf(ride.steer)<.48 and ride.loaded
	# Keep the approach clear of automatic cutaways. Manual orbit, side
	# view and the rider's stand-up view remain under the player's control.
	if gauntlet.active and gauntlet.distance>=0 and gauntlet.distance<=Gauntlet.PREVIEW:
		cinema=false
	var peek_cam:=smoothstep(167,173,ride.travel)*(1.0-smoothstep(185.0,192.0,ride.travel))
	var nut_cam:=smoothstep(.0,.45,egg.coconut)*(1.0-smoothstep(1.63,2.50,egg.coconut))
	var act:=journey.bond.act
	if act in ["hide","bite","sit","copy","look","sleep","check","wake","heights"] and journey.egg.peek>.35:
		peek_cam=maxf(peek_cam,.56*journey.bond.intensity)
	close_up=lerpf(close_up,peek_cam if cinema else 0.0,1-exp(-5.6*dt))
	bonk_cam=lerpf(bonk_cam,nut_cam if cinema else 0.0,1-exp(-7.3*dt))
	var presentation:=2.19 if mounted else -2.05
	if mode==3: presentation=2.52 if tall else 1.81
	var photo:float=heading+presentation+(.0 if reduce else .095*sin(age*.47))
	var chase:float=heading+(1.29 if side else .105)+rescue_camera*stunt.side*.49
	chase+=close_up*.18+bonk_cam*.59
	chase=lerp_angle(chase,heading+.627,standing)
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
	var manual_arc:=smoothstep(.10,.99,absf(wrapf(orbit.x,-PI,PI))) if mode==1 else 0.0
	if side: radius=maxf(radius,dist)
	if manual_arc>0: radius=lerpf(radius,maxf(radius,dist),manual_arc)
	radius=lerpf(radius,4.7 if tall else 4.4,close_up)
	radius=lerpf(radius,6.45 if tall else 5.55,bonk_cam)
	radius+=rescue_camera*(3.4 if tall else 1.8)
	var ahead:=Vector3.FORWARD.rotated(Vector3.UP,heading)
	var target:Vector3=dino.position+Vector3.UP*(1.26+.17*standing)+ahead*1.95*(1.0-show_t)*(0.0 if side else 1.0)*(1.0-manual_arc)*(1.0-.52*standing)
	if close_up>.001:
		var basket:Vector3=dino._shell.global_position+Vector3.UP*.14
		target=target.lerp(basket.lerp(dino.position+Vector3.UP*2.08,.32),close_up)
	if bonk_cam>.001:
		target=target.lerp(dino.position+Vector3.UP*2.32,bonk_cam)
	if mode==3: target=target.lerp(nursery.position+Vector3.UP*.47,show_t*.39)
	if stunt.phase!="": target=target.lerp(dino.to_global(stunt.focus_point),rescue_camera*.46)
	var offset:=Vector3(sin(yaw),0,cos(yaw))*radius*cos(pitch)
	var eye:=1.9 if tall else 1.19
	if not mounted or mode==3: eye=2.58
	offset.y=lerpf(3.18,eye,show_t)+radius*sin(pitch)-ride.jump_height*.6
	offset.y=lerpf(offset.y,2.87,close_up)
	if not reduce and mode==1:
		offset.y+=sin(ride.distance*6.48)*.031-ride.compression*.065
	var at:Vector3=dino.position+offset
	at.y=maxf(at.y,world.floor_at(-at.z,at.x)+.62)
	var visit:=smoothstep(0,1,journey.bond.watch_mix) if not journey.arrived else 0.0
	if visit>0:
		var close:Vector3=dino._shell.to_global(Vector3(0,.42,1.16 if tall else 1.05))
		at=at.lerp(close,visit)
		target=target.lerp(dino._shell.to_global(Vector3(0,.32,.11)),visit)
		fov=lerpf(fov,74.0 if tall else 50.0,visit)
		camera.near=lerpf(.46,.052,visit)
	# Damp the small transverse impulses without delaying direct user input.
	var new_drift:=Vector3.ZERO
	if mode==1 and not reduce and not side and not ride.airborne:
		new_drift=Vector3(ride.steer*.46,.08*ride.pitch_body,-.19*minf(1,ride.speed/7.0)).rotated(Vector3.UP,heading)
	drift=drift.lerp(new_drift,1-exp(-dt*5))
	target+=drift*(1-visit)
	last_target=target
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
