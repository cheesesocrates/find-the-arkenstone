# Builds every model, bakes soft shade into the corners, writes raw data.
import bpy
import os
import sys
import json
import math
import time
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import people
import hall
import things
import drake
import sides

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
only = [a for a in args if not a.startswith("-")]
quick = "-quick" in args
out = os.path.join(here, "out")
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

JOBS = {
    "king": people.king, "guard": people.guard, "dwarf": people.dwarf, "idol": people.idol,
    "pillar": hall.pillar, "post": hall.post, "bay": hall.bay, "gate": hall.gate, "throne": hall.throne,
    "bridge": hall.bridge, "bell": hall.bell, "scale": hall.scale, "door": hall.door,
    "tool0": things.shovel, "tool1": things.mattock, "tool2": things.spade, "tool3": things.breaker,
    "tool4": things.ram, "tool5": things.thunder, "tool6": things.dragondrill, "tool7": things.megacook,
    "tool8": things.gigacook, "keg": things.keg, "loot": things.treasure, "lunch": things.lunch,
    "arrow": things.arrow, "dragon": drake.dragon, "drake": drake.drake, "stone": things.stone, "floor": hall.floor,
    "arcade": sides.arcade, "wing": sides.wing, "forge": sides.forge, "well": sides.well, "gongs": sides.gongs, "mimic": sides.mimic, "duck": sides.duck,
}
REACH = {"king": 4, "guard": 1.6, "pillar": 3, "post": 1.5, "bay": 5, "gate": 5, "throne": 5, "bridge": 3, "bell": 1, "scale": 0.7, "door": 1, "dragon": 1.6, "drake": 1.2, "dwarf": 0.25, "idol": 0.15, "floor": 1, "arcade": 5, "wing": 5, "forge": 2.5, "well": 2, "gongs": 1.5}

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 8 if quick else 48
scene.world = bpy.data.worlds.new("w")
objs = []
for name, fn in JOBS.items():
    if only and name not in only:
        continue
    t = time.time()
    r = fn()
    for o in r if isinstance(r, list) else [r]:
        objs.append(o)
    print("built", name, round(time.time() - t, 1), "s", flush=True)

report = {}
for o in objs:
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    o.modifiers.clear()
    old = o.data
    o.data = me
    bpy.data.meshes.remove(old)
    me.name = o.name
    col = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
    me.color_attributes.active_color = col
    for q in objs:
        q.hide_render = q is not o
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    scene.world.light_settings.distance = REACH.get(o.name, 0.3)
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    n = len(me.loops)
    me.calc_loop_triangles()
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get("loops", tri)
    vi = np.empty(n, np.int32)
    me.loops.foreach_get("vertex_index", vi)
    co = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    nor = np.empty(n * 3, np.float32)
    me.corner_normals.foreach_get("vector", nor)
    nor = nor.reshape(-1, 3)
    ao = np.empty(len(me.vertices) * 4, np.float32)
    col.data.foreach_get("color", ao)
    ao = ao.reshape(-1, 4)[:, 0]
    poly = np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("material_index", poly)
    limb = np.empty(len(me.polygons), np.int32)
    me.attributes["limb"].data.foreach_get("value", limb)
    tp = np.empty(len(me.loop_triangles), np.int32)
    me.loop_triangles.foreach_get("polygon_index", tp)
    face = np.repeat(tp, 3)
    v = vi[tri]
    data = np.empty((len(tri), 9), np.float32)
    data[:, 0] = co[v, 0]
    data[:, 1] = co[v, 2]
    data[:, 2] = -co[v, 1]
    data[:, 3] = nor[tri, 0]
    data[:, 4] = nor[tri, 2]
    data[:, 5] = -nor[tri, 1]
    data[:, 6] = poly[face]
    data[:, 7] = limb[face]
    data[:, 8] = np.clip(ao[v], 0, 1)
    data.tofile(os.path.join(out, o.name + ".f32"))
    report[o.name] = {"tris": len(tri) // 3, "min": data[:, :3].min(0).round(2).tolist(), "max": data[:, :3].max(0).round(2).tolist(), "ao": round(float(data[:, 8].mean()), 2)}
    print(o.name, report[o.name], flush=True)

for q in objs:
    q.hide_render = False
if not only:
    x = 0
    for o in objs:
        w = o.dimensions.x
        o.location.x = x + w / 2
        x += w + 4
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, "hoard.blend"))
print("DONE", sum(r["tris"] for r in report.values()), "triangles")
