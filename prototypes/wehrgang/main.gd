extends Node3D
const Blueprint=preload("res://blueprint.gd")
var challenge=preload("res://challenges.gd").new()
var tilt=preload("res://tilt.gd").new()
var future=[]
const Plan=preload("res://plan.gd")
const VAN_START=3.55
const VAN_END=-3.55
const FLIGHT=1.14
var plan=Plan.new()
var land=preload("res://land.gd").new()
var actors=preload("res://actors.gd").new()
var props=preload("res://props.gd").new()
var hud=preload("res://hud.gd").new()
var sound=preload("res://sound.gd").new()
var camera=Camera3D.new()
var effects=Node3D.new()
var ball=MeshInstance3D.new()
var markers=Node3D.new()
var mark_mesh=BoxMesh.new()
var nodes={}
var history=[]
var initial=[]
var backup=[]
var parked=false
var delivered=false
var crossed=false
var fired=false
var survived=false
var won=false
var busy=false
var slow=false
var help_open=false
var muted=false
var stars=0
var cost=1
var high_cost=1
var tool=0
var message=""
var motion_id=""
var t=0.0
var time=0.0
var wheel=0.0
var info={}
var shake=0.0
var points={}
var drag=false
var down=Vector2.ZERO
var pressed=""
var size=Vector2.ZERO
var view=Vector2.ZERO
var overhead=false
var zoom=1.0
var diagnostic=false
var flash_time=0.0
var cue=Node3D.new()
var rng=RandomNumberGenerator.new()

func _ready():
	diagnostic=OS.get_cmdline_user_args().has("test")
	if OS.has_feature("web"):
		diagnostic=bool(JavaScriptBridge.eval("new URLSearchParams(location.search).get('qa')==='1'"))
	add_child(camera)
	camera.current=true
	camera.near=.35
	camera.far=125
	camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	camera.keep_aspect=Camera3D.KEEP_HEIGHT
	var world=WorldEnvironment.new()
	var env=Environment.new()
	env.background_mode=Environment.BG_COLOR
	env.background_color=Color("78d0e6")
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("e1f3ff")
	env.ambient_light_energy=.49
	world.environment=env
	add_child(world)
	var sun=DirectionalLight3D.new()
	sun.rotation_degrees=Vector3(-52,-36,0)
	sun.light_energy=.66
	sun.light_color=Color("fff2d6")
	sun.shadow_enabled=true
	sun.shadow_opacity=.49
	sun.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance=36
	add_child(sun)
	for node in [land,props,actors,sound,markers,cue,ball,effects,hud]: add_child(node)
	var sphere=SphereMesh.new()
	sphere.radius=.185
	sphere.height=.37
	sphere.material=dye(Color("213047"))
	ball.mesh=sphere
	mark_mesh.size=Vector3(.20,.04,.16)
	mark_mesh.material=dye(Color("fff28b"))
	# Opening hint. It marks a possible next step, never a required location.
	for i in 2:
		var frame=MeshInstance3D.new()
		var shape=BoxMesh.new()
		shape.size=Vector3(.83-i*.13,.044,.83-i*.13)
		shape.material=dye(Color("125768") if not i else Color("ffc74a"))
		frame.mesh=shape
		frame.position.y=.045+i*.026
		frame.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		cue.add_child(frame)
	for i in 2:
		var bar=MeshInstance3D.new()
		var shape=BoxMesh.new()
		shape.material=dye(Color("163c49"))
		shape.size=Vector3(.41,.03,.095)
		bar.mesh=shape
		bar.rotation.y=i*PI/2
		bar.position.y=.118
		bar.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		cue.add_child(bar)
	cue.position=Vector3(1,0,0)
	var floor_body=StaticBody3D.new()
	var box=BoxShape3D.new()
	box.size=Vector3(10,.5,8)
	collider(floor_body,box)
	floor_body.position.y=-.25
	add_child(floor_body)
	if diagnostic: hud.draw.connect(ui_map,CONNECT_DEFERRED)
	get_viewport().size_changed.connect(resized)
	initial=plan.snapshot()
	resized()
	reset(true)
	var shared=Blueprint.restore_link(plan)
	if shared!="":
		high_cost=plan.cost()
		refresh()
		say(shared)
	print("WEHRGANG READY")

func _exit_tree():
	tilt.close()

