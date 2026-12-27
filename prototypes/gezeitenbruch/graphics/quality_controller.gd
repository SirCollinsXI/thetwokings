extends Node
## Rendering cost controls. Simulation and physics settings are never changed here.

const PROFILES: Array[Dictionary] = [
	{"name": "Flüssig", "reflection_scale": 0.35, "water_detail": 0, "local_shadows": 1, "shadow_distance": 32.0, "ssao": false, "ssr": false, "msaa": 0},
	{"name": "Ausgewogen", "reflection_scale": 0.5, "water_detail": 1, "local_shadows": 2, "shadow_distance": 48.0, "ssao": true, "ssr": false, "msaa": 1},
	{"name": "Detail", "reflection_scale": 0.75, "water_detail": 2, "local_shadows": 4, "shadow_distance": 64.0, "ssao": true, "ssr": true, "msaa": 2}
]

var profile_index: int = 1
var environment: Environment
var sun: DirectionalLight3D
var water: Node3D
var active_camera: Camera3D
var local_lights: Array[Light3D] = []
var _light_clock: float = 0.0

func setup(scene_environment: Environment, key_light: DirectionalLight3D, water_node: Node3D, camera: Camera3D) -> void:
	environment = scene_environment
	sun = key_light
	water = water_node
	active_camera = camera
	for node: Node in get_tree().get_nodes_in_group("harbour_local_lights"):
		if node is Light3D:
			local_lights.append(node)
			node.distance_fade_enabled = true
			node.distance_fade_begin = 28.0
			node.distance_fade_length = 12.0
			node.distance_fade_shadow = 26.0
	apply_profile(profile_index)

func apply_profile(index: int) -> void:
	profile_index = clampi(index, 0, PROFILES.size() - 1)
	if not is_instance_valid(water):
		return
	var profile: Dictionary = PROFILES[profile_index]
	water.set_quality(profile.reflection_scale, profile.water_detail)
	sun.directional_shadow_max_distance = profile.shadow_distance
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS if profile_index == 2 else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	var renderer: String = RenderingServer.get_current_rendering_method()
	var advanced: bool = renderer == "forward_plus" or renderer == "gl_forward_plus"
	environment.ssao_enabled = advanced and profile.ssao
	environment.ssr_enabled = advanced and profile.ssr
	get_viewport().msaa_3d = profile.msaa
	update_light_budget()

func update_light_budget() -> void:
	if not is_instance_valid(active_camera):
		return
	local_lights.sort_custom(func(a: Light3D, b: Light3D) -> bool:
		var a_required: bool = a.get_meta("shadow_required", false)
		var b_required: bool = b.get_meta("shadow_required", false)
		if a_required != b_required:
			return a_required
		return a.global_position.distance_squared_to(active_camera.global_position) < b.global_position.distance_squared_to(active_camera.global_position)
	)
	var remaining: int = PROFILES[profile_index].local_shadows
	for light: Light3D in local_lights:
		var required: bool = light.get_meta("shadow_required", false)
		light.shadow_enabled = remaining > 0
		# Interior lights must not leak through the building when their shadow is omitted.
		light.visible = not required or remaining > 0
		if light.shadow_enabled:
			remaining -= 1

func _process(delta: float) -> void:
	_light_clock += delta
	if _light_clock >= 0.6:
		_light_clock = 0.0
		update_light_budget()

func snapshot() -> Dictionary:
	var result: Dictionary = PROFILES[profile_index].duplicate(true)
	result["directional_shadows_enabled"] = sun.shadow_enabled
	result["planar_reflection_enabled"] = water.enabled
	result["actual_reflection_size"] = [water.reflection_viewport.size.x, water.reflection_viewport.size.y]
	result["actual_ssao"] = environment.ssao_enabled
	result["actual_ssr"] = environment.ssr_enabled
	result["hardware_raytracing_effect"] = false
	return result
