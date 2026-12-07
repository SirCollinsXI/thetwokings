extends Node3D

const HarbourBuilder = preload("res://world/harbour_builder.gd")
const Simulation = preload("res://simulation/dock_simulation.gd")
const PlanarWater = preload("res://planar_water.gd")

var simulation: Node3D
var water: Node3D
var environment: Environment
var sun: DirectionalLight3D
var status: Label
var notification_label: Label
var diagnostics: Label
var start_panel: PanelContainer
var is_playing: bool = false
var diagnostic_visible: bool = false
var message_time: float = 0.0
var capture_requested: bool = false
var capture_frames: int = 0
var capture_path: String = ""

func _ready() -> void:
	for argument: String in OS.get_cmdline_user_args():
		if argument.begins_with("--capture="):
			capture_requested = true
			capture_path = argument.trim_prefix("--capture=")
	_capture_stage("begin")
	_build_environment()
	_capture_stage("environment")
	HarbourBuilder.build(self)
	_capture_stage("architecture")
	simulation = Simulation.new()
	simulation.name = "Simulation"
	add_child(simulation)
	_capture_stage("simulation")
	water = PlanarWater.new()
	water.name = "PlanarWater"
	add_child(water)
	water.setup(simulation.camera)
	_capture_stage("water")
	_build_probe()
	_build_interface()
	simulation.connect("message_emitted", _notify)
	_capture_stage("ready")
	if capture_requested:
		start_panel.hide()
		simulation.set_active(true)
		is_playing = true
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _capture_stage(stage: String) -> void:
	if capture_requested:
		print("CAPTURE_STAGE ", stage, " ", Time.get_ticks_msec())

func _build_environment() -> void:
	var world: WorldEnvironment = WorldEnvironment.new()
	world.name = "HarbourEnvironment"
	environment = Environment.new()
	var sky: Sky = Sky.new()
	var sky_material: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	sky_material.sky_top_color = Color("263c64")
	sky_material.sky_horizon_color = Color("a0a9bc")
	sky_material.ground_bottom_color = Color("17202c")
	sky_material.ground_horizon_color = Color("72808c")
	sky_material.sky_curve = 0.22
	sky.sky_material = sky_material
	environment.background_mode = Environment.BG_SKY
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("718da9")
	environment.ambient_light_energy = 0.65
	environment.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.tonemap_exposure = 1.1
	environment.fog_enabled = true
	environment.fog_light_color = Color("718497")
	environment.fog_density = 0.0035
	environment.fog_aerial_perspective = 0.2
	var forward_plus: bool = RenderingServer.get_current_rendering_method() == "gl_forward_plus"
	forward_plus = forward_plus or RenderingServer.get_current_rendering_method() == "forward_plus"
	environment.ssao_enabled = forward_plus
	environment.ssr_enabled = forward_plus
	environment.glow_enabled = true
	world.environment = environment
	add_child(world)
	sun = DirectionalLight3D.new()
	sun.name = "DuskKeyLight"
	sun.rotation_degrees = Vector3(-28, -35, 0)
	sun.light_color = Color("c4d6ff")
	sun.light_energy = 1.05
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 65.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.shadow_bias = 0.035
	sun.shadow_normal_bias = 0.8
	add_child(sun)

func _build_probe() -> void:
	var probe: ReflectionProbe = ReflectionProbe.new()
	probe.name = "StaticHarbourReflectionProbe"
	probe.position = Vector3(0, 4, 1)
	probe.size = Vector3(30, 12, 34)
	probe.origin_offset = Vector3(0, 1, 0)
	probe.box_projection = true
	probe.update_mode = ReflectionProbe.UPDATE_ONCE
	probe.cull_mask = 1
	probe.enable_shadows = true
	add_child(probe)

func _label(text: String, size: int, color: Color) -> Label:
	var label: Label = Label.new()
	label.text = text
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", color)
	label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	label.add_theme_constant_override("shadow_offset_x", 1)
	label.add_theme_constant_override("shadow_offset_y", 2)
	return label

