extends "res://welt.gd"

# Inselbewohner aus einzelnen beweglichen Pixelmotiven. Eine Kachel entspricht
# 16 Bildpunkten. Die Außenkante der Figur ist der Kontaktpunkt der Simulation.
# Formen und Farben greifen die Inseltiere, die Messingringe und das Floß auf.
const ACTOR_PALETTE := {
	"#": "17273b", "n": "274164", "N": "44628a", "m": "869eb3",
	"W": "fffbe6", "w": "f1dcae", "b": "c79c71", "B": "774346",
	"R": "ae394a", "r": "ed5240", "o": "ff8a40", "y": "ffc348",
	"Y": "ffeb88", "p": "f9af76", "P": "ffda9d", "h": "4e2f37",
	"A": "216277", "a": "2e9c9b", "t": "59d9c3", "T": "aff9dc",
	"D": "254654", "S": "38686a", "s": "5e8b75", "u": "84bb80",
	"U": "bfdd83", "c": "883f3d", "k": "a7674e", "K": "c4855f",
	"f": "edab6c", "g": "35463e", "G": "486043", "l": "687b49",
	"L": "9bb356", "V": "cedd78", "v": "baaa74", "i": "3f9d8c",
}
const ACTOR_TILES := {
	"hut": [
		"....##",
		"...#tt#..#######",
		"...#at###YYYYYYy#",
		"....#a#YYyyyyyyo#",
		".....##yyooyyyyo#",
		".....#BBhBBBhBhB##",
		"..####yyyyyyYYYYYY##",
		".#oyyyYYYYYYYYyyyyyo#",
		"..###ohhhhhhhhBB####",
		"....#hhBhPPPPPPP#",
		"....#hhhPPPP#wPP#",
		"....#hPPhPPP##PPp#",
		"....#hphppPPrpPPP#",
		".....##BppPPPPPp#",
		".......#RRrroo##",
		"......#orrrrRy#",
		"......#ryyyoyo#",
		"......#oyyoyyy#",
		"......#oyyyyyy#",
		"......#BhhBByB#",
		"......#nnNNNnn#",
		".......#######",
	],
	"halstuch": [
		"##",
		"#rooo####",
		".#rrrrrrr#",
		"#rrRR####",
		"###",
	],
	"rucksack": [
		".#######",
		"#tTTTTtt#",
		"#Attttat#",
		"#AAAAAAA#",
		"#att####",
		"#Atyoa#",
		"#aaaaA#",
		"#AAaAA#",
		".#####",
	],
	"bein": [
		"#nNN#",
		"#nNN#",
		"#nnn#",
		"#nnA#",
		"#BBBh#",
		"#hBBoo#",
		"#######",
	],
	"arm": [
		".####",
		"#yyyyo#",
		"#oyyyo#",
		".#ooo#",
		".#Ppp#",
		".#PPp#",
		"..###",
	],
	"fuss": [
		".#######",
		"#sssssu#",
		"#Ssssu#",
		"##Ssss#",
		".#Ssss#",
		".#Ssss#",
		".#Ssssu#",
		".#SSwbwb#",
		".########",
	],
	"stampf": [
		".#######",
		"#DDDDDS#",
		"#DDDSD#",
		".#DDDS#",
		".#DDDS#",
		".#DDDS#",
		".#DDDD#",
		".#DDmbmb#",
		".########",
	],
	"stegoschwanz": [
		"....#",
		"....#W#",
		"##..#ww#",
		"#W#.#wb#..###",
		"#ww##bb###usu#",
		".#wb#susuusss#",
		"..##uussssssS#",
		"...##SSSSssss#",
		"....##wbbSSS#",
		"....#w#####S#",
		"...#w#",
		"...##",
	],
	"stego": [
		"................##",
		"...............#yo#",
		"..........##..#yoor#",
		".........#oy##yoorr#..##",
		"........#oor#yoorrRc##yo#",
		"........#orr#oorrRcc#yoor#",
		"...##...#orR#orrRccc#oorR#",
		"..#yo#.#orrR#rrRccc#orrR#..##",
		"..#oor##orRc#rRcc##orrRc#.#yo#",
		"..#orr#rrR#######u#rrRc###yor#",
		"..#rrR####UUUUuuuUu###cc#oorR#",
		".#rR##UUUusuuuusuusuuu#c#orR#",
		".###UuussSSussSSusSsuuu##rR##",
		".#uuussssSSssSSSssSssuuu###",
		"#uusssssSsSssSSssSsssssuuu#",
		"#ssssuusssSssSsssSssssssuuu#",
		"#sssssssssssssuusssssssssuu#",
		"#SsssSSsssssssssssssssssssS#",
		"#SSSSSSSSSSssSSssSSsssssSS#",
		"##SSSSSSSSSSSSSSSSSSSSSSS#",
		"..##SSSwwwwwwwbbbbbSSSSS#",
		"....####bbbbbbbbbbbb####",
		"........############",
	],
	"stegokopf": [
		"...#######",
		"..#UUUUuuu#",
		".#uuuuuusu#",
		"#usswwwwsuu#",
		"#sswW##Wssu###",
		"#ssw###Wssuuu#",
		"#ssswwwsssss#u#",
		"#SsssssSSssssS#",
		".#Ssssss#####b#",
		"..#Swwwwwbbwb#",
		"...##########",
	],
	"trikeschwanz": [
		"...........####",
		"........###fKk#",
		"##...###KfKKkk#",
		"#f###fKKKKkkck#",
		".#fKKKKkkkkcck#",
		"..##kkkcccccck#",
		"....###bbbbbc#",
		".......######",
	],
	"trike": [
		".......############",
		".....##fffffffKKKKK##",
		"...##ffKckKKKckKKKKKK#",
		"..#ffKKKckKKccKKKcKKKK#",
		".#fKKkkkckkkckkkckkkkK#",
		".#KKkkkkckkkckkcckkkkk#",
		"#fKkkkkckkkckkkckkkkkk#",
		"#KKkKkkkkkckkkkkkkkkkc#",
		"#KkkkkkkkkkKkkkkkkkkkc#",
		"#kkkkkckkkkkkkkkkkkkcc#",
		"#ckkkkkcckkkkkkkkkcccc#",
		".#ccckkkcccccccccccccc#",
		".#cccccbbbbbccccccccc#",
		"..##ccbwwwwwwbbbccc##",
		"....##bbbbbbbbbb###",
		"......##########",
	],
	"kragen": [
		".....#####",
		"....#ffKKk#..###",
		"...#fyooKkk##ffk#",
		"...#yoKcccccfyok#",
		"..##oKccRrRcKock#",
		".#fKKcRryyrcKcc#",
		"#fyKccRoyrRcKcc#",
		"#ffKkcRrrRccKc#",
		"#fKKkccRRcccKc#",
		".#KKkcccccKkkc#",
		".#fKkcccKkkcc#",
		"#fyKkccKkccc#",
		"#ffkkcKkccccc#",
		".#KKkkkcccccc#",
		".#KKkkccccccc#",
		"..#Kkccccccc#",
		"..#kkcccccc#",
		"...##ccccc#",
		".....#####",
	],
	"trikekopf": [
		"..........##",
		".........#W#",
		"........#Ww#.....##",
		".......#Www#...##W#",
		"......#Wwwb#.##WWw#",
		".....#Wwwb###WWww#",
		"....#wwwb#WWWwww#",
		"...#bww##WWwwwb#",
		"..#bb##WWwwwbb#",
		".#kk#bwwwbbb##",
		".#Kk#bbbb###f#....#",
		"#fKkk####kkKKk#..#W#",
		"#KKkkk#WWwkkKKk##Ww#",
		"#KkckWw##WkkkKk#Wwb#",
		"#kkkkW###Wkkkkkwbb#",
		"#ckkkkwwwwkkKkKkk##",
		"#ccckkkkkkkkkkk#kkk#",
		".#ccckkkkkckkkkkkhh#",
		"..#ccccccckk#####hh#",
		"...#ccbbbbbwwwwb#h#",
		"....####bbbbbbb###",
		"........#######",
	],
	"rexschwanz": [
		"##",
		"#L#...........####",
		".#Ll#.....####LLll#",
		"..#LL#####LLLLllGl#",
		"...#LLLLLllGlllGGl#",
		"....##llGlGGllGGGl#",
		"......##GlllGgGGGl#",
		"........##vGGGgggg#",
		"..........##vvvvv#",
		"............#####",
	],
	"rex": [
		".................#####",
		"................#VLLll#",
		"...............#VLllGl##",
		"..............#VLllGgglG#",
		".............#VLlGgglllG#",
		".........####VLlGglllGvv#",
		".....####VLLlllGllllGvw#",
		"...##VLLLlGlllGlllGGvw#",
		"..#LLlGllGlllGlllGGvww#",
		".#LLGlGllGlllGllGGvvw#",
		".#LGlGGlGlllGlllGGvwv#",
		"#LLGGGllllllLLllGGvv#",
		"#LllGlllllLlllllGvvv#",
		"#LlllllGlllllllGGvv#",
		"#lllllGlllllllGGvv#",
		".#GlllGGllllGGGvv#",
		"..#GGlllGGGGGvvv#",
		"...##GGGvvvvvv##",
		".....#########",
	],
	"rexbein": [
		"...#######",
		"..#LLLllll#",
		".#LLllGllGl#",
		".#LllGllGlll#",
		".#lllGlGllGl#",
		".#lllllGllGl#",
		".#Gllllllll#",
		".#GGlGlllll#",
		".#llllllGlll#",
		"..#lllGGlll#",
		"...#GlllGG#",
		"..#GGllGG#",
		".#GGllGG#",
		"#GllGGG#",
		"#GlllG#",
		".#GGll#",
		".#GGllG##",
		".#Gllllll##",
		".#GllllGllw##",
		".#GllGvwGwwwW#",
		".#############",
	],
	"rexarm": [
		".####",
		"#LLll#",
		"#lllG#..##",
		".#lll###w#",
		"..#GGllGw#",
		"...####.#",
	],
	"rexkopf": [
		"....#########",
		"...#VVVLLLlll##",
		"..#VVLLllGGllLL#######",
		".#VLLLlGlllllllLLLLLLL#",
		"#VLllGGllllllLLllllllLl#",
		"#LllGll##lllllLlGll##lLl#",
		"#Llllllyy##llllllGGlllll#",
		"#lllllYyW##yllLlLlGllllG#",
		"#llGllYy###yllllGllllGGG#",
		"#llGlllyyYYlllGGGGGGGGGg#",
		".#llllllGGlllGggggggggg#",
		".#GlllGGGlllGG#########",
		".#GGllllllGG#WW#WW#WW#",
		"..#GlllllGG##W##w##w#",
		"...#GlllGG#.#w#.#..#",
		"....#GGGG#...#",
		".....####",
	],
	"rexkiefer": [
		"....####...#..#..#",
		"...#RhR####w##w##w#",
		"..#RRrrRRh#ww#ww#ww#",
		".#vrrrrrrRhhhhhRRRh#",
		"#vvvv##########GGGg#",
		".#vvvwwwwwwwwwwvvv#",
		"..##vvvvvvvvvvvvv#",
		"....#############",
	],
	"floss": [
		"..##################################",
		".#fffffKfffffKfffffKfffffKfffffKffKk#",
		"#kkKkkKkkKkkKkkKkkKkkKkkKkkKkkKkkKkk#",
		"#kccccckbbkcccccccccccccckbbkcccccck#",
		".#hhhhhhbbhhhhhhhhhhhhhhhhbbhhhhhhh#",
		".#KKKKKKwwfKKKKKKKKKKKKKKfwwKKKKKKk#",
		"..#kkkkkbbkkkkkkkkkkkkkkkkbbkkkkkc#",
		"...################################",
	],
	"fahne": [
		"...........##",
		"####......#Yy#",
		"#ror#######oo#",
		".#rrWrrrrr#bk#",
		"..#WWWrrRr#bk#",
		".#rrWrRRRR#bk#",
		"#rRR#######bk#",
		"####......#bk#",
	],
	"rad": [
		"..#####",
		".#KfffK#",
		"#KBBBBBK#",
		"#fByyyBf#",
		"#fBy#oBf#",
		"#fBoooBf#",
		"#KBBBBBK#",
		".#KfffK#",
		"..#####",
	],
	"rohr": [
		"....................####",
		"............#######yYYYy#",
		".......#####yooytt#yyyo##",
		"....###YYytt#yo#ti#yyo#n#",
		"..##tt#yy#TT#yo#ii#yyo#n#",
		".#ttii#yy#ti#yo#AA#yyo#n#",
		"#yiiiA#yo#ii#yo#AA#yoo#n#",
		"#oAAAa#yo#AA#oo####ooo###",
		".#AAAA#oo#AA###....####",
		"..#####oo###",
		"......###",
	],
	"blitz": [
		".....o",
		"....oy..o",
		".o.oyYoy",
		"..oyWWYYyoo.",
		"yYWWWWWWWYYyo",
		"yYWWWWYYyyo",
		"..oyWYy",
		"..o.yoyo",
		"....o..o",
	],
}

