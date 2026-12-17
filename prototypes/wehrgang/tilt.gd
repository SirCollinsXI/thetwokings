extends RefCounted

const Plan=preload("res://plan.gd")
var bridge
var shown=false
var wait_time=0.0
var state=[]
var layout_size=Vector2.ZERO
var targets={}
var tried=false

func close():
	if shown and bridge!=null: bridge.hide()
	shown=false
	targets.clear()
	state=[]

# Test the real tip rule on a private copy. Prefer the main crossing, then
# the closest parallel row, then the outer column. Any tower stays tappable.
func candidates(plan, parked, orientation):
	var available={}
	var trial=Plan.new()
	var original=plan.snapshot()
	for column in [-1,1]:
		var direction=-column*orientation
		for distance in [1,2]:
			for row in [0,-1,1,-2,2]:
				var pos=Vector2i(column*distance,row)
				if plan.top(pos)<4: continue
				trial.restore(original)
				if not trial.tip(pos,parked).has("error"):
					available[direction]=pos
					break
			if available.has(direction): break
	return available

func tick(g,delta):
	if not OS.has_feature("web"): return
	if g.tool!=5 or g.busy or g.won or g.help_open or g.challenge.menu or g.hud.h<1:
		if shown: close()
		return
	if not tried:
		tried=true
		bridge=JavaScriptBridge.get_interface("WehrTilt")
	if bridge==null: return
	wait_time-=delta
	if shown and wait_time>0: return
	wait_time=.05
	var orientation=1 if cos(g.view.x)>=0 else -1
	var next=[g.plan.blocks.hash(),g.plan.beams.hash(),g.parked,orientation]
	if next!=state or layout_size!=g.size:
		if next!=state:
			if shown: close()
			targets=candidates(g.plan,g.parked,orientation)
			state=next
		layout_size=g.size
		var mask=int(targets.has(1))+2*int(targets.has(-1))
		bridge.show(mask,g.hud.wide,g.hud.w,g.hud.h)
		shown=true
	var side=int(bridge.take())
	if targets.has(side) and g.points.is_empty():
		var p=targets[side]
		close()
		g.edit(p)
