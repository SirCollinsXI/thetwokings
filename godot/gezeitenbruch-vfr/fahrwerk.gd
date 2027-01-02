extends Node3D
# The browser owns the race clock. Sample its road at fixed stations in front
# of the rider and let the camera mount absorb short wheel impulses.
const SLICES := 65
const STEP := 16.0
const FOCAL := 86.0
const DT := 1.0 / 120.0
@onready var cam: Camera3D = $Kamera
@onready var surface: MeshInstance3D = $Fahrbahn
var road := ShaderMaterial.new()
var bridge
var frame := -1
var last_tick := -1
var sag := 0.0
var rate := 0.0
var sweep := PackedFloat32Array()

func _ready() -> void:
 get_viewport().transparent_bg = true
 cam.set_perspective(rad_to_deg(2.0 * atan(108.0 / FOCAL)), 1.0, 1300.0)
 cam.position = Vector3(0, 72, FOCAL)
 road.shader = preload("res://asphalt.gdshader")
 surface.mesh = road_mesh()
 surface.material_override = road
 surface.custom_aabb = AABB(Vector3(-3000, -250, -1100), Vector3(6000, 500, 1200))
 sweep.resize(SLICES)
 if OS.has_feature("web"):
  bridge = JavaScriptBridge.get_interface("window")
  RenderingServer.render_loop_enabled = false
  bridge.terrainReady = true
 else:
  # Offline preview in the Godot editor.
  road.set_shader_parameter("way", Vector4(1900.0, 0, 0, 1))
  road.set_shader_parameter("sweep", sweep)

func road_mesh() -> ArrayMesh:
 # Cross-section in world space. Duplicate x for the faces of the barrier.
 var section := [-2800,-740,-534,-492,-488,-342,-201,-196,-164,-159,-159,-151,-151,-146,-137,-2,
  2,137,146,151,151,159,159,164,196,360,680,2800]
 var verts := PackedVector3Array()
 var idx := PackedInt32Array()
 var width := section.size()
 for i in SLICES:
  for j in width:
   var top := j == 10 or j == 11 or j == 20 or j == 21
   verts.append(Vector3(section[j], 16.0 if top else 0.0, 64.0-i*STEP))
   if j and i:
    var k := i*width+j
    idx.append_array(PackedInt32Array([k-width-1,k-width,k,k-width-1,k,k-1]))
 var arrays := []
 arrays.resize(Mesh.ARRAY_MAX)
 arrays[Mesh.ARRAY_VERTEX] = verts
 arrays[Mesh.ARRAY_INDEX] = idx
 var mesh := ArrayMesh.new()
 mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
 return mesh

func _process(_delta: float) -> void:
 if not bridge:
  return
 var s = bridge.trackFrame
 if s == null or int(s.id) == frame:
  return
 frame = int(s.id)
 var tick := int(s.tick)
 var target := clampf(float(s.nod)*92.0-float(s.travel)*138.0,-7.0,7.0)
 if last_tick < 0 or tick < last_tick or tick - last_tick > 36:
  sag = target
  rate = 0.0
 else:
  for i in range(tick-last_tick):
   rate += ((target-sag)*260.0-23.0*rate)*DT
   sag += rate*DT
 last_tick = tick
 var path = s.curve
 for i in SLICES:
  sweep[i] = path[i]
 var dy := sag if s.motion else 0.0
 # Share the exact perspective of the sprite layer. Setting both FOV and
 # distance to the tyre plane keeps the scale at z = 0 invariant.
 var lens := clampf(float(s.focal), 23., 86.)
 cam.fov = rad_to_deg(2.0 * atan(108.0 / lens))
 cam.position.z = lens
 cam.position.y = float(s.height) + dy
 road.set_shader_parameter("viaduct", bool(s.west))
 road.set_shader_parameter("dry_track", Vector2(s.dryLane, s.wetness))
 road.set_shader_parameter("offset",Vector2((float(s.pivot)-192.0)/192.0,(float(s.horizon)-108.0)/108.0))
 road.set_shader_parameter("way",Vector4(s.d,s.rain,s.bridge,s.scenic))
 road.set_shader_parameter("gates",Vector4(s.town,s.motorway,s.hills,s.bore))
 road.set_shader_parameter("sweep",sweep)
 bridge.sag = dy
 RenderingServer.force_draw()
 bridge.terrainFrame = frame
