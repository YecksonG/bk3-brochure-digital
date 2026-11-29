#!/usr/bin/env python3
"""
Build the studio-grade Audi Sportback (BK3 Track Edition) scene in Blender 4.2 Cycles.

Responsibilities (Task 2):
  1. Import CC-BY 5-door base mesh (`audi_sportback_base.glb`), remove front 4-rings
     emblems, front license plate, roof rails, stray artifacts, and stock wheels.
  2. Apply an exact C1 piecewise-smooth world-space diffeomorphism that compacts the
     long wagon wheelbase & rear overhang into sleek Audi A3/RS3 Sportback 8PA
     hatchback proportions (~4.30 m) while preserving 100% circular front & rear
     wheel arches and watertight panel seams.
  3. Build custom motorsport components:
     - 4x deep-dish 16-spoke (8-twin-spoke) metallic crimson-red alloy rims (`#C8102E`),
       low-profile 30/35-series semi-slick tires resting cleanly at Z = 0, slotted-look
       dark metallic rotors, and bright lime-green 6-piston brake calipers (`#65a30d`),
       with front wheels turned +10.5 deg toward the 3/4 front-right studio camera.
     - Debadged jet-black honeycomb single-frame grille (`honeycomb_grille_2k.png` with
       lower `quattro` stencil) with internal bumper-beam polygons cleared and backed by
       a recessed dark radiator plate.
     - Flush crimson-red front splitter lip (`#DC2626`) hugging the lower bumper chin.
     - Red fabric racing tow strap hanging from the front-right lower intake.
     - Aerodynamic gloss-black RS rear roof spoiler at the top of the rear hatch.
  4. Configure multilayer obsidian gloss-black automotive paint (`Coat Weight = 1.0`,
     `Coat Roughness = 0.025`, `IOR = 1.5`), deep smoked cabin glass, crystal-clear
     headlight lenses over smoked/chrome projector internals, carbon-weave mirror caps,
     dark-field `studio_small_09_2k.hdr` + 3 studio area softboxes, `Z = 0` shadow-catcher
     floor, and a 50mm 3/4 front-right camera (`1629x966`, `film_transparent = True`).
"""

import argparse
import math
import os
import sys

import bmesh
import bpy
import mathutils
from bpy_extras.object_utils import world_to_camera_view

ASSETS_DIR = "/tmp/bk3_blender_assets"
BASE_GLB = os.path.join(ASSETS_DIR, "audi_sportback_base.glb")
HDRI_PATH = os.path.join(ASSETS_DIR, "studio_small_09_2k.hdr")
GRILLE_TEX_PATH = os.path.join(ASSETS_DIR, "textures", "honeycomb_grille_2k.png")
DEFAULT_BLEND_OUT = os.path.join(ASSETS_DIR, "audi_bk3_studio.blend")

# Scale factor from GLB decimeter units (~48.0 long) to real-world meters (~4.30 m long)
GLB_TO_METERS = 0.1
# Ground plane offset in GLB Z units so tires of radius 0.3275 m sit at Z = 0.000 m
GLB_GROUND_Z = 0.242


def srgb_to_linear(c: float) -> float:
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_rgba(hex_str: str, alpha: float = 1.0):
    h = hex_str.lstrip("#")
    r = srgb_to_linear(int(h[0:2], 16) / 255.0)
    g = srgb_to_linear(int(h[2:4], 16) / 255.0)
    b = srgb_to_linear(int(h[4:6], 16) / 255.0)
    return (r, g, b, alpha)


def smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 <= edge0:
        return 1.0 if x >= edge1 else 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def sportback_x_diffeo_glb(x: float) -> float:
    """
    Exact C1 piecewise analytical mapping in GLB X coordinates:
      - x <= -11.2: identity (preserves nose + entire front wheel arch [-18.9, -11.5] 100% circular)
      - -11.2 < x <= 9.4: raised-cosine cabin compression (shortens wheelbase smoothly by 2.266 units)
      - 9.4 < x <= 16.9: rigid shift by -2.266 (preserves entire rear wheel arch [9.6, 16.9] 100% circular)
      - x > 16.9: C1 cosine ramp into 0.54x rear overhang compaction for taut Sportback hatchback tail
    """
    xa = -11.2
    xb = 9.4
    l_mid = xb - xa  # 20.6
    a_mid = 0.22
    shift_mid = 0.5 * a_mid * l_mid  # 2.266

    xc = 16.9
    l_ramp = 2.4
    a_rear = 0.46

    if x <= xa:
        return x
    if x <= xb:
        u = (x - xa) / l_mid
        return xa + l_mid * (u - 0.5 * a_mid * (u - math.sin(2.0 * math.pi * u) / (2.0 * math.pi)))
    if x <= xc:
        return x - shift_mid

    x_at_xc = xc - shift_mid
    if x <= xc + l_ramp:
        s = (x - xc) / l_ramp
        return x_at_xc + l_ramp * (s - 0.5 * a_rear * (s - math.sin(math.pi * s) / math.pi))

    x_at_ramp_end = x_at_xc + l_ramp * (1.0 - 0.5 * a_rear)
    return x_at_ramp_end + (1.0 - a_rear) * (x - (xc + l_ramp))


def deform_point_glb_to_meters(p: mathutils.Vector) -> mathutils.Vector:
    """Map a world-space point from GLB coordinates into compacted Sportback meter coordinates."""
    x, y, z = p.x, p.y, p.z
    x1 = sportback_x_diffeo_glb(x)

    # Sportback 8PA fastback D-pillar forward rake & subtle hatchback roofline taper
    sz_rake = smoothstep(9.0, 13.7, z)
    sx_rake = smoothstep(10.5, 23.2, x)
    x_final = x1 - 1.25 * sz_rake * sx_rake

    sz_roof = smoothstep(11.2, 14.3, z)
    sx_roof = smoothstep(8.5, 23.5, x)
    z_final = z - 0.36 * sz_roof * sx_roof

    return mathutils.Vector((
        x_final * GLB_TO_METERS,
        y * GLB_TO_METERS,
        (z_final - GLB_GROUND_Z) * GLB_TO_METERS,
    ))


def remove_objects_by_name(names):
    for name in names:
        obj = bpy.data.objects.get(name)
        if obj is not None:
            bpy.data.objects.remove(obj, do_unlink=True)


