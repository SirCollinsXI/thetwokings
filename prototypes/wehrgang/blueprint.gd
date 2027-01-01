extends RefCounted
# Compact, versioned geometry. No saved scores, moves, scripts or object data.
const Model = preload("res://plan.gd")
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
const VERSION = "A"
const MAX_LENGTH = 4 + 2 * Model.BUDGET
const PUBLIC_GAME = "https://thetwokings.de/prototypes/wehrgang/"

static func _pair(n: int) -> String:
	return ALPHABET[(n >> 6) & 63] + ALPHABET[n & 63]

static func _check(body: String) -> String:
	# Two check digits catch copy and typing errors. Not a security boundary.
	var n := 17
	for i in body.length():
		n = (n * 67 + body.unicode_at(i)) % 4093
	return _pair(n)

static func encode(plan) -> String:
	var spans := {}
	for edge in plan.beams:
		var left: Vector3i = edge[0] if edge[0].x < edge[1].x else edge[1]
		spans[left] = true
	var words := []
	for p in plan.blocks:
		# 7 bits per cell (5 x 5 x 5), 2 for material, 1 for a joint to +X.
		var cell: int = p.y * 25 + (p.z + 2) * 5 + p.x + 2
		words.append(cell * 8 + 2 * plan.blocks[p] + int(spans.has(p)))
	words.sort()
	var body: String = VERSION + ALPHABET[plan.lost]
	for word in words: body += _pair(word)
	return body + _check(body)

static func restore(plan, token: String) -> bool:
	# Parse into a temporary board. The current game is untouched on failure.
	var length := token.length()
	if length < 4 or length > MAX_LENGTH or length % 2 or not token.begins_with(VERSION):
		return false
	if token.right(2) != _check(token.left(length - 2)): return false
	var next = Model.new()
	next.blocks.clear()
	next.lost = ALPHABET.find(token[1])
	# A shared board can be hit and shared again. Preserve its cumulative costs.
	if next.lost < 0 or next.lost > Model.BUDGET: return false
	var prev := -1
	var spans := {}
	for i in range(2,length - 2,2):
		var a := ALPHABET.find(token[i])
		var b := ALPHABET.find(token[i+1])
		if a < 0 or b < 0: return false
		var bits := a * 64 + b
		var idx := bits >> 3
		if idx <= prev or idx >= 25 * Model.MAX_HEIGHT: return false
		prev = idx
		var v := Vector3i(idx % 5 - 2,floori(idx / 25.0),floori((idx % 25) / 5.0) - 2)
		if not next.buildable(Vector2i(v.x,v.z)): return false
		next.blocks[v] = (bits >> 1) & 3
		if bits & 1: spans[v] = true
	if next.cost() > Model.BUDGET: return false
	for v in spans:
		var end: Vector3i = v + Vector3i.RIGHT
		if v.y > 2 or next.blocks[v] == 0 or next.blocks.get(end,0) == 0: return false
		# At most three joined blocks can come from a single five-high tower.
		if spans.has(end) and spans.has(end + Vector3i.RIGHT): return false
		next.beams.append([v,end])
	if next.supported().size() != next.blocks.size(): return false
	plan.restore(next.snapshot())
	return true

static func restore_link(plan) -> String:
	if not OS.has_feature("web"): return ""
	var token = JavaScriptBridge.eval("""(() => {
		const h = location.hash;
		if (!h.startsWith('#plan=')) return null;
		return h.length > 58 ? '' : h.slice(6);
	})()""",true)
	if token == null: return ""
	if typeof(token) == TYPE_STRING and restore(plan,token):
		return "Bauplan geladen. Du bestimmst die Reihenfolge!"
	return "Ungültiger Plan. Du spielst mit dem Startplan."

static func share(plan) -> String:
	var token := encode(plan)
	if OS.has_feature("web"):
		# The only interpolated data consists of URL-safe symbols from encode().
		var shown = JavaScriptBridge.eval(SHARE_BOX.replace("__TOKEN__",token),true)
		return "Bauplan als Link bereit." if shown else "Link konnte nicht geöffnet werden."
	if DisplayServer.has_feature(DisplayServer.FEATURE_CLIPBOARD):
		DisplayServer.clipboard_set(PUBLIC_GAME + "#plan=" + token)
		return "Bauplan-Link kopiert."
	return "Keine Zwischenablage verfügbar."

# A real DOM button provides the trusted gesture required for iOS Share and
# Clipboard. Keep the link selectable when the browser denies either API.
const SHARE_BOX = """(() => {
	const url = location.origin + location.pathname + '#plan=__TOKEN__';
	if (document.getElementById('wehrgang-plan')) return true;
	const d = document.createElement('dialog');
	if (!d.showModal) { window.prompt('Bauplan-Link kopieren',url); return true; }
	d.id = 'wehrgang-plan';
	d.setAttribute('aria-label','Bauplan teilen');
	d.style.cssText = 'background:#123348;color:#fff4d0;border:2px solid #ffd36b;border-radius:20px;padding:18px;width:min(430px,94vw);max-height:92dvh;touch-action:pan-y;box-shadow:0 10px 60px #102f41aa';
	const add = (kind,text) => {
		const el = document.createElement(kind);
		el.textContent = text;
		d.append(el);
		return el;
	};
	add('h2','Bauplan teilen');
	const note = add('p','Der Link enthält nur die Konstruktion und den Materialverbrauch. Beide Figuren starten neu.');
	note.setAttribute('role','status');
	note.style.cssText = 'font:500 15px/1.35 system-ui;margin:0 0 12px';
	const input = add('input','');
	input.id = 'wehrgang-link';
	input.readOnly = true;
	input.value = url;
	input.setAttribute('aria-label','Bauplan-Link');
	input.style.cssText = 'width:100%;font-size:16px;border:0;border-radius:9px;padding:10px;user-select:text;-webkit-user-select:text;touch-action:auto';
	const select = () => { input.focus(); input.select(); input.setSelectionRange(0,url.length); };
	input.onclick = select;
	const action = (label,fn) => {
		const b = add('button',label);
		b.onclick = fn;
		b.style.cssText = 'margin:14px 6px 6px 0;font-size:15px;min-height:44px;padding:10px';
		return b;
	};
	action('Kopieren',async () => {
		try {
			await navigator.clipboard.writeText(url);
			note.textContent = 'Bauplan-Link kopiert.';
		} catch {
			select();
			note.textContent = 'Kopiere den markierten Link über das Textmenü.';
		}
	});
	if (navigator.share) action('Teilen',async () => {
		try { await navigator.share({title:'Inselwacht · Mein Wehrgang',url}); }
		catch (err) { if (err.name !== 'AbortError') select(); }
	});
	action('Fertig',() => d.close()).style.background = '#a8e7d5';
	for (const type of ['keydown','keyup','touchstart','touchend','mousedown','mouseup']) {
		d.addEventListener(type,e => e.stopPropagation());
	}
	d.onclose = () => { d.remove(); document.querySelector('canvas')?.focus(); };
	document.body.append(d);
	d.showModal();
	return true;
})()"""
