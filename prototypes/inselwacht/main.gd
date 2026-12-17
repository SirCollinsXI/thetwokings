extends "res://figuren.gd"

const Game = preload("res://regeln.gd")
const Crossing = preload("res://bruecke.gd")
const INK := Color("102b42")
const DARK := Color("143c51")
const TEAL := Color("216079")
const MILK := Color("fff7db")
const MINT := Color("7bf2bd")
const GOLD := Color("ffd462")
const CORAL := Color("ff9574")
const DIM := Color("a6c5cc")
const SAVE := "user://inselwacht-v1.json"
const BLOCK := [
	["874838","b86b3d","f6ac54","743e36","8dd65b"],
	["455574","778ea7","c7d7d4","394861","abbecd"],
	["3d6282","538fad","defcfd","224060","9ddbea"]
]
var defense := Game.new()
var crossing := Crossing.new()
var model: Game = defense
var clock := 0.0
var accumulator := 0.0
var panel := false
var erase := false
var saved := false
var slow := false
var sound := true
var buttons := {}
var particles := []
var drop := {}
var shake := 0.0
var actor_clock := 0.0
var view := Vector2.ZERO
var W := 390.0
var H := 844.0
var ground := 505.0
var u := 32.0
var left := 115.0
var wide := false
var tones := {}
var voices := []
var channel := 0
var write_error := false
var font: Font

func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	font = ThemeDB.fallback_font
	for i in 4:
		var player := AudioStreamPlayer.new()
		add_child(player)
		voices.append(player)
	_restore()
	defense.select(defense.unlocked)
	crossing.select(crossing.unlocked)
	if OS.get_cmdline_user_args().has("--bruecke"): model = crossing
	layout()
	print(log_prefix()," READY ",model.level+1)

func log_prefix() -> String:
	return "BRUECKE" if model == crossing else "INSEL"

func _restore() -> void:
	if not FileAccess.file_exists(SAVE): return
	var data = JSON.parse_string(FileAccess.get_file_as_string(SAVE))
	if not restore_track(defense,data): return
	restore_track(crossing,data.get("bruecke"))
	saved = true

func restore_track(track: Game, data: Variant) -> bool:
	if not data is Dictionary or not data.get("offen") is float: return false
	if data.offen < 0 or data.offen >= track.catalog().size(): return false
	track.unlocked = int(data.offen)
	if data.get("rekord") is Dictionary:
		for i in track.unlocked+1:
			var record = data.rekord.get(str(i))
			if record is float and record > 0 and record <= track.budget():
				track.best[str(i)] = int(record)
	return true

func progress(track: Game) -> Dictionary:
	return {"offen":track.unlocked,"rekord":track.best}

func _write_save() -> void:
	if not saved: return
	var f := FileAccess.open(SAVE,FileAccess.WRITE)
	write_error = f == null
	if write_error: return
	# Leave the v1 defensive keys in place. Old saves have no "bruecke".
	var data := progress(defense)
	data["bruecke"] = progress(crossing)
	f.store_string(JSON.stringify(data))
	f.close()

func tone(hz: int, length := .10, end := 1.5) -> void:
	if not sound: return
	if not tones.has(hz):
		var wave := AudioStreamWAV.new()
		wave.format = AudioStreamWAV.FORMAT_8_BITS
		wave.mix_rate = 22050
		var data := PackedByteArray()
		var count := roundi(length * wave.mix_rate)
		var phase := 0.0
		for i in count:
			var fraction := float(i) / count
			phase += TAU * hz * lerpf(1,end,fraction) / wave.mix_rate
			data.append(int((sin(phase)+sin(phase*2)*.24)*32*(1-fraction)) & 255)
		wave.data = data
		tones[hz] = wave
	voices[channel].stream = tones[hz]
	voices[channel].play()
	channel = (channel + 1) % voices.size()

func layout() -> void:
	view = get_viewport_rect().size
	if view.x <= 0 or view.y <= 0: return
	wide = view.x > view.y * 1.14
	var zoom := minf(view.x/660,view.y/390) if wide else minf(view.x/390,view.y/645)
	scale = Vector2.ONE * zoom
	W = view.x/zoom
	H = view.y/zoom
	ground = H - (111 if wide else 247)
	u = minf(W/13.1,(ground-80)/(6.35 if model.level==11 or model == crossing else 5.65))
	left = W*.5 - u*2.5

