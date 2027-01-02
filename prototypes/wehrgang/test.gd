extends SceneTree
const P=preload("res://plan.gd")
const L=Vector2i(-1,0)
const R=Vector2i(1,0)
var checks=0
var errors=0

func check(condition,label):
	checks+=1
	if not condition:
		printerr("FAIL ",label)
		errors+=1

func _init():
	var p=P.new()
	check(p.route(false).is_empty() and p.route(true).is_empty(),"No free crossing")
	check(p.edit(R,0,false)=="","East step")
	check(p.route(false).is_empty(),"Missing van")
	check(p.route(true).size()==7 and p.used_roof,"Walk roof")
	check(not p.edit(Vector2i.ZERO,0,true).is_empty(),"Protect van")
	check(p.edit(Vector2i.ZERO,0,false)=="" and p.route(false).size()==7,"Cross after van")
	check(p.obstruction(3.55,-3.55)!=null,"Low block stops van")
	check(p.edit(Vector2i.ZERO,4,false)=="" and p.top(Vector2i.ZERO)==0,"Reclaim block")
	check(p.edit(L,2,false)=="","Iron")
	check(p.shoot().material==2 and p.top(L)==2 and not p.route(true).is_empty(),"Protected step")
	for side in [L,R]:
		for mat in 4:
			p=P.new()
			p.blocks.clear()
			var other=-side
			for i in 5: check(p.edit(side,mat,false)=="","Build")
			var c=p.cost()
			var before=p.snapshot()
			check(not p.tip(side,false).has("error"),"Tip")
			check(p.cost()==c and p.blocks.size()==5,"No new material")
			if mat==0:
				check(p.obstruction(3.55,-3.55)!=null,"Earth falls")
			else:
				check(p.obstruction(3.55,-3.55)==null,"Clearance")
				check(not p.route(false).is_empty() and not p.used_roof,"Elevated passage")
			p.restore(before)
			check(p.top(side)==5 and p.top(other)==0,"Undo")
	p=P.new()
	for i in 4: p.edit(L,1,false)
	p.tip(L,false)
	check(p.obstruction(3.55,-3.55)==null,"Intact bridge")
	p.shoot()
	check(p.top(Vector2i.ZERO)==2 and p.obstruction(3.55,-3.55)!=null,"Fallen bridge")
	check(p.cost()==9 and p.lost==2,"Debris not refunded")
	p=P.new()
	for i in 4: p.edit(L,3,false)
	for i in 2: p.edit(R,0,false)
	p.tip(L,false)
	p.shoot()
	check(not p.route(false).is_empty() and p.obstruction(3.55,-3.55)==null,"Second support")
	p=P.new()
	p.blocks.clear()
	for x in range(-2,3): p.edit(Vector2i(x,1),0,false)
	check(p.route(false).size()>7,"Route around the corner")
	p=P.new()
	var rng=RandomNumberGenerator.new()
	rng.seed=12356
	for i in 400:
		var col=Vector2i(rng.randi_range(-2,2),rng.randi_range(-2,2))
		var saved2=p.snapshot()
		if i%19==0: p.tip(col,false)
		elif i%23==0: p.shoot()
		else: p.edit(col,rng.randi_range(0,4),false)
		check(p.cost()<=24 and p.cost()>=0,"Budget")
		check(p.supported().size()==p.blocks.size(),"Every block supported")
		for v in p.blocks: check(v.y>=0 and v.y<5,"Level bound")
		if i%6==0: p.restore(saved2)
		if i%29==0: p=P.new()
	print("WEHRGANG MODEL ",checks," checks, ",errors," errors")
	quit(1 if errors else 0)
