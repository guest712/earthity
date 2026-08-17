"""Low-poly Earthity assets: mesh helpers, simple rig, Idle, mobile GLB export."""

from __future__ import annotations

from math import radians
from pathlib import Path

import bpy
from mathutils import Euler, Vector

EXPORT_ROOT = Path(r"E:\E_DElVl\earthity\assets\models")
KEEP = {
    "Light",
    "Camera",
    "TestHumanoid",
    "TestHumanoid_Rig",
    "Fox",
    "Turtle",
    "Eva",
    "Eva_Rig",
    "Eva_Rig.001",
}


def object_mode() -> None:
    obj = bpy.context.view_layer.objects.active
    if obj is not None and obj.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")


def deselect() -> None:
    for obj in bpy.context.view_layer.objects:
        obj.select_set(False)


def hide_keep() -> None:
    for obj in bpy.data.objects:
        if obj.name in KEEP:
            obj.hide_set(True)
            obj.hide_render = True


def mat(name: str, color, rough=0.55, metallic=0.0, emit=None, emit_str=0.0):
    existing = bpy.data.materials.get(name)
    if existing:
        bpy.data.materials.remove(existing)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    rgba = (*color, 1.0)
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = rough
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metallic
    if emit is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    m.diffuse_color = rgba
    return m


def assign(ob, material) -> None:
    if ob.data.materials:
        ob.data.materials[0] = material
    else:
        ob.data.materials.append(material)


def _new(ob, name, material):
    ob.name = name
    assign(ob, material)
    return ob


def cube(name, size, loc, material, rot=None):
    deselect()
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.view_layer.objects.active
    ob.scale = size
    if rot:
        ob.rotation_euler = Euler(rot, "XYZ")
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    return _new(ob, name, material)


def sphere(name, r, loc, material, segs=10, rings=6):
    deselect()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=segs, ring_count=rings)
    return _new(bpy.context.view_layer.objects.active, name, material)


def cyl(name, r, depth, loc, material, verts=10, rot=None):
    deselect()
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, vertices=verts)
    ob = bpy.context.view_layer.objects.active
    if rot:
        ob.rotation_euler = Euler(rot, "XYZ")
        bpy.ops.object.transform_apply(rotation=True)
    return _new(ob, name, material)


def cone(name, r1, r2, depth, loc, material, verts=10, rot=None):
    deselect()
    bpy.ops.mesh.primitive_cone_add(
        radius1=r1, radius2=r2, depth=depth, location=loc, vertices=verts
    )
    ob = bpy.context.view_layer.objects.active
    if rot:
        ob.rotation_euler = Euler(rot, "XYZ")
        bpy.ops.object.transform_apply(rotation=True)
    return _new(ob, name, material)


def join(objs, name):
    object_mode()
    deselect()
    for ob in objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


def ground(ob):
    bpy.context.view_layer.update()
    corners = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    min_z = min(c.z for c in corners)
    cx = (min(c.x for c in corners) + max(c.x for c in corners)) * 0.5
    cy = (min(c.y for c in corners) + max(c.y for c in corners)) * 0.5
    ob.location.x -= cx
    ob.location.y -= cy
    ob.location.z -= min_z
    bpy.context.view_layer.update()
    deselect()
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return ob


def armature(name, bones):
    data = bpy.data.armatures.new(name + "_Data")
    arm = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(arm)
    deselect()
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    created = {}
    for bone_name, head, tail, parent in bones:
        bone = data.edit_bones.new(bone_name)
        bone.head = head
        bone.tail = tail
        if parent:
            bone.parent = created[parent]
        created[bone_name] = bone
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm


def bind(mesh, arm):
    object_mode()
    deselect()
    mesh.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")


def make_idle(arm, kind="breathe"):
    object_mode()
    deselect()
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")

    act_name = f"{arm.name}_Idle"
    if act_name in bpy.data.actions:
        bpy.data.actions.remove(bpy.data.actions[act_name])
    if arm.animation_data:
        arm.animation_data_clear()
    arm.animation_data_create()
    action = bpy.data.actions.new(name=act_name)
    arm.animation_data.action = action

    def kf(frame, bone, rot=(0.0, 0.0, 0.0), loc=None):
        if bone not in arm.pose.bones:
            return
        pb = arm.pose.bones[bone]
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = Euler(rot, "XYZ")
        pb.keyframe_insert(data_path="rotation_euler", frame=frame)
        if loc is not None:
            pb.location = loc
            pb.keyframe_insert(data_path="location", frame=frame)

    names = [b.name for b in arm.pose.bones]
    for bone in names:
        kf(1, bone)
        kf(24, bone)

    if kind == "breathe":
        spine = "Spine" if "Spine" in names else ("Body" if "Body" in names else None)
        if spine:
            kf(13, spine, rot=(0.05, 0.0, 0.0), loc=(0.0, 0.0, 0.006))
        if "Head" in names:
            kf(13, "Head", rot=(0.04, 0.0, 0.07))
        if "Tail" in names:
            kf(8, "Tail", rot=(0.12, 0.0, 0.16))
            kf(16, "Tail", rot=(-0.06, 0.0, -0.12))
        if "Wing.L" in names:
            kf(13, "Wing.L", rot=(0.0, 0.0, 0.28))
            kf(13, "Wing.R", rot=(0.0, 0.0, -0.28))
        if "Stem" in names:
            kf(13, "Stem", rot=(0.08, 0.0, 0.05))
        if "Bloom" in names:
            kf(13, "Bloom", rot=(0.05, 0.0, 0.0))
    elif kind == "sway":
        if "Root" in names:
            kf(13, "Root", rot=(0.04, 0.0, 0.08))

    bpy.ops.object.mode_set(mode="OBJECT")
    track = arm.animation_data.nla_tracks.new()
    track.name = "Idle"
    track.strips.new("Idle", 1, action)
    arm.animation_data.action = None


def export_rigged(mesh, arm, rel_path: str) -> str:
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 24
    scene.render.fps = 24
    scene.frame_set(1)
    dest = EXPORT_ROOT / rel_path
    dest.parent.mkdir(parents=True, exist_ok=True)
    object_mode()
    deselect()
    mesh.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=str(dest),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_cameras=False,
        export_lights=False,
        export_extras=False,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_merge_animation="NLA_TRACK",
        export_nla_strips=True,
        export_anim_slide_to_zero=True,
        export_skins=True,
        export_morph=False,
        export_yup=True,
    )
    mesh.hide_set(True)
    arm.hide_set(True)
    return str(dest)


def finish(mesh, bones, rel_path, idle="breathe", height=0.3):
    ground(mesh)
    if not bones:
        bones = [("Root", (0, 0, 0), (0, 0, max(0.08, height * 0.35)), None)]
    arm = armature(mesh.name + "_Rig", bones)
    bind(mesh, arm)
    make_idle(arm, idle)
    path = export_rigged(mesh, arm, rel_path)
    return path, mesh.name, arm.name


def sitting_bones(h=0.28):
    return [
        ("Root", (0, 0, 0), (0, 0, 0.06), None),
        ("Spine", (0, 0.02, h * 0.35), (0, -0.01, h * 0.62), "Root"),
        ("Head", (0, -0.04, h * 0.72), (0, -0.08, h * 0.95), "Spine"),
        ("Tail", (0, 0.08, h * 0.45), (0, 0.16, h * 0.62), "Spine"),
    ]


def stand_quad_bones(length=0.7, h=0.45):
    return [
        ("Root", (0, 0, 0), (0, 0, 0.07), None),
        ("Spine", (0, 0.08, h * 0.45), (0, -0.12, h * 0.52), "Root"),
        ("Head", (0, -0.22, h * 0.72), (0, -0.34, h * 0.86), "Spine"),
        ("Tail", (0, 0.18, h * 0.48), (0, 0.30, h * 0.55), "Spine"),
    ]


def bird_bones(h=0.22):
    return [
        ("Root", (0, 0, 0), (0, 0, 0.05), None),
        ("Body", (0, 0.0, h * 0.45), (0, -0.02, h * 0.62), "Root"),
        ("Head", (0, -0.04, h * 0.78), (0, -0.08, h * 0.95), "Body"),
        ("Wing.L", (0.02, 0.0, h * 0.58), (0.12, 0.0, h * 0.62), "Body"),
        ("Wing.R", (-0.02, 0.0, h * 0.58), (-0.12, 0.0, h * 0.62), "Body"),
    ]