func _input(e: InputEvent) -> void:
	if view != get_viewport_rect().size: layout()
	if e is InputEventScreenTouch and e.pressed:
		tap(e.position/scale)
	elif e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT and e.device != InputEvent.DEVICE_ID_EMULATION:
		tap(e.position/scale)
	elif e is InputEventKey and e.pressed and not e.echo:
		if e.keycode == KEY_B:
			act("switch")
		elif e.keycode == KEY_ESCAPE:
			if panel: panel = false
			elif model.phase != Game.BUILD: act("edit")
			else: panel = true
		elif not panel:
			if e.keycode >= KEY_1 and e.keycode <= KEY_5: act("col%d" % (e.keycode-KEY_1))
			if e.keycode in [KEY_SPACE,KEY_ENTER]: act("go")
			if e.keycode == KEY_Z: act("undo")
			if e.keycode == KEY_X: act("erase")
			if e.keycode == KEY_M: act("mat%d" % ((model.material+1) % (model.access()+1)))

func tap(p: Vector2) -> void:
	for key in buttons:
		if buttons[key].has_point(p):
			act(key)
			return
	if panel: return
	if model.phase == Game.BUILD and p.y >= ground-u*5.4 and p.y < ground+14:
		act("col%d" % floori((p.x-left)/u))

func clean() -> void:
	erase = false
	particles.clear()
	drop.clear()
	shake = 0

func act(key: String) -> void:
	if key == "switch":
		model = defense if model == crossing else crossing
		clean()
		panel = false
		buttons.clear()
		layout()
		print(log_prefix()," OPEN ",model.level+1)
		return
	if key == "menu":
		panel = not panel
		return
	if key == "sound":
		sound = not sound
		tone(432)
		return
	if panel:
		if key == "save":
			if saved:
				write_error = DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE)) != OK
				if not write_error: saved = false
			else:
				saved = true
				_write_save()
			return
		if key.begins_with("lvl"):
			var n := key.substr(3).to_int()
			if n <= model.unlocked:
				if n != model.level:
					model.select(n)
					layout()
				else: model.rebuild()
				clean()
				panel = false
		return
	if key == "retry":
		clean()
		model.begin()
		tone(290,.14)
		return
	if key == "edit":
		model.rebuild()
		clean()
		return
	if key == "speed":
		slow = not slow
		return
	if key == "go":
		if model.phase == Game.RUN: return
		clean()
		if model.phase == Game.WON:
			if model.level+1 < model.catalog().size():
				model.select(model.level+1)
				layout()
			else: panel = true
		elif model.phase == Game.LOST: model.rebuild()
		else:
			model.begin()
			tone(290,.14)
			print(log_prefix()," TEST ",model.level+1," ",model.cost())
		return
	if model.phase != Game.BUILD: return
	if key.begins_with("mat"):
		var mat := key.substr(3).to_int()
		if mat <= model.access():
			model.material = mat
			erase = false
			model.message = model.catalog()[model.level][3]
		else:
			var first := 2 if model == crossing and mat == 1 else mat+2
			model.message = "%s ab %s %d." % [Game.MATERIAL[mat],"Weg" if model == crossing else "Level",first]
	elif key == "erase":
		erase = not erase
		model.message = "Tippe eine Spalte an. Du bekommst den Preis zurück." if erase else model.catalog()[model.level][3]
	elif key == "undo":
		model.undo()
		drop.clear()
	elif key == "clear":
		model.clear()
		drop.clear()
	elif key.begins_with("col"):
		var col := key.substr(3).to_int()
		if model.build(col,erase):
			drop.erase(col)
			if not erase: drop[col] = [.13, model.field[col].size()-1]
			else: model.message = "Abbau aktiv. Zum Bauen Material antippen."
			tone(180 if erase else (325+model.field[col].size()*55))
		else: tone(123,.08,.6)

