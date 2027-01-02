extends SceneTree
# Confirm the same DNA is visible in the basket, nest and next playable mount.
const Mount=preload("res://trike.gd")
const Hatchling=preload("res://chick.gd")
var animal:=Mount.new()
var chick:=Hatchling.new()
var failures:=0

func _initialize() -> void:
	call_deferred("_test")

func check(ok:bool,what:String) -> void:
	if not ok:
		printerr("FAIL coat · ",what)
		failures+=1

func has_paint(mesh:Mesh,color:Color) -> bool:
	var tones:PackedColorArray=mesh.surface_get_arrays(0)[Mesh.ARRAY_COLOR]
	for value in tones:
		if value.to_rgba32()==color.to_rgba32():return true
	return false

func _test() -> void:
	root.add_child(animal)
	root.add_child(chick)
	chick.setup(animal)
	var cradle:=MeshInstance3D.new()
	root.add_child(cradle)
	var mira:=animal._body.mesh
	var rider:=animal._pilot.mesh
	var shell:=animal._shell.mesh
	var saddle:=animal._saddle.mesh
	for gene in [1,2]:
		var child:=chick._babies[gene-1]
		var head:=child.get_node("Lookout") as MeshInstance3D
		var stock:=head.mesh
		var palette:Array=Mount.COATS[gene]
		chick.apply_coat({"genes":gene,"color":"#"+palette[0].to_html(false),"accent":"#"+palette[1].to_html(false),"mark":0})
		check(head.mesh==stock,"original coat unchanged")
		animal.set_markings(gene)
		check(has_paint(animal._body.mesh,palette[0]) and animal._crest_variants[gene-1].visible,"original playable colour")
		var prior:=[]
		for mark in [1,2,3]:
			var dna:={"genes":gene,"color":"#b947b4","accent":"#baff37","mark":mark}
			chick.reset()
			chick.apply_coat(dna)
			animal.cargo=true
			animal.pose(.016,0,0,0,0,0,0,Vector4.ONE)
			chick.update(.016,gene,0,1,0,0,-1)
			check(has_paint(head.mesh,Color(dna.color)) and has_paint(head.mesh,Color(dna.accent)),"baby palette")
			var face:=head.mesh
			cradle.global_transform=chick._frame.global_transform
			chick.at_nest=cradle
			chick.update(.016,gene,0,1,0,0,-1)
			chick.finale(7.5,gene,Vector3.ZERO,Vector3.LEFT,.016)
			check(child.is_visible_in_tree() and not chick._babies[2-gene].visible and head.mesh==face,"same baby through hatch")
			animal.apply_coat(dna)
			check(has_paint(animal._body.mesh,Color(dna.color)) and has_paint(animal._body.mesh,Color(dna.accent)),"riding palette")
			var motif:=hash(animal._head.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX])
			check(motif not in prior,"separate crest motifs")
			prior.append(motif)
			var body:=animal._body.mesh
			animal.set_markings(gene)
			animal.apply_coat(dna)
			chick.apply_coat(dna)
			check(animal._body.mesh==body and head.mesh==face,"no repaint on retry")
			check(animal._pilot.mesh==rider and animal._shell.mesh==shell and animal._saddle.mesh==saddle,"untouched rider, saddle and shell")
		chick.apply_coat({"genes":gene})
		check(head.mesh==stock,"wild coat restored")
	animal.apply_coat({"genes":0})
	check(animal._body.mesh==mira,"Mira restored")
	if not failures:print("COAT OK · six offspring palettes, marks, same animal during hatch and original skins")
	quit(1 if failures else 0)
