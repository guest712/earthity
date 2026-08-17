"""
Run inside Blender (Scripting) or via Blender MCP `execute_blender_code`.

Exports the current selection (or all mesh objects) as a mobile-friendly GLB
for Earthity: binary glTF, selected only, no extra cameras/lights.

Default destination: assets/models/room/ (mini-room furniture).
Creatures: export_mobile_glb("fox.glb", subdir="creatures").
"""

from __future__ import annotations

import bpy
from pathlib import Path

EARTHITY_MODELS = Path(r"E:\E_DElVl\earthity\assets\models")
ROOM_MODELS = EARTHITY_MODELS / "room"


def export_mobile_glb(filename: str, subdir: str = "room") -> str:
    out_dir = EARTHITY_MODELS / subdir if subdir else EARTHITY_MODELS
    out_dir.mkdir(parents=True, exist_ok=True)
    dest = out_dir / filename
    if not dest.suffix:
        dest = dest.with_suffix(".glb")

    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    if not meshes:
        raise RuntimeError("No mesh objects in the scene to export")

    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]

    bpy.ops.export_scene.gltf(
        filepath=str(dest),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_cameras=False,
        export_lights=False,
        export_extras=False,
        export_animations=False,
        export_skins=False,
        export_morph=False,
        export_draco_mesh_compression_enable=False,
        export_image_format="AUTO",
        export_texture_dir="",
        export_yup=True,
    )
    return str(dest)
