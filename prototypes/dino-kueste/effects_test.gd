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
	_test_atmosphere(effects)
	if failures==0:print("EFFECTS OK · weather, flowers, sneeze, 12 light/route pairs, grass regrowth, plankton, flock & migration")
	quit(1 if failures>0 else 0)

func _test_atmosphere(effects):
	var sun:=DirectionalLight3D.new()
	var rim:=DirectionalLight3D.new()
	var sky:=ProceduralSkyMaterial.new()
	var scene:=Environment.new()
	effects.reduced=false
	effects.storm=0
	for route in 3:
		for period in 4:
			effects.configure(route,period,route*4+period)
			effects.reset()
			effects.light(scene,sky,sun,rim,0,0)
			var from:=sun.rotation_degrees
			var zenith:=sky.sky_top_color
			effects.light(scene,sky,sun,rim,200,0)
			check(from.distance_to(sun.rotation_degrees)>2.0 and zenith!=sky.sky_top_color,"sun and atmosphere evolve")
			check(sun.light_energy>.34 and rim.visible,"finale rim light")
			check((effects._water.get_shader_parameter("night")>0)==(period==3),"plankton shader")
			check(effects._stars.visible==(period==3),"night sky")
			var dye:Vector3=effects._ground.get_shader_parameter("dye")
			check((dye==Vector3.ONE)==(route==0),"trail palette")
	sun.free()
	rim.free()
	effects.configure(0,0,42)
	effects.reset()
	var x:=Island.center(20.)+4.
	var spot:=Vector3(x,Island.surface(20.,x),-20.)
	effects.contact(spot,0,4)
	var col:=floori(4.*(x+12.))
	check(effects._trample_map.get_pixel(col,80).r>.96,"foot flattens grass")
	for i in 36: effects.update(.1,19.,1.,4.,.0,1.,.0)
	var halfway:float=effects._trample_map.get_pixel(col,80).r
	check(halfway>.05 and halfway<.95,"gradual grass recovery")
	for i in 31: effects.update(.1,19.,1.,4.,.0,1.,.0)
	check(effects._trample_map.get_pixel(col,80).r==0. and effects._regrowth.is_empty(),"grass grows back")
	for grade in 3:
		effects.set_quality(grade)
		effects.configure(grade,grade,grade+101)
		effects.reset()
		effects.update(.04,effects._lift_at-10.,1.,7.,.0,1.,.0)
		check(effects.flock>.8 and effects._birds.visible_instance_count==8+4*grade,"a fast approach starts the flock")
		for i in 72: effects.update(.1,32.,1.,4.,.0,1.,.0)
		check(effects.flock==0. and effects._birds.visible_instance_count==0,"birds have left")
		check(effects._migration.visible_instance_count==6,"hill and ford grazers")
		effects.update(.04,effects._crossing-21.,1.,6.,.0,1.,.0)
		check(effects.herd>.4 and effects._migration.visible_instance_count==effects._herd_count,"active crossing")
		var before:float=effects._march
		effects.update(.04,effects._crossing-25.,1.,1.,.0,1.,.0)
		check(effects._march>=before,"herd never reverses")
		effects.update(.04,effects._crossing-7.5,1.,9.,.0,1.,.0)
		for point:Vector4 in effects._family:
			if point.x==200.:continue
			check(point.x-Island.center(-point.y)<-11.,"fast rider clears last calf")
		effects.reduced=true
		effects.update(.04,114.,1.,4.,.0,1.,.0)
		check(effects._birds.visible_instance_count==0 and effects._migration.visible_instance_count==0 and not effects._on_shore,"reduced animation hides wildlife and shadows")
		effects.reduced=false