def plant_bones(h=0.4):
    return [
        ("Root", (0, 0, 0), (0, 0, 0.05), None),
        ("Stem", (0, 0, h * 0.25), (0, 0, h * 0.55), "Root"),
        ("Bloom", (0, 0, h * 0.7), (0, 0, h * 0.95), "Stem"),
    ]


def eye_pair(prefix, y, z, spread, r, material):
    return [
        sphere(f"{prefix}_EyeL", r, (spread, y, z), material, 8, 5),
        sphere(f"{prefix}_EyeR", r, (-spread, y, z), material, 8, 5),
    ]


# ── furniture ────────────────────────────────────────────────────────────────


def build_perfume_table():
    wood = mat("PT_Wood", (0.42, 0.26, 0.14), 0.48)
    top = mat("PT_Top", (0.78, 0.74, 0.68), 0.28)
    dark = mat("PT_Dark", (0.18, 0.14, 0.12), 0.4)
    glass = mat("PT_Glass", (0.72, 0.88, 0.86), 0.12, metallic=0.15, emit=(0.55, 0.78, 0.74), emit_str=0.15)
    amber = mat("PT_Amber", (0.82, 0.48, 0.18), 0.2, emit=(0.7, 0.35, 0.08), emit_str=0.2)
    blush = mat("PT_Blush", (0.78, 0.42, 0.48), 0.22)
    brass = mat("PT_Brass", (0.72, 0.58, 0.28), 0.25, metallic=0.55)
    parts = [
        cube("PT_Top", (1.90, 0.82, 0.05), (0, 0, 0.78), top),
        cube("PT_Apron", (1.82, 0.74, 0.07), (0, 0, 0.735), wood),
        cube("PT_LegFL", (0.07, 0.07, 0.72), (0.86, -0.32, 0.36), dark),
        cube("PT_LegFR", (0.07, 0.07, 0.72), (-0.86, -0.32, 0.36), dark),
        cube("PT_LegBL", (0.07, 0.07, 0.72), (0.86, 0.32, 0.36), dark),
        cube("PT_LegBR", (0.07, 0.07, 0.72), (-0.86, 0.32, 0.36), dark),
        cube("PT_Shelf", (1.70, 0.62, 0.03), (0, 0, 0.28), wood),
        cyl("PT_BotA", 0.045, 0.14, (0.22, -0.12, 0.88), glass, 8),
        cyl("PT_NeckA", 0.018, 0.06, (0.22, -0.12, 0.98), brass, 8),
        cyl("PT_BotB", 0.055, 0.10, (-0.08, 0.08, 0.86), amber, 8),
        sphere("PT_BotC", 0.05, (0.48, 0.10, 0.86), blush, 8, 5),
        cyl("PT_Tray", 0.12, 0.015, (-0.42, -0.08, 0.812), brass, 10),
    ]
    return finish(join(parts, "PerfumeTable"), None, "room/perfume_table.glb", "static", 0.82)


def build_bed():
    wood = mat("BD_Wood", (0.36, 0.22, 0.13), 0.5)
    linen = mat("BD_Linen", (0.86, 0.82, 0.74), 0.62)
    sage = mat("BD_Sage", (0.55, 0.68, 0.58), 0.55)
    sheet = mat("BD_Sheet", (0.62, 0.58, 0.72), 0.5)
    parts = [
        cube("BD_Frame", (1.90, 1.00, 0.10), (0, 0, 0.12), wood),
        cube("BD_LegFL", (0.08, 0.08, 0.12), (0.86, -0.42, 0.06), wood),
        cube("BD_LegFR", (0.08, 0.08, 0.12), (-0.86, -0.42, 0.06), wood),
        cube("BD_LegBL", (0.08, 0.08, 0.12), (0.86, 0.42, 0.06), wood),
        cube("BD_LegBR", (0.08, 0.08, 0.12), (-0.86, 0.42, 0.06), wood),
        cube("BD_Head", (1.90, 0.08, 0.42), (0, 0.46, 0.36), wood),
        cube("BD_Matt", (1.78, 0.88, 0.12), (0, -0.02, 0.23), linen),
        cube("BD_Blank", (1.10, 0.86, 0.04), (0.28, -0.02, 0.30), sheet),
        cube("BD_Pil", (0.42, 0.28, 0.10), (-0.55, 0.22, 0.32), sage),
    ]
    return finish(join(parts, "Bed"), None, "room/bed.glb", "static", 0.55)


def build_earth_planter():
    brick = mat("EP_Brick", (0.52, 0.36, 0.26), 0.7)
    mortar = mat("EP_Mortar", (0.62, 0.56, 0.48), 0.8)
    soil = mat("EP_Soil", (0.28, 0.18, 0.10), 0.92)
    soil2 = mat("EP_Soil2", (0.38, 0.24, 0.12), 0.88)
    pebble = mat("EP_Pebble", (0.48, 0.46, 0.42), 0.75)
    moss = mat("EP_Moss", (0.28, 0.40, 0.18), 0.85)
    parts = [
        cube("EP_WallN", (0.95, 0.08, 0.18), (0, 0.435, 0.09), brick),
        cube("EP_WallS", (0.95, 0.08, 0.18), (0, -0.435, 0.09), brick),
        cube("EP_WallE", (0.08, 0.79, 0.18), (0.435, 0, 0.09), brick),
        cube("EP_WallW", (0.08, 0.79, 0.18), (-0.435, 0, 0.09), brick),
        cube("EP_CapN", (0.98, 0.10, 0.04), (0, 0.435, 0.19), mortar),
        cube("EP_CapS", (0.98, 0.10, 0.04), (0, -0.435, 0.19), mortar),
        cube("EP_CapE", (0.10, 0.79, 0.04), (0.435, 0, 0.19), mortar),
        cube("EP_CapW", (0.10, 0.79, 0.04), (-0.435, 0, 0.19), mortar),
        cube("EP_Fill", (0.78, 0.78, 0.10), (0, 0, 0.12), soil),
        cube("EP_Mound", (0.42, 0.36, 0.05), (0.04, 0.02, 0.18), soil2),
        cube("EP_ClumpA", (0.16, 0.14, 0.04), (0.16, 0.10, 0.19), soil2),
        cube("EP_ClumpB", (0.12, 0.12, 0.03), (-0.14, -0.08, 0.18), soil),
        cube("EP_ClumpC", (0.10, 0.10, 0.03), (0.02, -0.16, 0.18), soil),
        sphere("EP_PebA", 0.035, (0.22, -0.12, 0.22), pebble, 6, 4),
        sphere("EP_PebB", 0.028, (-0.20, 0.14, 0.21), pebble, 6, 4),
        sphere("EP_MossA", 0.04, (0.10, 0.18, 0.30), moss, 6, 4),
        sphere("EP_MossB", 0.03, (-0.08, 0.06, 0.32), moss, 6, 4),
    ]
    return finish(join(parts, "EarthPlanter"), None, "room/earth_planter.glb", "static", 0.36)


def build_flowerpot():
    clay = mat("FP_Clay", (0.62, 0.32, 0.18), 0.58)
    stripe = mat("FP_Stripe", (0.06, 0.05, 0.05), 0.45)
    soil = mat("FP_Soil", (0.22, 0.14, 0.08), 0.9)
    parts = [
        cyl("FP_Body", 0.13, 0.22, (0, 0, 0.13), clay, 12),
        cone("FP_Rim", 0.15, 0.13, 0.04, (0, 0, 0.25), clay, 12),
        cyl("FP_BandA", 0.132, 0.018, (0, 0, 0.10), stripe, 12),
        cyl("FP_BandB", 0.138, 0.018, (0, 0, 0.18), stripe, 12),
        cyl("FP_Soil", 0.12, 0.04, (0, 0, 0.24), soil, 10),
        sphere("FP_Mound", 0.07, (0, 0, 0.27), soil, 8, 5),
    ]
    return finish(join(parts, "Flowerpot"), None, "room/flowerpot.glb", "static", 0.32)


