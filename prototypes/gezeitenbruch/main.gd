extends Node3D

const HarbourBuilder = preload("res://world/harbour_builder.gd")
const Simulation = preload("res://simulation/dock_simulation.gd")
const PlanarWater = preload("res://planar_water.gd")
const QualityController = preload("res://graphics/quality_controller.gd")
const FrameReport = preload("res://graphics/frame_report.gd")
const ViewportPixels = preload("res://graphics/viewport_pixels.gd")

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
var quality: Node
var frame_report: Node
var inspection_camera: Camera3D
var settings_panel: PanelContainer
var quality_selector: OptionButton
var reflection_switch: CheckButton
var shadow_switch: CheckButton
var profile_description: Label
var report_label: Label
var report_resume_playing: bool = false
var capture_suite: bool = false
var capture_step: int = 0
var capture_saving: bool = false
var _diagnostic_clock: float = 0.0
var report_output_path: String = ""
var report_start_frames: int = 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for argument: String in OS.get_cmdline_user_args():
		if argument.begins_with("--capture="):
			capture_requested = true
			capture_path = argument.trim_prefix("--capture=")
		elif argument == "--capture-suite":
			capture_suite = true
		elif argument.begins_with("--graphics-report="):
			report_output_path = argument.trim_prefix("--graphics-report=")
	_capture_stage("begin")
	_build_environment()
	_capture_stage("environment")
	HarbourBuilder.build(self)
	_capture_stage("architecture")
	simulation = Simulation.new()
	simulation.process_mode = Node.PROCESS_MODE_PAUSABLE
	simulation.name = "Simulation"
	add_child(simulation)
	_capture_stage("simulation")
	water = PlanarWater.new()
	water.process_mode = Node.PROCESS_MODE_PAUSABLE
	water.name = "PlanarWater"
	add_child(water)
	water.setup(simulation.camera)
	_capture_stage("water")
	_build_probe()
	quality = QualityController.new()
	quality.name = "GraphicsQuality"
	add_child(quality)
	quality.setup(environment, sun, water, simulation.camera)
	frame_report = FrameReport.new()
	frame_report.name = "FrameReport"
	add_child(frame_report)
	frame_report.finished.connect(_report_finished)
	inspection_camera = Camera3D.new()
	inspection_camera.name = "InspectionCamera"
	inspection_camera.fov = 63.0
	inspection_camera.near = 0.1
	inspection_camera.far = 200.0
	add_child(inspection_camera)
	_build_interface()
	_load_graphics()
	simulation.connect("message_emitted", _notify)
	_capture_stage("ready")
	if capture_requested:
		get_tree().paused = false
		start_panel.hide()
		simulation.set_active(true)
		is_playing = true
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif report_output_path.is_empty():
		get_tree().paused = true

func _capture_stage(stage: String) -> void:
	if capture_requested:
		print("CAPTURE_STAGE ", stage, " ", Time.get_ticks_msec())