func _process(dt: float) -> void:
	if view != get_viewport_rect().size: layout()
	if panel:
		queue_redraw()
		return
	clock += dt
	var delta := minf(.12,dt) * (.4 if slow and model.phase == Game.RUN else 1.0)
	actor_clock += delta
	accumulator += delta
	while accumulator >= 1.0/60:
		accumulator -= 1.0/60
		var before := model.phase
		var waiting := model.shot_delay > 0
		model.step(1.0/60)
		if waiting and model.shot_delay <= 0: tone(110,.29,.21)
		if before == Game.RUN and model.phase != Game.RUN:
			print(log_prefix()," RESULT ",model.level+1," ",model.phase)
			if model.phase == Game.WON:
				_write_save()
				tone(554,.5,2.0)
				for k in 55:
					particles.append([Vector2(randf_range(-2,7),-5),Vector2(randf_range(-2,2),randf_range(-6,-1)),1.6,[GOLD,CORAL,MINT,MILK][k%4],.12])
			else: tone(250,.45,.3)
		for hit in model.events:
			var tint := Color(BLOCK[hit[2]][2])
			if hit[3]: tint = GOLD
			tone(640 if hit[3] else 95,.19,.52)
			shake = .075 if hit[3] else .15
			if not hit[3] and hit[6] > 0: drop[hit[0]] = [.24,hit[1]]
			for k in (6 if hit[3] else 16):
				var speed: float = randf_range(-1,1)*2.1 + hit[4]*hit[5]*1.35
				particles.append([Vector2(hit[0]+.5,-hit[1]-.5),Vector2(speed,randf_range(-5,0)),randf_range(.27,.75),tint,randf_range(.05,.21)])
		model.events.clear()
	for p in particles:
		p[0] += p[1]*delta
		p[1].y += delta*12.0
		p[2] -= delta
	for i in range(particles.size()-1,-1,-1):
		if particles[i][2] <= 0: particles.remove_at(i)
	for c in drop.keys():
		drop[c][0] -= delta
		if drop[c][0] <= 0: drop.erase(c)
	shake = maxf(0,shake-delta)
	queue_redraw()

func box(r: Rect2, color: Color, rim := INK) -> void:
	draw_rect(r.grow(-1),rim)
	draw_rect(Rect2(r.position+Vector2(3,3),r.size-Vector2(6,8)),color)
	draw_rect(Rect2(r.position+Vector2(4,3),Vector2(r.size.x-8,2)),color.lightened(.13))

func label(r: Rect2, s: String, size: int, ink := MILK) -> void:
	while size > 10 and font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,size).x > r.size.x-8:
		size -= 1
	var pos := Vector2(r.position.x,r.get_center().y+(font.get_ascent(size)-font.get_descent(size))/2.0-1)
	draw_string(font,pos,s,HORIZONTAL_ALIGNMENT_CENTER,r.size.x,size,ink)

func button(key: String, r: Rect2, s: String, bg := TEAL, fg := MILK, size := 17) -> void:
	buttons[key] = r
	box(r,bg)
	label(r,s,size,fg)

func block(pos: Vector2, width: float, mat: int, damage := 0.0) -> void:
	var pal: Array = BLOCK[mat]
	draw_set_transform(pos,0,Vector2.ONE*width/16.0)
	draw_rect(Rect2(0,0,16,16),INK)
	draw_rect(Rect2(1,1,14,14),Color(pal[0]))
	draw_rect(Rect2(2,2,12,10),Color(pal[1]))
	draw_rect(Rect2(1,1,14,2),Color(pal[4]))
	draw_rect(Rect2(1,1,2,11),Color(pal[2]))
	if mat == 0:
		draw_rect(Rect2(4,2,4,2),Color(pal[4]))
		draw_rect(Rect2(10,4,3,2),Color(pal[2]))
		for p in [Vector2(3,8),Vector2(7,6),Vector2(10,10),Vector2(6,12)]: draw_rect(Rect2(p,Vector2(2,2)),Color(pal[3]))
	elif mat == 1:
		draw_rect(Rect2(1,7,14,1),INK)
		draw_rect(Rect2(9,1,1,7),INK)
		draw_rect(Rect2(5,8,1,7),INK)
		draw_rect(Rect2(6,8,7,1),Color(pal[2]))
	else:
		draw_line(Vector2(4,10),Vector2(10,4),Color(pal[4]),2)
		for x in [2,12]:
			for y in [2,12]: draw_rect(Rect2(x,y,2,2),INK)
	if damage > 0:
		draw_polyline(PackedVector2Array([Vector2(5,1),Vector2(9,5),Vector2(5,9),Vector2(10,15)]), INK,2.0)
		if damage > .4: draw_line(Vector2(6,9),Vector2(13,6),CORAL,1.5)
	draw_set_transform(Vector2.ZERO,0,Vector2.ONE)

