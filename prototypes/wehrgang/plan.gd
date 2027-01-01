extends RefCounted
# Structural cells are indexed by their lower face. A gap below a beam is
# real clearance, so a height map alone cannot represent this board.
const PRICE=[1,2,4,2]
const BUDGET=24
const LEFT=Vector2i(-1,0)
const RIGHT=Vector2i(1,0)
const ROOF=1.55
const MAX_HEIGHT=5
const START=Vector2i(-3,0)
const GOAL=Vector2i(3,0)
const STEP=2.0
const UP=Vector3i(0,1,0)
var blocks={}
var beams=[]
var lost=0
var used_roof=false

func _init():
	blocks[Vector3i(-1,0,0)]=0

func snapshot():
	return [blocks.duplicate(),beams.duplicate(true),lost]

func restore(data):
	blocks=data[0].duplicate()
	beams=data[1].duplicate(true)
	lost=data[2]

func cost():
	var c=lost
	for t in blocks.values(): c+=PRICE[t]
	return c

func fixed(p):
	return p.y==0 and absi(p.x) in [2,3]

func cell(p,y):
	return Vector3i(p.x,y,p.y)

func top(p):
	if fixed(p): return 3
	for y in range(MAX_HEIGHT-1,-1,-1):
		if blocks.has(cell(p,y)): return y+1
	return 0

func buildable(p):
	return absi(p.x)<=2 and absi(p.y)<=2 and not fixed(p)

func edit(p,k,parked):
	if not buildable(p): return "Baue auf den Feldern zwischen den Türmen."
	var h=top(p)
	if k==4:
		if not h: return "Hier ist schon alles frei."
		var v=cell(p,h-1)
		var prev=snapshot()
		blocks.erase(v)
		remove_links(v)
		settle()
		if parked and obstruction(0,0)!=null:
			restore(prev)
			return "Erst das Auto aus der Gefahrenzone fahren."
		return ""
	if parked and p.x==0 and absi(p.y)<=1: return "Das Auto steht hier. Erst ausparken."
	if h>=MAX_HEIGHT: return "Fünf hoch! Jetzt kannst du kippen."
	if cost()+PRICE[k]>BUDGET: return "Zu teuer. Baue einen anderen Block ab."
	blocks[cell(p,h)]=k
	return ""

# A folded course remains connected only along unbroken, bonded joints.
# Earth cannot transmit tension. Adjacent walls do not magically bind it.
func remove_links(v):
	for i in range(beams.size()-1,-1,-1):
		if v in beams[i]: beams.remove_at(i)

func supported():
	var stable={}
	for v in blocks:
		if v.y==0: stable[v]=true
	var changed=true
	while changed:
		changed=false
		for v in blocks:
			if not stable.has(v) and stable.has(v-UP):
				stable[v]=true
				changed=true
		for edge in beams:
			if stable.has(edge[0]) != stable.has(edge[1]):
				stable[edge[0]]=true
				stable[edge[1]]=true
				changed=true
	return stable

func settle():
	# Synchronous unit drops preserve each connected course until it lands.
	for iteration in MAX_HEIGHT:
		var stable=supported()
		if stable.size()==blocks.size(): return
		var next={}
		for v in blocks: next[v if stable.has(v) else v-UP]=blocks[v]
		for pair in beams:
			if not stable.has(pair[0]):
				pair[0]-=UP
				pair[1]-=UP
		blocks=next

func tip(p,parked):
	if not buildable(p) or p.x==0: return {"error":"Kippe links oder rechts neben der Straße."}
	var h=top(p)
	if h<4: return {"error":"Baue erst einen Turm mit 4 oder 5 Blöcken."}
	var dir=-signi(p.x)
	var row=[]
	var before=snapshot()
	for y in range(h):
		var v=cell(p,y)
		if not blocks.has(v): return {"error":"Der Turm braucht einen durchgehenden Fuß."}
		if y<2: continue
		for edge in beams:
			if v in edge: return {"error":"Dieser Block ist bereits mit dem Steg verbunden."}
		var to=v+Vector3i(dir*(y-2),2-y,0)
		if y>2 and top(Vector2i(to.x,to.z))>2: return {"error":"Der Schwenkbereich ist nicht frei."}
		row.append([v,to,blocks[v]])
	for step in row: blocks.erase(step[0])
	var last=null
	for step in row:
		blocks[step[1]]=step[2]
		if step[2]!=0 and last!=null: beams.append([last,step[1]])
		last=step[1] if step[2]!=0 else null
	var upright=blocks.duplicate()
	settle()
	if parked and obstruction(0,0)!=null:
		restore(before)
		return {"error":"Die Klötze würden aufs Auto fallen."}
	return {"parts":row,"dir":dir,"standing":upright,"pivot":Vector3(p.x,2.5,p.y)}

func shoot():
	var target=Vector3i(-1,1,0)
	if not blocks.has(target): target.y=0
	var mat=blocks.get(target,-1)
	if mat>=0 and mat!=2:
		blocks.erase(target)
		lost+=PRICE[mat]
		remove_links(target)
	var loose=blocks.duplicate()
	settle()
	return {"hit":target,"material":mat,"loose":loose}

# Swept box for the van, length 1.65, horizontal clearance 0.90.
func obstruction(a,b):
	var first=null
	for v in blocks:
		if v.x!=0 or v.y>=ROOF: continue
		if v.z+1.325<minf(a,b) or v.z-1.325>maxf(a,b): continue
		if first==null or absf(a-v.z)<absf(a-first.z): first=v
	return first

func surface(p,parked):
	if fixed(p): return 3.0
	var h=top(p)
	if h: return float(h)
	if p.x==0:
		if parked and p.y==0: return ROOF
		# A live road without a raised crossing isn't a footpath.
		return -10.0
	return 0.0

func route(parked):
	var from={START:START}
	var todo=[START]
	used_roof=false
	while not todo.is_empty():
		var p=todo.pop_front()
		if p==GOAL: break
		for d in [Vector2i.RIGHT,Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT]:
			var q=p+d
			if from.has(q) or not (buildable(q) or fixed(q)): continue
			if absf(surface(p,parked)-surface(q,parked))>STEP: continue
			from[q]=p
			todo.append(q)
	var path=[]
	if from.has(GOAL):
		var p=GOAL
		while true:
			var y=surface(p,parked)
			path.push_front(Vector3(p.x,y+.026,p.y))
			if y==ROOF: used_roof=true
			if p==START: break
			p=from[p]
	return path
