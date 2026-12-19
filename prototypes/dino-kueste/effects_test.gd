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
	# Parse shader sources on the CI headless path too. WebGL smoke tests
	# exercise the translated GLSL separately.
	var seen:=[]
	for material in effects._materials:
		if material.shader not in seen:
			seen.append(material.shader)
			check(material.shader.get_shader_uniform_list().size()>=5,"shader interface")
	check(world.get_node("Lava").material_override==effects._vista[1],"flowing lava")
	check(world.get_node("Caldera").material_override==effects._vista[2],"volcano shimmer")
	check(effects._pools.size()==3 and effects.get_node("FallingWater").mesh.get_aabb().size.y>8.0,"cascades")
	check(effects._fronds!=null and effects._tufts[0].mesh.get_faces().size()>6500,"fronds and blooms")
	effects.thunder=.82
	effects.wind=-.61
	effects.butterfly=Vector3(-.6,4.1,-163)
	effects.update(.04,163.,Island.center(163.),3.,.0,1.,.0)
	check(effects._insect.visible and effects._insect.position==effects.butterfly,"butterfly at basket")
	check(effects._bolt.visible and is_equal_approx(effects._ground.get_shader_parameter("flash"),.82),"visible lightning")
	check(is_equal_approx(effects._drizzle.get_shader_parameter("breeze"),-.61) and is_equal_approx(effects._water.get_shader_parameter("breeze"),-.61),"shared signed gust")
	effects.reset()
	effects.storm=0
	check(not effects._bolt.visible and not effects._insect.visible and effects.wind==0,"reset sky")
	effects.contact(Vector3(.0,2.,-92),.88,5.1)
	effects.update(.04,92.,Island.center(92.),.0,.62,1.,.0)
	check(effects._fog.visible_instance_count>=4,"translucent clay spray")
	var young_count:=effects._fog.visible_instance_count
	for i in 16: effects.update(.04,92.,Island.center(92.),.0,.62,1.,.0)
	check(effects._fog.visible_instance_count<young_count,"clay spray dissipates")
	effects.reset()
	effects.puff=1
	effects.puff_at=Vector3(.4,4.,-200.)
	effects.puff_toward=Vector3(1.6,4.,-200.)
	effects.update(.04,200.,.0,.0,.0,1.,.0)
	check(effects._fog.visible_instance_count>=2 and effects._sparks.visible_instance_count>=2,"sneeze droplets and vapor")
	check(effects._pool[0].pos.x>effects.puff_at.x,"sneeze follows snout")
	for i in 70: effects.update(.04,200.,.0,.0,.0,1.,.0)
	check(effects._active<=44,"bounded mobile puff pool")
	effects.reset()
	effects.thunder=.7
	effects.storm=.84
	effects.update(.04,98.,.0,.0,.0,1.,.0)
	effects.set_quality(2)
	check(effects._rain[2].visible,"more rain in ultra")
	effects.reduced=true
	effects.set_quality(1)
	effects.update(.04,98.,.0,.0,.0,1.,.0)
	check(not effects._bolt.visible and effects._ground.get_shader_parameter("flash")==.0,"reduced lightning")
	check(not effects._rain[0].visible and not effects._rays[0].visible,"reduced motion")
	effects.reset()
	check(effects._active==0 and effects._trample_map.get_pixel(floori(4.*(Island.center(20.)+16.)),80).r==0.,"restart")
	if failures==0:print("EFFECTS OK · waves, falls, flora, wind, magma, clay, butterfly, sneeze, reduced motion")
	quit(1 if failures>0 else 0)
