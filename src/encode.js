// In-browser MP4 encoding with WebCodecs (hardware H.264 where available).
// Frames never leave the GPU process as PNGs, which is what made recording slow.
import {
  Output, Mp4OutputFormat, BufferTarget, CanvasSource, canEncodeVideo,
} from 'mediabunny';

export async function encodeEpisode({ canvas, renderAt, duration, fps, bitrate, from = 0, to = duration, onProgress }) {
  const width = canvas.width, height = canvas.height;
  const codec = 'avc';
  const ok = await canEncodeVideo(codec, { width, height, bitrate });
  if (!ok) throw new Error(`This browser cannot encode H.264 at ${width}x${height}`);

  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const source = new CanvasSource(canvas, {
    codec, bitrate, keyFrameInterval: 2, hardwareAcceleration: 'prefer-hardware',
  });
  output.addVideoTrack(source, { frameRate: fps });
  await output.start();

  const total = Math.round((to - from) * fps);
  await renderAt(from); // warm-up: shader compile + shadow bake
  const t0 = performance.now();
  for (let i = 0; i < total; i++) {
    await renderAt(from + i / fps);
    await source.add(i / fps, 1 / fps);
    if (onProgress && (i % fps === 0 || i === total - 1)) {
      onProgress(i + 1, total, (performance.now() - t0) / 1000);
    }
  }
  source.close();
  await output.finalize();
  return new Uint8Array(target.buffer);
}

// Base64 slices so the Node side can pull a large buffer out of the page.
export function sliceBase64(buf, offset, length) {
  const part = buf.subarray(offset, Math.min(buf.length, offset + length));
  let s = '';
  const step = 0x8000;
  for (let i = 0; i < part.length; i += step) s += String.fromCharCode.apply(null, part.subarray(i, i + step));
  return btoa(s);
}
