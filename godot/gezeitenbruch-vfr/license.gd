extends SceneTree
# Include Godot's MIT notice and the notices for bundled components.
func _init() -> void:
 var f := FileAccess.open(OS.get_environment("VFR_LICENSE"), FileAccess.WRITE)
 f.store_line(Engine.get_license_text())
 for c in Engine.get_copyright_info():
  f.store_line(c.name)
  for part in c.parts:
   f.store_line("\n".join(part.copyright))
   f.store_line(part.license)
 var licenses := Engine.get_license_info()
 for name in licenses:
  f.store_line(name)
  f.store_line(licenses[name])
 f.close()
 quit()