def build_paper_lantern():
    paper = mat("PL_Paper", (0.92, 0.86, 0.70), 0.42, emit=(0.95, 0.78, 0.42), emit_str=0.55)
    rib = mat("PL_Rib", (0.32, 0.22, 0.14), 0.5)
    cord = mat("PL_Cord", (0.22, 0.18, 0.12), 0.6)
    parts = [
        cyl("PL_Body", 0.16, 0.22, (0, 0, -0.22), paper, 12),
        cone("PL_Top", 0.17, 0.08, 0.07, (0, 0, -0.08), paper, 12),
        cone("PL_Bot", 0.08, 0.15, 0.06, (0, 0, -0.35), paper, 12),
        cyl("PL_RingT", 0.09, 0.02, (0, 0, -0.045), rib, 10),
        cyl("PL_RingB", 0.08, 0.02, (0, 0, -0.385), rib, 10),
        cyl("PL_Cord", 0.012, 0.10, (0, 0, 0.02), cord, 8),
        cube("PL_Hook", (0.05, 0.02, 0.03), (0, 0, 0.08), rib),
    ]
    mesh = join(parts, "PaperLantern")
    bpy.context.view_layer.update()
    deselect()
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = mesh
    bpy.context.scene.cursor.location = (0.0, 0.0, 0.1)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    mesh.location = (0.0, 0.0, 0.0)
    bones = [
        ("Root", (0, 0, 0), (0, 0, -0.08), None),
        ("Body", (0, 0, -0.12), (0, 0, -0.28), "Root"),
    ]
    return finish(mesh, bones, "room/paper_lantern.glb", "sway", 0.4)


def build_papier_vase():
    pulp = mat("PV_Pulp", (0.82, 0.74, 0.60), 0.7)
    rim = mat("PV_Rim", (0.70, 0.58, 0.42), 0.65)
    parts = [
        cyl("PV_Base", 0.08, 0.04, (0, 0, 0.02), pulp, 10),
        cone("PV_Belly", 0.11, 0.07, 0.16, (0, 0, 0.12), pulp, 10),
        cyl("PV_Neck", 0.055, 0.07, (0, 0, 0.23), pulp, 10),
        cone("PV_Lip", 0.08, 0.055, 0.03, (0, 0, 0.275), rim, 10),
        sphere("PV_BumpA", 0.03, (0.09, 0.02, 0.12), rim, 6, 4),
        sphere("PV_BumpB", 0.025, (-0.07, -0.04, 0.15), rim, 6, 4),
    ]
    return finish(join(parts, "PapierVase"), None, "room/papier_vase.glb", "static", 0.3)


def build_papier_mask():
    pulp = mat("PM_Pulp", (0.86, 0.78, 0.62), 0.68)
    dark = mat("PM_Dark", (0.22, 0.16, 0.12), 0.5)
    blush = mat("PM_Blush", (0.78, 0.48, 0.42), 0.55)
    parts = [
        sphere("PM_Face", 0.16, (0, 0.02, 0.16), pulp, 12, 8),
        cube("PM_Cut", (0.34, 0.12, 0.34), (0, 0.10, 0.16), pulp),
        sphere("PM_EyeL", 0.035, (0.05, -0.10, 0.19), dark, 8, 5),
        sphere("PM_EyeR", 0.035, (-0.05, -0.10, 0.19), dark, 8, 5),
        sphere("PM_BlushL", 0.025, (0.08, -0.08, 0.13), blush, 6, 4),
        sphere("PM_BlushR", 0.025, (-0.08, -0.08, 0.13), blush, 6, 4),
        cone("PM_Nose", 0.02, 0.008, 0.04, (0, -0.12, 0.15), pulp, 6, rot=(radians(80), 0, 0)),
    ]
    mesh = join(parts, "PapierMask")
    # hang on wall: origin at back, face -Y
    bpy.context.view_layer.update()
    deselect()
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = mesh
    bpy.context.scene.cursor.location = (0.0, 0.10, 0.16)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    mesh.location = (0.0, 0.0, 0.0)
    return finish(mesh, [("Root", (0, 0, 0), (0, 0, 0.08), None)], "room/papier_mask.glb", "static", 0.32)


# ── creatures ────────────────────────────────────────────────────────────────


def build_chipmunk():
    fur = mat("CM_Fur", (0.55, 0.34, 0.16), 0.7)
    cream = mat("CM_Cream", (0.93, 0.86, 0.72), 0.65)
    stripe = mat("CM_Stripe", (0.18, 0.10, 0.06), 0.6)
    eye = mat("CM_Eye", (0.08, 0.05, 0.03), 0.25)
    acorn = mat("CM_Acorn", (0.55, 0.34, 0.16), 0.5)
    cap = mat("CM_Cap", (0.32, 0.20, 0.10), 0.6)
    parts = [
        sphere("CM_Body", 0.09, (0, 0.01, 0.11), fur, 10, 6),
        sphere("CM_Belly", 0.07, (0, -0.03, 0.10), cream, 8, 5),
        sphere("CM_Head", 0.075, (0, -0.05, 0.22), fur, 10, 6),
        sphere("CM_Muz", 0.04, (0, -0.10, 0.20), cream, 8, 5),
        sphere("CM_EarL", 0.022, (0.05, -0.03, 0.28), fur, 6, 4),
        sphere("CM_EarR", 0.022, (-0.05, -0.03, 0.28), fur, 6, 4),
        cube("CM_StrA", (0.015, 0.10, 0.03), (0.03, 0.02, 0.15), stripe),
        cube("CM_StrB", (0.015, 0.10, 0.03), (-0.03, 0.02, 0.15), stripe),
        sphere("CM_Tail", 0.07, (0, 0.12, 0.16), fur, 8, 5),
        sphere("CM_PawL", 0.02, (0.04, -0.06, 0.12), fur, 6, 4),
        sphere("CM_PawR", 0.02, (-0.04, -0.06, 0.12), fur, 6, 4),
        sphere("CM_Acorn", 0.025, (0, -0.08, 0.13), acorn, 6, 4),
        cone("CM_Cap", 0.028, 0.01, 0.02, (0, -0.08, 0.15), cap, 6),
        *eye_pair("CM", -0.11, 0.23, 0.025, 0.014, eye),
    ]
    return finish(join(parts, "Chipmunk"), sitting_bones(0.30), "creatures/chipmunk.glb", "breathe", 0.30)


def build_squirrel():
    fur = mat("SQ_Fur", (0.86, 0.42, 0.16), 0.65)
    cream = mat("SQ_Cream", (0.95, 0.88, 0.76), 0.62)
    white = mat("SQ_White", (0.96, 0.94, 0.90), 0.55)
    eye = mat("SQ_Eye", (0.10, 0.06, 0.03), 0.25)
    acorn = mat("SQ_Acorn", (0.50, 0.30, 0.14), 0.5)
    parts = [
        sphere("SQ_Body", 0.10, (0, 0.01, 0.13), fur, 10, 6),
        sphere("SQ_Belly", 0.075, (0, -0.035, 0.12), cream, 8, 5),
        sphere("SQ_Head", 0.085, (0, -0.05, 0.26), fur, 10, 6),
        sphere("SQ_Muz", 0.042, (0, -0.11, 0.24), cream, 8, 5),
        cone("SQ_EarL", 0.03, 0.008, 0.05, (0.05, -0.03, 0.33), fur, 6),
        cone("SQ_EarR", 0.03, 0.008, 0.05, (-0.05, -0.03, 0.33), fur, 6),
        sphere("SQ_Tail", 0.10, (0.06, 0.12, 0.20), fur, 10, 6),
        sphere("SQ_Tip", 0.05, (0.10, 0.16, 0.28), white, 8, 5),
        sphere("SQ_Acorn", 0.028, (0, -0.08, 0.15), acorn, 6, 4),
        *eye_pair("SQ", -0.12, 0.27, 0.028, 0.016, eye),
    ]
    return finish(join(parts, "Squirrel"), sitting_bones(0.34), "creatures/squirrel.glb", "breathe", 0.34)


def build_beaver():
    fur = mat("BV_Fur", (0.38, 0.24, 0.13), 0.7)
    cream = mat("BV_Cream", (0.88, 0.78, 0.62), 0.62)
    tail = mat("BV_Tail", (0.22, 0.14, 0.08), 0.55)
    tooth = mat("BV_Tooth", (0.95, 0.93, 0.86), 0.35)
    eye = mat("BV_Eye", (0.10, 0.06, 0.03), 0.25)
    wood = mat("BV_Wood", (0.55, 0.38, 0.18), 0.6)
    parts = [
        sphere("BV_Body", 0.13, (0, 0.02, 0.14), fur, 10, 6),
        sphere("BV_Belly", 0.10, (0, -0.04, 0.12), cream, 8, 5),
        sphere("BV_Head", 0.10, (0, -0.08, 0.24), fur, 10, 6),
        sphere("BV_Muz", 0.05, (0, -0.15, 0.22), cream, 8, 5),
        cube("BV_ToothL", (0.012, 0.01, 0.02), (0.01, -0.17, 0.20), tooth),
        cube("BV_ToothR", (0.012, 0.01, 0.02), (-0.01, -0.17, 0.20), tooth),
        cube("BV_Tail", (0.10, 0.16, 0.025), (0, 0.18, 0.10), tail),
        cyl("BV_Stick", 0.015, 0.12, (0, -0.14, 0.16), wood, 6, rot=(radians(80), 0, 0)),
        *eye_pair("BV", -0.16, 0.26, 0.03, 0.016, eye),
    ]
    return finish(join(parts, "Beaver"), sitting_bones(0.36), "creatures/beaver.glb", "breathe", 0.36)


