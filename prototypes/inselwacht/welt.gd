extends Node2D

# Seitenriss der beiden Inselberge aus V53, jeweils bis zur Kraterlippe.
# Der dritte Wert des Ostprofils ist die Richtung der Lavarinne in Radiant.
const WORLD_WEST := [
	Vector3(13.7, -0.10, 0), Vector3(13.7 * 0.86, 0.44, 0), Vector3(13.7 * 0.72, 1.45, 0),
	Vector3(13.7 * 0.59, 3.40, 0), Vector3(13.7 * 0.47, 6.55, 0),
	Vector3(13.7 * 0.38, 9.60, 0), Vector3(13.7 * 0.30, 11.65, 0)
]
const WORLD_EAST := [
	Vector3(16.4, -0.16, 2.18), Vector3(16.4 * 0.89, 0.92, 2.26),
	Vector3(16.4 * 0.75, 2.90, 2.42), Vector3(16.4 * 0.61, 6.15, 2.43),
	Vector3(16.4 * 0.46, 10.60, 2.32), Vector3(16.4 * 0.34, 14.90, 2.20),
	Vector3(16.4 * 0.257, 18.55, 2.18), Vector3(16.4 * 0.198, 21.10, 2.08)
]

var world_key := Vector4i.ZERO
var world_art: ImageTexture
var world_horizon: int
var world_rim: Vector2i
var world_lava := PackedVector2Array()
var world_night := false

func paint_world(width: float, height: float, floor_y: float, unit: float, t: float, danger: float, is_raid: bool = false) -> void:
	# Einmal pro Ansicht rastern. Bewegte Details bleiben unabhängig vom Bildspeicher.
	var px := maxf(1, maxf(roundf(unit / 14), ceilf(maxf(width, height) / 550)))
	world_night = danger >= 0.94
	var key := Vector4i(ceili(width / px), ceili(height / px) + 1, ceili(floor_y / px), int(is_raid) + 2 * int(world_night))
	if key != world_key:
		world_key = key
		world_art = ImageTexture.create_from_image(world_paint(key.x, key.y, key.z, is_raid))
		texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var w := key.x
	var sea := world_horizon
	var offset_y := floor_y - key.z * px
	draw_texture_rect(world_art, Rect2(0, offset_y, w * px, key.y * px), false)
	var heat := clampf(danger, 0, 1)
	if heat > 0.01 and not world_night:
		draw_rect(Rect2(0, 0, width, floor_y), Color(1, 0.28, 0.08, heat * 0.13))
	var wing := Color("222549") if world_night else Color("427491")
	for i in 3:
		var x := floorf(fposmod(t * 3.5 + w * 0.34 + i * 10, w + 12) - 6)
		var y := floorf(sea * 0.47 + sin(t + i) * 2 + i * (i - 2) * 6)
		var flap := roundf(sin(4 * t + i) * 1.3)
		for side in [-1, 1]:
			draw_rect(Rect2((x + side * 2 - 1) * px, (y + flap) * px, 2 * px, px), wing)
		draw_rect(Rect2((x - 1) * px, y * px, 2 * px, px), wing)
	for i in 24:
		var x := floorf(fposmod(i * 83.3 + sin(t + i) * 3, w))
		var y := sea + 3 + (i * 13) % maxi(key.z - sea - 7, 1)
		var sheen := sin(2 * t + i * 2.31)
		if sheen > 0:
			draw_rect(Rect2(x * px, y * px, ceilf(sheen * 6) * px, px), Color(1, 1, 0.88, 0.75 * sheen))
	for i in 5:
		var phase := int(t * 10 + i * 17) % world_lava.size()
		var pos := world_lava[-phase - 1] * px
		draw_rect(Rect2(pos.x, pos.y + offset_y, px * 2, px), Color("fff392"))
	for i in 6 + int(heat * 12):
		var life := fposmod(t * 0.48 + i * 0.16, 1)
		var ember := Vector2(world_rim) + Vector2(cos(i * 5 + life * 3) * 4 + life * 8, -life * (12 + heat * 18))
		draw_rect(Rect2(ember.floor() * px, Vector2.ONE * px), Color(1, 0.48, 0.08, 1 - life))

func world_dot(img: Image, x: int, y: int, w: int, h: int, ink: Color) -> void:
	if w > 0 and h > 0:
		img.fill_rect(Rect2i(x, y, w, h), ink)

func world_disc(img: Image, x: int, y: int, r: int, ink: Color) -> void:
	for dy in range(-r, r + 1):
		var reach := roundi(sqrt(r * r - dy * dy))
		world_dot(img, x - reach, y + dy, 2 * reach + 1, 1, ink)