func egg(x: float) -> void:
	var p := Vector2(x,ground)
	draw_set_transform(p,0,Vector2.ONE*u/16)
	var rows := [3,5,7,8,9,10,10,10,9,8,6]
	for i in rows.size():
		var length: float = rows[i]
		var y := -23+i*2
		draw_rect(Rect2(-length,y-1,length*2,4),INK)
	for i in rows.size():
		var length: float = rows[i]
		var y := -23+i*2
		draw_rect(Rect2(1-length,y,length*2-2,2), Color("fff1bf"))
		draw_rect(Rect2(length-3,y,2,2),Color("efbf88"))
		if i >= 2 and i < 6: draw_rect(Rect2(2-length,y,2,2),Color.WHITE)
	for dot in [Vector2(-3,-19),Vector2(2,-14),Vector2(-6,-10),Vector2(4,-6)]:
		draw_rect(Rect2(dot,Vector2(4,4)),Color("289c91"))
	draw_rect(Rect2(-13,-3,26,3),Color("854139"))
	for k in 6: draw_rect(Rect2(-12+k*4,-4+k%2,3,2),GOLD)
	draw_set_transform(Vector2.ZERO,0,Vector2.ONE)

func _draw() -> void:
	if not font: return
	buttons.clear()
	paint_world(W,H,ground,u,clock,float(model.level)/11.0,model.actor=="Floß")
	var offset := roundf(sin(clock*88)*shake*22)
	var base := Vector2(left+offset,ground)
	var active := model.phase == Game.BUILD
	if model == crossing: bridge_banks(base)
	for c in Game.WIDTH:
		if c == 2 and model.centered(): continue
		var stack: Array = model.field[c]
		for row in Game.HIGH:
			var pos := base+Vector2(c,-1-row)*u
			if row < stack.size():
				if drop.has(c) and row >= drop[c][1]:
					pos.y -= u*pow(drop[c][0]/.24,2.0)
				block(pos,u,stack[row],model.wear[c][row])
			elif active:
				var guide := suggested(c,row) and not erase
				var shade := Color(.81,.48,.06,.55+.1*sin(clock*4)) if guide else Color(.04,.18,.25,.22)
				draw_rect(Rect2(pos,Vector2.ONE*u).grow(-1),shade)
				draw_rect(Rect2(pos,Vector2.ONE*u).grow(-1),GOLD if guide else Color(1,.99,.84,.64),false,1.7)
				if row == stack.size() and not erase:
					label(Rect2(pos,Vector2.ONE*u),"+",23,GOLD if guide else MILK)
	if model == crossing:
		bridge_marks(base)
	elif model.level != 8:
		egg(left+u*(2.5 if model.level==9 else 6.6))
	if active:
		var arcs := []
		for i in model.sequence().size():
			if not model.sequence()[i] in ["Leicht","Schwer"]: continue
			var duration := model.flight(i)
			if arcs.has(duration): continue
			arcs.append(duration)
			var color := CORAL if model.sequence()[i] == "Schwer" else MILK
			for j in range(1,28):
				var point := model.shot_point(duration*float(j)/28,duration)
				var spot := base+Vector2(point.x,-point.y)*u
				draw_circle(spot,2.4,INK)
				draw_circle(spot,1.55,color)
	var ax := model.x
	var unit := u
	if model.actor == "Floß":
		# Sail in, hold the firing point, then drift back on recoil.
		ax -= clampf(model.shot_delay,0,.52)*.26 + minf(.52,model.shot_age)*.34
		unit = minf(u,(left+(model.origin-.18)*u-3)/2.45)
		# Keep the muzzle at the physics origin when the flag needs a smaller sprite.
		if model.shot_delay <= 0 and model.pause <= 0:
			for i in range(6,-1,-1):
				var pp := model.shot_point(maxf(0,model.shot_age-i*.014))
				var pt := base+Vector2(pp.x,-pp.y)*u
				var radius := u*(.24 if model.sequence()[model.wave]=="Schwer" else .18)
				draw_circle(pt,radius*(1-i*.11),INK if i==0 else GOLD)
				if i==0: draw_circle(pt-Vector2.ONE*radius*.25,radius*.32,DIM)
	elif model == crossing: pass
	elif model.level==8: unit *= .52
	elif active and model.actor!="Mensch": ax = -.52
	if model == defense and model.actor != "Floß" and model.actor != "Mensch" and model.level != 8:
		unit *= clampf(1.0-(maxf(0,absf(ax-2.5)-3.0)*.20),.77,1.0)
	var foot := base+Vector2(ax,-model.y)*u
	if model.actor=="Floß": foot.y -= 1.45*(u-unit)
	elif model == crossing: foot.x += u*(1.12 if crossing.car() else .57)
	if model.actor!="Floß": draw_rect(Rect2(foot-Vector2(1.28*unit if model.direction==1 else 0,2),Vector2(unit*1.28,3)),Color(0,0,0,.27))
	if model.actor=="Auto":
		post_car(foot,model.phase==Game.RUN and model.launch<=0)
	else:
		paint_actor(model.actor,foot,unit,actor_clock,model.phase==Game.RUN and model.pause<=0 and model.launch<=0,model.direction,model.contact/.23)
	for p in particles:
		draw_rect(Rect2(base+p[0]*u,Vector2.ONE*p[4]*u),p[3])
	hud()
	if panel: menu()

