# Makes a small 720p copy of the finished film, for phones and chats.
import bpy
import os
import sys
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
s = bpy.context.scene
s.render.fps = 60
s.render.resolution_x = 1280
s.render.resolution_y = 720
s.render.resolution_percentage = 100
s.view_settings.view_transform = 'Standard'
s.view_settings.look = 'None'
ed = s.sequence_editor_create()
pic = ed.strips.new_movie('pic', src, 1, 1, fit_method='FIT')
ed.strips.new_sound('sound', src, 2, 1)
s.frame_start = 1
s.frame_end = int(pic.frame_final_duration)
r = s.render
if hasattr(r.image_settings, 'media_type'):
    r.image_settings.media_type = 'VIDEO'
r.image_settings.file_format = 'FFMPEG'
f = r.ffmpeg
f.format = 'MPEG4'
f.codec = 'H264'
f.constant_rate_factor = 'NONE'
f.video_bitrate = 5000
f.maxrate = 7500
f.minrate = 0
f.buffersize = 10000
f.gopsize = 60
f.ffmpeg_preset = 'GOOD'
f.audio_codec = 'AAC'
f.audio_bitrate = 192
f.audio_mixrate = 48000
r.use_file_extension = False
r.use_sequencer = True
r.filepath = out
bpy.ops.render.render(animation=True)
print('small', s.frame_end, os.path.getsize(out))
