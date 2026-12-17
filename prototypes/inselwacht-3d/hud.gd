extends Control
const INK=Color("102c37")
const DEEP=Color("0a222c")
const LIGHT=Color("fff9e6")
const MUTED=Color("abd2cf")
const SUN=Color("ffcc5d")
const GREEN=Color("7ce3b0")
const PANEL=Color("102c37f9")
const SHADOW=Color("09233366")
const TILE=Color("234753")
var g
var actions={}
var unit=1.0
var w=0.0
var h=0.0
var wide=false
var regular=ThemeDB.fallback_font
var strong=FontVariation.new()
var styles={}
var deck=0.0

func _ready():
	g=get_parent()
	mouse_filter=Control.MOUSE_FILTER_IGNORE
	strong.base_font=regular
	strong.variation_embolden=.65
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

func layout(s:Vector2):
	var ratio:float=s.x/s.y
	wide=ratio>1.32
	unit=clampf(minf(s.x/(670.0 if wide else 365.0),s.y/(333.0 if wide else 620.0)),.45,3.8)
	w=s.x/unit
	h=s.y/unit
	deck=h-(73 if wide else 129)
	queue_redraw()

func box(r:Rect2,c:Color,radius:int=13):
	var key=Vector2i(c.to_rgba32(),radius)
	if not styles.has(key):
		var style=StyleBoxFlat.new()
		style.bg_color=c
		style.set_corner_radius_all(radius)
		styles[key]=style
	draw_style_box(styles[key],r)

func panel(r:Rect2):
	box(Rect2(r.position+Vector2(0,3),r.size),SHADOW,16)
	box(r,PANEL,16)

func txt(s:String,x:float,y:float,sz:int,c:Color=LIGHT,center=true,bold=true,limit:float=0):
	var font=strong if bold else regular
	var fs=sz
	var width=font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x
	while limit>0 and width>limit and fs>9:
		fs-=1
		width=font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x
	var pos=Vector2(x-width*.5 if center else x,y+font.get_ascent(fs)*.5-font.get_descent(fs)*.5)
	draw_string(font,pos,s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs,c)

func coin(p:Vector2,r:float):
	draw_circle(p,r,Color("d28128"))
	draw_circle(p+Vector2(0,-1),r*.94,SUN)
	draw_circle(p+Vector2(0,-1),r*.65,Color("eb972d"))
	draw_circle(p+Vector2(0,-.7),r*.47,SUN)

func poly(p:Vector2,pts:Array,c:Color):
	var a=PackedVector2Array()
	for i in range(0,pts.size(),2): a.append(p+Vector2(pts[i],pts[i+1]))
	draw_colored_polygon(a,c)

func cube(p:Vector2,m:int):
	var col=Color(["c06a39","8698a2","4f6689"][m])
	poly(p,[-15,-8,0,-15,15,-8,0,0],col.lightened(.42))
	poly(p,[-15,-8,0,0,0,17,-15,9],col)
	poly(p,[15,-8,0,0,0,17,15,9],col.darkened(.32))
	if m==0:
		poly(p,[-15,-8,0,0,0,4,-15,-4],Color("f3ab5c"))
		poly(p,[15,-8,0,0,0,4,15,-4],Color("d79051"))
	elif m==1:
		draw_line(p+Vector2(-15,0),p+Vector2(0,8),INK,1)
		draw_line(p+Vector2(0,8),p+Vector2(15,0),INK,1)
		draw_line(p+Vector2(-6,-3),p+Vector2(-6,5),INK,1)
	else:
		for x in [-12,12]:
			draw_line(p+Vector2(x,-6),p+Vector2(x,10),SUN,2)
			draw_circle(p+Vector2(x*.45,7),2,LIGHT)

