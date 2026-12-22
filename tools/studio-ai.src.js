// Removes the background from a photo of a person. Loaded only when the manager asks for it.
import { FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";

let segmenter;
async function load() {
  if (segmenter) return segmenter;
  const files = await FilesetResolver.forVisionTasks("/studio-ai");
  segmenter = await ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: "/studio-ai/selfie_multiclass.tflite", delegate: "CPU" },
    runningMode: "IMAGE",
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });
  return segmenter;
}

// Takes a canvas and returns a new canvas where everything except the person is transparent
export async function cutout(source) {
  const s = await load();
  const result = s.segment(source);
  const mask = result.confidenceMasks[0];
  const background = mask.getAsFloat32Array();
  const w = mask.width, h = mask.height;
  // The mask can be smaller than the photo, so it is stretched over it
  const m = document.createElement("canvas");
  m.width = w; m.height = h;
  const mctx = m.getContext("2d");
  const pixels = mctx.createImageData(w, h);
  for (let i = 0; i < background.length; i++) {
    const a = Math.min(1, Math.max(0, (1 - background[i] - 0.15) / 0.7));
    pixels.data[i * 4 + 3] = Math.round(a * 255);
  }
  mctx.putImageData(pixels, 0, 0);
  result.close();
  const out = document.createElement("canvas");
  out.width = source.width; out.height = source.height;
  const ctx = out.getContext("2d");
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(m, 0, 0, out.width, out.height);
  // Trims the empty edges so the player can be placed easily
  return trim(out);
}

function trim(c) {
  const { data, width, height } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) throw Object.assign(new Error("לא נמצא אדם בתמונה"), { shown: true });
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext("2d").drawImage(c, -x0, -y0);
  return out;
}