func _build_interface() -> void:
	var layer: CanvasLayer = CanvasLayer.new()
	add_child(layer)
	var margin: MarginContainer = MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 28)
	margin.add_theme_constant_override("margin_top", 22)
	margin.add_theme_constant_override("margin_right", 28)
	margin.add_theme_constant_override("margin_bottom", 22)
	margin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(margin)
	var stack: VBoxContainer = VBoxContainer.new()
	stack.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin.add_child(stack)
	stack.add_child(_label("GEZEITENBRUCH", 29, Color("f4ead6")))
	stack.add_child(_label("HAFENPROBE 0.1  /  TECHNISCHER PROTOTYP", 12, Color("d2bb8a")))
	status = _label("", 15, Color("e9efee"))
	stack.add_child(status)
	notification_label = _label("", 17, Color("ffd79b"))
	stack.add_child(notification_label)
	var spacer: Control = Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	spacer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stack.add_child(spacer)
	diagnostics = _label("", 12, Color("e5d7b6"))
	diagnostics.visible = false
	stack.add_child(diagnostics)
	stack.add_child(_label("WASD  Bewegen   ·   Maus  Blick   ·   Shift  Laufen   ·   Leertaste  Springen", 13, Color("e2e8e7")))
	stack.add_child(_label("E  Wagenbremse   ·   F  Werfen   ·   R  Zurücksetzen   ·   Esc  Pause   ·   F3  Grafikprüfung", 13, Color("e2e8e7")))
	var centre: CenterContainer = CenterContainer.new()
	centre.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	centre.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(centre)
	start_panel = PanelContainer.new()
	start_panel.custom_minimum_size = Vector2(470, 0)
	var panel_style: StyleBoxFlat = StyleBoxFlat.new()
	panel_style.bg_color = Color(0.035, 0.065, 0.08, 0.94)
	panel_style.border_color = Color("b28a52")
	panel_style.set_border_width_all(1)
	panel_style.content_margin_left = 28
	panel_style.content_margin_right = 28
	panel_style.content_margin_top = 24
	panel_style.content_margin_bottom = 24
	start_panel.add_theme_stylebox_override("panel", panel_style)
	centre.add_child(start_panel)
	var content: VBoxContainer = VBoxContainer.new()
	content.add_theme_constant_override("separation", 14)
	start_panel.add_child(content)
	content.add_child(_label("Der erste Schritt an den Kai", 23, Color("f4ead6")))
	content.add_child(_label("Bewege den Wagen. Wirf eine Kugel.\nBeobachte die Wache und betrete die Fähre.\n\nHier prüfen wir Bewegung, Material und Licht.\nDie vollständige Mission folgt auf dieser Grundlage.", 16, Color("d9e3e3")))
	var start: Button = Button.new()
	start.text = "Hafen betreten"
	start.custom_minimum_size.y = 48
	start.pressed.connect(_start)
	content.add_child(start)
	start.grab_focus()

func _start() -> void:
	is_playing = true
	start_panel.hide()
	simulation.set_active(true)
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _notify(message: String) -> void:
	notification_label.text = message
	message_time = 5.0

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_ESCAPE:
			is_playing = not is_playing
			simulation.set_active(is_playing)
			start_panel.visible = not is_playing
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED if is_playing else Input.MOUSE_MODE_VISIBLE
		elif event.keycode == KEY_F3:
			diagnostic_visible = not diagnostic_visible
			diagnostics.visible = diagnostic_visible
		elif event.keycode == KEY_F4:
			water.toggle_reflection()
		elif event.keycode == KEY_F5:
			sun.shadow_enabled = not sun.shadow_enabled

func _process(delta: float) -> void:
	if not is_instance_valid(status):
		return
	status.text = simulation.status_text()
	message_time -= delta
	if message_time <= 0.0:
		notification_label.text = ""
	if diagnostic_visible:
		diagnostics.text = "Renderer: %s  |  %.0f FPS\nWasser: separate Spiegelkamera (F4)  |  Schatten: %s (F5)\nHardware-Raytracing: nicht implementiert  |  Auftrieb: noch offen" % [RenderingServer.get_current_rendering_method(), Engine.get_frames_per_second(), "an" if sun.shadow_enabled else "aus"]
	if capture_requested:
		capture_frames += 1
		if capture_frames in [1, 6, 12]:
			_capture_stage("frame_" + str(capture_frames))
		if capture_frames == 12:
			_capture.call_deferred()

func _capture() -> void:
	if DisplayServer.get_name() == "headless":
		push_error("Screenshot requires an actual renderer; headless Dummy is not a graphics test.")
		get_tree().quit(2)
		return
	await RenderingServer.frame_post_draw
	var captured: Image = get_viewport().get_texture().get_image()
	var error: Error = captured.save_png(capture_path)
	print("CAPTURE_RESULT ", error, " ", capture_path)
	get_tree().quit(0 if error == OK else 3)