func glyph(id:String,p:Vector2,c:Color):
	match id:
		"undo":
			draw_arc(p+Vector2(0,2),9,-2.16,2.1,21,c,2.6,true)
			poly(p,[-11,-4,-2,-3,-5,-12],c)
		"clear":
			box(Rect2(p.x-7,p.y-6,14,16),c,3)
			draw_line(p+Vector2(-10,-8),p+Vector2(10,-8),c,2)
			draw_line(p+Vector2(-4,-11),p+Vector2(4,-11),c,2)
			for x in [-3,3]: draw_line(p+Vector2(x,-3),p+Vector2(x,6),INK,1.6)
		"view":
			draw_arc(p,8.5,0,TAU,32,c,2.0,true)
			for d in [Vector2.LEFT,Vector2.UP,Vector2.DOWN,Vector2.RIGHT]: draw_line(p+d*6,p+d*13,c,2)
			draw_circle(p,2,c)
		"audio":
			poly(p,[-10,-4,-6,-4,1,-10,1,10,-6,4,-10,4],c)
			if not g.muted:
				for r in [6,10]: draw_arc(p+Vector2(1,0),r,-.9,.9,12,c,1.8,true)
			else:
				for i in [-1,1]: draw_line(p+Vector2(4,4*i),p+Vector2(12,-4*i),c,2)
		"help": txt("?",p.x,p.y,21,c)
		"3":
			draw_line(p+Vector2(-10,10),p+Vector2(6,-6),Color("e59951"),5,true)
			poly(p,[-9,-12,1,-13,12,-2,12,8,7,0,-1,-8],c)
		"zoom":
			draw_arc(p-Vector2(2,2),8,0,TAU,24,c,2,true)
			draw_line(p+Vector2(4,4),p+Vector2(11,11),c,3,true)
			draw_line(p+Vector2(-6,-2),p+Vector2(2,-2),c,2)
			if g.zoom<1.28: draw_line(p+Vector2(-2,-6),p+Vector2(-2,2),c,2)

func key(id:String,r:Rect2,fill=TILE,caption="",size_px=15):
	actions[id]=r
	box(r,fill,11)
	var c=INK if fill in [SUN,GREEN,LIGHT] else LIGHT
	var pos=r.get_center()
	if caption.is_empty():
		glyph(id,pos,c)
	else:
		if id=="launch": poly(pos+Vector2(-44,0),[-4,-7,7,0,-4,7],INK)
		txt(caption,pos.x+(8 if id=="launch" else 0),pos.y,size_px,c,true,true,r.size.x-9)

func logo(p):
	draw_circle(p,16,SUN)
	poly(p,[-20,12,-9,0,-4,-6,3,-6,9,3,14,6,20,12],Color("467276"))
	poly(p,[-20,12,-6,-3,1,-5,-4,6,6,4,12,12],Color("1c464c"))
	poly(p,[-6,-4,-4,-7,4,-7,9,3,2,-2,0,4,-3,1,-9,6,-3,-4],Color("ff6840"))
	draw_circle(p+Vector2(0,-11),2.3,Color("fa5e35"))

func _draw():
	if not g or w<1: return
	draw_set_transform(Vector2.ZERO,0,Vector2.ONE*unit)
	actions.clear()
	var left=10.0
	var y=9.0
	panel(Rect2(left,y,164,50))
	logo(Vector2(left+25,y+25))
	txt("INSELWACHT",left+49,y+16,15,LIGHT,false)
	txt("01   Rette das Ei",left+49,y+34,12,SUN,false)
	panel(Rect2(w-179,y,169,50))
	coin(Vector2(w-160,y+25),10)
	txt(str(g.plan.COINS-g.plan.cost()),w-133,y+24,18,SUN)
	key("audio",Rect2(w-103,y+3,44,44),PANEL)
	key("help",Rect2(w-57,y+3,44,44),TILE)
	for j in 2:
		var action=["zoom","view"][j]
		key(action,Rect2(w-54,(h*.46-44 if wide else (140 if g.phase==g.END else 77))+j*48,43,43),PANEL)
	if g.phase==g.ROAR:
		var target=g.camera.unproject_position(Vector3(-2.87,.08,g.lane))/unit
		target.y-=22+4*sin(8*g.age)
		poly(target,[-10,-9,10,-9,0,6],INK)
		poly(target,[-7,-8,7,-8,0,3],SUN)
	if g.phase==g.BUILD: build_deck()
	else: run_deck()
	if g.note_life>0 and not g.help_open:
		var width=minf(340,w-16)
		var ny=deck-43 if g.phase==g.BUILD else h-112
		box(Rect2((w-width)/2,ny,width,33),DEEP,14)
		txt(g.note,w/2,ny+16,14,SUN,true,true,width-12)
	if g.help_open: instructions()

