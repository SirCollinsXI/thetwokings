extends Node3D
const BUILD=0
const ROAR=1
const RUN=2
const IMPACT=3
const SETTLE=4
const END=5
const START=-5.15
var plan=preload("res://plan.gd").new()
var island=preload("res://island.gd").new()
var rex=preload("res://rex.gd").new()
var props=preload("res://props.gd").new()
var sound=preload("res://sound.gd").new()
var hud=preload("res://hud.gd").new()
var camera=Camera3D.new()
var debris=Node3D.new()
var phase=BUILD
var tool=0
var muted=false
var help_open=false
var won=false
var best=0
var status=""
var report=""
var note=""
var note_life=0.0
var clock=0.0
var slow=false
var age=0.0
var stride=0.0
var shake=0.0
var view=Vector2.ZERO
var zoom=1.0
var focus=0.0
var overhead=false
var size=Vector2.ZERO
var visible_blocks={}
var solids={}
var flash=Node3D.new()
var flash_age=0.0
var points={}
var drag=false
var down=Vector2.ZERO
var pressed=""
var lane=0
var collisions=[]
var index=0
var speed=0.0
var hit_point=0.0
var held=false
var force=0.0
var rng=RandomNumberGenerator.new()
var diagnostic=false

func _ready():
	diagnostic=OS.get_cmdline_user_args().has("test")
	if OS.has_feature("web"):
		diagnostic=bool(JavaScriptBridge.eval("new URLSearchParams(location.search).get('qa')==='1'"))
	add_child(camera)
	camera.current=true
	camera.near=.65
	camera.far=135
	var world=WorldEnvironment.new()
	var env=Environment.new()
	env.background_mode=Environment.BG_COLOR
	env.background_color=Color("94e2f0")
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("e1f3ff")
	env.ambient_light_energy=.52
	world.environment=env
	add_child(world)
	var sun=DirectionalLight3D.new()
	sun.rotation_degrees=Vector3(-52,-36,0)
	sun.light_energy=.77
	sun.light_color=Color("fff2d6")
	sun.shadow_enabled=true
	sun.shadow_opacity=.59
	sun.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance=36
	add_child(sun)
	for child in [island,props,rex,debris,flash,sound,hud]: add_child(child)
	var ground=StaticBody3D.new()
	var floor_shape=BoxShape3D.new()
	floor_shape.size=Vector3(14,.5,8)
	collider(ground,floor_shape)
	ground.position=Vector3(-1.5,-.25,0)
	add_child(ground)
	get_viewport().size_changed.connect(resized)
	resized()
	reset_round()
	print("INSEL3D READY")

func collider(body,shape):
	var c=CollisionShape3D.new()
	c.shape=shape
	body.add_child(c)

func resized():
	size=get_viewport().get_visible_rect().size
	if size.x<1 or size.y<1: return
	points.clear()
	drag=false
	hud.layout(size)
	if phase==BUILD or overhead: home()
	position_camera()
	if diagnostic: get_tree().create_timer(.35).timeout.connect(ui_map)

func home():
	overhead=false
	view=Vector2(.32,.54) if hud.wide else Vector2(.47,.84)
	zoom=1.0
	if not hud.wide and size.x/size.y>.85: view=Vector2(.38,.60)

func position_camera():
	var aspect=size.x/maxf(1,size.y)
	var center=lerpf(-1.23 if hud.wide else -.80,0,smoothstep(1,1.8,zoom))
	var pivot=Vector3(lerpf(center,-.36,focus),0,0)
	var dir=Vector3(sin(view.x)*cos(view.y),sin(view.y),cos(view.x)*cos(view.y))
	var span=maxf(12.85,aspect*7.7) if hud.wide else maxf(11.9,aspect*10.8)
	span*=lerpf(1,.875,focus)/zoom
	var dist=20.0 if aspect>=.8 else 25.0
	if overhead:
		pivot=Vector3.ZERO
		span=maxf(6.7,aspect*(8.4 if hud.wide else 9.2))
		dist=32.0
	camera.keep_aspect=Camera3D.KEEP_WIDTH
	camera.fov=rad_to_deg(2*atan(span/(2*dist)))
	camera.position=pivot+dir*dist
	camera.look_at(pivot)
	# Keep the tabletop clear of the control strip.
	var shift=span/aspect*((-.014+.079*focus) if hud.wide else .01)
	if overhead: shift=-span/aspect*.038
	camera.position+=camera.basis.y*shift
	if shake>.001:
		camera.position+=camera.basis.y*shake*sin(clock*61)+camera.basis.x*shake*.65*cos(clock*43)

