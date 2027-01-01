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

const BRICK=["Erde","Stein","Eisen","Holz","Abbau","Kippen"]
const PRICE=[1,2,4,2]
const TERRACOTTA=Color("f69877")
var shields=[]

# Coordinates are expressed in logical HUD units, independent of pixel density.
func layout(s:Vector2):
	if minf(s.x,s.y)<1: return
	wide=s.x/s.y>=1.30
	unit=minf(s.x/(624.0 if wide else 352.0),s.y/(350.0 if wide else 540.0))
	w=s.x/unit
	h=s.y/unit
	deck=h-(96 if wide else 157)
	actions.clear()
	shields.clear()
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
	shields.append(r)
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
	var col=Color(["c06a39","8698a2","4f6689","b5743b"][m])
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
	elif m==2:
		for x in [-12,12]:
			draw_line(p+Vector2(x,-6),p+Vector2(x,10),SUN,2)
			draw_circle(p+Vector2(x*.45,7),2,LIGHT)

	else:
		for y in [-3,3]:
			draw_line(p+Vector2(-15,y),p+Vector2(0,y+8),Color("674122"),1.3)
			draw_line(p+Vector2(0,y+8),p+Vector2(15,y),Color("674122"),1.3)
		for a in [4,10]:
			draw_line(p+Vector2(-15+a,-8-.47*a),p+Vector2(a,-.52*a),Color("966438"),1.2)
		draw_circle(p+Vector2(-7,4),2.3,Color("824521"))
		draw_circle(p+Vector2(-7,4),1.1,Color("dfaf6c"))

func glyph(id:String,p:Vector2,c:Color):
	match id:
		"undo":
			draw_arc(p+Vector2(0,2),9,-2.16,2.1,21,c,2.6,true)
			poly(p,[-11,-4,-2,-3,-5,-12],c)
		"redo":
			draw_arc(p+Vector2(0,2),9,1.04,5.30,21,c,2.6,true)
			poly(p,[11,-4,2,-3,5,-12],c)
		"share":
			draw_line(p+Vector2(-7,0),p+Vector2(8,-9),c,2.5,true)
			draw_line(p+Vector2(-7,0),p+Vector2(8,9),c,2.5,true)
			for offset in [Vector2(-8,0),Vector2(8,-9),Vector2(8,9)]:
				draw_circle(p+offset,4,c)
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
		"4":
			draw_line(p+Vector2(-10,10),p+Vector2(6,-6),Color("e59951") if c==LIGHT else Color("934822"),5,true)
			poly(p,[-9,-12,1,-13,12,-2,12,8,7,0,-1,-8],c)
		"5":
			for j in 3:
				box(Rect2(p+Vector2(-13,5-j*9),Vector2(9,8)),c,1)
			draw_line(p+Vector2(-3,12),p+Vector2(14,12),c,2)
			draw_arc(p+Vector2(-4,7),16,-1.34,-.42,14,c,2.4,true)
			poly(p,[6,2,16,-2,14,7],c)
		"zoom":
			for x in [-1,0,1]:
				for y in [-1,0,1]:
					box(Rect2(p+Vector2(8*x-3,8*y-3),Vector2(6,6)),c if x or y else SUN if c==LIGHT else INK,1)

func key(id:String,r:Rect2,fill=TILE,caption="",size_px=15):
	# Allow a little extra finger room around the small utility buttons.
	actions[id]=r.grow(1.0) if r.size.x<46 or r.size.y<46 else r
	box(r,fill,10)
	var c=INK if fill in [SUN,GREEN,LIGHT,TERRACOTTA] else LIGHT
	var pos=r.get_center()
	if (id=="undo" and g.history.is_empty()) or (id=="redo" and g.future.is_empty()):
		c=Color("71979c")
	if caption.is_empty():
		glyph(id,pos,c)
	else:
		txt(caption,pos.x,pos.y,size_px,c,true,true,r.size.x-8)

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
	shields.clear()
	if g.overhead and not g.busy and not g.won and not g.help_open:
		# A number on the upper face stays readable even when roofs align.
		for v in g.plan.blocks:
			if g.plan.blocks.has(v+Vector3i.UP): continue
			var at=g.camera.unproject_position(Vector3(v)+Vector3.UP*1.04)/unit
			if at.y<57 or at.y>deck-10: continue
			draw_circle(at,10,INK)
			txt(str(v.y+1),at.x,at.y,14,LIGHT)
	header()
	if g.won: finish()
	elif g.busy: playback()
	else: build_deck()
	if g.help_open: instructions()
	elif g.challenge.menu: missions()