def build_fawn():
    fur = mat("FN_Fur", (0.78, 0.48, 0.24), 0.65)
    white = mat("FN_White", (0.96, 0.93, 0.88), 0.55)
    dark = mat("FN_Dark", (0.12, 0.08, 0.05), 0.4)
    leaf = mat("FN_Leaf", (0.28, 0.52, 0.22), 0.55)
    daisy = mat("FN_Daisy", (0.95, 0.92, 0.82), 0.4)
    parts = [
        sphere("FN_Body", 0.14, (0, 0.04, 0.32), fur, 10, 6),
        sphere("FN_Chest", 0.09, (0, -0.08, 0.30), white, 8, 5),
        sphere("FN_Head", 0.10, (0, -0.22, 0.50), fur, 10, 6),
        sphere("FN_Muz", 0.045, (0, -0.30, 0.46), white, 8, 5),
        cone("FN_EarL", 0.035, 0.01, 0.07, (0.06, -0.18, 0.58), fur, 6),
        cone("FN_EarR", 0.035, 0.01, 0.07, (-0.06, -0.18, 0.58), fur, 6),
        cyl("FN_LegFL", 0.025, 0.22, (0.07, -0.10, 0.12), fur, 8),
        cyl("FN_LegFR", 0.025, 0.22, (-0.07, -0.10, 0.12), fur, 8),
        cyl("FN_LegBL", 0.028, 0.22, (0.07, 0.14, 0.12), fur, 8),
        cyl("FN_LegBR", 0.028, 0.22, (-0.07, 0.14, 0.12), fur, 8),
        sphere("FN_SpotA", 0.02, (0.08, 0.02, 0.38), white, 6, 4),
        sphere("FN_SpotB", 0.018, (-0.06, 0.08, 0.36), white, 6, 4),
        sphere("FN_SpotC", 0.016, (0.04, 0.10, 0.34), white, 6, 4),
        cone("FN_AntL", 0.012, 0.004, 0.04, (0.03, -0.20, 0.60), fur, 5),
        cone("FN_AntR", 0.012, 0.004, 0.04, (-0.03, -0.20, 0.60), fur, 5),
        sphere("FN_FlA", 0.018, (0.05, -0.18, 0.56), daisy, 6, 4),
        sphere("FN_FlB", 0.016, (-0.04, -0.16, 0.55), leaf, 6, 4),
        *eye_pair("FN", -0.30, 0.52, 0.03, 0.018, dark),
    ]
    return finish(join(parts, "Fawn"), stand_quad_bones(0.72, 0.62), "creatures/fawn.glb", "breathe", 0.62)


def build_crow():
    feather = mat("CR_Feather", (0.10, 0.10, 0.12), 0.45)
    metal = mat("CR_Metal", (0.72, 0.76, 0.80), 0.28, metallic=0.7)
    glow = mat("CR_Glow", (0.15, 0.75, 0.88), 0.3, emit=(0.25, 0.85, 0.95), emit_str=1.2)
    beak = mat("CR_Beak", (0.12, 0.12, 0.14), 0.4)
    parts = [
        sphere("CR_Body", 0.09, (0, 0.01, 0.14), feather, 10, 6),
        sphere("CR_Head", 0.07, (0, -0.07, 0.22), feather, 10, 6),
        cone("CR_Beak", 0.018, 0.004, 0.04, (0, -0.14, 0.21), beak, 6, rot=(radians(90), 0, 0)),
        cube("CR_WingL", (0.12, 0.04, 0.03), (0.12, 0.02, 0.15), feather),
        cube("CR_WingR", (0.12, 0.04, 0.03), (-0.12, 0.02, 0.15), feather),
        cube("CR_Chest", (0.08, 0.04, 0.05), (0, -0.04, 0.16), metal),
        cube("CR_Helm", (0.06, 0.04, 0.02), (0, -0.08, 0.27), metal),
        sphere("CR_Gem", 0.015, (0, -0.10, 0.27), glow, 6, 4),
        cyl("CR_LegL", 0.01, 0.05, (0.03, 0.0, 0.04), beak, 6),
        cyl("CR_LegR", 0.01, 0.05, (-0.03, 0.0, 0.04), beak, 6),
        *eye_pair("CR", -0.12, 0.23, 0.022, 0.014, glow),
    ]
    return finish(join(parts, "Crow"), bird_bones(0.28), "creatures/crow.glb", "breathe", 0.28)


def build_crow_oiled():
    oil = mat("CO_Oil", (0.08, 0.06, 0.04), 0.18, metallic=0.35)
    slick = mat("CO_Slick", (0.18, 0.12, 0.05), 0.22, metallic=0.4)
    beak = mat("CO_Beak", (0.10, 0.08, 0.05), 0.4)
    eye = mat("CO_Eye", (0.12, 0.10, 0.04), 0.3)
    parts = [
        sphere("CO_Body", 0.09, (0, 0.01, 0.14), oil, 10, 6),
        sphere("CO_Head", 0.07, (0, -0.07, 0.22), oil, 10, 6),
        cone("CO_Beak", 0.018, 0.004, 0.04, (0, -0.14, 0.21), beak, 6, rot=(radians(90), 0, 0)),
        cube("CO_WingL", (0.12, 0.04, 0.03), (0.12, 0.02, 0.15), slick),
        cube("CO_WingR", (0.12, 0.04, 0.03), (-0.12, 0.02, 0.15), slick),
        sphere("CO_Drip", 0.02, (0.04, 0.04, 0.08), slick, 6, 4),
        cyl("CO_LegL", 0.01, 0.05, (0.03, 0.0, 0.04), beak, 6),
        cyl("CO_LegR", 0.01, 0.05, (-0.03, 0.0, 0.04), beak, 6),
        *eye_pair("CO", -0.12, 0.23, 0.022, 0.014, eye),
    ]
    return finish(join(parts, "CrowOiled"), bird_bones(0.28), "creatures/crow_oiled.glb", "breathe", 0.28)


def build_crow_cleaned():
    feather = mat("CC_Feather", (0.16, 0.16, 0.18), 0.5)
    beak = mat("CC_Beak", (0.14, 0.12, 0.10), 0.4)
    eye = mat("CC_Eye", (0.20, 0.22, 0.28), 0.25)
    parts = [
        sphere("CC_Body", 0.09, (0, 0.01, 0.14), feather, 10, 6),
        sphere("CC_Head", 0.07, (0, -0.07, 0.22), feather, 10, 6),
        cone("CC_Beak", 0.018, 0.004, 0.04, (0, -0.14, 0.21), beak, 6, rot=(radians(90), 0, 0)),
        cube("CC_WingL", (0.12, 0.04, 0.03), (0.12, 0.02, 0.15), feather),
        cube("CC_WingR", (0.12, 0.04, 0.03), (-0.12, 0.02, 0.15), feather),
        cyl("CC_LegL", 0.01, 0.05, (0.03, 0.0, 0.04), beak, 6),
        cyl("CC_LegR", 0.01, 0.05, (-0.03, 0.0, 0.04), beak, 6),
        *eye_pair("CC", -0.12, 0.23, 0.022, 0.014, eye),
    ]
    return finish(join(parts, "CrowCleaned"), bird_bones(0.28), "creatures/crow_cleaned.glb", "breathe", 0.28)


