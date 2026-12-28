// Plays a finished film and reports what the player sees and hears.
window.watch = async (src, times) => {
  const v = document.createElement('video');
  // The whole file first: the little server cannot skip ahead.
  const file = await (await fetch(src)).blob();
  v.src = URL.createObjectURL(file);
  v.muted = true;
  await new Promise((ok, no) => {
    v.oncanplaythrough = ok;
    v.onerror = () => no(new Error(v.error.message));
  });
  const c = new OffscreenCanvas(960, 540);
  const x = c.getContext('2d');
  for (const t of times) {
    v.currentTime = t;
    await new Promise((ok) => {
      v.onseeked = ok;
    });
    await new Promise((ok) => {
      setTimeout(ok, 150);
    });
    x.drawImage(v, 0, 0, 960, 540);
    const body = await c.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
    await fetch(`/play/${String(Math.round(t * 1000)).padStart(6, '0')}.jpg`, { method: 'POST', body });
  }
  const a = await new AudioContext().decodeAudioData(await file.arrayBuffer());
  const d = a.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < d.length; i++) {
    peak = Math.max(peak, Math.abs(d[i]));
  }
  // Where the first blast is heard, to the hundredth of a second.
  let heard = 0;
  for (let i = Math.round(2.2 * a.sampleRate); i < d.length && !heard; i++) {
    heard = Math.abs(d[i]) > 0.25 ? i / a.sampleRate : 0;
  }
  return JSON.stringify({ heard, at: v.currentTime, long: v.duration, wide: v.videoWidth, tall: v.videoHeight, sound: a.duration, peak });
};
