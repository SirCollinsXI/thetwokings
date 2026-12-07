shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_schlick_ggx;

// The only environment reflection comes from a second scene view. This is a
// planar approximation with wave distortion, not ray tracing or a fluid solver.
// The viewport is an LDR color image, so Forward+ must decode it as source color.
uniform sampler2D planar_scene : source_color, filter_linear, repeat_disable;
uniform mat4 reflected_view_projection;
uniform vec2 reflection_texel_size = vec2(0.0015625, 0.0027778);
uniform float time_seconds = 0.0;
uniform float water_plane_height = 0.0;
uniform float reflection_enabled = 1.0;
uniform int detail_level : hint_range(0, 2) = 1;
uniform float reflection_strength : hint_range(0.0, 1.0) = 0.86;
uniform vec3 deep_water : source_color = vec3(0.018, 0.105, 0.125);
uniform vec3 contact_water : source_color = vec3(0.028, 0.145, 0.145);
uniform vec3 foam_color : source_color = vec3(0.28, 0.36, 0.33);

varying vec3 world_position;

// Return height and its analytic X/Z derivatives. The long waves affect real
// mesh vertices; smaller fragment waves only alter the surface lighting.
vec3 wave(vec2 p, vec2 direction, float frequency, float amplitude, float speed) {
    float phase = dot(p, direction) * frequency + time_seconds * speed;
    return vec3(sin(phase) * amplitude, direction * (cos(phase) * amplitude * frequency));
}

vec3 swells(vec2 p) {
    return wave(p, vec2(0.93, 0.3676), 0.42, 0.070, 0.65)
        + wave(p, vec2(-0.32, 0.9474), 0.82, 0.038, 0.89)
        + wave(p, vec2(0.72, -0.6940), 1.57, 0.018, 1.15);
}

float rectangle_distance(vec2 p, vec2 center, vec2 half_size) {
    vec2 d = abs(p - center) - half_size;
    return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
}

// Authored contact coordinates for the existing quay, not automatic shoreline
// detection. Distances are in metres and follow harbour_builder.gd's geometry.
vec3 nearest_pile(vec2 p) {
    float quay_x = clamp(floor(p.x / 2.8 + 0.5), -3.0, 3.0) * 2.8;
    vec2 quay_offset = p - vec2(quay_x, -4.3);
    float quay_distance = length(quay_offset) - 0.19;
    float pier_x = abs(p.x - 7.05) < abs(p.x - 9.95) ? 7.05 : 9.95;
    float pier_z = -4.3;
    if (abs(p.y + 7.2) < abs(p.y - pier_z)) { pier_z = -7.2; }
    if (abs(p.y + 10.0) < abs(p.y - pier_z)) { pier_z = -10.0; }
    if (abs(p.y + 12.7) < abs(p.y - pier_z)) { pier_z = -12.7; }
    vec2 pier_offset = p - vec2(pier_x, pier_z);
    float pier_distance = length(pier_offset) - 0.22;
    vec2 offset = quay_distance < pier_distance ? quay_offset : pier_offset;
    return vec3(min(quay_distance, pier_distance), offset / max(length(offset), 0.001));
}