def build_owl():
    brown = mat("OW_Brown", (0.48, 0.32, 0.18), 0.65)
    cream = mat("OW_Cream", (0.88, 0.80, 0.64), 0.55)
    dark = mat("OW_Dark", (0.08, 0.08, 0.12), 0.25)
    beak = mat("OW_Beak", (0.70, 0.52, 0.28), 0.4)
    leaf = mat("OW_Leaf", (0.30, 0.52, 0.22), 0.55)
    daisy = mat("OW_Daisy", (0.95, 0.93, 0.84), 0.4)
    parts = [
        sphere("OW_Body", 0.12, (0, 0.01, 0.14), brown, 10, 6),
        sphere("OW_Chest", 0.08, (0, -0.04, 0.13), cream, 8, 5),
        sphere("OW_Head", 0.11, (0, -0.02, 0.26), brown, 10, 6),
        cone("OW_TuftL", 0.02, 0.004, 0.04, (0.05, 0.0, 0.36), brown, 5),
        cone("OW_TuftR", 0.02, 0.004, 0.04, (-0.05, 0.0, 0.36), brown, 5),
        cone("OW_Beak", 0.015, 0.004, 0.03, (0, -0.12, 0.24), beak, 5, rot=(radians(90), 0, 0)),
        sphere("OW_SpotA", 0.018, (0.05, -0.02, 0.16), cream, 6, 4),
        sphere("OW_SpotB", 0.016, (-0.04, 0.02, 0.15), cream, 6, 4),
        sphere("OW_FlA", 0.016, (0.04, -0.02, 0.35), daisy, 6, 4),
        sphere("OW_FlB", 0.014, (-0.03, 0.0, 0.34), leaf, 6, 4),
        *eye_pair("OW", -0.10, 0.27, 0.035, 0.022, dark),
    ]
    return finish(join(parts, "Owl"), bird_bones(0.32), "creatures/owl.glb", "breathe", 0.32)


def build_hummingbird():
    green = mat("HB_Green", (0.18, 0.62, 0.38), 0.35, metallic=0.25, emit=(0.12, 0.55, 0.32), emit_str=0.25)
    rose = mat("HB_Rose", (0.78, 0.28, 0.42), 0.35, emit=(0.7, 0.2, 0.35), emit_str=0.2)
    beak = mat("HB_Beak", (0.22, 0.18, 0.12), 0.4)
    wing = mat("HB_Wing", (0.55, 0.72, 0.78), 0.3)
    parts = [
        sphere("HB_Body", 0.035, (0, 0.0, 0.08), green, 8, 5),
        sphere("HB_Head", 0.025, (0, -0.03, 0.11), rose, 8, 5),
        cone("HB_Beak", 0.006, 0.002, 0.04, (0, -0.07, 0.11), beak, 5, rot=(radians(90), 0, 0)),
        cube("HB_WingL", (0.055, 0.012, 0.008), (0.04, 0.0, 0.09), wing),
        cube("HB_WingR", (0.055, 0.012, 0.008), (-0.04, 0.0, 0.09), wing),
        cone("HB_Tail", 0.012, 0.004, 0.03, (0, 0.04, 0.07), green, 5, rot=(radians(70), 0, 0)),
    ]
    return finish(join(parts, "Hummingbird"), bird_bones(0.14), "creatures/hummingbird.glb", "breathe", 0.14)


def build_butterfly():
    gold = mat("BF_Gold", (0.72, 0.48, 0.16), 0.35, metallic=0.4)
    wing = mat("BF_Wing", (0.62, 0.86, 0.70), 0.35, emit=(0.55, 0.82, 0.55), emit_str=0.2)
    parts = [
        sphere("BF_Thorax", 0.018, (0, 0, 0.06), gold, 8, 5),
        sphere("BF_Abd", 0.014, (0, 0.025, 0.055), gold, 6, 4),
        sphere("BF_Head", 0.012, (0, -0.02, 0.065), gold, 6, 4),
        cube("BF_WingUL", (0.08, 0.002, 0.06), (0.06, 0.0, 0.08), wing),
        cube("BF_WingUR", (0.08, 0.002, 0.06), (-0.06, 0.0, 0.08), wing),
        cube("BF_WingLL", (0.055, 0.002, 0.04), (0.045, 0.02, 0.04), wing),
        cube("BF_WingLR", (0.055, 0.002, 0.04), (-0.045, 0.02, 0.04), wing),
    ]
    return finish(join(parts, "Butterfly"), bird_bones(0.12), "creatures/butterfly.glb", "breathe", 0.12)


def build_bumblebee():
    yellow = mat("BB_Yellow", (0.90, 0.72, 0.16), 0.45)
    black = mat("BB_Black", (0.08, 0.07, 0.06), 0.5)
    wing = mat("BB_Wing", (0.75, 0.82, 0.86), 0.25)
    parts = [
        sphere("BB_Body", 0.03, (0, 0.0, 0.05), yellow, 8, 5),
        cyl("BB_Band", 0.031, 0.012, (0, 0.0, 0.05), black, 8, rot=(radians(90), 0, 0)),
        sphere("BB_Head", 0.018, (0, -0.03, 0.055), black, 6, 4),
        cube("BB_WingL", (0.04, 0.002, 0.025), (0.03, 0.0, 0.07), wing),
        cube("BB_WingR", (0.04, 0.002, 0.025), (-0.03, 0.0, 0.07), wing),
    ]
    return finish(join(parts, "Bumblebee"), bird_bones(0.10), "creatures/bumblebee.glb", "breathe", 0.10)


def build_hermit_frog():
    green = mat("HF_Green", (0.28, 0.62, 0.28), 0.55)
    cream = mat("HF_Cream", (0.88, 0.90, 0.78), 0.55)
    spot = mat("HF_Spot", (0.14, 0.36, 0.16), 0.55)
    shell = mat("HF_Shell", (0.74, 0.60, 0.40), 0.6)
    wood = mat("HF_Wood", (0.45, 0.30, 0.14), 0.55)
    glow = mat("HF_Glow", (0.95, 0.78, 0.28), 0.3, emit=(0.95, 0.7, 0.2), emit_str=0.8)
    eye = mat("HF_Eye", (0.06, 0.06, 0.06), 0.2)
    parts = [
        sphere("HF_Body", 0.08, (0, 0.0, 0.10), green, 10, 6),
        sphere("HF_Belly", 0.06, (0, -0.03, 0.09), cream, 8, 5),
        sphere("HF_Head", 0.065, (0, -0.06, 0.16), green, 10, 6),
        sphere("HF_SpotA", 0.018, (0.04, 0.02, 0.14), spot, 6, 4),
        sphere("HF_SpotB", 0.015, (-0.03, 0.04, 0.12), spot, 6, 4),
        sphere("HF_Shell", 0.09, (0, 0.08, 0.16), shell, 10, 6),
        cyl("HF_Staff", 0.01, 0.18, (0.08, -0.06, 0.12), wood, 6),
        cube("HF_Lantern", (0.03, 0.03, 0.04), (0.08, 0.10, 0.20), glow),
        *eye_pair("HF", -0.11, 0.18, 0.025, 0.016, eye),
    ]
    return finish(join(parts, "HermitFrog"), sitting_bones(0.22), "creatures/hermit_frog.glb", "breathe", 0.22)


def build_raccoon():
    grey = mat("RC_Grey", (0.45, 0.42, 0.38), 0.65)
    white = mat("RC_White", (0.92, 0.90, 0.86), 0.55)
    mask = mat("RC_Mask", (0.12, 0.12, 0.12), 0.5)
    scarf = mat("RC_Scarf", (0.28, 0.52, 0.26), 0.5)
    wood = mat("RC_Wood", (0.42, 0.28, 0.14), 0.6)
    glow = mat("RC_Glow", (0.95, 0.62, 0.22), 0.3, emit=(0.95, 0.55, 0.15), emit_str=0.7)
    eye = mat("RC_Eye", (0.08, 0.10, 0.16), 0.25)
    parts = [
        sphere("RC_Body", 0.12, (0, 0.02, 0.22), grey, 10, 6),
        sphere("RC_Bib", 0.08, (0, -0.05, 0.22), white, 8, 5),
        sphere("RC_Head", 0.09, (0, -0.06, 0.36), grey, 10, 6),
        sphere("RC_Muz", 0.04, (0, -0.13, 0.34), white, 8, 5),
        cube("RC_Mask", (0.12, 0.04, 0.04), (0, -0.10, 0.37), mask),
        cone("RC_EarL", 0.025, 0.008, 0.04, (0.05, -0.04, 0.44), grey, 5),
        cone("RC_EarR", 0.025, 0.008, 0.04, (-0.05, -0.04, 0.44), grey, 5),
        cube("RC_Scarf", (0.12, 0.04, 0.03), (0, -0.04, 0.30), scarf),
        cube("RC_Pack", (0.10, 0.08, 0.12), (0, 0.10, 0.26), wood),
        cube("RC_Lantern", (0.03, 0.03, 0.04), (0.08, 0.12, 0.28), glow),
        cyl("RC_Tail", 0.035, 0.16, (0, 0.16, 0.16), grey, 8, rot=(radians(70), 0, 0)),
        cyl("RC_Ring", 0.038, 0.03, (0, 0.18, 0.18), mask, 8, rot=(radians(70), 0, 0)),
        cyl("RC_LegL", 0.025, 0.12, (0.05, 0.0, 0.07), grey, 8),
        cyl("RC_LegR", 0.025, 0.12, (-0.05, 0.0, 0.07), grey, 8),
        *eye_pair("RC", -0.12, 0.38, 0.028, 0.016, eye),
    ]
    return finish(join(parts, "RaccoonSit"), sitting_bones(0.42), "creatures/raccoon_sit.glb", "breathe", 0.42)