def make_principled_material(
    name: str,
    base_color=(0.004, 0.004, 0.005, 1.0),
    metallic: float = 0.0,
    roughness: float = 0.2,
    ior: float = 1.5,
    specular_level: float = 0.5,
    coat_weight: float = 0.0,
    coat_roughness: float = 0.025,
    transmission: float = 0.0,
    sheen_weight: float = 0.0,
    emission_color=(0.0, 0.0, 0.0, 1.0),
    emission_strength: float = 0.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (320, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (0, 0)

    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["IOR"].default_value = ior
    bsdf.inputs["Specular IOR Level"].default_value = specular_level
    bsdf.inputs["Coat Weight"].default_value = coat_weight
    bsdf.inputs["Coat Roughness"].default_value = coat_roughness
    bsdf.inputs["Transmission Weight"].default_value = transmission
    bsdf.inputs["Sheen Weight"].default_value = sheen_weight
    bsdf.inputs["Emission Color"].default_value = emission_color
    bsdf.inputs["Emission Strength"].default_value = emission_strength

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_carbon_fiber_material(name: str = "BK3_Carbon_Mirror"):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (520, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (200, 0)

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-580, 0)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-380, 0)
    mapping.inputs["Scale"].default_value = (160.0, 160.0, 160.0)
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(45.0))

    checker = nt.nodes.new("ShaderNodeTexChecker")
    checker.location = (-160, 80)
    checker.inputs["Color1"].default_value = (0.005, 0.006, 0.007, 1.0)
    checker.inputs["Color2"].default_value = (0.022, 0.024, 0.028, 1.0)
    checker.inputs["Scale"].default_value = 8.0

    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (0, -140)
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.001

    bsdf.inputs["Metallic"].default_value = 0.30
    bsdf.inputs["Roughness"].default_value = 0.22
    bsdf.inputs["IOR"].default_value = 1.5
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.02

    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], checker.inputs["Vector"])
    nt.links.new(checker.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(checker.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_honeycomb_grille_material(name: str = "BK3_Honeycomb_Grille", scale_uv=(1.0, 1.0)):
    """Jet-black honeycomb mesh shader preserving the bright silver-white lower `quattro` stencil."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (560, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (260, 0)

    uv_node = nt.nodes.new("ShaderNodeUVMap")
    uv_node.location = (-620, 0)
    uv_node.uv_map = "UVMap"

    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-440, 0)
    mapping.inputs["Scale"].default_value = (scale_uv[0], scale_uv[1], 1.0)

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.location = (-220, 0)
    img = bpy.data.images.load(GRILLE_TEX_PATH, check_existing=True)
    tex.image = img
    tex.extension = "REPEAT" if scale_uv[0] > 1.01 else "CLIP"

    # Gamma > 1 deepens the dark-navy hex ribs to jet-black (0.02^1.8 -> 0.0009) while keeping
    # the white `quattro` letters (~0.85^1.8 -> 0.75) crisp and legible!
    gamma = nt.nodes.new("ShaderNodeGamma")
    gamma.location = (40, 60)
    gamma.inputs["Gamma"].default_value = 2.1

    bsdf.inputs["Metallic"].default_value = 0.22
    bsdf.inputs["Roughness"].default_value = 0.28
    bsdf.inputs["Specular IOR Level"].default_value = 0.35
    bsdf.inputs["Coat Weight"].default_value = 0.35
    bsdf.inputs["Coat Roughness"].default_value = 0.08
    bsdf.inputs["IOR"].default_value = 1.5

    nt.links.new(uv_node.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], gamma.inputs["Color"])
    nt.links.new(gamma.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def assign_single_material(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.material_index = 0


def set_smooth_shading(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def setup_front_grille_and_backing(mat_grille, mat_side_grille, mat_dark_backing, mat_trim_black):
    """
    Clear internal ring-mount crossbar faces from Object_43 so zero ghost silhouette shows
    behind the debadged honeycomb mesh, project clean frontal UVs onto Object_46 so `quattro`
    reads left-to-right at the bottom, and add a recessed matte-black radiator backing.
    """
    grille = bpy.data.objects.get("Object_46")
    if grille is None:
        raise RuntimeError("Missing front grille mesh Object_46")

    # Strip interior ring-holder/beam faces from Object_43 while preserving the outer frame bezel
    frame_obj = bpy.data.objects.get("Object_43")
    if frame_obj is not None:
        bm_f = bmesh.new()
        bm_f.from_mesh(frame_obj.data)
        to_del = [
            f for f in bm_f.faces
            if abs(f.calc_center_median().y) < 0.335 and 0.285 < f.calc_center_median().z < 0.635
        ]
        if to_del:
            bmesh.ops.delete(bm_f, geom=to_del, context="FACES")
        bm_f.to_mesh(frame_obj.data)
        bm_f.free()
        frame_obj.data.update()

    mesh = grille.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers["UVMap"].data

    verts_world = [grille.matrix_world @ v.co for v in mesh.vertices]
    ymin = min(v.y for v in verts_world)
    ymax = max(v.y for v in verts_world)
    zmin = min(v.z for v in verts_world)
    zmax = max(v.z for v in verts_world)
    dy = max(1e-5, ymax - ymin)
    dz = max(1e-5, zmax - zmin)

    # Looking at front (-X) from viewer perspective: left of grille is +Y, right of grille is -Y
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v_idx = mesh.loops[loop_idx].vertex_index
            vw = verts_world[v_idx]
            u = (ymax - vw.y) / dy
            v = (vw.z - zmin) / dz
            uv_layer[loop_idx].uv = (u, v)

    assign_single_material(grille, mat_grille)
    set_smooth_shading(grille)

    # Create dark radiator/intercooler backing mesh recessed +0.028m along +X
    backing_mesh = grille.data.copy()
    backing_mesh.name = "grille_backing_dark_mesh"
    for v in backing_mesh.vertices:
        v.co.x += 0.028
    backing_obj = bpy.data.objects.new("grille_backing_dark", backing_mesh)
    backing_obj.matrix_world = grille.matrix_world.copy()
    bpy.context.collection.objects.link(backing_obj)
    assign_single_material(backing_obj, mat_dark_backing)

    # Side lower intake grilles (Object_50 left, Object_56 right): map pure honeycomb sub-region (v in [0.40, 0.94])
    for side_name in ("Object_50", "Object_56"):
        sobj = bpy.data.objects.get(side_name)
        if sobj is None:
            continue
        sm = sobj.data
        if not sm.uv_layers:
            sm.uv_layers.new(name="UVMap")
        suv = sm.uv_layers["UVMap"].data
        svw = [sobj.matrix_world @ v.co for v in sm.vertices]
        sy0, sy1 = min(v.y for v in svw), max(v.y for v in svw)
        sz0, sz1 = min(v.z for v in svw), max(v.z for v in svw)
        for poly in sm.polygons:
            for li in poly.loop_indices:
                vw = svw[sm.loops[li].vertex_index]
                u = 0.05 + 0.52 * ((sy1 - vw.y) / max(1e-5, sy1 - sy0))
                v = 0.40 + 0.54 * ((vw.z - sz0) / max(1e-5, sz1 - sz0))
                suv[li].uv = (u, v)
        assign_single_material(sobj, mat_side_grille)

    # Single-frame surround & lower intake frames in sleek RS satin/gloss black
    for frame_name in ("Object_43", "Object_48", "Object_54", "Object_189"):
        fobj = bpy.data.objects.get(frame_name)
        if fobj is not None:
            assign_single_material(fobj, mat_trim_black)
            set_smooth_shading(fobj)


def build_front_splitter_lip(body_obj, mat_red_splitter):
    """Build a flush crimson-red lower front splitter lip edge matching frame_015.png."""
    chin_obj = bpy.data.objects.get("Object_189")
    verts_body = [body_obj.matrix_world @ v.co for v in body_obj.data.vertices]
    verts_chin = [chin_obj.matrix_world @ v.co for v in chin_obj.data.vertices] if chin_obj else []
    all_front = verts_body + verts_chin

    # Trace lower front bumper edge across Y in [-0.74, +0.74] so it tucks cleanly under the bumper
    n_samples = 33
    ys = [-0.74 + (1.48 * i / (n_samples - 1)) for i in range(n_samples)]
    profile_centers = []
    for y_t in ys:
        band = [p for p in all_front if abs(p.y - y_t) < 0.042 and p.x < -1.98 and 0.12 < p.z < 0.24]
        if band:
            band.sort(key=lambda p: p.x + 0.85 * p.z)
            top_k = band[: max(1, min(4, len(band)))]
            cx = sum(p.x for p in top_k) / len(top_k)
            cz = min(p.z for p in top_k)
        else:
            t = abs(y_t) / 0.74
            cx = -2.390 + 0.23 * (t ** 2.15)
            cz = 0.146 + 0.020 * (t ** 2)
        profile_centers.append((cx, y_t, cz))

    smoothed = []
    for i in range(n_samples):
        seg = profile_centers[max(0, i - 2): min(n_samples, i + 3)]
        sx = sum(p[0] for p in seg) / len(seg)
        sz = sum(p[2] for p in seg) / len(seg)
        t_end = (abs(ys[i]) / 0.74) ** 2
        # Tight 6mm forward lip reveal tapering flush into the bumper corners
        protrude = 0.007 * (1.0 - 0.85 * t_end)
        smoothed.append((sx - protrude, ys[i], max(0.136, sz - 0.002)))

    bm = bmesh.new()
    rings = []
    for x, y, z in smoothed:
        ny = 0.26 * (y / 0.74)
        nx = -math.sqrt(max(0.1, 1.0 - ny * ny))
        half_h = 0.0055 * (1.0 - 0.25 * ((abs(y) / 0.74) ** 2))
        depth = 0.042
        v_ft = bm.verts.new((x, y, z + half_h))
        v_fb = bm.verts.new((x + 0.002, y, z - half_h))
        v_rb = bm.verts.new((x - nx * depth, y - ny * depth, z - half_h))
        v_rt = bm.verts.new((x - nx * depth, y - ny * depth, z + half_h))
        rings.append((v_ft, v_fb, v_rb, v_rt))

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(4):
            kn = (k + 1) % 4
            bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("front_splitter_lip_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("front_splitter_lip", mesh)
    bpy.context.collection.objects.link(obj)
    assign_single_material(obj, mat_red_splitter)
    set_smooth_shading(obj)
    return obj


def build_racing_tow_strap(mat_tow_red, mat_dark_metal):
    """
    Build a crimson-red fabric racing tow strap hanging cleanly from the front-right lower
    intake (inboard of the round fog light, terminating cleanly above the splitter lip).
    """
    bm = bmesh.new()

    strap_w = 0.034
    strap_t = 0.004
    spine = [
        (-2.278, 0.455, 0.312),
        (-2.306, 0.457, 0.306),
        (-2.326, 0.459, 0.292),
        (-2.337, 0.461, 0.266),
        (-2.341, 0.462, 0.236),
        (-2.339, 0.463, 0.210),
        (-2.331, 0.462, 0.204),
        (-2.325, 0.460, 0.224),
        (-2.327, 0.459, 0.256),
    ]

    rings = []
    for i, (x, y, z) in enumerate(spine):
        twist = math.radians(10.0) * (i / max(1, len(spine) - 1))
        wy = (strap_w * 0.5) * math.cos(twist)
        wx = (strap_w * 0.5) * math.sin(twist)
        v0 = bm.verts.new((x - strap_t - wx, y - wy, z))
        v1 = bm.verts.new((x - strap_t + wx, y + wy, z))
        v2 = bm.verts.new((x + strap_t + wx, y + wy, z + 0.0018))
        v3 = bm.verts.new((x + strap_t - wx, y - wy, z + 0.0018))
        rings.append((v0, v1, v2, v3))

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(4):
            kn = (k + 1) % 4
            bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("tow_strap_red_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("tow_strap_red", mesh)
    bpy.context.collection.objects.link(obj)
    assign_single_material(obj, mat_tow_red)
    set_smooth_shading(obj)

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=16,
        radius=0.013,
        depth=0.026,
        location=(-2.284, 0.455, 0.310),
        rotation=(0.0, math.radians(80.0), 0.0),
    )
    bolt = bpy.context.active_object
    bolt.name = "tow_strap_bracket"
    assign_single_material(bolt, mat_dark_metal)
    set_smooth_shading(bolt)
    return obj


def build_rear_roof_spoiler(body_obj, mat_body_black):
    """Build a clean aerodynamic RS Sportback roof spoiler along the top trailing edge of the rear hatch."""
    mw = body_obj.matrix_world
    verts_w = [mw @ v.co for v in body_obj.data.vertices]

    n_samples = 25
    ys = [-0.55 + (1.10 * i / (n_samples - 1)) for i in range(n_samples)]
    stations = []
    for y_t in ys:
        band = [p for p in verts_w if abs(p.y - y_t) < 0.045 and p.x > 0.85 and p.z > 1.20]
        if band:
            band.sort(key=lambda p: -(p.x + 1.5 * p.z))
            top_k = band[: max(1, min(4, len(band)))]
            rx = sum(p.x for p in top_k) / len(top_k)
            rz = sum(p.z for p in top_k) / len(top_k)
        else:
            t = (y_t / 0.55) ** 2
            rx = 1.41 - 0.06 * t
            rz = 1.315 - 0.025 * t
        stations.append((rx, y_t, rz))

    smoothed = []
    for i in range(n_samples):
        seg = stations[max(0, i - 2): min(n_samples, i + 3)]
        sx = sum(p[0] for p in seg) / len(seg)
        sz = sum(p[2] for p in seg) / len(seg)
        smoothed.append((sx, ys[i], sz))

    bm = bmesh.new()
    rings = []
    for x, y, z in smoothed:
        t_lat = (y / 0.55) ** 2
        chord = 0.160 * (1.0 - 0.18 * t_lat)
        kick_z = 0.022 * (1.0 - 0.25 * t_lat)
        drop_side = 0.016 * t_lat
        v0 = bm.verts.new((x - 0.045, y, z - 0.012 - drop_side))
        v1 = bm.verts.new((x - 0.040, y, z + 0.004 - drop_side * 0.4))
        v2 = bm.verts.new((x + chord * 0.55, y, z + kick_z * 0.55 + 0.009))
        v3 = bm.verts.new((x + chord, y, z + kick_z + 0.007))
        v4 = bm.verts.new((x + chord - 0.006, y, z + kick_z - 0.006))
        v5 = bm.verts.new((x + chord * 0.45, y, z - 0.005 - drop_side * 0.6))
        rings.append((v0, v1, v2, v3, v4, v5))

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        n_v = len(r0)
        for k in range(n_v):
            kn = (k + 1) % n_v
            bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("rear_roof_spoiler_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("rear_roof_spoiler", mesh)
    bpy.context.collection.objects.link(obj)
    assign_single_material(obj, mat_body_black)
    set_smooth_shading(obj)
    return obj


def create_lathe_bmesh(profile_yz, n_seg: int = 72):
    """Revolve a 2D profile [(y, r), ...] around the Y axis (wheel axle = Y, outer face = +Y)."""
    bm = bmesh.new()
    rings = []
    for seg in range(n_seg):
        theta = 2.0 * math.pi * seg / n_seg
        ct = math.cos(theta)
        st = math.sin(theta)
        ring = [bm.verts.new((r * ct, y, r * st)) for (y, r) in profile_yz]
        rings.append(ring)

    m = len(profile_yz)
    for seg in range(n_seg):
        r0 = rings[seg]
        r1 = rings[(seg + 1) % n_seg]
        for j in range(m):
            jn = (j + 1) % m
            bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def build_wheel_meshes(
    r_tire: float,
    mat_crimson_rim,
    mat_dark_cap,
    mat_tire,
    mat_rotor,
    mat_green_caliper,
):
    """
    Build sleek low-profile 19"/20" track wheel & brake meshes centered at origin:
      - Low-profile semi-slick tire (`r_tire = 0.3275m`, `r_rim = 0.270m` -> 57.5mm 30/35-series sidewall!)
      - Deep-dish 16-spoke (8-twin-spoke) BBS-style crimson-red alloy rim with stepped barrel lip & 5 lugs
      - 380mm dark metallic brake rotor + bell hat
      - Sculpted 6-piston lime-green racing brake caliper
    """
    r_rim = 0.270
    hw = 0.123

    # 1. Sleek low-profile 30/35-series semi-slick track tire
    tire_profile = [
        (hw - 0.008, r_rim - 0.004),
        (hw - 0.001, r_rim + 0.006),  # crisp rim protector lip
        (hw + 0.003, r_rim + 0.024),  # taut low-profile sidewall
        (hw + 0.001, r_tire - 0.014),  # squared motorsport shoulder
        (hw - 0.012, r_tire - 0.003),
        (0.068, r_tire),
        (0.056, r_tire),
        (0.054, r_tire - 0.0032),  # groove 1
        (0.045, r_tire - 0.0032),
        (0.043, r_tire),
        (0.014, r_tire),
        (0.012, r_tire - 0.0032),  # groove 2
        (0.003, r_tire - 0.0032),
        (0.001, r_tire),
        (-0.030, r_tire),
        (-0.032, r_tire - 0.0032),  # groove 3
        (-0.041, r_tire - 0.0032),
        (-0.043, r_tire),
        (-hw + 0.012, r_tire - 0.003),
        (-hw - 0.001, r_tire - 0.014),
        (-hw - 0.003, r_rim + 0.024),
        (-hw + 0.001, r_rim + 0.006),
        (-hw + 0.008, r_rim - 0.004),
        (0.0, r_rim - 0.008),
    ]
    bm_tire = create_lathe_bmesh(tire_profile, n_seg=72)
    tire_mesh = bpy.data.meshes.new("BK3_Tire_Mesh")
    bm_tire.to_mesh(tire_mesh)
    bm_tire.free()
    tire_mesh.materials.append(mat_tire)
    for p in tire_mesh.polygons:
        p.use_smooth = True

    # 2. Deep-dish 16-spoke (8-twin-spoke) BBS-style alloy rim (matching real_parked_010.png)
    barrel_profile = [
        (0.118, r_rim + 0.003),  # outer flange curl
        (0.120, r_rim - 0.004),
        (0.108, r_rim - 0.009),  # deep outer dish lip
        (0.090, r_rim - 0.012),
        (0.086, r_rim - 0.020),  # stepped BBS motorsport barrel ring
        (0.070, r_rim - 0.022),  # spoke landing shelf
        (0.054, r_rim - 0.028),
        (-0.105, r_rim - 0.030),  # inner barrel
        (-0.108, r_rim + 0.001),
        (-0.100, r_rim + 0.001),
        (-0.098, r_rim - 0.022),
        (0.068, r_rim - 0.015),
        (0.108, r_rim - 0.002),
    ]
    bm_rim = create_lathe_bmesh(barrel_profile, n_seg=72)

    hub_profile = [
        (0.044, 0.035),
        (0.038, 0.044),
        (0.034, 0.066),
        (0.052, 0.082),
        (0.028, 0.084),
        (0.014, 0.054),
        (0.014, 0.035),
    ]
    bm_hub = create_lathe_bmesh(hub_profile, n_seg=48)
    tmp_hub = bpy.data.meshes.new("_tmp_hub")
    bm_hub.to_mesh(tmp_hub)
    bm_hub.free()
    bm_rim.from_mesh(tmp_hub)
    bpy.data.meshes.remove(tmp_hub)

    # 8 twin-spoke pairs = 16 sculpted 3D concave spokes
    n_pairs = 8
    n_stations = 9
    for pair_idx in range(n_pairs):
        base_ang = 2.0 * math.pi * pair_idx / n_pairs
        for sign in (-1.0, 1.0):
            spoke_rings = []
            for st_i in range(n_stations):
                t = st_i / (n_stations - 1)
                r = 0.074 + t * (r_rim - 0.023 - 0.074)
                ang_offset = sign * math.radians(6.0 + 2.2 * (1.0 - t))
                ang = base_ang + ang_offset
                # Deep-dish concave sweep from recessed hub (y=0.044) to stepped barrel shelf (y=0.076)
                y_front = 0.044 + 0.032 * (t ** 1.35) + 0.005 * math.sin(math.pi * t)
                y_back = y_front - (0.021 - 0.005 * t)
                half_w = 0.0068 - 0.0012 * t

                ca, sa = math.cos(ang), math.sin(ang)
                tx, tz = -sa, ca
                cx, cz = r * ca, r * sa

                v0 = bm_rim.verts.new((cx - tx * half_w * 0.78, y_front + 0.0020, cz - tz * half_w * 0.78))
                v1 = bm_rim.verts.new((cx + tx * half_w * 0.78, y_front + 0.0020, cz + tz * half_w * 0.78))
                v2 = bm_rim.verts.new((cx + tx * half_w, y_front - 0.002, cz + tz * half_w))
                v3 = bm_rim.verts.new((cx + tx * half_w * 1.08, y_back, cz + tz * half_w * 1.08))
                v4 = bm_rim.verts.new((cx - tx * half_w * 1.08, y_back, cz - tz * half_w * 1.08))
                v5 = bm_rim.verts.new((cx - tx * half_w, y_front - 0.002, cz - tz * half_w))
                spoke_rings.append((v0, v1, v2, v3, v4, v5))

            for st_i in range(n_stations - 1):
                r0, r1 = spoke_rings[st_i], spoke_rings[st_i + 1]
                for k in range(6):
                    kn = (k + 1) % 6
                    bm_rim.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
            bm_rim.faces.new(spoke_rings[0][::-1])
            bm_rim.faces.new(spoke_rings[-1])

    bmesh.ops.recalc_face_normals(bm_rim, faces=bm_rim.faces)

    # Dark center cap + 5 lug bolts (slot 1)
    bm_cap = bmesh.new()
    bmesh.ops.create_cone(
        bm_cap,
        cap_ends=True,
        cap_tris=False,
        segments=32,
        radius1=0.0355,
        radius2=0.034,
        depth=0.012,
        matrix=mathutils.Matrix.Translation((0.0, 0.047, 0.0)) @ mathutils.Matrix.Rotation(math.pi * 0.5, 4, "X"),
    )
    for lug_i in range(5):
        la = 2.0 * math.pi * lug_i / 5.0
        lx, lz = 0.055 * math.cos(la), 0.055 * math.sin(la)
        bmesh.ops.create_cone(
            bm_cap,
            cap_ends=True,
            cap_tris=False,
            segments=6,
            radius1=0.0068,
            radius2=0.0062,
            depth=0.014,
            matrix=mathutils.Matrix.Translation((lx, 0.042, lz)) @ mathutils.Matrix.Rotation(math.pi * 0.5, 4, "X"),
        )
    bmesh.ops.recalc_face_normals(bm_cap, faces=bm_cap.faces)
    for f in bm_cap.faces:
        f.material_index = 1

    tmp_cap = bpy.data.meshes.new("_tmp_cap")
    bm_cap.to_mesh(tmp_cap)
    bm_cap.free()
    bm_rim.from_mesh(tmp_cap)
    bpy.data.meshes.remove(tmp_cap)

    rim_mesh = bpy.data.meshes.new("BK3_Crimson_Rim_Mesh")
    bm_rim.to_mesh(rim_mesh)
    bm_rim.free()
    rim_mesh.materials.append(mat_crimson_rim)
    rim_mesh.materials.append(mat_dark_cap)
    for p in rim_mesh.polygons:
        p.use_smooth = True

    # 3. Big Brake Kit Rotor (396mm disc behind spokes)
    rotor_profile = [
        (0.020, 0.086),
        (0.012, 0.095),
        (0.012, 0.198),
        (-0.002, 0.198),
        (-0.002, 0.086),
    ]
    bm_rotor = create_lathe_bmesh(rotor_profile, n_seg=64)
    rotor_mesh = bpy.data.meshes.new("BK3_Rotor_Mesh")
    bm_rotor.to_mesh(rotor_mesh)
    bm_rotor.free()
    rotor_mesh.materials.append(mat_rotor)
    for p in rotor_mesh.polygons:
        p.use_smooth = True

    # 4. Sculpted 6-piston Lime-Green Racing Caliper
    bm_cal = bmesh.new()
    cal_rings = []
    n_arc = 11
    for i in range(n_arc):
        ang = math.radians(-28.0 + 68.0 * (i / (n_arc - 1)))
        ca, sa = math.cos(ang), math.sin(ang)
        r_in = 0.142
        r_out = 0.220 - 0.006 * ((2.0 * i / (n_arc - 1) - 1.0) ** 2)
        y_in = -0.020
        y_out = 0.031
        v0 = bm_cal.verts.new((r_in * ca, y_out, r_in * sa))
        v1 = bm_cal.verts.new((r_out * ca, y_out - 0.003, r_out * sa))
        v2 = bm_cal.verts.new(((r_out + 0.005) * ca, 0.5 * (y_in + y_out), (r_out + 0.005) * sa))
        v3 = bm_cal.verts.new((r_out * ca, y_in + 0.003, r_out * sa))
        v4 = bm_cal.verts.new((r_in * ca, y_in, r_in * sa))
        cal_rings.append((v0, v1, v2, v3, v4))

    for i in range(n_arc - 1):
        r0, r1 = cal_rings[i], cal_rings[i + 1]
        for k in range(5):
            kn = (k + 1) % 5
            bm_cal.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
    bm_cal.faces.new(cal_rings[0][::-1])
    bm_cal.faces.new(cal_rings[-1])
    bmesh.ops.recalc_face_normals(bm_cal, faces=bm_cal.faces)

    caliper_mesh = bpy.data.meshes.new("BK3_Green_Caliper_Mesh")
    bm_cal.to_mesh(caliper_mesh)
    bm_cal.free()
    caliper_mesh.materials.append(mat_green_caliper)
    for p in caliper_mesh.polygons:
        p.use_smooth = True

    return tire_mesh, rim_mesh, rotor_mesh, caliper_mesh


def place_four_wheels(tire_mesh, rim_mesh, rotor_mesh, caliper_mesh, r_tire: float):
    """Place FR, FL, RR, RL wheel assemblies with front wheels turned +10.5 deg toward the 3/4 camera."""
    x_front = sportback_x_diffeo_glb(-15.185) * GLB_TO_METERS
    x_rear = sportback_x_diffeo_glb(13.320) * GLB_TO_METERS
    y_track = 0.785
    steer_rad = math.radians(10.5)

    specs = [
        ("FR", (x_front, +y_track, r_tire), steer_rad, False),
        ("FL", (x_front, -y_track, r_tire), math.pi + steer_rad, True),
        ("RR", (x_rear, +y_track, r_tire), 0.0, False),
        ("RL", (x_rear, -y_track, r_tire), math.pi, True),
    ]

    for tag, loc, rot_z, is_left in specs:
        for suffix, mesh in (
            (f"wheel_{tag}_tire", tire_mesh),
            (f"wheel_{tag}_rim", rim_mesh),
            (f"wheel_{tag}_rotor", rotor_mesh),
        ):
            obj = bpy.data.objects.new(suffix, mesh)
            obj.location = loc
            obj.rotation_euler = (0.0, 0.0, rot_z)
            bpy.context.collection.objects.link(obj)

        cal = bpy.data.objects.new(f"caliper_{tag}_green", caliper_mesh)
        cal.location = loc
        if is_left:
            cal.rotation_euler = (math.pi, 0.0, steer_rad if "F" in tag else 0.0)
        else:
            cal.rotation_euler = (0.0, 0.0, rot_z)
        bpy.context.collection.objects.link(cal)


def apply_automotive_materials():
    """Create and assign obsidian-black PBR Cycles shaders across body, glass, lights, and trims."""
    mat_paint = make_principled_material(
        "BK3_Gloss_Black_Paint",
        base_color=(0.004, 0.004, 0.005, 1.0),
        metallic=0.14,
        roughness=0.15,
        ior=1.5,
        specular_level=0.50,
        coat_weight=1.0,
        coat_roughness=0.025,
    )
    mat_satin_trim = make_principled_material(
        "BK3_Satin_Black_Trim",
        base_color=(0.007, 0.007, 0.009, 1.0),
        metallic=0.18,
        roughness=0.26,
        ior=1.5,
        specular_level=0.40,
        coat_weight=0.55,
        coat_roughness=0.05,
    )
    mat_dark_underbody = make_principled_material(
        "BK3_Dark_Interior_Underbody",
        base_color=(0.006, 0.006, 0.008, 1.0),
        metallic=0.05,
        roughness=0.68,
        ior=1.45,
        specular_level=0.20,
    )
    mat_tinted_glass = make_principled_material(
        "BK3_Smoked_Window_Glass",
        base_color=(0.006, 0.008, 0.011, 1.0),
        metallic=0.0,
        roughness=0.025,
        ior=1.52,
        specular_level=0.48,
        coat_weight=1.0,
        coat_roughness=0.015,
        transmission=0.05,
    )
    mat_headlight_lens = make_principled_material(
        "BK3_Clear_Headlight_Lens",
        base_color=(0.96, 0.98, 1.0, 1.0),
        metallic=0.0,
        roughness=0.02,
        ior=1.52,
        coat_weight=1.0,
        coat_roughness=0.01,
        transmission=0.94,
    )
    mat_headlight_housing = make_principled_material(
        "BK3_Headlight_Smoked_Housing",
        base_color=(0.006, 0.007, 0.009, 1.0),
        metallic=0.35,
        roughness=0.22,
        coat_weight=0.35,
    )
    mat_headlight_gunmetal = make_principled_material(
        "BK3_Headlight_Gunmetal_Bezel",
        base_color=(0.032, 0.035, 0.042, 1.0),
        metallic=0.86,
        roughness=0.18,
    )
    mat_headlight_projector = make_principled_material(
        "BK3_Headlight_Projector_Chrome",
        base_color=(0.76, 0.80, 0.86, 1.0),
        metallic=0.96,
        roughness=0.06,
        emission_color=(0.85, 0.90, 1.0, 1.0),
        emission_strength=0.08,
    )
    mat_fog_lens = make_principled_material(
        "BK3_Fog_Projector_Lens",
        base_color=(0.68, 0.72, 0.78, 1.0),
        metallic=0.60,
        roughness=0.05,
        coat_weight=1.0,
        coat_roughness=0.015,
    )
    mat_taillight_red = make_principled_material(
        "BK3_Taillight_Ruby_Glass",
        base_color=(0.42, 0.008, 0.012, 1.0),
        metallic=0.1,
        roughness=0.04,
        coat_weight=1.0,
        coat_roughness=0.02,
        transmission=0.62,
    )
    mat_mirror_glass = make_principled_material(
        "BK3_Mirror_Reflective",
        base_color=(0.86, 0.88, 0.90, 1.0),
        metallic=0.98,
        roughness=0.02,
    )
    mat_exhaust_chrome = make_principled_material(
        "BK3_Dark_Chrome",
        base_color=(0.20, 0.21, 0.23, 1.0),
        metallic=0.92,
        roughness=0.16,
    )
    mat_carbon = make_carbon_fiber_material("BK3_Carbon_Mirror")
    mat_grille = make_honeycomb_grille_material("BK3_Honeycomb_Grille", scale_uv=(1.0, 1.0))
    mat_side_grille = make_honeycomb_grille_material("BK3_Side_Honeycomb_Grille", scale_uv=(1.0, 1.0))

    # Crimson-red anodized metallic rims (#C8102E)
    mat_crimson_rim = make_principled_material(
        "BK3_Crimson_Red_Rim",
        base_color=hex_to_rgba("#C8102E"),
        metallic=0.82,
        roughness=0.19,
        ior=1.5,
        coat_weight=0.85,
        coat_roughness=0.035,
    )
    mat_dark_cap = make_principled_material(
        "BK3_Wheel_Dark_Cap",
        base_color=(0.012, 0.013, 0.016, 1.0),
        metallic=0.78,
        roughness=0.20,
        coat_weight=0.6,
    )
    mat_tire = make_principled_material(
        "BK3_Tire_Rubber",
        base_color=(0.007, 0.007, 0.008, 1.0),
        metallic=0.0,
        roughness=0.55,
        ior=1.46,
        specular_level=0.22,
    )
    mat_rotor = make_principled_material(
        "BK3_Brake_Rotor_Iron",
        base_color=(0.14, 0.145, 0.155, 1.0),
        metallic=0.88,
        roughness=0.25,
    )
    mat_green_caliper = make_principled_material(
        "BK3_Lime_Green_Caliper",
        base_color=hex_to_rgba("#65a30d"),
        metallic=0.32,
        roughness=0.17,
        coat_weight=1.0,
        coat_roughness=0.03,
    )
    mat_red_splitter = make_principled_material(
        "BK3_Splitter_Red",
        base_color=hex_to_rgba("#DC2626"),
        metallic=0.22,
        roughness=0.18,
        coat_weight=0.90,
        coat_roughness=0.03,
    )
    mat_tow_red = make_principled_material(
        "BK3_Tow_Strap_Fabric_Red",
        base_color=hex_to_rgba("#C8102E"),
        metallic=0.0,
        roughness=0.68,
        specular_level=0.25,
        sheen_weight=0.45,
    )

    # Default all imported meshes to matte dark interior/underbody so zero untextured leaks remain
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            assign_single_material(obj, mat_dark_underbody)
            set_smooth_shading(obj)

    # Main painted body shell & exterior door handles
    for name in ("Object_191", "Object_4", "Object_6", "Object_8", "Object_10", "Object_167"):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            assign_single_material(obj, mat_paint)

    # Carbon-fiber mirror caps + satin black window/rocker/diffuser trims
    for name in ("Object_152", "Object_157"):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            assign_single_material(obj, mat_carbon)
    for name in ("Object_153", "Object_154", "Object_158", "Object_159", "Object_20", "Object_94", "Object_186", "Object_187"):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            assign_single_material(obj, mat_satin_trim)
    for name in ("Object_155", "Object_160"):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            assign_single_material(obj, mat_mirror_glass)

    # Tinted cabin windows
    for name in ("Object_185", "Object_113", "Object_124", "Object_135", "Object_145", "Object_147", "Object_168"):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            assign_single_material(obj, mat_tinted_glass)

    # Smoked dark-housing headlights with gunmetal inner bezel, chrome projector bowl & clear outer lens
    for name in ("Object_27", "Object_28", "Object_30"):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            assign_single_material(obj, mat_headlight_housing)
    for name in ("Object_29", "Object_31"):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            assign_single_material(obj, mat_headlight_gunmetal)
    for name in ("Object_32",):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            assign_single_material(obj, mat_headlight_projector)
    if "Object_60" in bpy.data.objects:
        assign_single_material(bpy.data.objects["Object_60"], mat_headlight_lens)

    # Lower intake round fog lights
    for name in ("Object_51", "Object_57"):
        if name in bpy.data.objects:
            assign_single_material(bpy.data.objects[name], mat_fog_lens)
    for name in ("Object_52", "Object_58"):
        if name in bpy.data.objects:
            assign_single_material(bpy.data.objects[name], mat_headlight_housing)

    # Rear taillights & exhaust tips
    for name in ("Object_40", "Object_41", "Object_62"):
        if name in bpy.data.objects:
            assign_single_material(bpy.data.objects[name], mat_taillight_red)
    for name in ("Object_96",):
        if name in bpy.data.objects:
            assign_single_material(bpy.data.objects[name], mat_exhaust_chrome)

    return {
        "paint": mat_paint,
        "satin_trim": mat_satin_trim,
        "dark_underbody": mat_dark_underbody,
        "grille": mat_grille,
        "side_grille": mat_side_grille,
        "crimson_rim": mat_crimson_rim,
        "dark_cap": mat_dark_cap,
        "tire": mat_tire,
        "rotor": mat_rotor,
        "green_caliper": mat_green_caliper,
        "red_splitter": mat_red_splitter,
        "tow_red": mat_tow_red,
    }


def aim_object_at(obj, target_pt):
    direction = mathutils.Vector(target_pt) - obj.location
    rot_quat = direction.to_track_quat("-Z", "Y")
    obj.rotation_euler = rot_quat.to_euler()


def setup_studio_environment_lights_and_camera():
    scene = bpy.context.scene

    # 1. Shadow Catcher Floor at Z = 0
    bpy.ops.mesh.primitive_plane_add(size=28.0, location=(0.0, 0.0, 0.0))
    floor = bpy.context.active_object
    floor.name = "shadow_catcher_floor"
    floor.is_shadow_catcher = True
    mat_floor = make_principled_material(
        "BK3_Shadow_Catcher_Mat",
        base_color=(0.035, 0.035, 0.038, 1.0),
        roughness=0.85,
        specular_level=0.15,
    )
    assign_single_material(floor, mat_floor)

    # 2. Controlled Low-Key Studio HDRI World Shader (deep obsidian body + soft grounded contact shadow)
    world = bpy.data.worlds.new("BK3_Studio_World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    w_out = nt.nodes.new("ShaderNodeOutputWorld")
    w_out.location = (420, 0)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.location = (180, 0)
    bg.inputs["Strength"].default_value = 0.16

    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.location = (-140, 0)
    env.image = bpy.data.images.load(HDRI_PATH, check_existing=True)

    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-380, 0)
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, math.radians(128.0))

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-580, 0)

    nt.links.new(tex_coord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], env.inputs["Vector"])
    nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], w_out.inputs["Surface"])

    # 3. Three Calibrated Automotive Studio Softbox Area Lights
    def add_area_light(name, loc, target, energy, size_x, size_y, color=(1.0, 0.99, 0.98)):
        ldata = bpy.data.lights.new(name=name + "_data", type="AREA")
        ldata.shape = "RECTANGLE"
        ldata.size = size_x
        ldata.size_y = size_y
        ldata.energy = energy
        ldata.color = color
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = loc
        bpy.context.collection.objects.link(lobj)
        aim_object_at(lobj, target)
        return lobj

    # Overhead strip softbox for sleek roof/hood/beltline specular ribbon
    add_area_light(
        "studio_light_overhead",
        loc=(-0.25, 0.80, 3.45),
        target=(-0.25, 0.05, 0.72),
        energy=135.0,
        size_x=6.0,
        size_y=1.15,
    )
    # Front-right 3/4 key softbox illuminating crimson-red rims, green calipers, passenger doors & grille
    add_area_light(
        "studio_light_key",
        loc=(-3.90, 4.15, 1.65),
        target=(-0.45, 0.35, 0.50),
        energy=115.0,
        size_x=3.6,
        size_y=1.8,
    )
    # Far-side rim kicker carving hood crease, far A-pillar & RS roof spoiler silhouette
    add_area_light(
        "studio_light_rim",
        loc=(-2.60, -3.45, 2.20),
        target=(-0.80, -0.25, 0.70),
        energy=95.0,
        size_x=4.2,
        size_y=1.3,
        color=(0.94, 0.97, 1.0),
    )

    # 4. 50mm Studio Camera at 3/4 Front-Right (rear on left, passenger side & front grille on right-center)
    cam_data = bpy.data.cameras.new("studio_camera_data")
    cam_data.lens = 50.0
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0
    cam_obj = bpy.data.objects.new("studio_camera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    scene.render.engine = "CYCLES"
    scene.render.film_transparent = True
    scene.render.resolution_x = 1629
    scene.render.resolution_y = 966
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"

    target = mathutils.Vector((-0.26, 0.02, 0.53))
    cam_dir = mathutils.Vector((-3.85, 3.32, 0.33)).normalized()
    dist = 5.40
    cam_obj.location = target + cam_dir * dist
    aim_object_at(cam_obj, target)
    bpy.context.view_layer.update()

    car_meshes = [o for o in scene.objects if o.type == "MESH" and o.name != "shadow_catcher_floor" and not o.hide_render]
    for _ in range(6):
        xs, ys = [], []
        for o in car_meshes:
            for c in o.bound_box:
                p = world_to_camera_view(scene, cam_obj, o.matrix_world @ mathutils.Vector(c))
                xs.append(p.x)
                ys.append(p.y)
        xmin, xmax = min(xs), max(xs)
        ymin, ymax = min(ys), max(ys)
        span_x = xmax - xmin
        span_y = ymax - ymin
        scale_needed = max(span_x / 0.86, span_y / 0.82)
        dist *= scale_needed
        cx = 0.5 * (xmin + xmax)
        cy = 0.5 * (ymin + ymax)
        right_vec = cam_obj.matrix_world.to_3x3() @ mathutils.Vector((1.0, 0.0, 0.0))
        up_vec = cam_obj.matrix_world.to_3x3() @ mathutils.Vector((0.0, 1.0, 0.0))
        target += right_vec * ((cx - 0.50) * dist * 0.65) + up_vec * ((cy - 0.51) * dist * 0.45)
        cam_obj.location = target + cam_dir * dist
        aim_object_at(cam_obj, target)
        bpy.context.view_layer.update()

    scene.cycles.samples = 96
    scene.cycles.use_denoising = True
    if hasattr(scene.cycles, "denoiser"):
        try:
            scene.cycles.denoiser = "OPENIMAGEDENOISE"
        except Exception:
            pass
    scene.view_settings.view_transform = "AgX" if "AgX" in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items.keys() else "Filmic"
    if scene.view_settings.view_transform == "AgX":
        try:
            scene.view_settings.look = "AgX - High Contrast"
        except Exception:
            pass


def build_scene(output_blend: str, preview_png: str = None, preview_samples: int = 24):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=BASE_GLB)

    remove_names = [
        # Front 4-rings emblem & backing
        "Object_44", "Object_45", "Object_64", "Object_65",
        # Front AUDI RS6 license plate & holder
        "Object_70", "Object_71",
        # RS6 Avant roof rails (Sportback has slick roof)
        "Object_192",
        # Rear RS6 badge & rear license plate text
        "Object_149", "Object_150", "Object_73", "Object_74",
        # Stray under-car speck
        "Object_183",
        # Stock 4 wheels (FR, FL, RR, RL)
        "Object_12", "Object_13", "Object_14", "Object_15", "Object_16",
        "Object_76", "Object_77", "Object_78", "Object_79", "Object_80",
        "Object_82", "Object_83", "Object_84", "Object_85", "Object_86",
        "Object_88", "Object_89", "Object_90", "Object_91", "Object_92",
    ]
    remove_objects_by_name(remove_names)

    # Apply world-space C1 Sportback hatchback diffeomorphism & meter normalization
    bpy.context.view_layer.update()
    kept_meshes = [o for o in list(bpy.data.objects) if o.type == "MESH"]
    for obj in kept_meshes:
        mw = obj.matrix_world.copy()
        mesh = obj.data
        if mesh.users > 1:
            mesh = mesh.copy()
            obj.data = mesh
        for v in mesh.vertices:
            pw = mw @ v.co
            v.co = deform_point_glb_to_meters(pw)
        obj.parent = None
        obj.matrix_world = mathutils.Matrix.Identity(4)
        mesh.update()

    for obj in list(bpy.data.objects):
        if obj.type == "EMPTY":
            bpy.data.objects.remove(obj, do_unlink=True)

    # Apply automotive materials + debadged honeycomb grille with quattro stencil
    mats = apply_automotive_materials()
    setup_front_grille_and_backing(mats["grille"], mats["side_grille"], mats["dark_underbody"], mats["satin_trim"])

    # Build custom motorsport body details
    body_obj = bpy.data.objects["Object_191"]
    build_front_splitter_lip(body_obj, mats["red_splitter"])
    build_racing_tow_strap(mats["tow_red"], mats["rotor"])
    build_rear_roof_spoiler(body_obj, mats["paint"])

    # Build & place 4x crimson-red 16-spoke low-profile racing wheels + green calipers + tires at Z=0
    r_tire = (3.517 - GLB_GROUND_Z) * GLB_TO_METERS  # 0.3275 m
    tire_m, rim_m, rotor_m, cal_m = build_wheel_meshes(
        r_tire=r_tire,
        mat_crimson_rim=mats["crimson_rim"],
        mat_dark_cap=mats["dark_cap"],
        mat_tire=mats["tire"],
        mat_rotor=mats["rotor"],
        mat_green_caliper=mats["green_caliper"],
    )
    place_four_wheels(tire_m, rim_m, rotor_m, cal_m, r_tire=r_tire)

    # Studio lighting, HDRI, shadow catcher & 50mm 3/4 front-right camera
    setup_studio_environment_lights_and_camera()

    os.makedirs(os.path.dirname(output_blend), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=output_blend)
    print(f"Saved studio scene: {output_blend}")

    if preview_png:
        scene = bpy.context.scene
        orig_samples = scene.cycles.samples
        scene.cycles.samples = preview_samples
        scene.render.filepath = preview_png
        bpy.ops.render.render(write_still=True)
        scene.cycles.samples = orig_samples
        print(f"Rendered preview: {preview_png}")


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Build Audi BK3 Sportback Blender 4.2 Cycles scene")
    parser.add_argument("--output", default=DEFAULT_BLEND_OUT, help="Output .blend path")
    parser.add_argument("--preview", default=None, help="Optional fast preview PNG path")
    parser.add_argument("--preview-samples", type=int, default=24, help="Samples for preview render")
    return parser.parse_args(argv)


if __name__ == "__main__":
    args = parse_args()
    build_scene(output_blend=args.output, preview_png=args.preview, preview_samples=args.preview_samples)
