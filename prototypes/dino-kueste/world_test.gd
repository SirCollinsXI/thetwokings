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
	if failures==0: print("WORLD OK · seven surfaces / rain-filled tracks / bending wood / gravel / bridge loads / reset")
	quit(1 if failures>0 else 0)