func _build_environment() -> void:
	var world: WorldEnvironment = WorldEnvironment.new()
	world.name = "HarbourEnvironment"
	environment = Environment.new()
	var sky: Sky = Sky.new()
	var sky_material: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	sky_material.sky_top_color = Color("182e4a")
	sky_material.sky_horizon_color = Color("667c85")
	sky_material.ground_bottom_color = Color("111e25")
	sky_material.ground_horizon_color = Color("43575e")
	sky_material.sky_curve = 0.34
	sky_material.sun_angle_max = 2.5
	sky_material.sun_curve = 0.2
	sky.sky_material = sky_material
	environment.background_mode = Environment.BG_SKY
	environment.sky = sky
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("8196b1")
	environment.ambient_light_energy = 0.38
	environment.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.tonemap_exposure = 1.0
	environment.fog_enabled = true
	environment.fog_light_color = Color("536b7b")
	environment.fog_density = 0.0045
	environment.fog_aerial_perspective = 0.3
	var forward_plus: bool = RenderingServer.get_current_rendering_method() == "gl_forward_plus"
	forward_plus = forward_plus or RenderingServer.get_current_rendering_method() == "forward_plus"
	environment.ssao_enabled = forward_plus
	environment.ssr_enabled = forward_plus
	environment.glow_enabled = true
	environment.glow_intensity = 0.35
	environment.ssao_radius = 0.7
	environment.ssao_intensity = 1.15
	world.environment = environment
	add_child(world)
	sun = DirectionalLight3D.new()
	sun.name = "DuskKeyLight"
	sun.rotation_degrees = Vector3(-19, -48, 0)
	sun.light_color = Color("ffd1a0")
	sun.light_energy = 0.7
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 65.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.shadow_bias = 0.035
	sun.shadow_normal_bias = 0.55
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
	stack.add_child(_label("HAFENPROBE 0.2  /  ABEND AN DER OSTWERFT", 12, Color("d2bb8a")))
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
	stack.add_child(_label("E  Wagenbremse   ·   F  Werfen   ·   R  Zurücksetzen   ·   Esc  Pause   ·   F2  Grafik", 13, Color("e2e8e7")))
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
	var configure: Button = Button.new()
	configure.text = "Grafik und Messfahrt"
	configure.pressed.connect(_open_settings)
	content.add_child(configure)
	start.grab_focus()
	_build_settings(centre)

func _start() -> void:
	get_tree().paused = false
	is_playing = true
	start_panel.hide()
	settings_panel.hide()
	simulation.set_controls_enabled(true)
	simulation.set_active(true)
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _notify(message: String) -> void:
	notification_label.text = message
	message_time = 5.0

func _build_settings(centre: CenterContainer) -> void:
	settings_panel = PanelContainer.new()
	settings_panel.custom_minimum_size = Vector2(560, 0)
	settings_panel.add_theme_stylebox_override("panel", start_panel.get_theme_stylebox("panel").duplicate())
	centre.add_child(settings_panel)
	var column: VBoxContainer = VBoxContainer.new()
	column.add_theme_constant_override("separation", 10)
	settings_panel.add_child(column)
	column.add_child(_label("Dein Blick auf den Hafen", 24, Color("f4ead6")))
	column.add_child(_label("Grafikprofil", 14, Color("d2bb8a")))
	quality_selector = OptionButton.new()
	for profile: Dictionary in QualityController.PROFILES:
		quality_selector.add_item(profile.name)
	quality_selector.selected = quality.profile_index
	quality_selector.item_selected.connect(_select_quality)
	column.add_child(quality_selector)
	profile_description = _label("", 13, Color("c4d6dc"))
	column.add_child(profile_description)
	reflection_switch = CheckButton.new()
	reflection_switch.text = "Bewegte Wasserspiegelung"
	reflection_switch.toggled.connect(func(value: bool) -> void:
		if water.enabled != value:
			water.toggle_reflection()
		_save_graphics()
	)
	column.add_child(reflection_switch)
	shadow_switch = CheckButton.new()
	shadow_switch.text = "Schatten des Abendlichts"
	shadow_switch.toggled.connect(func(value: bool) -> void:
		sun.shadow_enabled = value
		_save_graphics()
	)
	column.add_child(shadow_switch)
	var sizes: HBoxContainer = HBoxContainer.new()
	sizes.add_child(_label("Fenstergröße", 14, Color("d2bb8a")))
	for dimensions: Vector2i in [Vector2i(1280, 720), Vector2i(1600, 900), Vector2i(1920, 1080)]:
		var size_button: Button = Button.new()
		size_button.text = "%d × %d" % [dimensions.x, dimensions.y]
		size_button.pressed.connect(_set_resolution.bind(dimensions))
		sizes.add_child(size_button)
	column.add_child(sizes)
	var fullscreen: Button = Button.new()
	fullscreen.text = "Vollbild / Fenster  ·  F11"
	fullscreen.pressed.connect(_toggle_fullscreen)
	column.add_child(fullscreen)
	var measure: Button = Button.new()
	measure.text = "Messfahrt starten  ·  23 Sekunden  ·  F6"
	measure.pressed.connect(_start_report)
	column.add_child(measure)
	column.add_child(_label("Setzt die Hafenprobe zurück. Bericht bleibt auf deinem PC.\nRaytracing ist in diesem Testbuild noch nicht implementiert.", 13, Color("b8c5cb")))
	report_label = _label("F3: Messwerte  ·  F4: Spiegelung  ·  F5: Hauptschatten", 13, Color("c4d6dc"))
	report_label.custom_minimum_size.x = 490
	report_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	column.add_child(report_label)
	var folder: Button = Button.new()
	folder.text = "Ordner mit Messberichten öffnen  ·  F7"
	folder.pressed.connect(_open_report_folder)
	column.add_child(folder)
	var back: Button = Button.new()
	back.text = "Zurück zum Hafen"
	back.custom_minimum_size.y = 42
	back.pressed.connect(_start)
	column.add_child(back)
	settings_panel.hide()
	_sync_settings()