func dye(c):
	var mat=StandardMaterial3D.new()
	mat.albedo_color=c
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	return mat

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
	home()
	position_camera()

func home():
	overhead=false
	view=Vector2(.29,.50) if hud.wide else Vector2(.31,.67)
	zoom=1.0

func position_camera():
	if hud.h<1: return
	var dir=Vector3(sin(view.x)*cos(view.y),sin(view.y),cos(view.x)*cos(view.y))
	var upper=45 if hud.wide else 105
	var lower=hud.deck
	var height=maxf(120,lower-upper)
	var vertical=6.45 if hud.wide else 7.55
	var span=maxf((9.75 if hud.wide else 9.35)*hud.h/hud.w,vertical*hud.h/height)
	var pivot=Vector3(0,1.42,0)
	if overhead:
		span=maxf(6.7*hud.h/hud.w,5.9*hud.h/height)
		pivot=Vector3.ZERO
	else:
		span/=zoom
	if motion_id=="fire" and not overhead:
		span*=1.0+.19*minf(1,5*t)*minf(1,3*maxf(0,1.98-t))
	camera.size=span
	camera.position=pivot+dir*27.0
	camera.look_at(pivot)
	camera.position+=camera.basis.y*(span*((upper+lower)*.5/hud.h-.5))
	if shake>.001: camera.position+=camera.basis.y*shake*sin(65*time)+camera.basis.x*shake*.51*cos(47*time)

func ui_map():
	if not is_inside_tree() or hud.actions.is_empty(): return
	var data={"aspect":size.x/size.y}
	for key in hud.actions:
		var s=hud.actions[key].get_center()*hud.unit
		data[key]=[s.x/size.x,s.y/size.y]
	for x in range(-2,3):
		for z in range(-2,3):
			var p=camera.unproject_position(Vector3(x,.04+plan.top(Vector2i(x,z)),z))
			data["p%d,%d"%[x,z]]=[p.x/size.x,p.y/size.y]
	print("MAP3D ",JSON.stringify(data))

func render_blocks():
	for node in props.tile.get_children(): node.free()
	nodes.clear()
	for v in plan.blocks:
		nodes[v]=props.make_block(Vector3(v)+Vector3.UP*.52,plan.blocks[v])
	cost=plan.cost()

func say(s):
	message=s
	hud.queue_redraw()

func refresh():
	render_blocks()
	cue.visible=not busy and not won and not fired and not parked and not crossed and not delivered and tool<4 and plan.blocks==initial[0]
	for node in markers.get_children(): node.free()
	if won or busy: return
	if tool==5: show_landing()
	if not crossed:
		var route=plan.route(parked)
		for p in route:
			var dot=MeshInstance3D.new()
			dot.mesh=mark_mesh
			dot.position=p+Vector3.UP*.047
			markers.add_child(dot)

# Preview each eligible pivot using the actual settle and clearance rules.
# Nothing on this layer collides with taps or modifies the real plan.
func show_landing():
	var preview=Plan.new()
	var solid=dye(Color("23dfcc"))
	var blocked=dye(Color("ff743d"))
	for v in plan.blocks:
		if v.y!=3 or v.x==0: continue
		preview.restore(plan.snapshot())
		var result=preview.tip(Vector2i(v.x,v.z),parked)
		if result.has("error"): continue
		var free=preview.obstruction(VAN_START,VAN_END)==null
		for i in range(1,result.parts.size()):
			var q=result.parts[i][1]
			var h=preview.top(Vector2i(q.x,q.z))
			for j in 4:
				var outline=MeshInstance3D.new()
				var mesh=BoxMesh.new()
				mesh.size=Vector3(.80,.064,.066) if j%2==0 else Vector3(.066,.064,.80)
				mesh.material=solid if free else blocked
				outline.mesh=mesh
				outline.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				outline.position=Vector3(q.x,h+.073,q.z)+[Vector3.FORWARD,Vector3.LEFT,Vector3.BACK,Vector3.RIGHT][j]*.37
				markers.add_child(outline)

func snapshot():
	return [plan.snapshot(),parked,delivered,crossed,fired,survived,high_cost,backup,challenge.walk]

func remember(state):
	future.clear()
	if history.size()>=70: history.pop_front()
	history.append(state)

func prepare(state):
	remember(state)
	if backup.is_empty(): backup=state[0]
	high_cost=maxi(high_cost,plan.cost())