func ui_map():
	if not is_inside_tree() or hud.actions.is_empty(): return
	var data={}
	data["aspect"]=size.x/size.y
	for a in hud.actions:
		var s=hud.actions[a].get_center()*hud.unit
		data[a]=[s.x/size.x,s.y/size.y]
	for x in range(-2,3):
		for z in range(-2,3):
			var p=camera.unproject_position(Vector3(x,.05+plan.column(x,z).size(),z))
			data["p%d,%d"%[x,z]]=[p.x/size.x,p.y/size.y]
	print("MAP3D ",JSON.stringify(data))

func render_blocks():
	for node in props.tile.get_children(): node.free()
	visible_blocks.clear()
	for p in plan.cells:
		var col=plan.cells[p]
		for y in col.size():
			var b=props.make_block(Vector3(p.x,.54+y,p.y),col[y])
			visible_blocks[Vector3i(p.x,y,p.y)]=b

func reset_round():
	Engine.time_scale=1.0
	phase=BUILD
	slow=false
	focus=0
	shake=0
	note_life=0
	props.grid.show()
	props.route.hide()
	props.egg.show()
	props.egg.rotation=Vector3.ZERO
	rex.position=Vector3(START,0,0)
	rex.rotation=Vector3.ZERO
	rex.pose(0,0,0,0)
	for n in debris.get_children(): n.free()
	solids.clear()
	flash.hide()
	render_blocks()
	position_camera()
	hud.queue_redraw()

func launch(replay=false):
	if overhead or zoom>1.3: home()
	reset_round()
	rng.seed=1234
	phase=ROAR
	var predicted=plan.forecast()
	lane=predicted.lane
	collisions=predicted.hits
	age=0
	stride=0
	speed=0
	index=0
	won=false
	held=false
	force=plan.ENERGY
	status="Er nimmt die Mitte!" if lane==0 else "Er greift seitlich an!"
	props.route.position.z=lane
	props.route.show()
	for p in plan.cells:
		var col=plan.cells[p]
		var solid=StaticBody3D.new()
		var shape=BoxShape3D.new()
		shape.size=Vector3(.96,col.size(),.96)
		collider(solid,shape)
		solid.position=Vector3(p.x,col.size()*.5,p.y)
		debris.add_child(solid)
		solids[p]=solid
	if not replay:
		sound.play("start")
	else:
		slow=true
		Engine.time_scale=.35
	sound.play("roar")
	print("INSEL3D ATTACK ",plan.cost()," ",lane," ",replay)
	hud.queue_redraw()

func chip(p:Vector3,material:int,whole:bool,dir:float):
	var body=RigidBody3D.new()
	var dim=rng.randf_range(.15,.34) if not whole else .94
	var shape=BoxShape3D.new()
	shape.size=Vector3.ONE*dim
	body.mass=[1.0,2.1,4.0,.38][material]*dim*dim*dim
	collider(body,shape)
	var part=MeshInstance3D.new()
	if material==3:
		part.mesh=SphereMesh.new()
		part.mesh.radial_segments=5
		part.mesh.rings=3
		part.mesh.height=1.0
		part.scale=Vector3(.9,.35,1)
		part.material_override=props.mats[Color("fff5cb")]
	else:
		part.mesh=props.blocks[material]
	part.scale*=dim
	body.add_child(part)
	body.position=p
	body.linear_velocity=Vector3(rng.randf_range(.8,2.7),rng.randf_range(.4,2.1),dir*rng.randf_range(1.0,2.7))*(.71 if whole else 1.65)
	body.angular_velocity=Vector3(rng.randf_range(-6,6),rng.randf_range(-3,4),rng.randf_range(-5,5))
	debris.add_child(body)

func knock_out(px:int,z:int):
	var col=plan.column(px,z)
	solids[Vector2i(px,z)].free()
	solids.erase(Vector2i(px,z))
	for i in col.size():
		var b=visible_blocks[Vector3i(px,i,z)]
		b.hide()
		if i==1:
			for j in 7:
				var off=Vector3((j%2)*.42-.2,(j%3)*.33-.3,(j%4)*.24-.4)
				chip(b.position+off,col[i],false,1 if j%2 else -1)
		else:
			chip(b.position,col[i],true,1 if i%2 else -1)

func encounter(event):
	phase=IMPACT
	hit_point=rex.position.x
	held=event.held
	force=maxf(0,event.force-event.work)
	age=0
	shake=.16
	sound.play("crash")
	burst(Vector3(event.x-.54,1.34,lane),false)
	if not held:
		knock_out(event.x,lane)
		status="Mauer gebrochen!"
	else:
		status="Sie hält!"
		sound.play("crack")
	hud.queue_redraw()