func hud() -> void:
	var size := minf(W-20,760)
	var start := (W-size)/2.0
	var header := Rect2(start,9,size,52)
	box(header,DARK)
	var title := "Weg %d/4" if model == crossing else "Level %02d"
	button("menu",Rect2(start,9,92,52),title % (model.level+1),TEAL,MILK,16)
	label(Rect2(start+94,10,size-193,51),model.catalog()[model.level][0],20)
	var cx := start+size-93
	draw_circle(Vector2(cx+9,34),10,INK)
	draw_circle(Vector2(cx+9,33),8,GOLD)
	draw_rect(Rect2(cx+7,29,4,8),Color("e5993a"))
	label(Rect2(cx+18,10,75,50),"%d / %d" % [model.budget()-model.cost(),model.budget()],17,GOLD)
	if not wide:
		var tip := "Tippe 3× in die goldene Spalte" if model.level==0 and model.cost()==0 else "Tippe ins Raster oder auf eine Spalte"
		if model.level == 0 and model.cost() > 0: tip = "Jeder Tipp setzt einen Block oben drauf"
		if model.sequence().size() > 1: tip = "   ›   ".join(model.sequence())
		if model.level == 8: tip = "Ausbruch nach links, dann nach rechts"
		if model.level == 9: tip = "Angriff von links, dann von rechts"
		if model.phase == Game.RUN: tip = "Angriff %d von %d" % [model.wave+1,model.sequence().size()]
		if model.phase == Game.WON: tip = "Geschafft!   ·   Rekord %d Taler" % model.best[str(model.level)]
		if model.phase == Game.LOST: tip = "Durchbruch! Dein Bauplan bleibt erhalten."
		if model == crossing:
			if model.phase == Game.BUILD:
				tip = ["Bring den Wanderer von A nach B","Schuss   ›   Wanderer","Die Post muss über die Bucht","Schuss   ›   Schuss   ›   Inselpost"][model.level]
			elif model.phase == Game.RUN:
				tip = "Erst Beschuss, dann Überfahrt" if model.actor == "Floß" else "Von A nach B"
			elif model.phase == Game.LOST:
				tip = "Weg versperrt! Dein Bauplan bleibt erhalten."
		var caption := Rect2(start,62,size,31)
		draw_rect(caption,Color(.02,.10,.24,.68) if model.level==11 else Color(.77,.96,1,.68))
		label(caption,tip,17,MILK if model.level==11 else INK)
	var bottom := H-59
	var msg_y := ground+15 if wide else ground+23
	var active := model.phase == Game.BUILD
	var accent := MINT if active or model.phase == Game.WON else (CORAL if model.phase==Game.LOST else GOLD)
	var text := model.message
	if active and erase: text = "Abbau aktiv. Zum Bauen Material antippen."
	if model == defense and not active and model.phase != Game.RUN:
		text = ("Gehalten!  " if model.phase==Game.WON and model.added>0 else "") + text
	if model == defense and active and not erase and model.level == 0 and model.cost() == 0 and wide: text = "Tippe 3× in die goldene Spalte. Er klettert nur zwei hoch."
	var r := Rect2(start,msg_y,size,34 if wide else 41)
	draw_rect(r,Color(.06,.17,.26,.92))
	label(r,text,17 if wide else 16,accent)
	if not active:
		if not wide:
			var loss := "1 Block verloren" if model.broken == 1 else "%d Blöcke verloren" % model.broken
			var info := "Angriff %d von %d   ·   %s" % [model.wave+1,model.sequence().size(),loss]
			if model == crossing:
				info = "%s   ·   %d Taler verbaut" % [loss,model.cost()]
			if model.phase == Game.WON: info = "Kosten %d   ·   Bestwert %d   ·   Verlust %d" % [model.cost(),model.best[str(model.level)],model.broken]
			label(Rect2(start,ground+76,size,40),info,17)
			var note := "Oben auf Level tippen für alte Mauern, Ton und Speichern."
			if model == crossing:
				note = ["Deine Treppe bleibt. Jetzt kommt das Kanonenfloß.", "Als Nächstes kommt die Post. Sie kann nicht klettern.", "Deine Straße bleibt. Hält sie zwei Treffer aus?", "Alle vier Wege geschafft! Oben links geht’s zu den Mauern."][model.level]
			if model.phase == Game.LOST:
				note = "Beim Ändern bekommst du den unbeschädigten Bauplan."
				if model == crossing and model.broken > 0: note = "„Weg ändern“ holt den Bauplan vor dem Treffer zurück."
			if model.phase == Game.RUN: note = "   ›   ".join(model.sequence().slice(model.wave))
			label(Rect2(start,ground+122,size,42),note,14,DIM)
		if model.phase == Game.RUN:
			button("edit",Rect2(start,bottom,size*.5,52),"Zurück zum Bau")
			button("speed",Rect2(start+size*.5,bottom,size*.5,52),"Normaltempo" if slow else "Zeitlupe",GOLD,INK)
		else:
			if model.phase == Game.LOST:
				button("retry",Rect2(start,bottom,size*.42,52),"Nochmal ansehen")
			else:
				button("edit",Rect2(start,bottom,size*.42,52),"Billiger bauen")
			var prompt := "Weg ändern" if model == crossing else "Mauer ändern"
			if model.phase == Game.WON:
				prompt = "Weiter" if model.level < model.catalog().size()-1 else "Level wählen"
				if model == crossing and model.level == 3: prompt = "Weg wählen"
			button("go",Rect2(start+size*.42,bottom,size*.58,52),prompt,GOLD,INK,20)
		return
	if not wide:
		for c in 5:
			var cr := Rect2(start+c*size/5.0,H-181,size/5.0,52)
			if model.centered() and c == 2:
				label(cr,"Nest" if model.level==9 else "Gehege",14,DIM)
			else:
				var active_col := suggested(c,model.field[c].size()) and not erase
				var caption := ("− " if erase else "+ ")+str(c+1)
				if model == crossing: caption = "Spalte %d" % (c+1)
				button("col%d" % c,cr,caption,CORAL if erase else (GOLD if active_col else TEAL),INK if active_col or erase else MILK,18)
	var step := size/4.0 if not wide else size*.142
	var by := bottom if wide else H-121
	for i in 3:
		var unlocked := i <= model.access()
		var selected := model.material == i and not erase
		var cell := Rect2(start+step*i,by,step,52 if wide else 60)
		buttons["mat%d" % i] = cell
		box(cell,MINT if selected else (TEAL if unlocked else DARK))
		var ink := INK if selected else (MILK if unlocked else DIM)
		block(cell.position+Vector2(7,cell.size.y/2-11),20,i)
		label(Rect2(cell.position+Vector2(25,2),Vector2(step-27,cell.size.y*.51)),Game.MATERIAL[i],16,ink)
		var first := 2 if model == crossing and i == 1 else i+2
		var locked := "ab Weg %d" if model == crossing else "ab Lv. %d"
		var price := "%d Taler" % Game.PRICE[i] if unlocked else locked % first
		label(Rect2(cell.position+Vector2(24,cell.size.y*.46),Vector2(step-25,cell.size.y*.46)),price,13,ink)
	button("erase",Rect2(start+3*step,by,step,52 if wide else 60),"Abbau",CORAL if erase else TEAL,INK if erase else MILK,16)
	var mx := start+step*4 if wide else start
	var avail := start+size-mx
	button("undo",Rect2(mx,bottom,avail*.25,52),"Rückgängig",TEAL,MILK,16)
	button("clear",Rect2(mx+avail*.25,bottom,avail*.22,52),"Leeren",TEAL,MILK,16)
	button("go",Rect2(mx+avail*.47,bottom,avail*.53,52),"Weg testen" if model == crossing else "Mauer testen",GOLD,INK,19)