func reset(fresh=false):
	if fresh or backup.is_empty(): plan.restore(initial)
	else: plan.restore(backup)
	history.clear()
	future.clear()
	challenge.walk=""
	challenge.menu=false
	backup=[]
	parked=false
	crossed=false
	delivered=false
	fired=false
	survived=false
	high_cost=plan.cost()
	tool=0
	stop_motion()
	align_figures()
	refresh()
	if fresh:
		home()
		position_camera()
	say(hint())

func stop_motion():
	markers.show()
	busy=false
	slow=false
	motion_id=""
	ball.hide()
	won=false
	shake=0.0
	info={}
	for n in effects.get_children(): n.queue_free()
	flash_time=0.0

func align_figures():
	actors.van.position=Vector3(0,.026,VAN_END if delivered else 0.0 if parked else VAN_START)
	actors.hiker.position=Vector3(3 if crossed else -3,3.026,0)
	actors.hiker.rotation.y=-PI*.60 if crossed else -PI*.5

func undo():
	if history.is_empty():
		say("Noch kein Schritt zum Zurücknehmen.")
		return
	future.append(snapshot())
	restore_step(history.pop_back())

func redo():
	if future.is_empty():
		say("Kein Schritt zum Wiederholen.")
		return
	history.append(snapshot())
	restore_step(future.pop_back())

func restore_step(state):
	plan.restore(state[0])
	parked=state[1]
	delivered=state[2]
	crossed=state[3]
	fired=state[4]
	survived=state[5]
	high_cost=state[6]
	backup=state[7]
	challenge.walk=state[8]
	stop_motion()
	align_figures()
	refresh()
	sound.play("undo")
	say(hint())

func hint():
	var guide=challenge.hint(self)
	if guide!="": return guide
	if crossed:
		if plan.obstruction(actors.van.position.z,VAN_END)!=null: return "Wanderer drüben! Mach die Fahrbahn frei."
		return "Wanderer drüben! Jetzt Durchfahrt."
	if not plan.route(parked).is_empty():
		if plan.used_roof: return "Das Dach trägt. Starte den Wanderer!"
		return "Der Weg zur Fahne ist frei. Wanderer starten!"
	if delivered: return "Post da. Jetzt darfst du die Straße bebauen."
	if tool==5: return "Tippe den Turm an. Zwei Lagen bleiben stehen."
	if plan.top(plan.LEFT)>=4 or plan.top(plan.RIGHT)>=4: return "Probiere Kippen und tippe den Turm an."
	if parked: return "Baue links und rechts am Dach eine Stufe."
	if plan.top(plan.LEFT)>0 and plan.top(plan.RIGHT)>0: return "Parke das Auto in der Mitte fürs Dach."
	if not plan.top(plan.RIGHT): return "Tippe aufs gelbe Plus oder bau deinen Weg." if cue.visible else "Rechts am Turm fehlt noch eine Stufe."
	return "Setze am blauen Turm eine Stufe."

func place(p:Vector2):
	var origin=camera.project_ray_origin(p)
	var dir=camera.project_ray_normal(p)
	var cell=Vector2i(-99,-99)
	var nearest=INF
	for x in range(-2,3):
		for z in range(-2,3):
			var q=Vector2i(x,z)
			var box=AABB(Vector3(x-.50,0,z-.50),Vector3(1,.048+plan.top(q),1))
			var hit=box.intersects_ray(origin,dir)
			if hit!=null and hit.distance_squared_to(origin)<nearest:
				nearest=hit.distance_squared_to(origin)
				cell=q
	edit(cell)

func edit(cell):
	var state=snapshot()
	if tool==5:
		var result=plan.tip(cell,parked)
		if result.has("error"):
			say(result.error)
			return
		remember(state)
		if fired: survived=false
		start("tip",result,"Der Turm kippt …")
		sound.play("crack")
		return
	var error=plan.edit(cell,tool,parked)
	if error!="":
		say(error)
		return
	remember(state)
	if fired: survived=false
	refresh()
	sound.play("undo" if tool==4 else "place")
	say(hint())
	if diagnostic: print("WEHRGANG PLACED ",cell.x," ",cell.y)