func header():
	var left=8.0
	panel(Rect2(left,6,171,50))
	logo(Vector2(left+25,31))
	txt("02  WEHRGANG",left+49,22,14,LIGHT,false,true,114)
	if not g.busy:
		actions["missions"]=Rect2(left,6,171,50)
		var mode=g.challenge.mode
		txt(g.challenge.TITLES[mode] if mode else "Missionen",left+49,40,13,SUN,false,true,99)
		poly(Vector2(left+155,41),[-5,-3,5,-3,0,3],SUN)
	else:
		txt("INSELWACHT",left+49,40,12,SUN,false)
	var x=w-(267 if wide else 169)
	panel(Rect2(x,6,w-x-8,50))
	coin(Vector2(x+17,31),10)
	txt(str(24-g.cost),x+43,31,18,SUN)
	key("audio",Rect2(w-103,9,44,44),PANEL)
	key("help",Rect2(w-56,9,44,44))
	if not wide: panel(Rect2(w-108,61,100,50))
	var bx=w-200 if wide else w-104
	var by=9 if wide else 64
	key("zoom",Rect2(bx,by,44,44),SUN if g.overhead else TILE)
	key("view",Rect2(bx+47,by,44,44))
	if not g.busy and not g.won:
		panel(Rect2(8,61,146 if wide else 234,50))
		key("undo",Rect2(12,64,44,44))
		key("redo",Rect2(58,64,44,44))
		key("clear",Rect2(104,64,44,44))
		if wide:
			panel(Rect2(184,6,146,50))
			key("reset",Rect2(188,9,88,44),TILE,"Bauplan",14)
			key("share",Rect2(280,9,44,44))
		else:
			key("reset",Rect2(150,64,44,44),TILE,"Plan",14)
			key("share",Rect2(196,64,44,44))

func build_deck():
	var width=minf(870 if wide else 470,w-12)
	var x=(w-width)/2.0
	var y=deck
	panel(Rect2(x,y,width,h-y-6))
	txt(g.message,w/2,y+15,15,LIGHT,true,true,width-18)
	var inner=width-12
	var toolwidth=inner*.515 if wide else inner
	var tw=(toolwidth-20)/6.0
	var bh=55.0
	var ty=y+29
	for m in 6:
		var r=Rect2(x+6+(tw+4)*m,ty,tw,bh)
		var selected=g.tool==m
		actions[str(m)]=r
		box(r,SUN if selected else TILE,10)
		var p=r.get_center()
		var col=INK if selected else LIGHT
		if m>=4:
			glyph(str(m),p-Vector2(0,9),col)
		else:
			cube(p-Vector2(7,10),m)
			txt(str(PRICE[m]),p.x+14,p.y-11,14,col)
		txt(BRICK[m],p.x,p.y+15,12,col,true,true,tw-4)
	var ax=x+6+(toolwidth+8 if wide else 0)
	var aw=(x+width-6-ax-12)/4.0
	var ay=ty if wide else ty+60
	var ah=bh if wide else 56
	var ids=["park","walk","drive","fire"]
	var labels=["Zurück" if g.parked else "Parken","Wanderer","Durchfahrt","Schuss"]
	var done=[g.delivered,g.crossed,g.delivered,g.fired]
	var colors=[SUN if g.parked else TILE,GREEN,SUN,TERRACOTTA]
	for i in 4:
		var r=Rect2(ax+(aw+4)*i,ay,aw,ah)
		if done[i]:
			box(r,DEEP,10)
			shields.append(r)
			var p=r.get_center()
			if i==0:
				txt(labels[i],p.x,p.y,14,Color("748a8e"),true,true,aw-5)
				continue
			draw_polyline(PackedVector2Array([p+Vector2(-7,-8),p+Vector2(-2,-3),p+Vector2(8,-14)]),GREEN,2.5,true)
			txt(labels[i],p.x,p.y+10,13,MUTED,true,true,aw-5)
		else:
			key(ids[i],r,colors[i],labels[i],15)

func playback():
	var width=minf(w-16,401)
	var x=(w-width)/2.0
	var y=h-93
	panel(Rect2(x,y,width,86))
	txt(g.message,w/2,y+16,15,LIGHT,true,true,width-16)
	key("slow",Rect2(x+6,y+31,width*.5-8,48),SUN if g.slow else TILE,"Normaltempo" if g.slow else "Zeitlupe",16)
	key("reset",Rect2(w*.5+2,y+31,width*.5-8,48),TILE,"Zum Bauplan",16)

