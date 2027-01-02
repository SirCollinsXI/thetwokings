extends SceneTree
# Contact and load-path regression tests for the island.
const Island=preload("res://world.gd")
const STEP:=1.0/60
var failures:=0
var world:=Island.new()

func _initialize():
	call_deferred("_test")

func check(valid:bool,label:String):
	if valid: return
	printerr("FAIL · ",label)
	failures+=1

func _test():
	root.add_child(world)
	world.set_process(false)
	for p in [[24,0,"sand"],[40,0,"gravel"],[72,0,"rock"],[72,8,"water"],[90,1,"clay"],[90,3,"sand"],[140,0,"bridge"],[165,-3,"ice"],[165,0,"sand"]]:
		check(Island.material_at(p[0],Island.center(p[0])+p[1])==p[2],p[2])
	check(world.coconut.distance_to(Island._path(31)+Vector3.UP*5.8)<.001,"coconut at crown")
	check(world.branch_at(159,Island.center(159)+1.4)!=Vector3.ZERO,"reachable branch")
	check(world.branch_at(159,Island.center(159))==Vector3.ZERO,"branch clears middle")
	# Mucky steps are load-dependent, displace clay and hold rainwater
	# locally. The water surface must never become solid ground.
	var x:=Island.center(91.0)-1.0
	var dry:=world.floor_at(91.0,x)
	world.rain=1.0
	for tick in 15: world._process(STEP)
	check(world.puddle_depth(91.0,x)==0,"level ground drains")
	world.dig(91.0,x,.32)
	var soft:=world.floor_at(91.0,x)
	world.dig(91.0,x,.94)
	var deep:=world.floor_at(91.0,x)
	var raised:=false
	for rut in world._ruts: raised=raised or rut<0
	check(deep+.03<soft and soft<dry and raised,"deep compacted core and displaced rim")
	for tick in 56: world._process(STEP)
	var depth:=world.puddle_depth(91.0,x)
	check(depth>.025 and depth<dry-deep and world.floor_at(91.0,x)==deep,"rain fills the actual depression")
	check(world._pool.visible and world._liquid.get_surface_count()==1 and world.puddle_depth(91.0,x+1.4)==0,"isolated pool footprint")
	world.dig(91.0,x,1.0)
	check(world.puddle_depth(91.0,x)<depth*.6,"water displaced by new step")
	world.rain=0.0
	for tick in 720: world._process(STEP)
	check(world.puddle_depth(91.0,x)<.001 and not world._pool.visible,"rain drains without erasing footprint")
	world.set_cargo(false)
	check(world._wells.is_empty() and world._cells.is_empty() and world.floor_at(91.0,x)==dry,"rain and mud reset")
	var pebble:=Vector4.ZERO
	for bucket in world._gravel.values():
		for stone:Vector4 in bucket:
			if stone.w>pebble.w: pebble=stone
	check(is_equal_approx(world.foot_obstacle(pebble.y,pebble.x),pebble.w) and world.foot_obstacle(15,0)==0,"gravel corresponds to actual stones")
	var young:Dictionary
	for d in world.dangers:
		if d.get("sapling",false): young=d
	world.strike(world.dangers.find(young),4.4)
	world.strike(world.dangers.find(world._trunk),4.4)
	for tick in 8: world._process(STEP)
	check(young.bend.length()>world._trunk.bend.length()*3.0 and young.s>39.0,"impact direction and trunk compliance")
	var hinge:Vector3=world._branch.node.to_global(world._branch.joint)
	check(hinge.distance_to(world._trunk.node.to_global(Vector3.UP*3.7))<.001,"branch follows moving socket")
	world.wind=-.85
	for tick in 200: world._process(STEP)
	check(young.bend.x<-.03 and young.bend.x<world._trunk.bend.x,"crosswind and elastic recovery")
	world.wind=0
	world.set_cargo(false)
	var twig:=world.dangers.find(world._branch)
	world.strike(twig,3.55)
	check(not world._branch.spent and world._branch.fatigue>0,"first impact leaves weakened hanging limb")
	world.strike(twig,3.55)
	check(world._branch.spent and world._debris.size()==7,"repeated loading fractures branch")
	world.set_cargo(false)
	check(world._branch.fatigue==0 and young.bend==Vector2.ZERO,"flex reset")
	var kinds:={}
	for i in world.dangers.size():
		var e:=world.dangers[i]
		kinds[e.kind]=i
		if e.kind=="fence":
			world.strike(i,1)
			check(not e.spent,"slow nudge")
		world.strike(i,6.0)
	check(world.branch_at(159,Island.center(159)+1.4)==Vector3.ZERO,"branch broken")
	check(world._debris.size()==19,"finite splinter and leaf pool")
	for tick in 240: world._process(STEP)
	var rock:=world.dangers[kinds.rock]
	check(rock.node.position.distance_to(rock.home)>1 and not world._rock_rolling,"rolling boulder")
	check(world.dangers[kinds.fence].spent and world.dangers[kinds.bush].spent and world._debris.is_empty(),"debris settled")
	check(not world.dangers[kinds.tree].spent and is_zero_approx(world.dangers[kinds.tree].node.rotation.z),"sturdy tree")
	world.set_cargo(false)
	for e in world.dangers:
		check(e.node.position==e.home and not e.spent and e.node.visible,"obstacle reset")
	var side:float=2.1
	world.bridge(135.49,.78,side,Vector4(85,92,81,69))
	for tick in 120: world._process(STEP)
	var left:=world.floor_at(135.4,Island.center(135.4)-3)
	var right:=world.floor_at(135.4,Island.center(135.4)+3)
	check(left>right and world._fix==0,"loaded right bank deflects further")
	check(world._boards.instance_count==52 and world._reaction.size()==14,"boards and piles")
	var initial:=world._reaction[6]
	var tension:=0.0
	for rope in world._cable: tension=maxf(tension,rope.length())
	check(tension>.01,"load transferred through cable")
	world.break_board()
	var largest_error:=0.0
	for tick in 140:
		world._process(STEP)
		var total:=0.0
		for reaction in world._reaction: total+=reaction.dot(Vector2.ONE)
		largest_error=maxf(largest_error,absf(total-31.0*.78))
	check(largest_error<.001,"load conserved at failure")
	check(world._reaction[6].y<initial.y and world._drop>.25 and world._repair.visible,"failed joint and repair")
	for i in 52:
		var pose:=world._board_pose(i)
		check(pose.is_finite() and pose.basis.determinant()>.99,"board transform")
		if i<51:
			var next:=world._board_pose(i+1)
			check((pose*(Vector3.FORWARD*.25)).distance_to(next*(Vector3.BACK*.25))<.001,"connected boards")
	world.bridge(152,0)
	for tick in 300: world._process(STEP)
	check(world._fix<=0 and not world._repair.visible and world._bridge_idle,"repair and unload")
	world.bridge(133.99,1.0,0,Vector4(220,0,0,0))
	check(world._fix>0,"local overload")
	world.set_cargo(false)
	check(world._bend==0 and world._fix==0 and world._board_load[25]==Vector2.ZERO,"deck reset")
	world.bridge(135,.6,0,Vector4(100,0,0,0),PI)
	check(world._board_load[24].y>world._board_load[24].x and world._board_load[27]==Vector2.ZERO,"return crossing")
	_routes()
	if failures==0: print("WORLD OK · eight surfaces / three routes / submerged tracks / impact mass / windfall / shortcut / tide / bridge")
	quit(1 if failures>0 else 0)

