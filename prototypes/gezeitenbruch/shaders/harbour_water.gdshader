shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

// Real second scene view, not a painted reflection and not hardware ray tracing.
uniform sampler2D planar_scene : filter_linear, repeat_disable;
uniform mat4 reflected_view_projection;
uniform float time_seconds = 0.0;
uniform float water_plane_height = 0.0;
uniform float reflection_enabled = 1.0;
uniform vec3 deep_water : source_color = vec3(0.025, 0.115, 0.145);
varying vec3 world_position;
varying vec3 world_normal;

float wave_height(vec2 p) {
    return sin(dot(p, vec2(0.8, 0.6)) * 1.9 + time_seconds * 1.4) * 0.045
        + sin(dot(p, vec2(-0.4, 0.91)) * 4.1 + time_seconds * 1.9) * 0.018;
}
void vertex() {
    vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
    float h = wave_height(wp.xz);
    float dx = (wave_height(wp.xz + vec2(0.025, 0.0)) - h) / 0.025;
    float dz = (wave_height(wp.xz + vec2(0.0, 0.025)) - h) / 0.025;
    VERTEX.y += h;
    NORMAL = normalize(vec3(-dx, 1.0, -dz));
    world_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
    world_normal = normalize(MODEL_NORMAL_MATRIX * NORMAL);
}
void fragment() {
    vec3 view_direction = normalize(CAMERA_POSITION_WORLD - world_position);
    float fresnel = 0.05 + 0.85 * pow(1.0 - clamp(dot(world_normal, view_direction), 0.0, 1.0), 4.0);
    vec4 projected = reflected_view_projection * vec4(world_position.x, water_plane_height, world_position.z, 1.0);
    vec2 uv = projected.xy / max(projected.w, 0.0001) * 0.5 + 0.5;
    uv.y = 1.0 - uv.y;
    uv += world_normal.xz * 0.014;
    float inside = step(0.002, uv.x) * step(uv.x, 0.998) * step(0.002, uv.y) * step(uv.y, 0.998) * step(0.0, projected.w);
    vec3 reflection = texture(planar_scene, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
    float reflected_amount = fresnel * inside * reflection_enabled;
    float small_ripple = sin(world_position.x * 17.0 + time_seconds * 2.0) * sin(world_position.z * 13.0 - time_seconds);
    ALBEDO = deep_water * (1.0 - reflected_amount) + vec3(0.015) * max(0.0, small_ripple);
    EMISSION = reflection * reflected_amount;
    METALLIC = 0.0;
    ROUGHNESS = 0.14 + small_ripple * 0.025;
    SPECULAR = 0.5;
}