func _open_settings() -> void:
	if frame_report.active:
		return
	is_playing = false
	simulation.set_active(false)
	get_tree().paused = true
	start_panel.hide()
	_sync_settings()
	settings_panel.show()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	quality_selector.grab_focus()

func _sync_settings() -> void:
	quality_selector.selected = quality.profile_index
	reflection_switch.set_pressed_no_signal(water.enabled)
	shadow_switch.set_pressed_no_signal(sun.shadow_enabled)
	var profile: Dictionary = QualityController.PROFILES[quality.profile_index]
	profile_description.text = "Spiegelauflösung %d%%  ·  Schatten bis %.0f m  ·  bis zu %d Lampenschatten" % [profile.reflection_scale * 100.0, profile.shadow_distance, profile.local_shadows]

func _select_quality(index: int) -> void:
	quality.apply_profile(index)
	_sync_settings()
	_save_graphics()

func _load_graphics() -> void:
	if capture_requested or DisplayServer.get_name() == "headless":
		return
	var config: ConfigFile = ConfigFile.new()
	if config.load("user://graphics.cfg") == OK:
		quality.apply_profile(int(config.get_value("graphics", "profile", 1)))
		var reflected: bool = config.get_value("graphics", "reflection", true)
		if reflected != water.enabled:
			water.toggle_reflection()
		sun.shadow_enabled = config.get_value("graphics", "shadows", true)
	_sync_settings()

func _save_graphics() -> void:
	if capture_requested or DisplayServer.get_name() == "headless":
		return
	var config: ConfigFile = ConfigFile.new()
	config.set_value("graphics", "profile", quality.profile_index)
	config.set_value("graphics", "reflection", water.enabled)
	config.set_value("graphics", "shadows", sun.shadow_enabled)
	if config.save("user://graphics.cfg") != OK:
		_notify("Grafikeinstellung gilt für diese Sitzung; Speichern war nicht möglich.")

func _set_resolution(dimensions: Vector2i) -> void:
	if DisplayServer.get_name() == "headless":
		return
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	DisplayServer.window_set_size(dimensions)
	var screen_size: Vector2i = DisplayServer.screen_get_size()
	DisplayServer.window_set_position((screen_size - dimensions) / 2)

func _toggle_fullscreen() -> void:
	if DisplayServer.get_name() == "headless" or frame_report.active:
		return
	var mode: int = DisplayServer.window_get_mode()
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if mode != DisplayServer.WINDOW_MODE_WINDOWED else DisplayServer.WINDOW_MODE_FULLSCREEN)

func _open_report_folder() -> void:
	if DisplayServer.get_name() == "headless":
		return
	_open_settings()
	DirAccess.make_dir_recursive_absolute("user://benchmarks")
	OS.shell_open(ProjectSettings.globalize_path("user://benchmarks"))

