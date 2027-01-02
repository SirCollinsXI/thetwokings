extends SceneTree
# Also runnable alone using godot --headless --path . --script ride_test.gd
const Ride = preload("res://ride.gd")
const STEP := 1.0 / 60.0
var trace: FileAccess
var errors := 0

func check(passed: bool, label: String) -> void:
	if not passed:
		printerr("FAIL ", label)
		errors += 1

func tick(m: Ride, drive := 0.0, turn := 0.0, weight := 0.0, rise := false, sprint := false) -> void:
	if trace and m.elapsed == 0.0:
		trace.store_line("reset")
	m.advance(STEP, drive, turn, weight, rise, sprint)
	if trace:
		# Inputs are restricted to constant decimals in these scenarios.
		var values := PackedStringArray([str(drive), str(turn), str(weight), str(int(rise)), str(int(sprint))])
		for v in [m.travel, m.offset, m.speed, m.balance, m.roll, m.stand, m.compression, m.elapsed,
				m.saves, int(m.done), m.steer, m.warning, m.landing, m.saved, m.mud, m.gait]:
			values.append(String.num(v, 12))
		trace.store_line(" ".join(values))

func route(mode: String) -> Ride:
	var m := Ride.new()
	var depth := 0.0
	var impact := 0.0
	for i in 3700:
		var hold := false
		match mode:
			"early": hold = m.warning < 6.0 and m.warning > 0.9
			"late": hold = m.warning < 6.0 or m.landing > 0.25
			"stuck": hold = true
		var fast := mode == "fast"
		tick(m, 1.0 if fast else 0.0, 1.0 if fast and i < 68 else 0.0, 0.0, hold, fast)
		depth = maxf(depth, m.mud)
		impact = maxf(impact, m.compression)
		if m.done:
			break
	check(m.done and m.travel == 200.0, mode + " finish")
	check(m.saves == (5 if mode in ["early", "late"] else 0), mode + " releases")
	check(depth == (0.0 if mode == "fast" else 1.0), mode + " puddle")
	check(impact > 0.1 and impact < 1.0, mode + " suspension range")
	var t := m.elapsed
	tick(m)
	check(t == m.elapsed, mode + " finish stable")
	print(mode, " ", snappedf(t, 0.01), " s, ", m.saves, " saves")
	return m

func _init() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() == 2 and args[0] == "--trace":
		trace = FileAccess.open(args[1], FileAccess.WRITE)
		check(trace != null, "trace output")
	var easy := route("idle")
	check(easy.elapsed > 40.0 and easy.elapsed < 50.0, "relaxed pace")
	check(route("early").elapsed < easy.elapsed, "early release reward")
	check(route("late").elapsed < easy.elapsed, "late release reward")
	check(route("fast").elapsed < 30.0, "sprint on dry line")
	route("stuck")
	var m := Ride.new()
	for i in 90:
		tick(m, 1.0, 0.0, -0.75)
	check(m.balance < -0.4 and m.offset == 0.0, "weight independent of steering")
	for i in 100:
		tick(m, 1.0, 1.0)
	check(m.offset == 3.25 and m.steer > 0.9, "right edge")
	for i in 250:
		tick(m, 0.5, -1.0, 0.75)
	check(m.offset == -3.25 and m.steer < -0.9, "left edge")
	for i in 120:
		tick(m, -1.0, 0.0, 0.0, false, true)
	check(m.speed == 0.0, "brake overrides sprint")
	check(absf(m.balance) < 0.02 and absf(m.roll) < 0.02, "return to centre")
	if trace:
		trace.close()
	print("RIDE TEST ", "PASS" if errors == 0 else "FAIL")
	quit(0 if errors == 0 else 1)
