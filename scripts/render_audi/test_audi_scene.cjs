#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const BLENDER_BIN = '/tmp/bk3_blender_assets/blender-4.2.3-linux-x64/blender';
const BLEND_PATH = '/tmp/bk3_blender_assets/audi_bk3_studio.blend';
const BUILD_SCRIPT = path.join(__dirname, 'build_audi_scene.py');

function runBuildScene() {
  assert.ok(fs.existsSync(BLENDER_BIN), `Missing Blender binary at ${BLENDER_BIN}`);
  assert.ok(fs.existsSync(BUILD_SCRIPT), `Missing scene builder script at ${BUILD_SCRIPT}`);

  execFileSync(
    BLENDER_BIN,
    ['--background', '--factory-startup', '--python', BUILD_SCRIPT, '--', '--output', BLEND_PATH],
    {
      stdio: 'pipe',
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    }
  );

  assert.ok(fs.existsSync(BLEND_PATH), `Expected .blend file to be generated at ${BLEND_PATH}`);
  const stat = fs.statSync(BLEND_PATH);
  assert.ok(stat.size > 1_000_000, `Expected non-trivial .blend file (>1MB), got ${stat.size} bytes`);
}

function inspectBlendScene() {
  const inspectorPy = `
import bpy, json, mathutils
from bpy_extras.object_utils import world_to_camera_view

scene = bpy.context.scene
depsgraph = bpy.context.evaluated_depsgraph_get()

def world_bbox(obj):
    cs = [obj.matrix_world @ mathutils.Vector(c) for c in obj.bound_box]
    return {
        "xmin": min(c.x for c in cs), "xmax": max(c.x for c in cs),
        "ymin": min(c.y for c in cs), "ymax": max(c.y for c in cs),
        "zmin": min(c.z for c in cs), "zmax": max(c.z for c in cs),
    }

def get_bsdf_info(mat):
    if not mat or not mat.use_nodes or not mat.node_tree:
        return None
    bsdf = None
    images = []
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            bsdf = n
        elif n.type == 'TEX_IMAGE' and n.image:
            images.append(n.image.filepath or n.image.name)
    if not bsdf:
        return {"images": images}
    return {
        "base_color": list(bsdf.inputs['Base Color'].default_value),
        "metallic": float(bsdf.inputs['Metallic'].default_value),
        "roughness": float(bsdf.inputs['Roughness'].default_value),
        "ior": float(bsdf.inputs['IOR'].default_value),
        "coat_weight": float(bsdf.inputs['Coat Weight'].default_value),
        "coat_roughness": float(bsdf.inputs['Coat Roughness'].default_value),
        "images": images,
    }

visible_meshes = [o for o in scene.objects if o.type == 'MESH' and not o.hide_render]
body = bpy.data.objects.get('Object_191')
body_bbox = world_bbox(body) if body else None
body_mat = get_bsdf_info(body.data.materials[0]) if (body and body.data.materials) else None

# Check front badge / plate removal (front emblem zone: X < -1.95, |Y| < 0.28, Z in [0.35, 0.72])
forbidden_front_names = ['Object_44', 'Object_45', 'Object_64', 'Object_65', 'Object_70', 'Object_71', 'Object_192']
present_forbidden = [
    n for n in forbidden_front_names
    if (n in bpy.data.objects and not bpy.data.objects[n].hide_render)
]

grille = bpy.data.objects.get('Object_46') or bpy.data.objects.get('front_grille_honeycomb')
grille_info = None
if grille and not grille.hide_render:
    grille_info = {
        "bbox": world_bbox(grille),
        "mat": get_bsdf_info(grille.data.materials[0]) if grille.data.materials else None,
    }

rim_names = ['wheel_FR_rim', 'wheel_FL_rim', 'wheel_RR_rim', 'wheel_RL_rim']
rims = []
for rn in rim_names:
    o = bpy.data.objects.get(rn)
    if o and not o.hide_render:
        rims.append({
            "name": rn,
            "verts": len(o.data.vertices),
            "rot_z_deg": float(o.matrix_world.to_euler().z * 180.0 / 3.141592653589793),
            "bbox": world_bbox(o),
            "mat": get_bsdf_info(o.data.materials[0]) if o.data.materials else None,
        })

tire_names = ['wheel_FR_tire', 'wheel_FL_tire', 'wheel_RR_tire', 'wheel_RL_tire']
tires = []
for tn in tire_names:
    o = bpy.data.objects.get(tn)
    if o and not o.hide_render:
        tires.append({"name": tn, "bbox": world_bbox(o)})

caliper_names = ['caliper_FR_green', 'caliper_FL_green', 'caliper_RR_green', 'caliper_RL_green']
calipers = []
for cn in caliper_names:
    o = bpy.data.objects.get(cn)
    if o and not o.hide_render:
        calipers.append({
            "name": cn,
            "bbox": world_bbox(o),
            "mat": get_bsdf_info(o.data.materials[0]) if o.data.materials else None,
        })

splitter = bpy.data.objects.get('front_splitter_lip')
tow_strap = bpy.data.objects.get('tow_strap_red')
spoiler = bpy.data.objects.get('rear_roof_spoiler')
floor = bpy.data.objects.get('shadow_catcher_floor')

area_lights = [
    {
        "name": o.name,
        "energy": float(o.data.energy),
        "loc": list(o.matrix_world.translation),
    }
    for o in scene.objects
    if o.type == 'LIGHT' and o.data.type == 'AREA' and not o.hide_render
]

hdri_files = []
if scene.world and scene.world.use_nodes and scene.world.node_tree:
    for n in scene.world.node_tree.nodes:
        if n.type == 'TEX_ENVIRONMENT' and n.image:
            hdri_files.append(n.image.filepath or n.image.name)

cam = scene.camera
cam_info = None
if cam:
    # Project front grille center, rear bumper center, and car bounds into camera NDC (0..1)
    front_ndc = world_to_camera_view(scene, cam, mathutils.Vector((-2.15, 0.0, 0.50)))
    rear_ndc = world_to_camera_view(scene, cam, mathutils.Vector((1.95, 0.0, 0.75)))
    car_meshes = [o for o in visible_meshes if o.name != 'shadow_catcher_floor']
    ndc_xs, ndc_ys = [], []
    for o in car_meshes:
        for c in o.bound_box:
            p = world_to_camera_view(scene, cam, o.matrix_world @ mathutils.Vector(c))
            ndc_xs.append(float(p.x))
            ndc_ys.append(float(p.y))
    cam_info = {
        "name": cam.name,
        "lens": float(cam.data.lens),
        "loc": list(cam.matrix_world.translation),
        "front_ndc": [float(front_ndc.x), float(front_ndc.y)],
        "rear_ndc": [float(rear_ndc.x), float(rear_ndc.y)],
        "car_ndc_bounds": {
            "xmin": min(ndc_xs), "xmax": max(ndc_xs),
            "ymin": min(ndc_ys), "ymax": max(ndc_ys),
        }
    }

report = {
    "engine": scene.render.engine,
    "film_transparent": bool(scene.render.film_transparent),
    "res_x": int(scene.render.resolution_x),
    "res_y": int(scene.render.resolution_y),
    "res_pct": int(scene.render.resolution_percentage),
    "body_bbox": body_bbox,
    "body_mat": body_mat,
    "present_forbidden": present_forbidden,
    "grille": grille_info,
    "rims": rims,
    "tires": tires,
    "calipers": calipers,
    "splitter": {
        "present": bool(splitter and not splitter.hide_render),
        "bbox": world_bbox(splitter) if splitter else None,
        "mat": get_bsdf_info(splitter.data.materials[0]) if (splitter and splitter.data.materials) else None,
    },
    "tow_strap": {
        "present": bool(tow_strap and not tow_strap.hide_render),
        "bbox": world_bbox(tow_strap) if tow_strap else None,
        "mat": get_bsdf_info(tow_strap.data.materials[0]) if (tow_strap and tow_strap.data.materials) else None,
    },
    "spoiler": {
        "present": bool(spoiler and not spoiler.hide_render),
        "bbox": world_bbox(spoiler) if spoiler else None,
    },
    "floor": {
        "present": bool(floor and not floor.hide_render),
        "is_shadow_catcher": bool(floor.is_shadow_catcher) if floor else False,
        "zmax": world_bbox(floor)["zmax"] if floor else None,
    },
    "area_lights": area_lights,
    "hdri_files": hdri_files,
    "camera": cam_info,
}
print("SCENE_JSON_START:" + json.dumps(report))
`;

  const stdout = execFileSync(
    BLENDER_BIN,
    ['--background', BLEND_PATH, '--python-expr', inspectorPy],
    {
      stdio: 'pipe',
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    }
  );

  const marker = 'SCENE_JSON_START:';
  const idx = stdout.indexOf(marker);
  assert.ok(idx !== -1, `Failed to parse scene JSON from Blender output:\n${stdout}`);
  const jsonLine = stdout.slice(idx + marker.length).split('\n')[0];
  return JSON.parse(jsonLine);
}