def build_animon():
    pink = mat("AN_Pink", (0.92, 0.55, 0.68), 0.6)
    cream = mat("AN_Cream", (0.98, 0.88, 0.90), 0.55)
    headset = mat("AN_Headset", (0.48, 0.10, 0.20), 0.35, metallic=0.45)
    eye = mat("AN_Eye", (0.55, 0.08, 0.16), 0.2)
    pad = mat("AN_Pad", (0.90, 0.40, 0.55), 0.45)
    parts = [
        sphere("AN_Body", 0.11, (0, 0.01, 0.14), pink, 10, 6),
        sphere("AN_Chest", 0.08, (0, -0.04, 0.13), cream, 8, 5),
        sphere("AN_Head", 0.09, (0, -0.04, 0.26), pink, 10, 6),
        sphere("AN_Muz", 0.04, (0, -0.10, 0.24), cream, 8, 5),
        sphere("AN_EarL", 0.04, (0.07, -0.02, 0.32), pink, 8, 5),
        sphere("AN_EarR", 0.04, (-0.07, -0.02, 0.32), pink, 8, 5),
        cube("AN_Hair", (0.05, 0.03, 0.04), (0, -0.02, 0.34), headset),
        cube("AN_CupL", (0.03, 0.04, 0.04), (0.08, -0.04, 0.27), headset),
        cube("AN_CupR", (0.03, 0.04, 0.04), (-0.08, -0.04, 0.27), headset),
        cube("AN_Band", (0.16, 0.02, 0.02), (0, -0.02, 0.32), headset),
        sphere("AN_PadL", 0.03, (0.05, -0.04, 0.04), pad, 6, 4),
        sphere("AN_PadR", 0.03, (-0.05, -0.04, 0.04), pad, 6, 4),
        *eye_pair("AN", -0.11, 0.27, 0.028, 0.016, eye),
    ]
    return finish(join(parts, "Animon"), sitting_bones(0.34), "creatures/animon.glb", "breathe", 0.34)


def build_white_fox():
    white = mat("WF_White", (0.94, 0.95, 0.97), 0.45)
    armor = mat("WF_Armor", (0.88, 0.90, 0.94), 0.28, metallic=0.35)
    glow = mat("WF_Glow", (0.25, 0.80, 0.90), 0.25, emit=(0.30, 0.85, 0.95), emit_str=1.1)
    dark = mat("WF_Dark", (0.08, 0.08, 0.10), 0.35)
    wood = mat("WF_Wood", (0.45, 0.30, 0.14), 0.55)
    parts = [
        sphere("WF_Body", 0.12, (0, 0.02, 0.16), white, 10, 6),
        sphere("WF_Head", 0.09, (0, -0.08, 0.28), white, 10, 6),
        sphere("WF_Muz", 0.04, (0, -0.15, 0.26), white, 8, 5),
        cone("WF_EarL", 0.035, 0.008, 0.07, (0.05, -0.06, 0.36), white, 6),
        cone("WF_EarR", 0.035, 0.008, 0.07, (-0.05, -0.06, 0.36), white, 6),
        cube("WF_Chest", (0.10, 0.05, 0.06), (0, -0.04, 0.18), armor),
        sphere("WF_Gem", 0.018, (0, -0.07, 0.20), glow, 6, 4),
        cone("WF_HornL", 0.012, 0.003, 0.04, (0.03, -0.08, 0.36), glow, 5),
        cone("WF_HornR", 0.012, 0.003, 0.04, (-0.03, -0.08, 0.36), glow, 5),
        sphere("WF_Tail", 0.10, (0.08, 0.14, 0.18), white, 10, 6),
        sphere("WF_Acorn", 0.015, (0, -0.08, 0.16), wood, 6, 4),
        *eye_pair("WF", -0.14, 0.30, 0.028, 0.016, glow),
        sphere("WF_Nose", 0.01, (0, -0.17, 0.26), dark, 6, 4),
    ]
    return finish(join(parts, "WhiteFox"), sitting_bones(0.36), "creatures/white_fox.glb", "breathe", 0.36)


def build_flower1():
    petal = mat("FL_Petal", (0.92, 0.62, 0.42), 0.45, emit=(0.85, 0.5, 0.28), emit_str=0.15)
    center = mat("FL_Center", (0.95, 0.82, 0.22), 0.35, emit=(0.95, 0.8, 0.2), emit_str=0.7)
    stem = mat("FL_Stem", (0.28, 0.55, 0.22), 0.55)
    leaf = mat("FL_Leaf", (0.32, 0.58, 0.24), 0.55)
    parts = [
        cyl("FL_Stem", 0.018, 0.28, (0, 0, 0.16), stem, 8),
        sphere("FL_Head", 0.05, (0, 0, 0.34), center, 8, 5),
        cone("FL_P0", 0.04, 0.01, 0.08, (0.07, 0, 0.34), petal, 6, rot=(0, radians(90), 0)),
        cone("FL_P1", 0.04, 0.01, 0.08, (-0.07, 0, 0.34), petal, 6, rot=(0, radians(-90), 0)),
        cone("FL_P2", 0.04, 0.01, 0.08, (0, 0.07, 0.34), petal, 6, rot=(radians(90), 0, 0)),
        cone("FL_P3", 0.04, 0.01, 0.08, (0, -0.07, 0.34), petal, 6, rot=(radians(-90), 0, 0)),
        cone("FL_P4", 0.035, 0.01, 0.07, (0.05, 0.05, 0.34), petal, 6, rot=(radians(45), radians(90), 0)),
        cone("FL_P5", 0.035, 0.01, 0.07, (-0.05, -0.05, 0.34), petal, 6, rot=(radians(-45), radians(-90), 0)),
        cube("FL_LeafL", (0.08, 0.03, 0.01), (0.07, 0, 0.14), leaf),
        cube("FL_LeafR", (0.08, 0.03, 0.01), (-0.07, 0, 0.18), leaf),
    ]
    return finish(join(parts, "Flower1"), plant_bones(0.40), "creatures/flower1.glb", "breathe", 0.40)


def build_sunflower():
    disk = mat("SF_Disk", (0.55, 0.36, 0.12), 0.55)
    petal = mat("SF_Petal", (0.95, 0.78, 0.16), 0.4, emit=(0.9, 0.7, 0.12), emit_str=0.15)
    stem = mat("SF_Stem", (0.28, 0.55, 0.20), 0.55)
    leaf = mat("SF_Leaf", (0.30, 0.58, 0.22), 0.55)
    face = mat("SF_Face", (0.22, 0.12, 0.06), 0.4)
    parts = [
        cyl("SF_Stem", 0.022, 0.38, (0, 0, 0.20), stem, 8),
        cyl("SF_Disk", 0.08, 0.04, (0, 0, 0.42), disk, 10),
        cone("SF_P0", 0.03, 0.008, 0.07, (0.11, 0, 0.42), petal, 6, rot=(0, radians(90), 0)),
        cone("SF_P1", 0.03, 0.008, 0.07, (-0.11, 0, 0.42), petal, 6, rot=(0, radians(-90), 0)),
        cone("SF_P2", 0.03, 0.008, 0.07, (0, 0.11, 0.42), petal, 6, rot=(radians(90), 0, 0)),
        cone("SF_P3", 0.03, 0.008, 0.07, (0, -0.11, 0.42), petal, 6, rot=(radians(-90), 0, 0)),
        cone("SF_P4", 0.028, 0.008, 0.065, (0.08, 0.08, 0.42), petal, 6, rot=(radians(45), radians(90), 0)),
        cone("SF_P5", 0.028, 0.008, 0.065, (-0.08, -0.08, 0.42), petal, 6, rot=(radians(-45), radians(-90), 0)),
        cube("SF_LeafL", (0.10, 0.04, 0.012), (0.09, 0, 0.16), leaf),
        cube("SF_LeafR", (0.10, 0.04, 0.012), (-0.09, 0, 0.22), leaf),
        cube("SF_EyeL", (0.012, 0.004, 0.004), (0.025, -0.02, 0.445), face),
        cube("SF_EyeR", (0.012, 0.004, 0.004), (-0.025, -0.02, 0.445), face),
    ]
    return finish(join(parts, "Sunflower"), plant_bones(0.50), "creatures/sunflower.glb", "breathe", 0.50)


