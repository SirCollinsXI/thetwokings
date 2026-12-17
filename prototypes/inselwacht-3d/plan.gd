extends RefCounted

# Units are tuned game values. All routes have the same attack energy.
const PRICE = [1,3,5]
const NAMES = ["Erde","Stein","Eisen"]
const CRUSH = [0.23,2.1,3.8]
const GRIP = [0.27,2.0,2.85]
const ENERGY = 6.0
const COINS = 30
const MAX_H = 4
const LANES = [0, -1, 1]
var cells = {}
var history = []

func column(x:int,z:int) -> Array:
	return cells.get(Vector2i(x,z), [])

func cost() -> int:
	var sum := 0
	for col in cells.values():
		for m in col:
			sum += PRICE[m]
	return sum

func edit(p:Vector2i,m:int) -> String:
	if absi(p.x)>2 or absi(p.y)>2 or m<0 or m>3: return "Tippe auf ein Baufeld."
	var col = cells.get(p,[])
	if m == 3:
		if col.is_empty(): return "Hier steht noch nichts."
	elif col.size() >= MAX_H: return "Vier Lagen sind das Maximum."
	elif cost()+PRICE[m] > COINS: return "Zu teuer. Bau einen Block ab."
	history.append(cells.duplicate(true))
	if history.size()>80: history.pop_front()
	if m == 3: col.pop_back()
	else: col.append(m)
	if col.is_empty(): cells.erase(p)
	else: cells[p]=col
	return ""

func undo():
	if not history.is_empty(): cells=history.pop_back()

func clear():
	if not cells.is_empty():
		history.append(cells)
		if history.size()>80: history.pop_front()
		cells={}

# Work needed to remove a column. Rex steps over a single layer. Load
# transfers to the footing, side ties at shoulder level and rear buttress.
func resistance(x:int,z:int) -> float:
	var a=column(x,z)
	if a.size()<2: return 0.0
	var foot:float=GRIP[a[0]]
	var face:float=CRUSH[a[1]]
	var support := 0.0
	for d in [-1,1]:
		var neighbor=column(x,z+d)
		if neighbor.size()>=2: support+=0.245*minf(foot,GRIP[neighbor[0]])
	var back=column(x+1,z)
	if not back.is_empty():
		support+=minf(foot*1.25,GRIP[back[0]])*(0.78 if back.size()==1 else 0.48)
	var mass := 0.0
	for i in range(2,a.size()):
		mass+=GRIP[a[i]]
	# Tall top-heavy stacks can lever a weak base loose.
	var leverage:float=maxf(0,mass-foot)*0.28
	return maxf(0.08,minf(face+foot,minf(foot*2.35+0.38,face*2.2+0.24))+support+0.12*mass-leverage)

func strength(z:int) -> float:
	var s:=0.0
	for x in range(-2,3): s+=resistance(x,z)
	return s

func lane() -> int:
	var z:=0
	for n in LANES:
		if strength(n)<strength(z)-0.0001: z=n
	return z

func forecast() -> Dictionary:
	var z:=lane()
	var remaining:=ENERGY
	var hits:=[]
	for x in range(-2,3):
		var r=resistance(x,z)
		if r<=0: continue
		var held:bool=r>=remaining
		hits.append({"x":x, "force":remaining, "work":r, "held":held})
		remaining-=r
		if held: break
	return {"lane":z,"hits":hits,"win":remaining<=0,"remaining":maxf(0,remaining)}
