extends SceneTree

func _initialize() -> void:
	var result: Dictionary = {
		"engine": Engine.get_version_info().string,
		"display": DisplayServer.get_name(),
		"requested_renderer": RenderingServer.get_current_rendering_method(),
		"adapter": RenderingServer.get_video_adapter_name(),
		"real_rendering_device": false,
		"hardware_raytracing_effect_implemented": false,
		"visual_validation": "not_performed",
		"iphone_validation": "not_performed"
	}
	var device: RenderingDevice = RenderingServer.get_rendering_device()
	result.real_rendering_device = device != null
	if device != null:
		for feature_name: String in ["SUPPORTS_RAY_QUERY", "SUPPORTS_RAYTRACING_PIPELINE"]:
			if ClassDB.class_has_integer_constant("RenderingDevice", feature_name):
				var feature: int = ClassDB.class_get_integer_constant("RenderingDevice", feature_name)
				result[feature_name] = device.has_feature(feature)
	print(JSON.stringify(result))
	quit()