func world_paint(w: int, h: int, ground: int, raid: bool) -> Image:
	var pic := Image.create_empty(w, h, false, Image.FORMAT_RGB8)
	var rng := RandomNumberGenerator.new()
	rng.seed = 8927
	world_lava.clear()
	var sea := roundi(ground * 0.8)
	world_horizon = sea
	var sun := Vector2i(roundi(w * 0.215), roundi(sea * 0.52))
	var radius := maxi(6, roundi(minf(sea, w) * 0.093))
	var zenith := Color("111c4d") if world_night else Color("2279b5")
	var dusk := Color("6952a6") if world_night else Color("71e4ef")
	var horizon := Color("fa8276") if world_night else Color("ffe9ab")
	var halo := Color("979cd8") if world_night else Color("ffefac")
	for y in sea:
		var blue := zenith.lerp(dusk, smoothstep(0, 0.59 * sea, y))
		var sky := blue.lerp(horizon, smoothstep(0.57 * sea, 0.98 * sea, y))
		world_dot(pic, 0, y, w, 1, sky)
		var band := radius * 3
		if absi(y - sun.y) < band:
			for x in range(maxi(0, sun.x - band), mini(w, sun.x + band)):
				var light := 1 - smoothstep(radius, band, Vector2(x, y).distance_to(sun))
				pic.set_pixel(x, y, sky.lerp(halo, light * 0.89))
	if world_night:
		for i in 48:
			var star_x := roundi(fposmod(119.4 * i, w))
			var star_y := roundi(fposmod(37.72 * i, sea * 0.7))
			var length := int(i % 7 == 0)
			world_dot(pic, star_x - length, star_y, 2 * length + 1, 1, Color("b0b4ec"))
			world_dot(pic, star_x, star_y - length, 1, 2 * length + 1, Color("fffada"))
	if world_night:
		var crescent := Vector2(radius * 0.41, -radius * 0.21)
		for dy in range(-radius, radius + 1):
			var reach := roundi(sqrt(radius * radius - dy * dy))
			for dx in range(-reach, reach + 1):
				if Vector2(dx, dy).distance_to(crescent) >= radius - 1:
					world_dot(pic, sun.x + dx, sun.y + dy, 1, 1, Color("fffbd3"))
	else:
		world_disc(pic, sun.x, sun.y, radius + 1, Color("fff3a7"))
		world_disc(pic, sun.x, sun.y, radius, Color("fffbd3"))
	var rim := Color("c488b2") if world_night else Color("fff7d6")
	var puff := Color("755caa") if world_night else Color("ffe4b8")
	var shade := Color("543f8d") if world_night else Color("ffceac")
	for anchor: Vector2 in [Vector2(0.054, 0.614), Vector2(0.49, 0.35), Vector2(0.98, 0.425), Vector2(0.38, 0.732), Vector2(0.92, 0.68)]:
		var a := roundi(w * anchor.x)
		var b := roundi(sea * anchor.y)
		var cloud := roundi(radius * rng.randf_range(0.62, 1.0))
		for i in range(-4, 5):
			var r := maxi(2, roundi(cloud * rng.randf_range(0.46, 1.0) * (1 - 0.21 * absf(i))))
			var x := a + roundi(cloud * i * 0.52)
			for j in r:
				var half := roundi(sqrt(r * r - j * j))
				world_dot(pic, x - half, b - j, 2 * half + 1, 1, rim)
				if j < r - 1:
					world_dot(pic, x - half + 2, b - j, 2 * half - 1, 1, puff)
		world_dot(pic, a - 3 * cloud, b - 1, 5 * cloud, 1, puff)
		world_dot(pic, a - 2 * cloud, b + 1, 4 * cloud, 2, shade)
		world_dot(pic, a - cloud, b + 3, 2 * cloud, 1, shade)
		world_dot(pic, a + cloud + 2, b + 5, cloud, 1, rim)
	var sy := minf(w / 64.0, sea / 47.0)
	var sx := minf(w / 74.0, sy * 1.8)
	world_rim = Vector2i(roundi(w * 0.756), sea - roundi(21.1 * sy))
	world_peak(pic, world_rim.x - roundi(34 * sx), sx, sy, false)
	world_peak(pic, world_rim.x, sx, sy, true)
	var ridge_color := Color("443e75") if world_night else Color("5e9d96")
	var canopy := Color("523e71") if world_night else Color("78b56d")
	var grove := Color("26284a") if world_night else Color("247576")
	for x in w:
		var ridge := roundi(2 + 0.097 * sea * (0.50 + 0.27 * cos(0.064 * x) + 0.23 * sin(0.23 * x)))
		world_dot(pic, x, sea - ridge, 1, ridge, ridge_color)
		var trees := roundi(ridge * 0.52 + 1.5 * sin(x * 0.49)) + rng.randi_range(0, 2)
		world_dot(pic, x, sea - trees - 1, 1, 2, canopy)
		world_dot(pic, x, sea - trees, 1, trees, grove)
		world_dot(pic, x, sea - 1, 1, 1, Color("dbbb82"))
	for slot in range(5, w, 37):
		var i := slot + rng.randi_range(-12, 12)
		var trunk := rng.randi_range(6, 14)
		for j in trunk:
			world_dot(pic, i + roundi(j * 0.2), sea - 2 - j, 1, 1, grove)
		var tip := i + roundi(trunk * 0.2)
		for side in [-1, 1]:
			for j in 6:
				world_dot(pic, tip + j * side, sea - trunk - 2 - roundi(1.7 * sin(j * 0.74)), 1, 2, grove)
				world_dot(pic, tip + j * side, sea - trunk - 1 + roundi(0.17 * j * j), 1, 2, grove)
	var water_end := ground + 18 if raid else ground
	var deep := Color("3c4389") if world_night else Color("297fa5")
	var shallow := Color("3361a4") if world_night else Color("5ce2d2")
	var shore := Color("222e61") if world_night else Color("258ba8")
	for y in range(sea, water_end):
		var depth := float(y - sea) / (ground - sea)
		var tide := deep.lerp(shallow, smoothstep(0, 0.68, depth))
		tide = tide.lerp(shore, smoothstep(0.69, 1.2, depth))
		world_dot(pic, 0, y, w, 1, tide)
		for i in 5:
			var start := rng.randi_range(0, w)
			world_dot(pic, start, y, rng.randi_range(3, 20), 1, tide.lightened(0.12) if i % 2 else tide.darkened(0.05))
		var reach := rng.randi_range(2, radius + 3)
		world_dot(pic, sun.x - reach, y, reach + rng.randi_range(1, radius), 1, tide.lerp(Color("fff4b3"), rng.randf_range(0.25, 0.8)))
		if world_night:
			var glow := roundi((1.3 + sin(y * 4.12)) * sx * 2.7)
			world_dot(pic, world_rim.x + roundi(sx * 8) - glow, y, glow * 2, 1, tide.lerp(Color("ff6d48"), 0.7 - 0.5 * depth))
	world_dot(pic, 0, sea + 1, w, 1, Color("98ebda"))
	world_ground(pic, ground, water_end, raid, rng)
	var palm := roundi(minf(w * 0.20, ground * 0.42))
	if not raid:
		world_palm(pic, 0, ground, palm, 1)
	world_palm(pic, w, ground, roundi(palm * 0.82), -1)
	return pic