def build_codariocalyx():
    leaf = mat("CD_Leaf", (0.32, 0.58, 0.28), 0.55)
    stem = mat("CD_Stem", (0.24, 0.46, 0.18), 0.55)
    parts = [
        cyl("CD_Stem", 0.012, 0.30, (0, 0, 0.16), stem, 8),
        cube("CD_L0", (0.08, 0.04, 0.01), (0.07, 0, 0.22), leaf),
        cube("CD_L1", (0.08, 0.04, 0.01), (-0.07, 0, 0.26), leaf),
        cube("CD_L2", (0.07, 0.035, 0.01), (0.06, 0.02, 0.32), leaf),
        cube("CD_L3", (0.07, 0.035, 0.01), (-0.05, -0.02, 0.34), leaf),
        cube("CD_L4", (0.06, 0.03, 0.01), (0.02, 0.04, 0.38), leaf),
    ]
    return finish(join(parts, "Codariocalyx"), plant_bones(0.42), "creatures/codariocalyx.glb", "breathe", 0.42)


def build_soy_bush():
    leaf = mat("SY_Leaf", (0.30, 0.52, 0.22), 0.6)
    stem = mat("SY_Stem", (0.28, 0.42, 0.16), 0.55)
    pod = mat("SY_Pod", (0.55, 0.62, 0.28), 0.5)
    parts = [
        sphere("SY_Crown", 0.12, (0, 0, 0.22), leaf, 10, 6),
        sphere("SY_SideA", 0.08, (0.08, 0.02, 0.18), leaf, 8, 5),
        sphere("SY_SideB", 0.08, (-0.07, -0.02, 0.16), leaf, 8, 5),
        cyl("SY_Stem", 0.02, 0.10, (0, 0, 0.06), stem, 8),
        cyl("SY_PodA", 0.012, 0.04, (0.06, 0.04, 0.20), pod, 6, rot=(0, radians(70), 0)),
        cyl("SY_PodB", 0.012, 0.04, (-0.05, -0.03, 0.18), pod, 6, rot=(0, radians(-60), 0)),
        cyl("SY_PodC", 0.012, 0.035, (0.02, -0.06, 0.24), pod, 6, rot=(radians(20), radians(50), 0)),
    ]
    return finish(join(parts, "SoyBush"), plant_bones(0.34), "creatures/soy_bush.glb", "breathe", 0.34)


def rig_existing(mesh_name: str, bones, rel_path: str):
    mesh = bpy.data.objects[mesh_name]
    mesh.hide_set(False)
    mesh.hide_render = False
    old = bpy.data.objects.get(mesh_name + "_Rig")
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    return finish(mesh, bones, rel_path, "breathe", 0.45)


def build_fox_rig():
    return rig_existing("Fox", stand_quad_bones(0.90, 0.47), "creatures/fox.glb")


def build_turtle_rig():
    return rig_existing(
        "Turtle",
        [
            ("Root", (0, 0, 0), (0, 0, 0.05), None),
            ("Body", (0, 0, 0.12), (0, -0.04, 0.16), "Root"),
            ("Head", (0, -0.18, 0.14), (0, -0.26, 0.16), "Body"),
        ],
        "creatures/turtle.glb",
    )


def export_selected(rel_path: str) -> str:
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 24
    scene.render.fps = 24
    scene.frame_set(1)
    dest = EXPORT_ROOT / rel_path
    dest.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(dest),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_cameras=False,
        export_lights=False,
        export_extras=False,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_merge_animation="NLA_TRACK",
        export_nla_strips=True,
        export_anim_slide_to_zero=True,
        export_skins=True,
        export_morph=False,
        export_yup=True,
    )
    return str(dest)


def pose_kf(arm, frame, bone, rot=(0.0, 0.0, 0.0)):
    if bone not in arm.pose.bones:
        return
    pb = arm.pose.bones[bone]
    pb.rotation_mode = "XYZ"
    pb.rotation_euler = Euler(rot, "XYZ")
    pb.keyframe_insert(data_path="rotation_euler", frame=frame)


def new_action(arm, name):
    if name in bpy.data.actions:
        bpy.data.actions.remove(bpy.data.actions[name])
    action = bpy.data.actions.new(name=name)
    arm.animation_data_create()
    arm.animation_data.action = action
    return action


def nla_track(arm, track_name, action):
    track = arm.animation_data.nla_tracks.new()
    track.name = track_name
    track.strips.new(track_name, 1, action)


def build_trash_elemental():
    sludge = mat("TE_Sludge", (0.14, 0.18, 0.12), 0.72)
    paper = mat("TE_Paper", (0.78, 0.72, 0.48), 0.58)
    plastic = mat("TE_Plastic", (0.38, 0.72, 0.80), 0.32, metallic=0.15)
    glass = mat("TE_Glass", (0.42, 0.68, 0.52), 0.18, metallic=0.2)
    glow = mat("TE_Glow", (0.82, 1.0, 0.55), 0.25, emit=(0.75, 1.0, 0.45), emit_str=1.1)
    rust = mat("TE_Rust", (0.42, 0.22, 0.12), 0.7)
    parts = [
        sphere("TE_Body", 0.16, (0, 0.02, 0.20), sludge, 10, 6),
        sphere("TE_Hump", 0.11, (0.06, -0.04, 0.30), sludge, 8, 5),
        sphere("TE_Head", 0.10, (0, -0.08, 0.38), sludge, 10, 6),
        cube("TE_Paper", (0.10, 0.02, 0.08), (0.10, -0.02, 0.42), paper, rot=(0, 0, radians(-20))),
        cube("TE_Plastic", (0.04, 0.04, 0.12), (-0.12, 0.02, 0.28), plastic, rot=(radians(18), 0, radians(12))),
        cube("TE_Glass", (0.07, 0.03, 0.08), (0.08, 0.10, 0.16), glass, rot=(0, radians(25), radians(38))),
        cube("TE_Can", (0.05, 0.05, 0.07), (-0.06, 0.10, 0.14), rust),
        *eye_pair("TE", -0.16, 0.40, 0.03, 0.018, glow),
    ]
    bones = [
        ("Root", (0, 0, 0), (0, 0, 0.08), None),
        ("Body", (0, 0.02, 0.18), (0, 0.0, 0.30), "Root"),
        ("Head", (0, -0.06, 0.36), (0, -0.12, 0.46), "Body"),
        ("Tail", (0.08, 0.08, 0.16), (0.14, 0.14, 0.18), "Body"),
    ]
    return finish(join(parts, "TrashElemental"), bones, "creatures/trash_elemental.glb", "breathe", 0.50)


def build_oil_slug():
    oil = mat("OS_Oil", (0.06, 0.05, 0.04), 0.12, metallic=0.45)
    slick = mat("OS_Slick", (0.18, 0.10, 0.04), 0.16, metallic=0.5)
    sheen = mat("OS_Sheen", (0.22, 0.08, 0.28), 0.14, metallic=0.4, emit=(0.18, 0.05, 0.22), emit_str=0.25)
    glow = mat("OS_Eye", (0.85, 0.45, 0.08), 0.25, emit=(0.9, 0.4, 0.05), emit_str=0.7)
    parts = [
        sphere("OS_Body", 0.11, (0, 0.04, 0.10), oil, 10, 6),
        sphere("OS_Mid", 0.09, (0, -0.08, 0.09), oil, 8, 5),
        sphere("OS_Head", 0.07, (0, -0.18, 0.11), slick, 8, 5),
        sphere("OS_Tail", 0.07, (0, 0.16, 0.08), oil, 8, 5),
        sphere("OS_Tip", 0.04, (0, 0.24, 0.06), slick, 6, 4),
        sphere("OS_BlobA", 0.035, (0.06, 0.02, 0.14), sheen, 6, 4),
        sphere("OS_BlobB", 0.028, (-0.05, -0.06, 0.13), sheen, 6, 4),
        sphere("OS_Drip", 0.02, (0.03, 0.10, 0.04), slick, 6, 4),
        *eye_pair("OS", -0.24, 0.13, 0.022, 0.012, glow),
    ]
    bones = [
        ("Root", (0, 0, 0), (0, 0, 0.05), None),
        ("Body", (0, 0.02, 0.09), (0, -0.06, 0.10), "Root"),
        ("Head", (0, -0.16, 0.11), (0, -0.24, 0.12), "Body"),
        ("Tail", (0, 0.14, 0.08), (0, 0.24, 0.07), "Body"),
    ]
    return finish(join(parts, "OilSlug"), bones, "creatures/oil_slug.glb", "breathe", 0.18)