func _routes() -> void:
	world.set_cargo(false)
	var x:=Island.center(91.)-1.
	world.configure_route(1,1)
	var link:=world.dangers
	check(world.route_ideal(74.)< -1. and world.route_ideal(100.)>1.5,"jungle line through grove")
	world.dig(91.,x,.88)
	var old:=world.track_at(91.,x).x
	var tracks:=world.track_data()
	check(old>.05 and tracks.length()<3500,"compact track record")
	world.set_cargo(false)
	world.configure_route(1,3,tracks)
	check(world.track_at(91.,x).x<old and absf(world.track_at(91.,x).x-.68*old)<.001,"partially weathered track")
	world.rain=1.
	for tick in 78: world._process(STEP)
	check(world.track_at(91.,x).y>.2,"old tracks refill in a storm")
	world.set_cargo(false)
	world.configure_route(2,2,"junk")
	check(world.route_ideal(74.)>1.2 and world.route_ideal(100.)< -1.5,"volcano bends")
	check(world.track_at(91.,x)==Vector2.ZERO and world.track_data()=="","track isolation")
	var stone:=false
	for i in link.size():
		var e:Dictionary=link[i]
		if e.kind=="basalt":
			world.strike(i,8.0)
			world._process(STEP)
			stone=true
			check(e.node.position==e.home and not e.spent,"solid basalt")
	check(stone,"current hazard list is shared with stunt physics")
	world.set_cargo(false)
	world.configure_route(0,0)
	check(is_zero_approx(world.route_ideal(74.)) and link.size()==8,"beach course and no stale obstacles")
	var rider:={"travel":12.,"speed":4.65,"elapsed":1.,"airborne":false,"offset":0.,"x":Island.center(12.),"heading":0.,"fast_line":false}
	world.follow(rider,false,STEP)
	check(world.tree_falling and world._windfall.node.visible,"tree starts falling on approach")
	for tick in 120: world.follow(rider,false,STEP)
	var tree:=world._windfall
	check(not world.tree_falling and tree.radius>1.85 and tree.height<.68,"tree settles into obstacle")
	check(absf(tree.x-Island.center(tree.s))>tree.radius+1.5,"clear passage after fall")
	var log_obj:=world.dangers[0]
	world.strike(0,5.)
	for tick in 85: world._process(STEP)
	check(log_obj.s>60.3 and is_equal_approx(log_obj.s,-log_obj.node.position.z),"impulse moves heavy log and collision")
	rider.travel=62.
	rider.offset=-3.3
	rider.x=Island.center(62.)+rider.offset
	world.follow(rider,true,STEP)
	check(world.fast_line and rider.fast_line and world._shortcut.visible and world._rock_rolling,"shortcut reward clears loose boulder")
	rider.offset=8.
	rider.x=Island.center(62.)+rider.offset
	var high:=world.water_at(62.,rider.x)
	rider.elapsed=9.
	for tick in 18: world.follow(rider,true,STEP)
	world._process(STEP)
	check(world.water_at(62.,rider.x)<high and is_equal_approx(world._sea.position.y,world.tide),"tide changes visible and simulated depth")
	check(not rider.fast_line and world._wake.visible and is_equal_approx(world._wake.position.x,rider.x),"bow wave under load")
	rider.speed=0.
	for tick in 84: world.follow(rider,true,STEP)
	check(not world._wake.visible,"bow wave dissipates")
	world.bridge(130.,.83)
	for tick in 13: world._process(STEP)
	var location:=Island.center(130.)
	var bridge:=world.bridge_motion(130.,location)
	check(bridge.x<0 and is_equal_approx(bridge.x+Island.ground(130.,location),world.floor_at(130.,location)),"rebound reads actual bridge")
	world.bridge(130.,0.)
	for tick in 6: world._process(STEP)
	check(world.bridge_motion(130.,location).y>.018,"bridge lifts when load released")