func begin_walk():
	var path=plan.route(parked)
	if path.is_empty():
		sound.play("loss")
		if plan.obstruction(0,0)==null and not parked and not delivered and not plan.route(true).is_empty():
			say("Parke das Auto. Sein Dach schließt die Lücke.")
		else: say("Kein Weg. Er schafft zwei Stufen pro Schritt.")
		return
	prepare(snapshot())
	challenge.record_path(plan,path)
	start("walk",{"path":path,"edge":0},"Über das Dach!" if plan.used_roof else "Der Wanderer ist unterwegs.")

func begin_van(id):
	var a=actors.van.position.z
	var b=VAN_END if id=="drive" else VAN_START if parked else 0.0
	var obstacle=plan.obstruction(a,b)
	if obstacle!=null:
		sound.play("horn")
		say("Straße blockiert. Zwei Lagen frei lassen!")
		ping(Vector3(obstacle)+Vector3.UP*.65,false)
		return
	prepare(snapshot())
	start(id,{"a":a,"b":b,"duration":.54+absf(a-b)*.33},"Die Post rollt …" if id=="drive" else "Das Auto rangiert …")
	sound.play("horn")

func begin_shot():
	var state=snapshot()
	var result=plan.shoot()
	if parked and plan.obstruction(0,0)!=null:
		plan.restore(state[0])
		say("Fahre erst aus der Gefahrenzone zurück.")
		return
	var fair=not crossed and not parked and not delivered and backup.is_empty()
	prepare(state)
	survived=fair and result.material!=-1
	result["from"]=land.muzzle
	result["to"]=Vector3(result.hit)+Vector3.UP*.52
	ball.position=result.from
	ball.show()
	start("fire",result,"Beschuss auf den blauen Pfeiler!")
	sound.play("crash")

func start(id,data,caption):
	info=data
	motion_id=id
	t=0.0
	busy=true
	markers.hide()
	cue.hide()
	if id=="tip":
		info["meshes"]=[]
		for part in info.parts: info.meshes.append(nodes[part[0]])
	if overhead: home()
	position_camera()
	say(caption)

func finish():
	var id=motion_id
	busy=false
	motion_id=""
	markers.show()
	slow=false
	align_figures()
	if crossed and delivered:
		won=true
		stars=1+int(high_cost<=10)+int(survived)
		actors.hiker.rotation.y=PI
		sound.play("win")
		ping(actors.hiker.position+Vector3.UP*1.35,true)
		var next="Alle drei Kronen!" if stars==3 else "Schuss vor dem Start für die 3. Krone." if stars==2 and not survived else "Für mehr Kronen mit 10 Talern siegen."
		say("%d Taler · "%high_cost+next)
		print("WEHRGANG WON ",stars)
	elif id=="fire":
		say("Eisen hält! Teste beide Wege." if info.material==2 else "Kein Treffer. Links stand kein Pfeiler." if info.material==-1 else "Stütze getroffen. "+("Der Steg hält!" if not plan.route(parked).is_empty() else "Prüfe deinen Weg."))
	elif id=="tip" and plan.obstruction(0,0)!=null: say("Erde bricht. Verbinde den Steg mit Holz.")
	else: say(hint())
	refresh()
	print("WEHRGANG DONE ",id)

func step_walk():
	var path=info.path
	var j=info.edge
	var a=path[j]
	var b=path[j+1]
	var dy=b.y-a.y
	var duration=.42+.17*absf(dy)
	var u=clampf(t/duration,0,1)
	var angle=atan2(a.x-b.x,a.z-b.z)
	actors.hiker.rotation.y=lerp_angle(actors.hiker.rotation.y,angle,.30)
	var p=a.lerp(b,u)
	if absf(dy)>.05:
		var up=dy>0
		var m=(.27 if up else .73)
		var h=smoothstep(.04,.40,u)
		var f=smoothstep(.63,1.0,u)
		p=a.lerp(b,lerpf(m,1.0,f) if u>.5 else lerpf(0,m,h))
		p.y=lerpf(a.y,b.y,smoothstep(.09,.60,u) if up else smoothstep(.40,.91,u))+.12*sin(PI*u)
	actors.hiker.position=p
	actors.pose(time,1.0,wheel,sin(PI*u) if absf(dy)>.9 else 0.0,false)
	if u>=1:
		info.edge+=1
		t=0
		sound.play("step")
		if info.edge==path.size()-1:
			crossed=true
			finish()

