extends SceneTree
# Contact and weather regressions run without a renderer. The separate WebGL
# test checks the actual shaders and phone layout.
const Island=preload("res://world.gd")
const Effects=preload("res://elements.gd")
var failures:=0

func _initialize():
	call_deferred("_test")

func check(valid:bool,label:String):
	if valid:return
	failures+=1
	printerr("FAIL effects · ",label)

func _test():
	var world:=Island.new()
	root.add_child(world)
	var effects:=Effects.new()
	root.add_child(effects)
	var water:MeshInstance3D=world.get_node("Lagoon")
	var base_vertices:=water.mesh.get_surface_count()
	effects.setup(world,0)
	check(base_vertices==water.mesh.get_surface_count() and water.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX].size()>7500,"indexed ford")
	check(world.get_node("Wet road 1").material_override==effects._ground,"clay shader")
	var x:=Island.center(65.0)+8.
	var at:=Vector3(x,Island.surface(65.,x),-65.)
	effects.dirt=.87
	effects.contact(at,0,6.,.2)
	effects.contact(at,0,6.,1.)
	check(effects._drops[1].w>effects._drops[0].w and effects._drops[0].w>0,"pressure-dependent footfalls")
	effects.update(.04,65.,x,6.,0.,1.,.1)
	check(effects._rings.visible_instance_count==2 and effects._plume>.5,"ripple and silt")
	effects.contact(Vector3(Island.center(20.)+4.,3.,-20.),0.,3.4)
	check(effects._flattened,"grass bends underfoot")
	effects.storm=1.
	effects.dirt=0.
	for i in 200: effects.update(.02,92.,Island.center(92.),3.,.85,1.,.0)
	check(effects._drops.count(Vector4.ZERO)==6 and effects._plume==0.,"water calms after passing")
	check(effects._rain[0].visible and not effects._rain[1].visible,"mobile storm")
	effects.set_quality(2)
	check(effects._rain[2].visible,"more rain in ultra")
	effects.reduced=true
	effects.set_quality(1)
	check(not effects._rain[0].visible and not effects._rays[0].visible,"reduced motion")
	effects.reset()
	check(effects._active==0 and effects._trample_map.get_pixel(floori(4.*(Island.center(20.)+16.)),80).r==0.,"restart")
	if failures==0:print("EFFECTS OK · waves, silt, trampled grass, rain, reduced motion")
	quit(1 if failures>0 else 0)
