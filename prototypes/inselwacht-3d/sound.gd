extends Node

# Original mono effects. Each cue owns one voice, so a collapsing wall
# won't produce a new player (or a full-scale hit) for every single block.
const RATE := 16000
const RAD := TAU / RATE
var _players: Dictionary = {}
var _rng := RandomNumberGenerator.new()

func _ready() -> void:
	_rng.seed = 486909
	_hit("place", 0.145, 276.0, 0.24, 0.43)
	_hit("undo", 0.119, 420.0, 0.08, 0.31)
	_hit("step", 0.315, 86.0, 0.24, 0.39)
	_hit("crack", 0.251, 231.0, 0.80, 0.56)
	_hit("crash", 0.82, 98.0, 0.77, 0.77)
	_notes("start", [293.66, 440.0], 0.108, 0.23, 0.36)
	_notes("win", [440.0, 587.33, 739.99, 880.0], 0.114, 0.51, 0.36)
	_notes("loss", [349.23, 293.66, 220.0], 0.17, 0.48, 0.30)
	_roar()

func play(cue: String) -> void:
	var p: AudioStreamPlayer = _players.get(cue)
	if not p: return
	if cue in ["step", "place", "crash", "crack"]:
		if p.playing and p.get_playback_position() < 0.045: return
		p.pitch_scale = _rng.randf_range(0.94, 1.055)
	p.play()

func _voice(cue: String, data: PackedByteArray) -> void:
	var sample := AudioStreamWAV.new()
	sample.format = AudioStreamWAV.FORMAT_16_BITS
	sample.mix_rate = RATE
	sample.data = data
	var p := AudioStreamPlayer.new()
	p.stream = sample
	add_child(p)
	_players[cue] = p

func _hit(cue: String, duration: float, fundamental: float, grit: float, level: float) -> void:
	var data := PackedByteArray()
	var n := int(RATE * duration)
	data.resize(n * 2)
	var phase := 0.0
	var bass := 0.0
	var mid := 0.0
	var fragment := 0.0
	var next_fragment := 0
	var collapse := cue == "crash"
	var splinter := collapse or cue == "crack"
	for i in n:
		var t := float(i) / RATE
		var decay := exp(-5.4 * t / duration)
		# A short pitch drop and a pair of resonant overtones retain the
		# impact even if the speaker rolls off the entire bass register.
		phase += fundamental * RAD * (0.72 + 1.53 * exp(-105.0 * t) + 0.26 * decay)
		var body := sin(phase) + 0.54 * sin(phase * 2.09) + 0.32 * sin(phase * 3.14)
		var noise := _rng.randf_range(-1.0, 1.0)
		bass += (noise - bass) * 0.085
		mid += (noise - mid) * 0.53
		if i >= next_fragment:
			fragment = 1.0 if i == 0 else _rng.randf_range(0.4, 0.95)
			next_fragment = i + (_rng.randi_range(190, 1300) if splinter else n)
		fragment *= 0.995
		var chips := (mid - bass) * (fragment * 1.65 + 0.12)
		var rumble := 2.15 * bass + chips
		var s := body * decay * (1.0 - grit * 0.79) + grit * rumble * sqrt(decay)
		var envelope := minf(1.0, i / 27.0) * minf(1.0, (n-i) / 210.0)
		data.encode_s16(i*2, int(level * envelope * tanh(s * 1.18) * 32767))
	_voice(cue, data)

func _notes(cue: String, pitches: Array, spacing: float, tail: float, level: float) -> void:
	var n := int(RATE * (tail + (pitches.size()-1) * spacing))
	var data := PackedByteArray()
	data.resize(n * 2)
	for j in pitches.size():
		var offset := int(j * spacing * RATE)
		var step_size := float(pitches[j]) * RAD
		for i in mini(int(RATE * tail), n - offset):
			var phase := i * step_size
			var x := i / (tail * RATE)
			var envelope := minf(i / 110.0, 1.0) * exp(-5.0*x) * minf(1.0,(1.0-x)*10.0)
			var tone := sin(phase) + 0.34*sin(phase*0.5) + 0.23*sin(phase*2.013)*envelope
			var pos := 2 * (i + offset)
			data.encode_s16(pos, data.decode_s16(pos) + int(level * envelope * tone * 25000))
	_voice(cue, data)

func _roar() -> void:
	var n := int(1.33 * RATE)
	var data := PackedByteArray()
	data.resize(n * 2)
	var phase := 0.0
	var jitter := 0.0
	var breath := 0.0
	var a1 := 0.0
	var a2 := 0.0
	var b1 := 0.0
	var b2 := 0.0
	var throat := 0.0
	var mouth := 0.0
	var freq := 0.0
	var env := 0.0
	for i in n:
		# Vary the formants as the mouth opens. The low growl is a
		# jittered pulse train with alternating strong and weak pulses.
		if i % 16 == 0:
			var t := float(i)/RATE
			var opening := smoothstep(0.0, 0.20, t) * (1.0-smoothstep(0.24, 1.17, t))
			throat = 1.94 * cos((265.0 + 270.0*opening) * RAD)
			mouth = 1.88 * cos((770.0 + 445.0*opening) * RAD)
			freq = 56.0 + 58.0 * opening + 5.2 * sin(29.0*t) + 2.3 * sin(52.0*t)
			env = smoothstep(0.0, 0.11, t) * (1.0-smoothstep(0.47, 1.32, t))
			env *= 0.85 + 0.10 * sin(89.0*t) + 0.05 * sin(153.0*t)
		var noise := _rng.randf_range(-1.0, 1.0)
		breath += 0.45*(noise - breath)
		jitter += 0.025*(noise - jitter)
		phase += freq * RAD * (1.0 + jitter*1.68)
		var low := sin(phase * 0.5)
		var chord := sin(phase)
		var drive := (1.0/(1.045-chord) - 3.3) * (0.085 + 0.057*low) + 0.55*breath
		var a := throat*a1 - 0.9409*a2 + 0.052*drive
		var b := mouth*b1 - 0.8836*b2 + 0.105*drive
		a2 = a1
		a1 = a
		b2 = b1
		b1 = b
		var s := 0.49*low + 0.61*chord + 1.1*(a1-a2) + 0.71*(b1-b2) + 0.21*breath
		data.encode_s16(i*2, int(22600 * env * tanh(s * 1.35)))
	_voice("roar", data)