func step_van():
	var u=clampf(t/info.duration,0,1)
	var prev=actors.van.position.z
	actors.van.position.z=lerpf(info.a,info.b,smoothstep(0,1,u))
	wheel+=prev-actors.van.position.z
	if u>=1:
		parked=motion_id=="park" and info.b==0
		delivered=motion_id=="drive"
		finish()

func fall_offsets(before):
	var pairs=[]
	# Match pieces bottom-up per column, including separated bridge decks.
	var heights={}
	for y in range(plan.MAX_HEIGHT):
		for v in before:
			if v.y!=y: continue
			var key=Vector2i(v.x,v.z)
			var target=heights.get(key,0)
			while target<plan.MAX_HEIGHT and not plan.blocks.has(plan.cell(key,target)): target+=1
			heights[key]=target+1
			if target!=y: pairs.append([nodes[v],v.y-target])
	return pairs

func settle_frame(u):
	for pair in info.falls:
		pair[0].position.y=pair[0].get_meta("rest")-minf(pair[1],6.9*u*u)

func start_fall(before):
	info["falls"]=fall_offsets(before)
	for pair in info.falls:
		pair[0].set_meta("rest",pair[0].position.y)
	shake=.065
	sound.play("crash")

func step_tip(delta):
	# A rigid, hinged row. Angular acceleration follows the torque about
	# the pin, with a starting nudge and different inertia per material.
	if not info.has("falls"):
		var moment=0.0
		var inertia=0.0
		for i in info.parts.size():
			var mass=[1.0,2.4,4.0,.62][info.parts[i][2]]
			moment+=mass*i
			inertia+=mass*(i*i+1.0/6.0)
		var angle=info.get("angle",0.0)
		var omega=info.get("omega",.98)+delta*9.81*moment/inertia*sin(angle)
		angle=minf(PI/2,angle+delta*omega)
		info.angle=angle
		info.omega=omega
		for part in info.parts:
			var n=nodes[part[0]]
			n.rotation.z=-info.dir*angle
			n.position=info.pivot+Vector3.UP*.02+Vector3.UP.rotated(Vector3.BACK,-info.dir*angle)*(part[0].y-2)
		if angle>=PI/2:
			for part in info.parts: nodes.erase(part[0])
			for i in info.parts.size():
				var part=info.parts[i]
				nodes[part[1]]=info.meshes[i]
			info["landed"]=t
			start_fall(info.standing)
	else:
		settle_frame(t-info.landed)
		if t-info.landed>.69: finish()

func step_shot():
	var u=clampf(t/FLIGHT,0,1)
	if u<1:
		ball.position=info.from.lerp(info.to,u)+Vector3.UP*(.5*9.81*FLIGHT*FLIGHT*u*(1-u))
	elif not info.has("falls"):
		ball.hide()
		if info.material>=0:
			if info.material!=2: nodes[info.hit].hide()
			ping(info.to,false)
			scatter(info.to,info.material)
		fired=true
		start_fall(info.loose)
		shake=.12
	else:
		settle_frame(t-FLIGHT)
		if t-FLIGHT>.82: finish()

func scatter(pos,k):
	for i in 12:
		var n=RigidBody3D.new()
		var shape=BoxShape3D.new()
		var s=rng.randf_range(.085,.20) if k!=2 else .06
		shape.size=Vector3.ONE*s
		collider(n,shape)
		var dot=MeshInstance3D.new()
		dot.mesh=props.blocks[k]
		dot.scale=Vector3.ONE*s
		n.add_child(dot)
		n.position=pos
		n.linear_velocity=Vector3(rng.randf_range(-2.2,2.2),rng.randf_range(1.0,3.3),rng.randf_range(-3.1,1.1))
		n.angular_velocity=Vector3(6,9,-5)
		effects.add_child(n)
	flash_time=1.1

func ping(p,win):
	for i in 14:
		var dot=MeshInstance3D.new()
		dot.mesh=mark_mesh
		dot.material_override=dye(Color("fff788") if win else Color("ff6c35"))
		dot.position=p
		dot.set_meta("dir",Vector3(cos(i*TAU/14),sin(i*TAU/14),.32))
		effects.add_child(dot)
	flash_time=.8