void vertex() {
    vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
    vec3 swell = swells(wp.xz);
    VERTEX.y += swell.x;
    NORMAL = normalize(vec3(-swell.y, 1.0, -swell.z));
    world_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
    vec2 p = world_position.xz;
    vec3 view_vector = CAMERA_POSITION_WORLD - world_position;
    float view_distance = length(view_vector);
    vec3 view_direction = view_vector / max(view_distance, 0.001);
    vec2 slope = swells(p).yz;

    // Fade unresolved normal frequencies before they become distant shimmer.
    float footprint = max(length(dFdx(p)), length(dFdy(p)));
    float detail_fade = 1.0 - smoothstep(25.0, 85.0, view_distance);
    slope += wave(p, vec2(0.58, 0.8146), 3.4, 0.008, 1.43).yz
        * detail_fade * (1.0 - smoothstep(0.18, 0.7, footprint));
    if (detail_level >= 1) {
        slope += wave(p, vec2(-0.87, 0.4931), 7.1, 0.005, 1.90).yz
            * detail_fade * (1.0 - smoothstep(0.08, 0.32, footprint));
        slope += wave(p, vec2(0.35, -0.9367), 13.6, 0.0024, 2.70).yz
            * detail_fade * (1.0 - smoothstep(0.04, 0.16, footprint));
    }
    if (detail_level >= 2) {
        slope += wave(p, vec2(-0.16, -0.9871), 25.2, 0.0009, 3.40).yz
            * detail_fade * (1.0 - smoothstep(0.02, 0.085, footprint));
    }

    float quay_distance = rectangle_distance(p, vec2(0.0, 4.0), vec2(9.0, 8.0));
    float pier_distance = rectangle_distance(p, vec2(8.5, -8.5), vec2(1.5, 4.5));
    vec3 pile = nearest_pile(p);
    float shore_distance = max(min(min(quay_distance, pier_distance), pile.x), 0.0);
    float pile_distance = max(pile.x, 0.0);
    if (detail_level >= 1) {
        // A small local disturbance around static piles; it exerts no forces.
        float phase = pile_distance * 16.0 - time_seconds * 1.5;
        float ring_gradient = 0.006 * exp(-pile_distance * 3.0)
            * (16.0 * cos(phase) - 3.0 * sin(phase));
        slope += pile.yz * ring_gradient * detail_fade;
    }

    vec3 normal_world = normalize(vec3(-slope.x, 1.0, -slope.y));
    NORMAL = normalize((VIEW_MATRIX * vec4(normal_world, 0.0)).xyz);
    float normal_view = clamp(dot(normal_world, view_direction), 0.0, 1.0);
    // Air/water normal-incidence reflectance is about 2%; keep one bounded mix.
    float fresnel = 0.0204 + 0.9796 * pow(1.0 - normal_view, 5.0);
    float reflected_amount = 0.0;
    vec3 reflection = vec3(0.0);
    if (reflection_enabled > 0.5) {
        // Perturb in world metres before projection, so camera rotation does
        // not rotate the distortion into the wrong texture axis.
        vec2 warped_position = p + normal_world.xz * clamp(view_distance * 0.025, 0.12, 0.8);
        vec4 projected = reflected_view_projection
            * vec4(warped_position.x, water_plane_height, warped_position.y, 1.0);
        vec2 uv = projected.xy / max(projected.w, 0.0001) * 0.5 + 0.5;
        // Matches Camera3D.unproject_position()/viewport_size on the CPU.
        uv.y = 1.0 - uv.y;
        float edge_distance = min(min(uv.x, uv.y), min(1.0 - uv.x, 1.0 - uv.y));
        float coverage = smoothstep(0.0, 0.025, edge_distance) * step(0.0001, projected.w);
        uv = clamp(uv, reflection_texel_size, vec2(1.0) - reflection_texel_size);
        reflection = texture(planar_scene, uv).rgb;
        if (detail_level >= 1) {
            // A small explicit filter works on both renderer paths, without
            // assuming that the viewport texture provides mipmaps.
            vec2 blur = reflection_texel_size * (0.65 + 0.6 * (1.0 - detail_fade));
            reflection = reflection * 0.5
                + texture(planar_scene, uv + blur).rgb * 0.25
                + texture(planar_scene, uv - blur).rgb * 0.25;
        }
        reflected_amount = fresnel * reflection_strength * coverage;
    }

    float patch = 0.5 + 0.25 * sin(p.x * 3.1 + p.y * 1.7 + time_seconds * 0.4)
        + 0.25 * sin(p.x * 7.9 - p.y * 4.6 - time_seconds * 0.6);
    float contact = 1.0 - smoothstep(0.0, 1.1, shore_distance);
    float foam = (1.0 - smoothstep(0.025, 0.34, shore_distance))
        * smoothstep(0.48, 0.83, patch) * 0.32;
    float color_variation = 0.92 + 0.08 * sin(p.x * 0.21 + p.y * 0.16 + time_seconds * 0.08);
    vec3 body_color = mix(deep_water, contact_water, contact * 0.65) * color_variation;
    body_color *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.12, shore_distance));
    body_color = mix(body_color, foam_color, foam);
    reflected_amount *= 1.0 - foam;

    ALBEDO = body_color * (1.0 - reflected_amount);
    EMISSION = reflection * reflected_amount;
    METALLIC = 0.0;
    ROUGHNESS = mix(0.22, 0.34, 1.0 - detail_fade) + foam * 0.3;
    // Prevent sky/probe/SSR reflection from being added on top of planar_scene.
    // Direct light glints below are calculated separately and receive shadows.
    SPECULAR = 0.0;
}

void light() {
    float normal_light = max(dot(NORMAL, LIGHT), 0.0);
    float normal_view = max(dot(NORMAL, VIEW), 0.001);
    DIFFUSE_LIGHT += normal_light * ATTENUATION * LIGHT_COLOR / PI;

    // A water dielectric GGX lobe for actual scene lights. SPECULAR=0 above
    // suppresses the engine's *environment* lobe, not this explicit direct one.
    vec3 half_vector = LIGHT + VIEW;
    vec3 halfway = half_vector / max(length(half_vector), 0.0001);
    float normal_half = max(dot(NORMAL, halfway), 0.0);
    float view_half = max(dot(VIEW, halfway), 0.0);
    float alpha = ROUGHNESS * ROUGHNESS;
    float alpha_squared = alpha * alpha;
    float denominator = normal_half * normal_half * (alpha_squared - 1.0) + 1.0;
    float distribution = alpha_squared / max(PI * denominator * denominator, 0.00001);
    float k = (ROUGHNESS + 1.0) * (ROUGHNESS + 1.0) * 0.125;
    float visibility_view = normal_view / (normal_view * (1.0 - k) + k);
    float visibility_light = normal_light / (normal_light * (1.0 - k) + k);
    float fresnel = 0.0204 + 0.9796 * pow(1.0 - view_half, 5.0);
    float specular = distribution * visibility_view * visibility_light * fresnel
        / max(4.0 * normal_view, 0.001);
    SPECULAR_LIGHT += specular * SPECULAR_AMOUNT * ATTENUATION * LIGHT_COLOR;
}
