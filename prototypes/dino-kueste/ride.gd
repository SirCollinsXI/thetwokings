extends RefCounted
# Web implementation of core/ride.hpp. One fixed 60 Hz tick, all lengths in metres.
const BUMPS := [44.0, 92.0, 123.0, 146.0, 177.0]
const END := 200.0

var travel := 0.0
var offset := 0.0
var speed := 0.0
var balance := 0.0
var roll := 0.0
var stand := 0.0
var compression := 0.0
var elapsed := 0.0
var saves := 0
var done := false
var steer := 0.0
var warning := 44.0
var landing := 0.0
var saved := 0.0
var mud := 0.0
var gait := 0.0

var _bump := 0
var _release := 0.0
var _raised := false
var _sink := 0.0
var _slide := 0.0
var _tilt := 0.0
var _sway := 0.0

func _cushion() -> void:
	saves += 1
	landing = 0.0
	_release = 0.0
	saved = 1.0
	_sway *= 0.32
	_tilt *= 0.54
	_sink = 4.8

func advance(dt: float, throttle: float, turn: float, weight: float, rise: bool, sprint: bool) -> void:
	if done or dt <= 0.0:
		return
	elapsed += dt
	saved = maxf(0.0, saved - dt)
	_release = maxf(0.0, _release - dt)
	if _raised and not rise and stand >= 0.38:
		_release = 0.48
		if landing > 0.0:
			_cushion()
	_raised = rise
	if rise:
		_release = 0.0
	stand += ((1.0 if rise else 0.0) - stand) * (1.0 - exp(-10.0 * dt))
	if landing > 0.0:
		landing = maxf(0.0, landing - dt)
		if landing == 0.0:
			speed *= 0.91

	# The right edge of the puddle is shallow. Low grip introduces sideslip.
	var wet := clampf(minf(travel - 85.0, 103.0 - travel), 0.0, 1.0)
	mud = wet * clampf((1.8 - offset) / 0.85, 0.0, 1.0)
	steer += (clampf(turn, -1.0, 1.0) - steer) * (1.0 - exp(-9.0 * dt))
	var drive := clampf(throttle, -1.0, 1.0)
	var goal := 4.6 + drive * (4.6 if drive < 0.0 else 1.4)
	if sprint and drive >= 0.0:
		goal = 8.0
	goal *= (1.0 - 0.34 * mud) * (1.0 - 0.12 * absf(balance)) * (1.0 + 0.12 * saved)
	speed = move_toward(speed, goal, dt * (5.0 if speed < goal else 7.5))
	var delta_s := minf(speed * dt, END - travel)
	travel += delta_s
	gait += delta_s * (TAU / 2.85)
	var grip := 1.0 - 0.65 * mud
	var slide_goal := minf(3.2, speed * 0.68) * (steer + mud * 0.17 * sin(gait * 0.21))
	# Holding a turn against the lane limit cannot accelerate the rider there.
	if absf(offset) >= 3.25 and slide_goal * offset > 0.0:
		slide_goal = 0.0
	var lateral := (slide_goal - _slide) * 7.5 * grip
	_slide += lateral * dt
	offset = clampf(offset + _slide * dt, -3.25, 3.25)
	if absf(offset) >= 3.25:
		_slide = 0.0

	# Exchange saddle torque between two damped bodies with different inertias.
	var load := speed / 6.0
	var bank := steer * 0.39 * load + sin(gait) * 0.063 * load
	var torque := 69.0 * (clampf(weight, -1.0, 1.0) * 0.86 + roll - balance)
	torque -= 9.0 * (_sway - _tilt)
	_tilt += (46.0 * (bank - roll) - 9.5 * _tilt - torque * 0.11) * dt
	_sway += (torque - 12.0 * balance - 3.5 * _sway - lateral * (0.85 + stand * 0.4)) * dt
	roll = clampf(roll + _tilt * dt, -1.0, 1.0)
	balance = clampf(balance + _sway * dt, -1.0, 1.0)

	# One release may absorb one contact. Holding the key indefinitely does not pay.
	if _bump < BUMPS.size() and travel >= BUMPS[_bump]:
		_tilt += 1.6 if _bump % 2 == 0 else -1.6
		_sway -= _tilt * 1.4
		_sink = 9.0 + speed
		_bump += 1
		if _release > 0.0:
			_cushion()
		elif rise and stand >= 0.38:
			landing = 0.55
		else:
			speed *= 0.91
	warning = float(BUMPS[_bump]) - travel if _bump < BUMPS.size() else 999.0
	_sink -= (113.0 * compression + 13.0 * _sink) * dt
	compression = clampf(compression + _sink * dt, 0.0, 1.0)
	if compression == 0.0:
		_sink = 0.0
	done = travel >= END