func finish(win:bool):
	phase=SETTLE
	status="Nest geschützt" if win else "Ei verloren"
	won=win
	hit_point=rex.position.x
	age=0
	if win:
		burst(Vector3(3.64,1.27,0),true)
		if not best or plan.cost()<best: best=plan.cost()
		report="Dein Rekord in dieser Runde liegt bei %d Talern."%best
	elif collisions.is_empty():
		report="Sperre jeden goldenen Weg zwei Lagen hoch."
	elif plan.cost() and plan.cells.values().all(only_earth):
		report="Die Erde bricht. Verstärke den Kern."
	else:
		report="Stütze die getroffene Reihe von hinten ab."
	if not win:
		props.egg.hide()
		sound.play("crack")
		for i in 8: chip(Vector3(3.64,.8+i*.09,0),3,false,1 if i%2 else -1)
	hud.queue_redraw()

func only_earth(a:Array) -> bool:
	return a.all(func(m): return m==0)

# A brief ring of chips marks contact even when the structure holds.
func burst(p:Vector3,victory:bool):
	for n in flash.get_children(): n.free()
	flash_age=0
	flash.position=p
	flash.show()
	var mesh=BoxMesh.new()
	mesh.size=Vector3(.065,.24,.065)
	var m=StandardMaterial3D.new()
	m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color=Color("fff787" if victory else "ffe188")
	mesh.material=m
	for i in 12:
		var a=TAU*i/12
		var b=MeshInstance3D.new()
		flash.add_child(b)
		b.mesh=mesh
		b.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		b.position=Vector3(cos(a),.33+.34*(i%3),sin(a)) if victory else Vector3(-.25,cos(a),sin(a))
		b.rotation=Vector3(-a,0,0) if not victory else Vector3(0,-a,-.5)

func step_height() -> float:
	var lift=0.0
	for x in range(-2,3):
		if plan.column(x,lane).size()!=1: continue
		var distance=absf(x-rex.position.x)
		lift=maxf(lift,1.02*(1-smoothstep(.55,1.32,distance)))
	return lift

func _physics_process(dt):
	if help_open: return
	clock+=dt
	if flash.visible:
		flash_age+=dt
		flash.scale=Vector3.ONE*(.45+smoothstep(0,.35,flash_age)*.73)
		for piece in flash.get_children():
			piece.scale=Vector3.ONE*maxf(.001,1.0-flash_age/.45)
		if flash_age>=.45: flash.hide()
	for piece in debris.get_children():
		if piece.position.y < -3: piece.queue_free()
	age+=dt
	shake=move_toward(shake,0,dt*.65)
	if note_life>0:
		note_life-=dt
		if note_life<=0: hud.queue_redraw()
	match phase:
		BUILD:
			rex.pose(clock*.96,0,maxf(0,sin(clock*1.72))*.12,0)
		ROAR:
			focus=smoothstep(0,1.1,age)
			rex.pose(.2,0,sin(PI*clampf(age/1.26,0,1)),0)
			rex.position.z=lane*smoothstep(0,1.18,age)
			rex.rotation.y=-lane*.33*sin(PI*clampf(age/1.18,0,1))
			if age>1.26:
				phase=RUN
				status="Ansturm"
				props.grid.hide()
				speed=1.15
				hud.queue_redraw()
		RUN:
			speed=move_toward(speed,.95+2.55*sqrt(force/plan.ENERGY),dt*4.6)
			var old=stride
			stride+=dt*speed*TAU/2.65
			if floori(stride/PI)>floori(old/PI): sound.play("step")
			rex.position.x+=speed*dt
			rex.position.z=lane*(1.0-smoothstep(.70,1.84,rex.position.x))
			rex.rotation.y=lane*.45*sin(PI*smoothstep(.7,1.84,rex.position.x))
			rex.position.y=step_height()
			rex.pose(stride,1,0,0)
			if index<collisions.size() and rex.position.x>=collisions[index].x-2.04:
				encounter(collisions[index])
				index+=1
			elif rex.position.x>=1.83: finish(false)
		IMPACT:
			var u=clampf(age/(.42 if held else .24),0,1)
			rex.position.x=hit_point-(.48 if held else .13)*sin(u*PI*.62)
			rex.position.y=step_height()
			rex.pose(stride,.36,0,sin(u*PI))
			if u>=1:
				if held: finish(true)
				else:
					speed=.77
					phase=RUN
		SETTLE:
			var u=clampf(age/1.08,0,1)
			if won:
				rex.position.x=hit_point-.48*smoothstep(0,1,u)
				rex.position.y=step_height()
				rex.pose(stride-u*2,.24,sin(PI*u),0)
			else:
				rex.pose(stride,.1,sin(PI*u),0)
				props.egg.rotation.z=-u
			if u>=1:
				phase=END
				Engine.time_scale=1.0
				slow=false
				sound.play("win" if won else "loss")
				hud.queue_redraw()
				print("INSEL3D RESULT ",won," ",plan.cost())
	position_camera()