var actor_textures := {}


func actor_tile(id: String, x: float, y: float, tint: Color = Color.WHITE) -> void:
	if not actor_textures.has(id):
		var rows: Array = ACTOR_TILES[id]
		var width := 0
		for row: String in rows:
			width = maxi(width, row.length())
		var tile := Image.create_empty(width, rows.size(), false, Image.FORMAT_RGBA8)
		for j in rows.size():
			var row: String = rows[j]
			for i in row.length():
				if row[i] != ".":
					tile.set_pixel(i, j, Color(ACTOR_PALETTE[row[i]]))
		actor_textures[id] = ImageTexture.create_from_image(tile)
	draw_texture(actor_textures[id], Vector2(x, y), tint)


func actor_hiker(t: float, stride: float, lift: float, hit: float) -> void:
	var bob := roundf(-absf(stride) + sin(t * 3.2) * 0.6 + hit)
	actor_tile("bein", -11 - stride * 4, -7 - maxf(-lift, 0), Color("9bb2cc"))
	actor_tile("arm", -10 + stride * 3, -12 + bob, Color("b76f58"))
	actor_tile("bein", -16 + stride * 4, -7 - maxf(lift, 0))
	actor_tile("rucksack", -21, -16 + bob)
	actor_tile("halstuch", -23, -15 + bob + roundf(sin(t * 8)))
	actor_tile("hut", -21 - hit * 2, -27 + bob)
	if fmod(t, 3.07) < 0.1:
		draw_rect(Rect2(-9 - hit * 2, -17 + bob, 2, 1), Color("ffda9d"))
	actor_tile("arm", -14 - stride * 3, -12 + bob)


