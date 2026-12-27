extends RefCounted
## Actual render-target dimensions, without Window's doubled texture stretch.
## Godot 4.7.2 ViewportTexture::get_size() multiplies vp->size by stretch again
## for Window. get_visible_rect() instead returns the 2D override; undoing that
## logical size with the stretch transform recovers Viewport::_set_size's size.
## https://github.com/godotengine/godot/blob/4.7.2-stable/scene/main/viewport.cpp

static func render_size(viewport: Viewport) -> Vector2i:
	if viewport is SubViewport:
		return (viewport as SubViewport).size
	var logical: Vector2 = viewport.get_visible_rect().size
	var stretch: Vector2 = viewport.get_stretch_transform().get_scale()
	return Vector2i(maxi(2, roundi(logical.x * stretch.x)), maxi(2, roundi(logical.y * stretch.y)))