func _physics_process(dt):
	tilt.tick(self,dt)
	if help_open or challenge.menu: return
	if cue.visible: cue.scale=Vector3.ONE*(.92+.08*cos(4.0*time))
	var delta=dt*(.34 if slow else 1.0)
	time+=delta
	t+=delta
	if shake>.0: shake=move_toward(shake,0,delta*.44)
	if flash_time>0:
		flash_time-=delta
		for n in effects.get_children():
			if n.has_meta("dir"):
				n.position+=n.get_meta("dir")*delta*1.9
				n.rotation.y+=delta*4.0
				n.scale=Vector3.ONE*maxf(.01,flash_time)
			if flash_time<=0: n.queue_free()
	if motion_id!="walk": actors.pose(time,0,wheel,0,won)
	match motion_id:
		"walk": step_walk()
		"drive","park": step_van()
		"tip": step_tip(delta)
		"fire": step_shot()
	position_camera()

func act(a:String):
	if a=="bar" or (help_open and a not in ["help","close"]): return
	if diagnostic: print("WEHRGANG ",a)
	if challenge.menu:
		if a in ["m0","m1","m2","m3"]:
			var n=int(a.substr(1))
			if n!=challenge.mode:
				challenge.mode=n
				reset(true)
			challenge.menu=false
		elif a=="cancel": challenge.menu=false
		hud.queue_redraw()
		return
	match a:
		"missions":
			if not busy: challenge.menu=true
		"share":
			if not busy: say(Blueprint.share(plan))
		"help","close": help_open=not help_open
		"audio":
			muted=not muted
			AudioServer.set_bus_mute(0,muted)
			if not muted: sound.play("place")
		"zoom":
			if overhead: home()
			else:
				overhead=true
				view=Vector2(0,PI*.499)
		"view": home()
		"reset":
			if motion_id=="tip":
				undo()
			elif backup.is_empty() and not busy and not won:
				remember(snapshot())
				plan.restore(initial)
				refresh()
				say("Startplan. Mit dem Pfeil kommst du zurück.")
			else: reset()
		"retry": reset(true)
		"slow": slow=not slow
		_:
			if busy or won: return
			match a:
				"0","1","2","3","4","5":
					tool=int(a)
					refresh()
					say(["Erde hält als Stufe, über Luft fällt sie.","Stein verbindet sich beim Kippen.","Eisen übersteht den Kanonentreffer.","Holz ist leicht und trägt als Steg.","Tippe einen Stapel zum Abtragen an.","Tippe den Turm. Türkis trägt, Orange blockiert."][tool])
				"undo": undo()
				"redo": redo()
				"clear":
					remember(snapshot())
					plan.blocks.clear()
					plan.beams.clear()
					survived=false
					refresh()
					say("Baufeld leer. Pfeil macht es rückgängig.")
				"walk":
					if not crossed: begin_walk()
				"drive","park":
					if not delivered: begin_van(a)
				"fire":
					if not fired: begin_shot()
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
		elif not busy and not won and not help_open and not challenge.menu: place(p)

func motion(i:int,p:Vector2):
	if not points.has(i) or help_open or challenge.menu: return
	var old=points[i]
	points[i]=p
	if points.size()==2:
		overhead=false
		var other=points[points.keys()[0] if points.keys()[0]!=i else points.keys()[1]]
		zoom=clampf(zoom*p.distance_to(other)/maxf(1,old.distance_to(other)),.75,2.25)
		hud.queue_redraw()
	elif pressed=="" and (drag or p.distance_to(down)>8*hud.unit):
		drag=true
		if overhead: hud.queue_redraw()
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
		elif e.pressed and not challenge.menu and not help_open and e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
			overhead=false
			zoom=clampf(zoom*(1.1 if e.button_index==MOUSE_BUTTON_WHEEL_UP else .91),.75,2.25)
			hud.queue_redraw()
	elif e is InputEventMouseMotion: motion(-1,e.position)
	elif e is InputEventKey and e.pressed and not e.echo:
		if help_open: act("close")
		elif challenge.menu: act("cancel")
		elif e.keycode==KEY_R: act("view")
		elif e.keycode==KEY_SPACE: act("slow" if busy else "walk")
		elif e.keycode==KEY_P: act("park")
		elif e.keycode==KEY_D: act("drive")
		elif e.keycode==KEY_F: act("fire")
		elif e.keycode==KEY_Z: act("undo")
		elif e.keycode==KEY_Y: act("redo")
		elif e.keycode==KEY_M: act("missions")
		elif e.keycode==KEY_ESCAPE: act("reset")
		elif e.keycode>=KEY_1 and e.keycode<=KEY_6: act(str(e.keycode-KEY_1))