func build_deck():
	var width=minf(650 if wide else 410,w-16)
	var x=(w-width)/2
	var y=deck
	panel(Rect2(x,y,width,65 if wide else 120))
	var gap=5
	var mw=(width-14-3*gap-(258 if wide else 0))/4
	for m in 4:
		var r=Rect2(x+7+(mw+gap)*m,y+7,mw,51)
		var selected=g.tool==m
		actions[str(m)]=r
		box(r,SUN if selected else TILE,10)
		var p=r.get_center()
		var col=INK if selected else LIGHT
		if m==3:
			glyph("3",p-Vector2(0,8),col)
			txt("Abbau",p.x,p.y+13,12,col)
		else:
			cube(p-Vector2(mw*.24,1),m)
			txt(g.plan.NAMES[m],p.x+mw*.17,p.y-9,12,col)
			coin(p+Vector2(mw*.17-7,10),5.5)
			txt(str(g.plan.PRICE[m]),p.x+mw*.17+6,p.y+9,13,col)
	var bx=x+width-258 if wide else x+7
	var by=y+8 if wide else y+64
	key("undo",Rect2(bx,by,48,49))
	key("clear",Rect2(bx+53,by,48,49))
	key("launch",Rect2(bx+106,by,x+width-7-bx-106,49),GREEN,"Angriff",18)
	if g.note_life<=0 and (g.plan.cost()==0 or not wide):
		var s="Tippen zum Bauen   ·   Ziehen zum Drehen"
		if g.plan.cost()>0: s="Auf den Block tippen zum Stapeln"
		if g.overhead: s="Draufsicht   ·   Tippen zum Stapeln"
		if g.tool==3: s="Tippe zum Abbauen auf einen Turm"
		box(Rect2(w/2-145,deck-36,290,29),Color("0c2c37dc"),14)
		txt(s,w/2,deck-21,13,LIGHT,true,false,278)

func run_deck():
	var complete=g.phase==g.END
	var width=minf(w-20,420)
	var x=(w-width)*.5
	var y=h-69
	panel(Rect2(x,y,width,60))
	if complete:
		key("replay",Rect2(x+6,y+6,width*.46-9,48),TILE,"Zeitlupe",16)
		key("build",Rect2(x+width*.46+2,y+6,width*.54-8,48),GREEN,"Umbauen",16)
	else:
		key("slow",Rect2(x+6,y+6,width*.46-9,48),SUN if g.slow else TILE,"Tempo ×0,35" if g.slow else "Tempo ×1",15)
		key("build",Rect2(x+width*.46+2,y+6,width*.54-8,48),TILE,"Zum Bauplan",15)
	if complete:
		var yy=68 if not wide else h-135
		var b=minf(344,w-20)
		panel(Rect2(w/2-b/2,yy,b,58))
		var msg=("Ei gerettet!   ·   %d Taler"%g.plan.cost()) if g.won else "Der Rex ist durch!"
		txt(msg,w/2,yy+17,18,GREEN if g.won else SUN)
		txt(g.report,w/2,yy+39,13,LIGHT,true,false,b-12)
	elif not wide or w>700:
		var yy=70 if not wide else h-114
		box(Rect2(w/2-95,yy,190,35),PANEL,16)
		txt(g.status,w/2,yy+17,15,SUN)

func instructions():
	actions.clear()
	draw_rect(Rect2(0,0,w,h),Color("031920a9"))
	var width=minf(w-22,394)
	var x=(w-width)*.5
	var y=(h-306)*.5
	panel(Rect2(x,y,width,306))
	txt("Rette das Ei",w/2,y+28,24,SUN)
	var lines=[
		"Der Rex nimmt den schwächsten der drei",
		"goldenen Wege. Eine Lage übersteigt er.",
		"Baue mindestens zwei Blöcke hoch.",
		"Seitenstützen und Blöcke hinter der Mauer",
		"fangen einen Teil des Stoßes ab.",
		"Tippen baut, erneutes Tippen stapelt.",
		"Ziehen dreht, zwei Finger zoomen.",
		"Lupe für Draufsicht, Fadenkreuz für Reset."
	]
	for i in 8: txt(lines[i],w/2,y+63+i*20+(8 if i>=3 else 0)+(8 if i>=5 else 0),15,LIGHT,true,false,width-16)
	key("close",Rect2(x+14,y+245,width-28,47),GREEN,"Verstanden",16)

func hit(p:Vector2) -> String:
	for a in actions:
		if actions[a].has_point(p/unit): return a
	return "modal" if g.help_open else ""