func crown(p:Vector2,c:Color):
	poly(p,[-15,-8,-7,-3,0,-13,7,-3,15,-8,11,6,-11,6],c)
	box(Rect2(p.x-11,p.y+8,22,3),c,1)
	draw_circle(p,2,INK)

func finish():
	var width=minf(w-16,407)
	var x=(w-width)/2.0
	var guided=g.challenge.mode!=0
	var complete=g.challenge.passed(g)
	var extra=22 if guided else 0
	var y=h-140-extra
	panel(Rect2(x,y,width,132+extra))
	var title="Aufgabe gelöst!" if complete and guided else "Beide im Ziel!"
	txt(title,x+16,y+25,22,GREEN,false,true,width-162)
	for j in 3:
		crown(Vector2(x+width-108+j*39,y+26),SUN if j<g.stars else Color("49636d"))
	if guided:
		txt(g.challenge.result(g),w/2,y+55,15,GREEN if complete else SUN,true,true,width-20)
	txt(g.message,w/2,y+58+extra,15,LIGHT,true,true,width-20)
	var bw=(width-70)/2.0
	key("retry",Rect2(x+7,h-64,bw,49),TILE,"Neu starten",15)
	key("reset",Rect2(x+bw+11,h-64,bw,49),GREEN,"Zum Bauplan",16)
	key("share",Rect2(x+width-55,h-64,48,49))

func missions():
	actions.clear()
	draw_rect(Rect2(0,0,w,h),Color("031920a9"))
	var width=minf(w-16,436)
	var x=(w-width)/2.0
	var y=(h-334)/2.0
	panel(Rect2(x,y,width,334))
	txt("Missionen",x+16,y+21,21,SUN,false)
	txt("Ein Wechsel startet eine neue Runde.",x+16,y+44,14,LIGHT,false,false,width-32)
	for i in 4:
		var r=Rect2(x+10,y+62+i*53,width-20,49)
		var active=i==g.challenge.mode
		var col=SUN if active else GREEN
		actions["m"+str(i)]=r
		box(r,Color("3b514f") if active else TILE,10)
		var p=r.position
		draw_circle(p+Vector2(23,24),14,col)
		txt(str(i) if i else "∞",p.x+23,p.y+24,15 if i else 18,INK)
		txt(g.challenge.TITLES[i],p.x+47,p.y+14,16,col,false,true,r.size.x-56)
		txt(g.challenge.TASKS[i],p.x+47,p.y+34,13,LIGHT,false,false,r.size.x-56)
	key("cancel",Rect2(x+10,y+276,width-20,48),TILE,"Zurück zum Spiel",15)

func instructions():
	actions.clear()
	draw_rect(Rect2(0,0,w,h),Color("031920a9"))
	var width=minf(w-16,436)
	var x=(w-width)/2.0
	var y=(h-334)/2.0
	panel(Rect2(x,y,width,334))
	txt("Zwei Wege, ein Ziel",w/2,y+21,21,SUN)
	var lines=[
		"Wanderer zur Fahne, Postauto durch die Gasse.",
		"Tippen baut, Ziehen dreht, zwei Finger zoomen.",
		"Das Raster zeigt die Insel von oben.",
		"Übers Autodach",
		"Je ein Block neben der Straße genügt. Parke,",
		"schick den Wanderer los, dann fahr durch.",
		"Kippbrücke",
		"Links fünf hoch bauen, rechts zwei. Die oberen",
		"drei links aus Holz, Stein oder Eisen stapeln.",
		"„Kippen“ wählen. Antippen oder Handy neigen.",
		"Extra-Kronen für höchstens 10 Taler und für",
		"einen Schuss vor der ersten Bewegung.",
		"Der Treffer kommt links. Nur Eisen hält stand."
	]
	for i in lines.size():
		var accent=i==3 or i==6
		var offset=(5 if i>=3 else 0)+(5 if i>=6 else 0)+(6 if i>=10 else 0)
		var color=GREEN if accent else (SUN if i>=10 else LIGHT)
		txt(lines[i],w/2,y+45+i*17+offset,14,color,true,accent,width-18)
	key("close",Rect2(x+10,y+277,width-20,48),GREEN,"Verstanden",16)

func hit(p:Vector2) -> String:
	var at=p/unit
	for a in actions:
		if actions[a].has_point(at): return a
	if g.help_open or g.challenge.menu: return "bar"
	for r in shields:
		if r.has_point(at): return "bar"
	return ""
