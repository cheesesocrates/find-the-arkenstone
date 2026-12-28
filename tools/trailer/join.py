# Joins pictures and sound into the finished film, inside Blender.
import bpy
import os
import sys
work, out, crf = sys.argv[sys.argv.index('--') + 1:][:3]
files = sorted(f for f in os.listdir(f'{work}/out') if f.endswith('.jpg'))
s = bpy.context.scene
s.render.resolution_x = 1920
s.render.resolution_y = 1080
s.render.resolution_percentage = 100
s.render.fps = 60
s.frame_start = 1
s.frame_end = len(files)
s.view_settings.view_transform = 'Standard'
s.view_settings.look = 'None'
ed = s.sequence_editor_create()
strips = ed.strips
pic = strips.new_image('pic', f'{work}/out/{files[0]}', 1, 1)
for f in files[1:]:
    pic.elements.append(f)
pic.frame_final_duration = len(files)
strips.new_sound('sound', f'{work}/sound.wav', 2, 1)
r = s.render
if hasattr(r.image_settings, 'media_type'):
    r.image_settings.media_type = 'VIDEO'
r.image_settings.file_format = 'FFMPEG'
r.ffmpeg.format = 'MPEG4'
r.ffmpeg.codec = 'H264'
r.ffmpeg.constant_rate_factor = crf
r.ffmpeg.ffmpeg_preset = 'GOOD'
r.ffmpeg.gopsize = 60
r.ffmpeg.audio_codec = 'AAC'
r.ffmpeg.audio_bitrate = 320
r.ffmpeg.audio_mixrate = 48000
r.use_file_extension = False
r.use_sequencer = True
r.filepath = out
bpy.ops.render.render(animation=True)
print('joined', len(files), os.path.getsize(out))