def build_crate():
    wood = mat("CR_Wood", (0.48, 0.32, 0.16), 0.62)
    plank = mat("CR_Plank", (0.40, 0.26, 0.12), 0.58)
    iron = mat("CR_Iron", (0.28, 0.28, 0.30), 0.35, metallic=0.55)
    body_parts = [
        cube("CR_Floor", (0.86, 0.86, 0.06), (0, 0, 0.03), wood),
        cube("CR_Front", (0.86, 0.06, 0.46), (0, -0.40, 0.29), plank),
        cube("CR_Back", (0.86, 0.06, 0.46), (0, 0.40, 0.29), plank),
        cube("CR_Left", (0.06, 0.74, 0.46), (0.40, 0, 0.29), wood),
        cube("CR_Right", (0.06, 0.74, 0.46), (-0.40, 0, 0.29), wood),
        cube("CR_BandF", (0.88, 0.03, 0.04), (0, -0.42, 0.18), iron),
        cube("CR_BandB", (0.88, 0.03, 0.04), (0, 0.42, 0.18), iron),
    ]
    body = join(body_parts, "CrateBody")
    lid = cube("CrateLid", (0.88, 0.88, 0.05), (0, 0, 0.545), plank)
    cube("CR_LidBand", (0.90, 0.06, 0.02), (0, 0, 0.575), iron)
    # last cube is selected; join onto lid
    band = bpy.context.view_layer.objects.active
    lid = join([lid, band], "CrateLid")

    ground(body)
    deselect()
    lid.select_set(True)
    bpy.context.view_layer.objects.active = lid
    bpy.context.scene.cursor.location = (0.0, 0.44, 0.52)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")

    bones = [
        ("Root", (0, 0, 0), (0, 0, 0.10), None),
        ("Lid", (0, 0.44, 0.52), (0, 0.44, 0.68), "Root"),
    ]
    arm = armature("Crate_Rig", bones)
    bind(body, arm)

    deselect()
    lid.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    arm.data.bones.active = arm.data.bones["Lid"]
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.parent_set(type="BONE")

    object_mode()
    deselect()
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    if arm.animation_data:
        arm.animation_data_clear()
    arm.animation_data_create()

    closed = new_action(arm, "Crate_Closed")
    for frame in (1, 24):
        pose_kf(arm, frame, "Root")
        pose_kf(arm, frame, "Lid")
    nla_track(arm, "Idle", closed)
    nla_track(arm, "Closed", closed)

    opened = new_action(arm, "Crate_Open")
    pose_kf(arm, 1, "Root")
    pose_kf(arm, 1, "Lid", (0.0, 0.0, 0.0))
    pose_kf(arm, 12, "Lid", (-0.95, 0.0, 0.0))
    pose_kf(arm, 24, "Lid", (-1.95, 0.0, 0.0))
    pose_kf(arm, 24, "Root")
    nla_track(arm, "Open", opened)
    arm.animation_data.action = None
    bpy.ops.object.mode_set(mode="OBJECT")

    deselect()
    body.select_set(True)
    lid.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    path = export_selected("room/crate.glb")
    body.hide_set(True)
    lid.hide_set(True)
    arm.hide_set(True)
    return path, "Crate", arm.name


def build_tape_recorder():
    body = mat("TR_Body", (0.18, 0.20, 0.22), 0.42)
    cream = mat("TR_Cream", (0.78, 0.72, 0.58), 0.5)
    speaker = mat("TR_Speaker", (0.10, 0.10, 0.11), 0.55)
    chrome = mat("TR_Chrome", (0.72, 0.74, 0.76), 0.22, metallic=0.7)
    window = mat("TR_Window", (0.35, 0.55, 0.48), 0.15, metallic=0.2)
    led = mat("TR_Led", (0.85, 0.18, 0.12), 0.3, emit=(0.95, 0.15, 0.08), emit_str=0.9)
    key = mat("TR_Key", (0.22, 0.24, 0.26), 0.4)
    parts = [
        cube("TR_Body", (0.72, 0.38, 0.26), (0, 0, 0.16), body),
        cyl("TR_SpkL", 0.09, 0.03, (0.20, -0.20, 0.18), speaker, 10, rot=(radians(90), 0, 0)),
        cyl("TR_SpkR", 0.09, 0.03, (-0.20, -0.20, 0.18), speaker, 10, rot=(radians(90), 0, 0)),
        cube("TR_Face", (0.28, 0.02, 0.12), (0, -0.20, 0.18), cream),
        cube("TR_Win", (0.20, 0.01, 0.07), (0, -0.212, 0.19), window),
        cyl("TR_ReelL", 0.025, 0.01, (0.05, -0.218, 0.19), chrome, 8, rot=(radians(90), 0, 0)),
        cyl("TR_ReelR", 0.025, 0.01, (-0.05, -0.218, 0.19), chrome, 8, rot=(radians(90), 0, 0)),
        cube("TR_Handle", (0.42, 0.04, 0.03), (0, 0, 0.36), chrome),
        cube("TR_PostL", (0.03, 0.03, 0.08), (0.18, 0, 0.32), chrome),
        cube("TR_PostR", (0.03, 0.03, 0.08), (-0.18, 0, 0.32), chrome),
        cube("TR_KeyA", (0.05, 0.03, 0.015), (0.10, -0.20, 0.08), key),
        cube("TR_KeyB", (0.05, 0.03, 0.015), (0.0, -0.20, 0.08), key),
        cube("TR_KeyC", (0.05, 0.03, 0.015), (-0.10, -0.20, 0.08), key),
        sphere("TR_Led", 0.012, (0.28, -0.20, 0.26), led, 6, 4),
    ]
    return finish(join(parts, "TapeRecorder"), None, "room/tape_recorder.glb", "static", 0.40)


def build_yard_gate():
    stone = mat("YG_Stone", (0.52, 0.50, 0.46), 0.78)
    dark = mat("YG_Dark", (0.38, 0.36, 0.33), 0.82)
    moss = mat("YG_Moss", (0.30, 0.42, 0.22), 0.86)
    parts = [
        cube("YG_BaseL", (0.28, 0.30, 0.12), (-0.34, 0, 0.06), dark),
        cube("YG_BaseR", (0.28, 0.30, 0.12), (0.34, 0, 0.06), dark),
        cube("YG_PillarL", (0.20, 0.22, 1.08), (-0.34, 0, 0.66), stone),
        cube("YG_PillarR", (0.20, 0.22, 1.08), (0.34, 0, 0.66), stone),
        cube("YG_BlockL", (0.22, 0.24, 0.22), (-0.34, 0, 1.18), dark),
        cube("YG_BlockR", (0.22, 0.24, 0.22), (0.34, 0, 1.18), dark),
        cube("YG_Lintel", (0.88, 0.24, 0.18), (0, 0, 1.32), stone),
        cube("YG_Key", (0.16, 0.26, 0.16), (0, 0, 1.46), dark),
        cube("YG_WedgeL", (0.18, 0.22, 0.14), (-0.22, 0, 1.22), stone),
        cube("YG_WedgeR", (0.18, 0.22, 0.14), (0.22, 0, 1.22), stone),
        cube("YG_MossL", (0.08, 0.06, 0.05), (-0.40, 0.08, 0.42), moss),
        cube("YG_MossR", (0.07, 0.05, 0.04), (0.40, -0.06, 0.88), moss),
    ]
    return finish(join(parts, "YardGate"), None, "room/yard_gate.glb", "static", 0.72)


FURNITURE = [
    build_perfume_table,
    build_bed,
    build_earth_planter,
    build_yard_gate,
    build_flowerpot,
    build_paper_lantern,
    build_papier_vase,
    build_papier_mask,
    build_crate,
    build_tape_recorder,
]

CREATURES = [
    build_chipmunk,
    build_squirrel,
    build_beaver,
    build_fawn,
    build_crow,
    build_crow_oiled,
    build_crow_cleaned,
    build_owl,
    build_hummingbird,
    build_butterfly,
    build_bumblebee,
    build_hermit_frog,
    build_raccoon,
    build_animon,
    build_white_fox,
    build_flower1,
    build_sunflower,
    build_codariocalyx,
    build_soy_bush,
    build_trash_elemental,
    build_oil_slug,
]


def run_named(names):
    hide_keep()
    results = []
    lookup = {fn.__name__: fn for fn in FURNITURE + CREATURES + [build_fox_rig, build_turtle_rig]}
    for name in names:
        results.append((name, lookup[name]()))
    return results
