# Renders one picture per model for a quick look.
import bpy
import os
import sys
import math
from mathutils import Vector

here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import people
import hall
import things
import drake
import sides

out = sys.argv[-1]
names = sys.argv[sys.argv.index("--") + 1:-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
fns = {"king": people.king, "guard": people.guard, "dwarf": people.dwarf, "idol": people.idol, "pillar": hall.pillar, "post": hall.post, "bay": hall.bay, "gate": hall.gate, "throne": hall.throne, "bridge": hall.bridge, "bell": hall.bell, "scale": hall.scale, "door": hall.door, "tool0": things.shovel, "tool1": things.mattock, "tool2": things.spade, "tool3": things.breaker, "tool4": things.ram, "tool5": things.thunder, "tool6": things.dragondrill, "tool7": things.megacook, "tool8": things.gigacook, "keg": things.keg, "loot": things.treasure, "lunch": things.lunch, "arrow": things.arrow, "dragon": drake.dragon, "drake": drake.drake, "arcade": sides.arcade, "wing": sides.wing, "forge": sides.forge, "well": sides.well, "gongs": sides.gongs, "mimic": sides.mimic, "duck": sides.duck}
LOOK = {"king": (0.35, 0.05), "dragon": (0.75, 0.6), "drake": (0.8, 0.5), "bay": (-1.5, 0.05), "arcade": (-1.3, 0.05), "forge": (-1.15, 0.2), "gongs": (-1.4, 0.1), "duck": (0.7, 0.25), "mimic": (0.5, 0.25), "door": (1.3, 0.1), "gate": (3.3, 0.12)}
TOOL = [(0.3, 0.14, 0.06), (0.5, 0.52, 0.58), (1, 0.6, 0.16), (0.3, 0.06, 0.07), (1, 0.4, 0.05), (0.22, 0.12, 0.07), (0.8, 0.05, 0.1), (0.05, 0.05, 0.06)]
HALL = [(0.2, 0.2, 0.32), (1, 0.6, 0.16), (0.6, 0.7, 0.9), (1, 0.45, 0.08), (0.3, 0.29, 0.42), (0.9, 0.95, 1), (0.8, 0.04, 0.08), (0.03, 0.03, 0.05)]
MAN = [(0.42, 0.07, 0.05), (0.5, 0.53, 0.6), (0.7, 0.38, 0.25), (0.5, 0.17, 0.05), (0.13, 0.07, 0.04), (1, 0.6, 0.16)]
LOOT = [(0.25, 0.06, 0.05), (1, 0.62, 0.18), (0.8, 0.03, 0.08), (0.6, 0.63, 0.7), (0.3, 0.15, 0.07), (0.85, 0.6, 0.2), (0.2, 0.2, 0.2), (0.03, 0.03, 0.04)]
s = bpy.context.scene
s.render.engine = "CYCLES"
s.cycles.samples = 24
s.cycles.use_denoising = True
s.render.resolution_x = 620
s.render.resolution_y = 620
s.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("w")
s.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.34, 0.45, 1)
for e, p, c in [((0.9, 0.2, 0.6), 4.0, (1, 0.8, 0.6)), ((0.9, 0, -2.2), 2.5, (0.6, 0.7, 1))]:
    l = bpy.data.lights.new("l", "SUN")
    l.energy = p
    l.color = c
    l.angle = 0.2
    q = bpy.data.objects.new("l", l)
    q.rotation_euler = e
    s.collection.objects.link(q)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
cam.data.lens = 60
cam.data.clip_end = 500
s.collection.objects.link(cam)
s.camera = cam
for n in names:
    r = fns[n]()
    for q in r if isinstance(r, list) else []:
        q.hide_render = True
    for o in r if isinstance(r, list) else [r]:
        o.hide_render = False
        cols = TOOL if n.startswith("tool") or n == "keg" else MAN if n == "dwarf" else LOOT if n in ("loot", "lunch", "mimic", "duck", "arrow", "idol", "dragon", "drake") else HALL
        for i in range(8):
            m = bpy.data.materials.new("p")
            m.use_nodes = True
            b = m.node_tree.nodes["Principled BSDF"]
            c = cols[min(i, len(cols) - 1)]
            b.inputs["Base Color"].default_value = (*c, 1)
            metal = c[0] > 0.45 and (c == (1, 0.6, 0.16) or c == (1, 0.62, 0.18) or abs(c[0] - c[2]) < 0.12)
            b.inputs["Metallic"].default_value = 1 if metal else 0
            b.inputs["Roughness"].default_value = 0.3 if metal else 0.6
            o.data.materials[i] = m
        pts = [Vector(v) for v in o.bound_box]
        lo = Vector([min(p[i] for p in pts) for i in range(3)])
        hi = Vector([max(p[i] for p in pts) for i in range(3)])
        mid = (lo + hi) / 2
        rad = (hi - lo).length / 2
        a, up = LOOK.get(n, (0.5, 0.25))
        d = Vector((math.sin(a) * math.cos(up), -math.cos(a) * math.cos(up), math.sin(up)))
        cam.location = mid + d * rad * 3.6
        cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        if n == "king":
            cam.location = Vector((7, 24, 33))
            cam.rotation_euler = (Vector((0, 52, 28)) - cam.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(out, o.name + ".png")
        bpy.ops.render.render(write_still=True)
        o.hide_render = True
