extends Node
## Wall-clock frame intervals, not a claim about a target GPU or presented-frame timing.

signal finished(result: Dictionary, file_path: String)

const ViewportPixels = preload("res://graphics/viewport_pixels.gd")

const WARMUP_SECONDS: float = 3.0
const SAMPLE_SECONDS: float = 20.0
var active: bool = false
var elapsed: float = 0.0
var samples: Array[float] = []
var gpu_samples: Array[float] = []
var main_gpu_samples: Array[float] = []
var reflection_gpu_samples: Array[float] = []
var maximum_render_memory: int = 0
var settings: Dictionary = {}
var reflection_viewport: SubViewport
var last_result: Dictionary = {}
var last_path: String = ""
var _last_tick: int = 0

func _ready() -> void:
	get_viewport().size_changed.connect(func() -> void:
		if active:
			cancel("Fenstergröße wurde während der Messung verändert.")
	)

func start(profile: Dictionary, water_viewport: SubViewport) -> bool:
	if active or DisplayServer.get_name() == "headless":
		return false
	settings = profile.duplicate(true)
	reflection_viewport = water_viewport
	elapsed = 0.0
	samples.clear()
	gpu_samples.clear()
	main_gpu_samples.clear()
	reflection_gpu_samples.clear()
	maximum_render_memory = 0
	_last_tick = Time.get_ticks_usec()
	active = true
	RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), true)
	RenderingServer.viewport_set_measure_render_time(reflection_viewport.get_viewport_rid(), true)
	return true

func cancel(reason: String = "Messfahrt abgebrochen.") -> void:
	if not active:
		return
	active = false
	_disable_gpu_timing()
	finished.emit({"cancelled": true, "reason": reason}, "")

func _process(_delta: float) -> void:
	if not active:
		return
	var now: int = Time.get_ticks_usec()
	var interval: float = float(now - _last_tick) / 1000000.0
	_last_tick = now
	var previous_elapsed: float = elapsed
	elapsed += interval
	if previous_elapsed >= WARMUP_SECONDS and interval > 0.0:
		samples.append(interval * 1000.0)
		var main_ms: float = RenderingServer.viewport_get_measured_render_time_gpu(get_viewport().get_viewport_rid())
		var reflection_ms: float = RenderingServer.viewport_get_measured_render_time_gpu(reflection_viewport.get_viewport_rid())
		var reflection_active: bool = settings.get("planar_reflection_enabled", true)
		if main_ms > 0.0:
			main_gpu_samples.append(main_ms)
		if reflection_active and reflection_ms > 0.0:
			reflection_gpu_samples.append(reflection_ms)
		if main_ms > 0.0 and (not reflection_active or reflection_ms > 0.0):
			gpu_samples.append(main_ms + (reflection_ms if reflection_active else 0.0))
		maximum_render_memory = maxi(maximum_render_memory, int(Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED)))
	if elapsed >= WARMUP_SECONDS + SAMPLE_SECONDS:
		_complete()

func _disable_gpu_timing() -> void:
	RenderingServer.viewport_set_measure_render_time(get_viewport().get_viewport_rid(), false)
	if is_instance_valid(reflection_viewport):
		RenderingServer.viewport_set_measure_render_time(reflection_viewport.get_viewport_rid(), false)

static func summarize(values: Array[float]) -> Dictionary:
	if values.is_empty():
		return {"count": 0}
	var sorted: Array[float] = values.duplicate()
	sorted.sort()
	var total: float = 0.0
	var over_33: int = 0
	for value: float in values:
		total += value
		if value > 33.333:
			over_33 += 1
	return {
		"count": values.size(), "duration_seconds": total / 1000.0,
		"mean_ms": total / values.size(), "average_fps": 1000.0 * values.size() / total,
		"p95_ms": sorted[clampi(int(ceil(sorted.size() * 0.95)) - 1, 0, sorted.size() - 1)],
		"p99_ms": sorted[clampi(int(ceil(sorted.size() * 0.99)) - 1, 0, sorted.size() - 1)],
		"maximum_ms": sorted[-1], "frames_over_33_333_ms": over_33
	}

static func gpu_statistics(values: Array[float]) -> Variant:
	if values.is_empty():
		return null
	var result: Dictionary = summarize(values)
	result.erase("average_fps")
	result.erase("duration_seconds")
	result.erase("frames_over_33_333_ms")
	return result

func _complete() -> void:
	active = false
	_disable_gpu_timing()
	var adapter: String = RenderingServer.get_video_adapter_name()
	var software: bool = adapter.to_lower().contains("llvmpipe") or adapter.to_lower().contains("lavapipe") or adapter.to_lower().contains("swiftshader")
	var size: Vector2i = ViewportPixels.render_size(get_viewport())
	# Read back once AFTER timing ends. This verifies dimensions independently of
	# ViewportTexture's Window size getter; it does not enter the frame samples.
	var final_image: Image = get_viewport().get_texture().get_image()
	var readback_size: Vector2i = final_image.get_size() if final_image != null else Vector2i.ZERO
	var capabilities: Dictionary = {"ray_query": null, "raytracing_pipeline": null}
	var device: RenderingDevice = RenderingServer.get_rendering_device()
	if device != null:
		for feature_name: String in ["SUPPORTS_RAY_QUERY", "SUPPORTS_RAYTRACING_PIPELINE"]:
			if ClassDB.class_has_integer_constant("RenderingDevice", feature_name):
				var feature: int = ClassDB.class_get_integer_constant("RenderingDevice", feature_name)
				capabilities["ray_query" if feature_name == "SUPPORTS_RAY_QUERY" else "raytracing_pipeline"] = device.has_feature(feature)
	last_result = {
		"prototype": "Gezeitenbruch 0.2", "route": "harbour-inspection-v1", "utc": Time.get_datetime_string_from_system(true),
		"engine": Engine.get_version_info().string, "os": OS.get_name(), "cpu": OS.get_processor_name(),
		"adapter": adapter, "software_renderer": software, "renderer": RenderingServer.get_current_rendering_method(),
		"viewport_pixels": [size.x, size.y], "settings": settings,
		"readback_image_pixels": [readback_size.x, readback_size.y], "render_dimensions_verified": readback_size == size,
		"vsync_mode": DisplayServer.window_get_vsync_mode(), "engine_max_fps": Engine.max_fps,
		"frame_intervals": summarize(samples),
		"viewport_gpu_time_ms": {"sum_of_active_views": gpu_statistics(gpu_samples), "main_view": gpu_statistics(main_gpu_samples), "reflection_view": gpu_statistics(reflection_gpu_samples), "total_frame_samples": samples.size()},
		"render_memory_bytes_peak": maximum_render_memory if maximum_render_memory > 0 else null,
		"runtime_raytracing_capabilities": capabilities,
		"hardware_raytracing_effect_implemented": false,
		"measurement_notes": "Wall-clock process intervals include waits and VSync; GPU timings sum the main and active reflection viewports, and may be unsupported. Render memory is engine-reported usage, not total installed VRAM. Warmup 3s. No personal files or online upload."
	}
	DirAccess.make_dir_recursive_absolute("user://benchmarks")
	var file_name: String = "Hafenprobe-" + Time.get_datetime_string_from_system().replace(":", "-") + "-" + str(Time.get_ticks_msec()) + ".json"
	var destination: String = "user://benchmarks/" + file_name
	var file: FileAccess = FileAccess.open(destination, FileAccess.WRITE)
	last_path = ""
	if file:
		file.store_string(JSON.stringify(last_result, "\t"))
		file.close()
		last_path = ProjectSettings.globalize_path(destination)
	finished.emit(last_result, last_path)