func actor_herbivore(trike: bool, t: float, stride: float, lift: float, hit: float) -> void:
	var bob := roundf(-absf(stride) + sin(t * 3.9) * 0.65 + hit)
	var tail := bob + roundf(sin(t * 3.7))
	var skin := Color("a7674e") if trike else Color("5e8b75")
	var ochre := Color(1.65, 0.78, 0.73) if trike else Color.WHITE
	var rear := -35 if trike else -34
	var fore := -21 if trike else -19
	# Die Hüfte bleibt auch beim Abheben der Füße geschlossen.
	for hip in [rear, fore]:
		draw_rect(Rect2(hip + 1, -14 + bob, 10, 8), Color("17273b"))
		draw_rect(Rect2(hip + 2, -13 + bob, 8, 6), skin.darkened(0.35))
	actor_tile("stampf", rear + 4 - 3 * stride, -9 - maxf(-lift, 0))
	actor_tile("stampf", fore + 4 + 3 * stride, -9 - maxf(lift, 0))
	if trike:
		actor_tile("trikeschwanz", -48, -18 + tail)
		actor_tile("trike", -39, -23 + bob)
	else:
		actor_tile("stegoschwanz", -48, -21 + tail)
		actor_tile("stego", -38, -30 + bob)
	actor_tile("fuss", rear + 3 * stride, -9 - maxf(lift, 0), ochre)
	actor_tile("fuss", fore - 3 * stride, -9 - maxf(-lift, 0), ochre)
	var nod := bob + roundf(2 * hit + sin(t * 4.1) * 0.55)
	if trike:
		actor_tile("kragen", -28 - hit, -34 + nod)
		actor_tile("trikekopf", -20, -29 + nod)
	else:
		actor_tile("stegokopf", -15, -16 + nod)
	if fmod(t, 2.64) < 0.11 or hit > 0.68:
		var eye := Vector2(-14, -17) if trike else Vector2(-12, -13)
		eye.y += nod
		draw_rect(Rect2(eye, Vector2(5, 4)), skin)
		draw_rect(Rect2(eye + Vector2(0, 2), Vector2(5, 1)), Color("17273b"))


