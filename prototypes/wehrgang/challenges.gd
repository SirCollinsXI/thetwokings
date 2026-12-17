extends RefCounted

# Goals add an optional constraint to the crossing. Nothing here restricts
# construction, driving order or the ordinary three-crown result.
const TITLES=["Freies Spiel","Übers Autodach","Kippbrücke","Unter Beschuss"]
const TASKS=[
	"Bring beide ans Ziel. Du wählst den Weg.",
	"Der Wanderer soll wirklich aufs Autodach.",
	"Kippe einen Turm zum Steg und nutze ihn.",
	"Erst ein Treffer, dann ohne Umbau ans Ziel."
]
var menu=false
var mode=0
var walk=""

# Capture the actual crossing before later moves can remove its support.
# A beam built elsewhere or parking beneath an unused bridge is not enough.
func record_path(plan,path):
	walk="other"
	for step in path:
		if absf(step.x)>.01: continue
		if absf(step.y-plan.ROOF-.026)<.01 and absf(step.z)<.01:
			walk="roof"
			return
		var cell=Vector3i(0,floori(step.y)-1,roundi(step.z))
		while cell.y>=2 and plan.blocks.has(cell):
			for pair in plan.beams:
				if cell in pair:
					walk="bridge"
					return
			cell.y-=1

func passed(g) -> bool:
	if not g.won: return false
	match mode:
		1: return walk=="roof"
		2: return walk=="bridge"
		3: return g.fired and g.survived
	return mode==0

func result(g) -> String:
	match mode:
		1: return "Das Autodach hat beide Seiten verbunden." if passed(g) else "Dachweg offen. Erst parken, dann loslaufen."
		2: return "Der gekippte Steg hat getragen." if passed(g) else "Brückenziel offen. Laufe über den Kippsteg."
		3: return "Treffer überstanden. Kein Umbau nötig!" if passed(g) else "Schussziel offen. Erst treffen, dann loslegen."
	return ""

func hint(g) -> String:
	if not mode or g.won or g.busy: return ""
	var p=g.plan
	var l=p.top(p.LEFT)
	var r=p.top(p.RIGHT)
	if g.tool==5 and maxi(l,r)>=4: return "Türkis trägt. Orange blockiert die Straße."
	if mode==3:
		if g.fired:
			if not g.survived: return "Fürs Schussziel zurück und ohne Umbau siegen."
			return ""
		if not g.backup.is_empty(): return "Zurück zum Bauplan. Der Schuss kommt zuerst."
		if not l: return "Baue links eine Stufe aus Eisen."
		if l==1 and p.blocks.get(Vector3i(-1,0,0))!=2:
			return "Setze links Eisen auf den ersten Block."
		if not r and not p.top(Vector2i.ZERO): return "Baue rechts eine Stufe für den Dachweg."
		return "Jetzt Schuss. Dann ohne Umbau beide ins Ziel."
	if g.crossed: return ""
	if mode==1:
		if g.delivered: return "Fürs Dach einen Schritt zurück. Erst parken."
		if p.top(Vector2i.ZERO): return "Halte die Mitte für das Autodach frei."
		if not l: return "Links neben die Straße eine Stufe setzen."
		if not r: return "Setze rechts am Turm einen Block. Dann parke."
		if not g.parked: return "Parken bringt das Dach zwischen die Stufen."
		return ""
	if mode==2:
		if p.obstruction(0,0)!=null: return "Unter dem Steg braucht die Post zwei Lagen."
		if not p.route(g.parked).is_empty() and not p.used_roof: return ""
		if l<2: return "Baue links am Turm zwei Sockelblöcke."
		for y in range(2,l):
			if p.blocks.get(Vector3i(-1,y,0))==0:
				return "Oben besser Holz oder Stein. Erde fällt."
		if l<5: return "Stapele links Holz oder Stein bis Höhe fünf."
		if r>2: return "Rechts höchstens zwei Blöcke stehen lassen."
		return "Wähle Kippen, dann tippe den linken Turm an."
	return ""