func menu() -> void:
	draw_rect(Rect2(0,0,W,H),Color(.03,.10,.18,.94))
	buttons.clear()
	var cols := 4 if wide else 3
	var size := minf(W-20,730)
	var start := (W-size)/2.0
	var pitch := 62 if wide else 79
	var top := (H-pitch*(12.0/cols)-170)/2.0
	button("switch",Rect2(start,top,size*.62,48),"Zu den Mauern" if model == crossing else "Freie Fahrt starten",GOLD,INK,18)
	button("menu",Rect2(start+size*.62,top,size*.38,48),"Zurück")
	top += 55
	if model == crossing:
		var section := "FREIE FAHRT   ·   Bring alle ans Ziel"
		label(Rect2(start,top,size,pitch-4),section,19,MINT)
		top += pitch
	for i in model.catalog().size():
		var r := Rect2(start+(i%cols)*size/cols,top+floori(float(i)/cols)*pitch,size/cols,pitch)
		var open := i <= model.unlocked
		if open: buttons["lvl%d" % i] = r
		var on := i == model.level
		box(r,MINT if on else (TEAL if open else DARK))
		var text := "%02d" % (i+1)
		if model.best.has(str(i)): text += "   ·   %d Taler" % model.best[str(i)]
		label(Rect2(r.position,Vector2(r.size.x,pitch*.5)),text,16,INK if on else GOLD)
		label(Rect2(r.position+Vector2(0,pitch*.41),Vector2(r.size.x,pitch*.5)),model.catalog()[i][0] if open else "Gesperrt",14,INK if on else (MILK if open else DIM))
	if model == crossing:
		top += pitch*ceilf(4.0/cols)
		label(Rect2(start,top,size,pitch),"Wanderer klettern. Autos brauchen einen ebenen Weg.",15,DIM)
		top += pitch
	else:
		top += pitch*(12.0/cols)
	button("sound",Rect2(start,top,size*.33,50),"Ton an" if sound else "Ton aus")
	button("save",Rect2(start+size*.33,top,size*.67,50),"Lokalen Stand löschen" if saved else "Fortschritt hier speichern",TEAL,MILK,16)
	label(Rect2(start,top+53,size,30),"Speichern fehlgeschlagen" if write_error else ("Level und Rekorde auf diesem Gerät." if saved else "Ohne Speichern gilt dein Fortschritt nur für diese Sitzung."),14,DIM)