func actor_rex(t: float, stride: float, lift: float, hit: float) -> void:
	var bob := roundf(-absf(stride) * 2 + sin(t * 3.4) * 0.65 + hit)
	draw_rect(Rect2(-32, -25 + bob, 14, 9), Color("17273b"))
	draw_rect(Rect2(-31, -24 + bob, 12, 7), Color("486043"))
	actor_tile("rexbein", -26 - 3.5 * stride, -21 - maxf(-lift, 0), Color("9199a4"))
	actor_tile("rexschwanz", -49, -29 + bob + roundf(sin(t * 2.8)))
	actor_tile("rexarm", -16 + stride, -23 + bob, Color("9199a4"))
	actor_tile("rex", -34, -35 + bob)
	actor_tile("rexbein", -34 + 3.5 * stride, -21 - maxf(lift, 0))
	actor_tile("rexarm", -21 - stride, -22 + bob)
	var roar := roundf(3.0 * maxf(hit, pow(maxf(0, sin(t * 2.7)), 4.0)))
	var neck := -45 + bob - roundf(roar * 0.5)
	draw_rect(Rect2(-19, neck + 11, 17, 5), Color("4e2f37"))
	actor_tile("rexkiefer", -22, neck + 10 + roar)
	actor_tile("rexkopf", -25, neck)
	if fmod(t, 3.72) < 0.11:
		draw_rect(Rect2(-19, neck + 6, 6, 4), Color("687b49"))
		draw_rect(Rect2(-18, neck + 8, 5, 1), Color("17273b"))