func world_peak(img: Image, cx: int, sx: float, sy: float, east: bool) -> void:
	var profile := WORLD_EAST if east else WORLD_WEST
	var last: Vector3 = profile.back()
	var rise := maxi(1, roundi(last.y * sy))
	var top := world_horizon - rise
	var edge := roundi(last.x * sx)
	var ring := 0
	if east:
		for i in range(8, -1, -1):
			var k := (i * 0.1 + 0.36) * edge
			var plume := Color("e99270").lerp(Color("98bed0"), i / 8.0)
			if world_night:
				plume = Color("e06352").lerp(Color("34365d"), i / 8.0)
			var x := cx + roundi(k * 0.42 * i + k * 0.44 * sin(i * 2.45))
			var y := top - roundi(i * 0.47 * edge)
			world_disc(img, x - 1, y - 1, roundi(k), plume.lightened(0.28))
			world_disc(img, x + 1, y, roundi(k), plume)
			world_disc(img, x - roundi(k * 0.72), y + 1, roundi(k * 0.59), plume.lightened(0.18))
		world_dot(img, cx - edge, top - 1, edge * 2 + 1, 2, Color("ffdc73"))
	for i in rise + 1:
		var y := world_horizon - i
		var elev := last.y * i / rise
		while ring < profile.size() - 2 and profile[ring + 1].y < elev:
			ring += 1
		var a: Vector3 = profile[ring]
		var b: Vector3 = profile[ring + 1]
		var sample := a.lerp(b, inverse_lerp(a.y, b.y, elev))
		var rad := maxi(1, roundi(sample.x * sx))
		var fog := (0.0 if east else 0.13) + 0.35 * (1 - float(i) / rise)
		var shade := Color("564262").lerp(Color("60bac2"), fog)
		var light := Color("b76e7a").lerp(Color("8ebbb2"), fog)
		if world_night:
			shade = Color("2d1f45").lerp(Color("472a60"), fog)
			light = Color("81466b").lerp(Color("713566"), fog)
		var lip := cx - rad + roundi(0.8 * cos(i * 0.63))
		world_dot(img, lip, y, cx + rad - lip + 1, 1, shade)
		world_dot(img, lip, y, roundi(rad * 0.79 + 1.3 * sin(i * 0.38)), 1, light)
		world_dot(img, lip, y, 1 + int(i % 5 == 0), 1, light.lightened(0.24))
		for rib in range(-2, 3):
			var seam := cx + roundi((rib + 0.27 * cos(rib + i * 0.38)) * rad * 0.33)
			world_dot(img, seam, y, 1 + roundi(rad * 0.11), 1, shade.lightened(0.12) if rib >= 0 else shade)
		if east:
			var lava_x := cx - roundi(cos(sample.z) * rad)
			var spread := maxi(1, roundi(sx * 0.7))
			world_dot(img, lava_x - spread - 1, y, 2 * spread + 3, 1, Color("e05354"))
			world_dot(img, lava_x - spread, y, spread * 2 + 1, 1, Color("ff8e47"))
			world_dot(img, lava_x, y, spread, 1, Color("ffdc64"))
			if i > rise * 0.3:
				world_lava.append(Vector2(lava_x, y))
	world_dot(img, cx - edge, top, 2 * edge, 2, Color("ff8140") if east else Color("865b73"))