func say(s:String):
	note=s
	note_life=2.2
	hud.queue_redraw()

func place(p:Vector2):
	var origin=camera.project_ray_origin(p)
	var dir=camera.project_ray_normal(p)
	var cell=Vector2i(-99,-99)
	var nearest=INF
	for x in range(-2,3):
		for z in range(-2,3):
			var area=AABB(Vector3(x-.5,0,z-.5),Vector3(1,.048+plan.column(x,z).size(),1))
			var hit=area.intersects_ray(origin,dir)
			if hit!=null and hit.distance_squared_to(origin)<nearest:
				nearest=hit.distance_squared_to(origin)
				cell=Vector2i(x,z)
	var msg=plan.edit(cell,tool)
	if msg!="":
		say(msg)
		return
	render_blocks()
	sound.play("undo" if tool==3 else "place")
	note_life=0
	if diagnostic: print("EDIT3D ",cell," ",tool," ",plan.cost())
	hud.queue_redraw()

func act(a:String):
	match a:
		"0","1","2","3":
			tool=int(a)
			note_life=0
		"clear":
			plan.clear()
			render_blocks()
			sound.play("undo")
			say("Baufeld leer. Rückgängig ist möglich.")
		"undo":
			plan.undo()
			render_blocks()
			note_life=0
			sound.play("undo")
		"view": home()
		"zoom":
			if overhead or zoom>=1.28: home()
			elif phase==BUILD:
				overhead=true
				view=Vector2(0,1.52)
				zoom=1.64
			else: zoom=1.64
		"audio":
			muted=not muted
			AudioServer.set_bus_mute(0,muted)
			if not muted: sound.play("place")
		"help","close": help_open=not help_open
		"launch": launch()
		"build": reset_round()
		"replay": launch(true)
		"slow":
			slow=not slow
			Engine.time_scale=.35 if slow else 1.0
	position_camera()
	hud.queue_redraw()

func contact(i:int,p:Vector2,b:bool,cancelled=false):
	if b:
		points[i]=p
		if points.size()==1:
			pressed=hud.hit(p)
			down=p
			drag=false
		else: drag=true
	elif points.has(i):
		points.erase(i)
		if cancelled or drag or not points.is_empty() or p.distance_to(down)>10*hud.unit: return
		var a=hud.hit(p)
		if a!=pressed: return
		if a!="": act(a)
		elif phase==BUILD: place(p)

func motion(i:int,p:Vector2):
	if not points.has(i) or help_open: return
	var old=points[i]
	points[i]=p
	if points.size()==2:
		overhead=false
		var other=points[points.keys()[0] if points.keys()[0]!=i else points.keys()[1]]
		zoom=clampf(zoom*p.distance_to(other)/maxf(1,old.distance_to(other)),.75,2.25)
		hud.queue_redraw()
	elif pressed=="" and (drag or p.distance_to(down)>8*hud.unit):
		drag=true
		overhead=false
		view.x-=(p.x-old.x)*.009/hud.unit
		view.y=clampf(view.y+(p.y-old.y)*.006/hud.unit,.23,1.48)
	position_camera()

func _input(e):
	if e is InputEventScreenTouch:
		contact(e.index,e.position,e.pressed,e.canceled)
	elif e is InputEventScreenDrag: motion(e.index,e.position)
	elif e is InputEventMouseButton:
		if e.button_index==MOUSE_BUTTON_LEFT: contact(-1,e.position,e.pressed)
		elif e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
			overhead=false
			zoom=clampf(zoom*(1.1 if e.button_index==MOUSE_BUTTON_WHEEL_UP else .91),.75,2.25)
			hud.queue_redraw()
	elif e is InputEventMouseMotion: motion(-1,e.position)
	elif e is InputEventKey and e.pressed and not e.echo:
		if help_open: act("close")
		elif e.keycode==KEY_SPACE: act("launch" if phase==BUILD else "build")
		elif e.keycode==KEY_R: act("view")
		elif phase==BUILD:
			if e.keycode==KEY_Z: act("undo")
			elif e.keycode>=KEY_1 and e.keycode<=KEY_4: act(str(e.keycode-KEY_1))
			elif e.keycode==KEY_DELETE: act("clear")