function main() {
  runBuildScene();
  const r = inspectBlendScene();

  // Render settings
  assert.equal(r.engine, 'CYCLES', 'Render engine must be CYCLES');
  assert.equal(r.film_transparent, true, 'film_transparent must be enabled');
  assert.equal(r.res_x, 1629, 'Resolution X must be 1629');
  assert.equal(r.res_y, 966, 'Resolution Y must be 966');
  assert.equal(r.res_pct, 100, 'Resolution percentage must be 100');

  // (a) Compacted Sportback hatchback geometry & gloss black multilayer paint
  assert.ok(r.body_bbox, 'Body mesh Object_191 must exist');
  const carLength = r.body_bbox.xmax - r.body_bbox.xmin;
  const carWidth = r.body_bbox.ymax - r.body_bbox.ymin;
  assert.ok(
    carLength >= 4.15 && carLength <= 4.46,
    `Expected compacted Sportback length in [4.15m, 4.46m] (down from 4.80m Avant), got ${carLength.toFixed(3)}m`
  );
  assert.ok(
    carWidth >= 1.78 && carWidth <= 1.92,
    `Expected realistic car body width in [1.78m, 1.92m], got ${carWidth.toFixed(3)}m`
  );

  assert.ok(r.body_mat, 'Body mesh must have Principled BSDF material');
  assert.ok(
    r.body_mat.base_color[0] < 0.025 &&
      r.body_mat.base_color[1] < 0.025 &&
      r.body_mat.base_color[2] < 0.03,
    `Expected deep gloss black paint base color, got ${JSON.stringify(r.body_mat.base_color)}`
  );
  assert.ok(Math.abs(r.body_mat.coat_weight - 1.0) < 1e-4, `Expected Coat Weight = 1.0, got ${r.body_mat.coat_weight}`);
  assert.ok(
    Math.abs(r.body_mat.coat_roughness - 0.025) < 0.005,
    `Expected Coat Roughness ~ 0.025, got ${r.body_mat.coat_roughness}`
  );

  // (b) Zero front 4-rings emblems, zero front license plate, zero roof rails + honeycomb grille
  assert.deepEqual(
    r.present_forbidden,
    [],
    `Expected 0 visible front badges, front license plates, or roof rails, found: ${r.present_forbidden.join(', ')}`
  );
  assert.ok(r.grille, 'Front honeycomb grille must exist and be visible');
  assert.ok(
    r.grille.mat && r.grille.mat.images.some((p) => p.includes('honeycomb_grille_2k.png')),
    `Expected front grille to reference honeycomb_grille_2k.png, got ${JSON.stringify(r.grille.mat)}`
  );

  // (c) 4 crimson-red multi-spoke rims + 4 green calipers + tires at Z=0 + RS spoiler + red tow strap + splitter lip
  assert.equal(r.rims.length, 4, `Expected 4 custom red multi-spoke rims, got ${r.rims.length}`);
  for (const rim of r.rims) {
    assert.ok(rim.verts >= 1500, `Expected detailed multi-spoke 3D geometry (>=1500 verts) on ${rim.name}, got ${rim.verts}`);
    assert.ok(
      rim.mat && rim.mat.base_color[0] > 0.45 && rim.mat.base_color[0] > rim.mat.base_color[1] * 4 && rim.mat.metallic >= 0.75,
      `Expected metallic crimson-red shader on ${rim.name}, got ${JSON.stringify(rim.mat)}`
    );
  }
  assert.equal(r.tires.length, 4, `Expected 4 custom low-profile tires, got ${r.tires.length}`);
  for (const tire of r.tires) {
    assert.ok(
      Math.abs(tire.bbox.zmin) < 0.006,
      `Expected tire ${tire.name} to rest cleanly on floor Z=0, got zmin=${tire.bbox.zmin.toFixed(4)}`
    );
  }
  assert.equal(r.calipers.length, 4, `Expected 4 green brake calipers, got ${r.calipers.length}`);
  for (const cal of r.calipers) {
    assert.ok(
      cal.mat && cal.mat.base_color[1] > cal.mat.base_color[0] && cal.mat.base_color[1] > cal.mat.base_color[2] * 2,
      `Expected lime-green shader on ${cal.name}, got ${JSON.stringify(cal.mat)}`
    );
  }

  assert.equal(r.splitter.present, true, 'Red front splitter lip must be present');
  assert.ok(
    r.splitter.mat && r.splitter.mat.base_color[0] > 0.5 && r.splitter.mat.base_color[0] > r.splitter.mat.base_color[1] * 3,
    'Front splitter lip must be red'
  );

  assert.equal(r.tow_strap.present, true, 'Red racing tow strap must be present');
  assert.ok(
    r.tow_strap.bbox.ymin > 0.2 && r.tow_strap.bbox.xmin < -1.8,
    `Expected tow strap on front-right lower intake (Y>0.2, X<-1.8), got ${JSON.stringify(r.tow_strap.bbox)}`
  );
  assert.ok(
    r.tow_strap.mat && r.tow_strap.mat.base_color[0] > 0.5 && r.tow_strap.mat.base_color[0] > r.tow_strap.mat.base_color[1] * 3,
    'Racing tow strap must be red'
  );

  assert.equal(r.spoiler.present, true, 'Rear RS roof spoiler must be present');
  assert.ok(
    r.spoiler.bbox.zmax > 1.25 && r.spoiler.bbox.xmax > 1.4,
    `Expected rear roof spoiler at top of rear hatch, got ${JSON.stringify(r.spoiler.bbox)}`
  );

  // Check rear overhang compaction relative to rear wheel center
  const rrRim = r.rims.find((x) => x.name === 'wheel_RR_rim');
  const rearAxleX = 0.5 * (rrRim.bbox.xmin + rrRim.bbox.xmax);
  const rearOverhang = r.body_bbox.xmax - rearAxleX;
  assert.ok(
    rearOverhang >= 0.68 && rearOverhang <= 0.92,
    `Expected Sportback compacted rear overhang in [0.68m, 0.92m] (vs 1.094m RS6 Avant), got ${rearOverhang.toFixed(3)}m`
  );

  // (d) 3/4 front-right camera (50mm), studio HDRI + 3 area lights + shadow catcher floor at Z=0
  assert.ok(r.camera, 'Scene must have an active camera');
  assert.ok(
    Math.abs(r.camera.lens - 50.0) < 1e-3,
    `Expected 50mm studio camera lens, got ${r.camera.lens}`
  );
  assert.ok(
    r.camera.loc[0] < -2.2 && r.camera.loc[1] > 2.0 && r.camera.loc[2] > 0.55,
    `Expected camera in front-right 3/4 quadrant (X<-2.2, Y>2.0, Z>0.55), got ${JSON.stringify(r.camera.loc)}`
  );
  assert.ok(
    r.camera.rear_ndc[0] < r.camera.front_ndc[0] - 0.2,
    `Expected rear of car on LEFT of frame and front grille on RIGHT-CENTER (rear_ndc.x=${r.camera.rear_ndc[0].toFixed(3)}, front_ndc.x=${r.camera.front_ndc[0].toFixed(3)})`
  );
  assert.ok(
    r.camera.car_ndc_bounds.xmin >= 0.02 &&
      r.camera.car_ndc_bounds.xmax <= 0.98 &&
      r.camera.car_ndc_bounds.ymin >= 0.03 &&
      r.camera.car_ndc_bounds.ymax <= 0.97,
    `Expected entire car framed cleanly inside 1629x966 without clipping, got NDC bounds ${JSON.stringify(r.camera.car_ndc_bounds)}`
  );

  assert.ok(
    r.hdri_files.some((f) => f.includes('studio_small_09_2k.hdr')),
    `Expected studio_small_09_2k.hdr in World shader, got ${JSON.stringify(r.hdri_files)}`
  );
  assert.ok(
    r.area_lights.length >= 3,
    `Expected at least 3 studio AREA lights, got ${r.area_lights.length}`
  );
  assert.equal(r.floor.present, true, 'Shadow catcher floor plane must exist');
  assert.equal(r.floor.is_shadow_catcher, true, 'Floor plane must have is_shadow_catcher = True');
  assert.ok(Math.abs(r.floor.zmax) < 1e-4, `Floor plane must sit at Z = 0, got ${r.floor.zmax}`);

  console.log('PASS: All Audi BK3 Sportback Blender 4.2 Cycles scene assertions passed.');
}

try {
  main();
} catch (err) {
  console.error('FAIL:', err.message);
  process.exit(1);
}