func _start_report() -> void:
	if frame_report.active or DisplayServer.get_name() == "headless":
		return
	report_resume_playing = is_playing
	get_tree().paused = false
	simulation.reset_simulation()
	water.elapsed = 0.0
	simulation.set_controls_enabled(false)
	simulation.set_active(true)
	start_panel.hide()
	settings_panel.hide()
	inspection_camera.current = true
	water.source_camera = inspection_camera
	quality.active_camera = inspection_camera
	_position_inspection_camera(0.0)
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	frame_report.start(quality.snapshot(), water.reflection_viewport)

func _position_inspection_camera(progress: float) -> void:
	var positions: Array[Vector3] = [Vector3(1.0, 4.1, 10.0), Vector3(8.5, 3.8, 0.5), Vector3(11.8, 3.3, -4.5), Vector3(2.5, 3.4, 4.0)]
	var targets: Array[Vector3] = [Vector3(1.0, 2.0, -4.0), Vector3(4.5, 0.9, -8.0), Vector3(4.2, 1.1, -8.5), Vector3(-3.1, 3.4, 6.0)]
	var scaled: float = clampf(progress, 0.0, 0.99999) * 3.0
	var index: int = int(scaled)
	var blend: float = smoothstep(0.0, 1.0, scaled - index)
	inspection_camera.global_position = positions[index].lerp(positions[index + 1], blend)
	inspection_camera.look_at(targets[index].lerp(targets[index + 1], blend), Vector3.UP)

func _report_finished(result: Dictionary, file_path: String) -> void:
	simulation.camera.current = true
	water.source_camera = simulation.camera
	quality.active_camera = simulation.camera
	# The menu pauses water processing: publish the restored camera immediately.
	water._update_camera()
	quality.update_light_budget()
	simulation.set_controls_enabled(true)
	simulation.set_active(false)
	is_playing = false
	if result.get("cancelled", false):
		report_label.text = result.get("reason", "Messfahrt abgebrochen.") + " Es wurde kein Ergebnis gespeichert."
	else:
		var frames: Dictionary = result.frame_intervals
		if frames.get("count", 0) > 0:
			report_label.text = "%.1f FPS im Mittel · 95%% der Bildzeiten ≤ %.1f ms\n%s\n%s" % [frames.average_fps, frames.p95_ms, result.adapter, "Bericht gespeichert. Mit F7 den Ordner öffnen." if not file_path.is_empty() else "Bericht konnte nicht gespeichert werden."]
		else:
			report_label.text = "Zu wenige Messwerte für ein Ergebnis."
	if not report_output_path.is_empty():
		var output: FileAccess = FileAccess.open(report_output_path, FileAccess.WRITE)
		if output:
			output.store_string(JSON.stringify(result, "\t"))
			output.close()
			print("REPORT_RESULT ", report_output_path)
			get_tree().quit(0 if result.get("frame_intervals", {}).get("count", 0) > 0 else 4)
		else:
			get_tree().quit(5)
		return
	_open_settings()

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT and is_instance_valid(frame_report) and frame_report.active:
		frame_report.cancel()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if frame_report.active:
			if event.keycode == KEY_ESCAPE:
				frame_report.cancel()
			get_viewport().set_input_as_handled()
			return
		if event.keycode == KEY_ESCAPE:
			if settings_panel.visible or not is_playing:
				_start()
			else:
				is_playing = false
				simulation.set_active(false)
				get_tree().paused = true
				start_panel.show()
				Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		elif event.keycode == KEY_F2:
			if settings_panel.visible:
				_start()
			else:
				_open_settings()
		elif event.keycode == KEY_F3:
			diagnostic_visible = not diagnostic_visible
			diagnostics.visible = diagnostic_visible
		elif event.keycode == KEY_F4:
			water.toggle_reflection()
			_sync_settings()
		elif event.keycode == KEY_F5:
			sun.shadow_enabled = not sun.shadow_enabled
			_sync_settings()
		elif event.keycode == KEY_F6:
			_start_report()
		elif event.keycode == KEY_F7:
			_open_report_folder()
		elif event.keycode == KEY_F11:
			_toggle_fullscreen()