func suggested(column: int, row: int) -> bool:
	if model.level != 0: return false
	if model == defense: return column == 2 and row < 3
	return row < (2 if column == 4 else 1)

func bridge_banks(base: Vector2) -> void:
	# Two quays and open water. The landing on A is lowered for the ferry.
	var start := crossing.bank(true) if model.actor!="Floß" else 0
	var end := crossing.bank(false)
	for c in [-4,-3,-2,-1,5,6,7,8]:
		var height := start if c < 0 else end
		for row in height:
			var p := base+Vector2(c,-1-row)*u
			block(p,u,1)
			draw_rect(Rect2(p,Vector2.ONE*u),Color(.02,.15,.25,.33))
		if height > 0:
			var ledge := base+Vector2(c,-height)*u
			draw_rect(Rect2(ledge,Vector2(u,4)),GOLD if crossing.car() else MINT)
			draw_rect(Rect2(ledge+Vector2(.33*u,0),Vector2(.33*u,4)),INK)
	var depth := 12.0 if wide else 19.0
	for i in 4:
		draw_rect(Rect2(base.x,base.y-2+i*depth*.25,u*5,depth*.25+1),Color("4ccddb").lerp(Color("175784"),i/3.0))
	for k in 8:
		var s := fmod(k*.73+clock*.45,4.6)
		var flap := sin(k*4+clock*3)*2
		draw_rect(Rect2(base.x+s*u,base.y+flap+1+(k%2)*5,.35*u,2),MILK)