func actor_raft(t: float, hit: float) -> void:
	# Die Wasserlinie bewegt sich, die Mündung bleibt auf der Flugbahn.
	var bob := roundf(sin(t * 1.8) * 0.75)
	draw_rect(Rect2(-29, -30 + bob, 4, 25), Color("17273b"))
	draw_rect(Rect2(-28, -29 + bob, 2, 24), Color("c79c71"))
	actor_tile("fahne", -39, -35 + bob + roundf(sin(t * 6)))
	actor_tile("floss", -37, -8 + bob)
	draw_rect(Rect2(-26, -21, 13, 7), Color("17273b"))
	draw_rect(Rect2(-25, -20, 11, 5), Color("774346"))
	draw_rect(Rect2(-28, -17 + bob, 21, 7), Color("17273b"))
	draw_rect(Rect2(-27, -16 + bob, 19, 5), Color("a7674e"))
	actor_tile("rohr", -25 - 3 * hit, -1.45 * 16 - 4)
	actor_tile("rad", -27, -17 + bob)
	actor_tile("rad", -15, -17 + bob)
	if hit > 1.0 - 0.095 / 0.23:
		actor_tile("blitz", -3 * hit, -1.45 * 16 - 4)
	elif hit > 0:
		for i in 3:
			draw_rect(Rect2((1 - hit) * (i + 1) * 3, -24 - i * 4, 3, 3), Color(1, 0.96, 0.83, hit))


func paint_actor(kind: String, foot: Vector2, unit: float, t: float, running: bool, facing: int, impact: float) -> void:
	draw_set_transform(foot, 0.0, Vector2(facing, 1) * (unit / 16.0))
	var phase := t * (13.0 if kind == "Mensch" else 8.3)
	var stride := sin(phase) if running else 0.0
	var lift := cos(phase) * 3 if running else 0.0
	var hit := clampf(impact, 0, 1)
	match kind:
		"Mensch":
			actor_hiker(t, stride, lift, hit)
		"Stego", "Trike":
			actor_herbivore(kind == "Trike", t, stride, lift, hit)
		"Rex":
			actor_rex(t, stride, lift, hit)
		"Floß":
			actor_raft(t, hit)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