func _process(delta: float) -> void:
	if not is_instance_valid(status):
		return
	status.text = simulation.status_text()
	if not report_output_path.is_empty() and not frame_report.active and report_start_frames < 12:
		report_start_frames += 1
		if report_start_frames == 12:
			_start_report()
	if frame_report.active:
		var progress: float = maxf(0.0, frame_report.elapsed - FrameReport.WARMUP_SECONDS) / FrameReport.SAMPLE_SECONDS
		_position_inspection_camera(progress)
		status.text = "Messfahrt  ·  %d / 23 Sekunden  ·  Esc: Abbrechen" % int(frame_report.elapsed)
	message_time -= delta
	if message_time <= 0.0:
		notification_label.text = ""
	_diagnostic_clock += delta
	if diagnostic_visible and _diagnostic_clock >= 0.25:
		_diagnostic_clock = 0.0
		var gpu: String = RenderingServer.get_video_adapter_name()
		var pixels: Vector2i = ViewportPixels.render_size(get_viewport())
		diagnostics.text = "%s  |  %s  |  %d × %d  |  %.0f FPS\nProfil: %s  ·  Spiegelung %d × %d (F4)  ·  Schatten %s (F5)\nHardware-Raytracing: nicht implementiert  ·  Auftrieb: noch offen\nF6: 23-Sekunden-Messfahrt  ·  F7: Berichte öffnen" % [gpu if not gpu.is_empty() else "Kein Grafikadapter", RenderingServer.get_current_rendering_method(), pixels.x, pixels.y, Engine.get_frames_per_second(), QualityController.PROFILES[quality.profile_index].name, water.reflection_viewport.size.x, water.reflection_viewport.size.y, "an" if sun.shadow_enabled else "aus"]
	if capture_requested and not capture_saving:
		capture_frames += 1
		if capture_frames in [1, 6, 12]:
			_capture_stage("frame_" + str(capture_frames))
		if capture_frames >= (12 if capture_step == 0 else 4):
			capture_saving = true
			_capture.call_deferred()

func _capture() -> void:
	if DisplayServer.get_name() == "headless":
		push_error("Screenshot requires an actual renderer; headless Dummy is not a graphics test.")
		get_tree().quit(2)
		return
	await RenderingServer.frame_post_draw
	var captured: Image = get_viewport().get_texture().get_image()
	var suffixes: Array[String] = ["", "-water-on", "-water-off", "-settings"]
	var destination: String = capture_path.get_basename() + suffixes[capture_step] + ".png"
	var error: Error = captured.save_png(destination)
	print("CAPTURE_RESULT ", error, " ", destination)
	if error != OK or not capture_suite or capture_step == 3:
		get_tree().quit(0 if error == OK else 3)
		return
	capture_step += 1
	capture_frames = 0
	if capture_step == 1:
		simulation.set_active(false)
		simulation.set_controls_enabled(false)
		inspection_camera.global_position = Vector3(11.8, 3.8, -0.5)
		inspection_camera.look_at(Vector3(3.2, 0.2, -8.5), Vector3.UP)
		inspection_camera.current = true
		water.source_camera = inspection_camera
		water._update_camera()
		water.set_process(false)
		quality.active_camera = inspection_camera
		quality.update_light_budget()
	elif capture_step == 2:
		water.toggle_reflection()
	elif capture_step == 3:
		water.toggle_reflection()
		water.set_process(true)
		water.source_camera = simulation.camera
		simulation.camera.current = true
		quality.active_camera = simulation.camera
		water._update_camera()
		quality.update_light_budget()
		_open_settings()
	capture_saving = false