func world_ground(img: Image, y: int, water_end: int, raid: bool, rng: RandomNumberGenerator) -> void:
	var w := img.get_width()
	var bank := roundi(w * 0.19) if raid else 0
	world_dot(img, 0, water_end, w, img.get_height(), Color("34273f"))
	world_dot(img, bank, y, w, 22, Color("85444b"))
	world_dot(img, bank, y, w, 12, Color("ba6848"))
	for j in 4:
		for x in range(bank, w, 9):
			var top := y + 6 + j * 7 + rng.randi_range(0, 3)
			var rock := Color("d08754").lerp(Color("50334a"), j / 3.0)
			world_dot(img, x + 1, top, rng.randi_range(3, 8), 3, rock)
			world_dot(img, x + 4, top + 3, 3, 1, rock.darkened(0.19))
	world_dot(img, bank, y, w, 5, Color("26494c"))
	world_dot(img, bank, y, w, 4, Color("458b49"))
	for x in range(bank, w, 3):
		world_dot(img, x, y, 3, rng.randi_range(2, 5), Color("84c64d"))
		world_dot(img, x, y, 3, rng.randi_range(1, 2), Color("daeb70"))
	if raid:
		world_dot(img, 0, water_end, bank, 2, Color("cbf4db"))
		world_dot(img, bank - 3, y + 3, 4, 10, Color("ce7951"))
		world_dot(img, bank - 6, y + 10, 6, 8, Color("954f4e"))

func world_palm(img: Image, x: int, ground: int, size_px: int, side: int) -> void:
	var base := x + side * 2
	var crown := base + side * roundi(size_px * 0.28)
	var y := ground - size_px
	for j in size_px:
		var stem := base + roundi((crown - base) * pow(1 - float(j) / size_px, 1.7))
		world_dot(img, stem - 2, y + j, 4, 1, Color("53364a"))
		world_dot(img, stem - 1, y + j, 2, 1, Color("a65940") if j % 4 else Color("d48c4e"))
	for k in 6:
		var dir := side if k % 2 else -side
		var length := roundi(size_px * (0.59 - k * 0.034))
		for i in length:
			var r := float(i) / length
			var leaf := crown + dir * i
			var arc := y + roundi((r * r * 0.94 - r * (0.58 + 0.19 * k)) * length)
			var depth := 1 + roundi(sin(PI * r) * (4 if i % 4 else 2))
			world_dot(img, leaf, arc, 1, depth + 1, Color("15625e") if k < 2 else Color("25865d"))
			world_dot(img, leaf, arc, 1, roundi(depth * 0.48), Color("4fa84d") if k < 4 else Color("9bd751"))
	world_disc(img, crown + side, y + 2, 2, Color("794447"))
	world_disc(img, crown - 2 * side, y + 1, 1, Color("cf7543"))
	for k in 12:
		var leaf_x := base + k * side
		var tip := ground - roundi(9 - k * 0.55 + 2 * sin(k * 2))
		world_dot(img, leaf_x, tip, 1, ground - tip, Color("226754"))
		world_dot(img, leaf_x, tip, 1, 2, Color("74c340"))
	world_disc(img, base + 6 * side, ground - 5, 2, Color("f0743d"))
	world_disc(img, base + 6 * side, ground - 5, 1, Color("ffdf58"))
