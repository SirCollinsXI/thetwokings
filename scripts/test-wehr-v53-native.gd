# Native companion to the Chromium/WebKit tests. See docs/wehr-v53-native-audit.md.
# Run with the assembled V53 PCK as --main-pack and a new, isolated XDG_DATA_HOME.
extends SceneTree

func require(condition: bool, message: String) -> bool:
    if not condition:
        printerr("V53 native FAIL: ", message)
        quit(1)
    return condition

func _initialize() -> void:
    var data = OS.get_environment("DINO_NATIVE_TEST_DATA").simplify_path().trim_suffix("/")
    if not require(data.is_absolute_path() and data == OS.get_environment("XDG_DATA_HOME").simplify_path().trim_suffix("/"),
            "Set DINO_NATIVE_TEST_DATA and XDG_DATA_HOME to the same new test directory."):
        return
    if not require(OS.get_user_data_dir().simplify_path().begins_with(data + "/"),
            "Godot user data must be inside the explicit test directory."):
        return
    for suffix in ["", ".bak", ".new"]:
        if not require(not FileAccess.file_exists("user://dino-expedition.save" + suffix),
                "Refusing to overwrite an existing save; use a fresh test directory."):
            return
    call_deferred("run")

func touch(index: int, position: Vector2, pressed: bool) -> void:
    var event = InputEventScreenTouch.new()
    event.index = index
    event.position = position
    event.pressed = pressed
    Input.parse_input_event(event)
    Input.flush_buffered_events()

func drag(index: int, position: Vector2, relative: Vector2) -> void:
    var event = InputEventScreenDrag.new()
    event.index = index
    event.position = position
    event.relative = relative
    Input.parse_input_event(event)
    Input.flush_buffered_events()

func run() -> void:
    var mobile = load("res://mobile_play_input.gd")
    mobile.touch_device_checked = true
    mobile.touch_device = true
    mobile.touch_playing = true
    root.size = Vector2i(844, 390)
    root.content_scale_size = Vector2i(1440, 900)
    root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
    root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_EXPAND
    var scene = load("res://wehr.tscn").instantiate()
    root.add_child(scene)
    current_scene = scene
    await process_frame
    scene._begin_campaign()
    await process_frame
    await process_frame
    var hud = root.get_node("MobileHUD")
    # Isolate camera ownership from collision/physics timing in the headless run.
    # Movement itself is checked by the browser test.
    scene.player.set_physics_process(false)
    if not require(hud.surface.visible and mobile.playing(), "Real scene and touch controls must be active."):
        return
    var scale_x: float = hud.surface.size.x / float(root.size.x)
    var start_yaw: float = scene.player.rotation.y
    var previous = Vector2.ZERO
    for point in [[0, 72, 318], [1, 495, 152]]:
        previous = Vector2(point[1], point[2])
        touch(point[0], previous, true)
        await process_frame
    if not require(hud.owned.get(0) == "move" and hud.owned.get(1) == "look", "Each finger must own its own control."):
        return
    var steps: Array = []
    for i in range(1, 5):
        for point in [[0, 72, 318 - i * 13], [1, 495 + i * 22, 152 + i * 2]]:
            var position = Vector2(point[1], point[2])
            var before: float = scene.player.rotation.y
            # Reproduce the web engine's changedTouches-index relative mismatch.
            # The HUD must use the position belonging to the look finger instead.
            drag(point[0], position, position - previous)
            previous = position
            await process_frame
            if point[0] == 0:
                if not require(absf(scene.player.rotation.y - before) < 0.000001, "Joystick-only movement rotated the camera."):
                    return
            else:
                var expected: float = start_yaw - i * 22.0 * scale_x * 0.0022
                if not require(absf(scene.player.rotation.y - expected) < 0.00001, "Look angle differs from its own finger travel."):
                    return
                steps.append(scene.player.rotation.y)
    touch(0, Vector2(72, 266), false)
    touch(1, Vector2(583, 160), false)
    await process_frame
    if not require(hud.owned.is_empty() and mobile.movement == Vector2.ZERO, "Released fingers must release their controls."):
        return
    var yaw: float = scene.player.rotation.y
    if not require(scene.save_wehr_checkpoint(), "Checkpoint write failed."):
        return
    var save = load("res://sami_checkpoint.gd")
    var saved: Dictionary = save.load_slot()
    if not require(saved.get("wehr", {}).get("yaw") == yaw, "Saved yaw does not round-trip exactly."):
        return
    scene._load_saved_game()
    await process_frame
    if not require(scene.player.rotation.y == yaw, "Loading the real scene changed its saved yaw."):
        return
    touch(7, Vector2(520, 150), true)
    await process_frame
    drag(7, Vector2(602, 150), Vector2(82, 0))
    await process_frame
    touch(7, Vector2(602, 150), false)
    await process_frame
    var after_load: float = scene.player.rotation.y
    if not require(absf(after_load - (yaw - 82.0 * scale_x * 0.0022)) < 0.00001,
            "A new look finger after loading must start at its own press position."):
        return
    print("V53 native PASS ", JSON.stringify({
        "viewport": [hud.surface.size.x, hud.surface.size.y], "css": [844, 390],
        "steps": steps, "swipe_88_yaw": yaw, "expected_88_yaw": start_yaw - 88.0 * scale_x * 0.0022,
        "saved_yaw": saved.wehr.yaw, "after_load_82_yaw": after_load,
        "save_path": ProjectSettings.globalize_path(save.PATH)
    }))
    quit(0)