func bridge_marks(base: Vector2) -> void:
	for is_start in [true,false]:
		if is_start and model.actor=="Floß": continue
		var point := base+Vector2(-3.55 if is_start else 7.75,-crossing.bank(is_start))*u
		var flag := Rect2(point.x-u*.47,point.y-u*1.65,u*.94,u*.95)
		draw_rect(Rect2(point.x-2,point.y-u*1.1,4,1.1*u),INK)
		draw_rect(flag.grow(2),INK)
		draw_rect(flag,MINT if is_start else GOLD)
		label(flag,"A" if is_start else "B",20,INK)
	if crossing.failed_at >= 0:
		var c := crossing.failed_at
		var h: int = crossing.bank(false) if c==Game.WIDTH else crossing.field[c].size()
		var p := base+Vector2(c+.5,-h-.42)*u
		draw_circle(p,12,INK)
		draw_circle(p,10,CORAL)
		label(Rect2(p-Vector2(12,11),Vector2(24,24)),"!",17,INK)

func post_car(foot: Vector2, moving: bool) -> void:
	# Yellow island mail van. Wheels touch the deck at y = 0.
	draw_set_transform(foot,0,Vector2.ONE*u/16)
	var lines := [
		"....###################",
		"...#YYYYYYYYYYYYYYYYYYY#",
		"..#yyyyyyyyyyyyyyyyyyyyy#####",
		"..#yyyyyyyyyyyyyyyyyyyyy#aWTt#",
		"..#yyy###########yyyyyyy#aWttt#",
		"..#yyy#RWWWWWWWR#yyyyyyy#atttt#",
		"..#yyy#WRWWWWWRW#yyyyyyy#aaaaaa#",
		"..#yyy#WWRWWWRWW#yyyyyyy#aaaaaa#",
		"..#yyy#WWWRRRWWW#yyyyyyy###########",
		"..#yyy#WWWWWWWWW#yyyyyyooyyyyyyyyy#",
		"..#yyy###########yyyyyyooyyyyyyyyW#",
		"..#yyyyyyyyyyyyyyyyyyyyooyyyyyyyyW#",
		"..#Roooooooooooooooooooooooooooooo#",
		".##Roo#####ooooooooooooooo#####ooo##",
		".#nnn#######nnnnnnnnnnnnn#######nnn#",
		".###################################",
	]
	var body := -20 + roundi(sin(actor_clock*14)*.76 if moving else .0)
	if not actor_textures.has("post"):
		var tile := Image.create_empty(36,lines.size(),false,Image.FORMAT_RGBA8)
		for y in lines.size():
			var line: String = lines[y]
			for x in line.length():
				if line[x] != ".": tile.set_pixel(x,y,Color(ACTOR_PALETTE[line[x]]))
		actor_textures["post"] = ImageTexture.create_from_image(tile)
	draw_texture(actor_textures["post"],Vector2(-36,body))
	for axle in [-28,-8]:
		var hub := Vector2(axle,-4)
		draw_rect(Rect2(hub-Vector2(4,3),Vector2(8,6)),INK)
		draw_rect(Rect2(hub-Vector2(3,4),Vector2(6,8)),INK)
		draw_rect(Rect2(hub-Vector2(2,2),Vector2(4,4)),DIM)
		var rotor := Vector2.RIGHT.rotated(model.x*4.0)
		draw_rect(Rect2(hub+rotor.round()-Vector2.ONE,Vector2(2,2)),MILK)
	draw_set_transform(Vector2.ZERO,0,Vector2.ONE)
