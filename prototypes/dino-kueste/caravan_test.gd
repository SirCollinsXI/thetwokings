extends SceneTree
# Confirm that a procession can flank the rider on all three course types.
const Caravan=preload("res://caravan.gd")
const Island=preload("res://world.gd")
const Roam=preload("res://roam.gd")
var failures:=0
var world:=Island.new()
var ride:=Roam.new()
var c:=Caravan.new()

func _initialize():
	call_deferred("_test")

func check(valid:bool,label:String):
	if valid:return
	if failures<10: printerr("FAIL herd: ",label)
	failures+=1

func _test():
	root.add_child(c)
	root.add_child(world)
	world.set_process(false)
	var crew:=[]
	for i in 8:
		crew.append({"id":i,"growth":clampf(i*.3,0,1),"genes":i%3,"mark":i%4})
	crew.insert(2,crew[0])
	c.configure(crew)
	check(c.get_child_count()==Caravan.CAP,"bounded party")
	check(c.get_child(1).name=="Herd_1" and c.get_child(2).name=="Herd_2","unique members")
	var first:=c.get_child(0)
	check(first.scale.x<c.get_child(4).scale.x,"growth changes size")
	var hoof:MultiMesh=first.get_node("Claws").multimesh
	check(hoof.instance_count==4,"four articulated legs")
	var skull:Node3D=first.get_node("Spine/Frill")
	var before:=skull.transform
	Caravan.pose_member(first,1.1,PI,5,.43)
	check(not before.is_equal_approx(skull.transform),"head tracks a companion")
	for trial in 6:
		var route:=trial%3
		var fast:=trial>=3
		c.configure(crew)
		world.configure_route(route,route)
		ride.reset_at(0)
		var gap:=100.
		var nearest:=100.
		var clip:=100.
		var closest:=""
		for frame in range(751 if fast else 1201):
			var s:=frame*(8.0 if fast else 5.0)/30.0
			ride.travel=s
			ride.speed=8 if fast else 5
			ride.offset=world.route_ideal(s)+(.41 if fast else .8)*sin(s*.1686)
			ride.x=Island.center(s)+ride.offset
			world.follow(ride,false,1./30.)
			c.tick(1./30.,world,ride,route)
			for i in c.get_child_count():
				var animal:=c.get_child(i) as Node3D
				var p:=animal.position
				var side:=p.x-Island.center(-p.z)
				check(animal.transform.is_finite(),"finite transform")
				check(absf(side)<3.57,"inside guard rails")
				check(is_equal_approx(p.y,world.floor_at(-p.z,p.x)),"no floating")
				nearest=minf(nearest,Vector2(p.x-ride.x,-p.z-s).length())
				for j in i:
					var other:=c.get_child(j) as Node3D
					gap=minf(gap,other.position.distance_to(p))
				for e in world.dangers:
					if e.spent or e.kind=="branch" or absf(e.s+p.z)>.65: continue
					var margin:float=absf(p.x-e.x)-e.radius
					if margin<clip:
						clip=margin
						closest="%d at %f to %s at %f"%( [i,-p.z,e.kind,e.s] )
		print("Herd route ",route," pair gap=",gap," rider gap=",nearest," obstacle clearance=",clip," ",closest)
		check(gap>1.6,"no companion pileups")
		check(nearest>1.58,"rider has space")
		check(clip>.46,"clear shoulders of obstacles")
	c.configure([])
	c.tick(1./60.,world,ride,0)
	check(c.get_child_count()==0,"solo reset")
	if failures==0:print("CARAVAN ACTORS OK")
	quit(1 if failures>0 else 0)
