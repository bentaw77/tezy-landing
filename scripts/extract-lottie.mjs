/**
 * Splits the Tezy Pocket Lab Lottie files (frames embedded as base64 WebP)
 * into a tiny data.json + resized WebP frames under public/lottie/<name>/,
 * and refreshes the static state posters under public/lab/<name>/.
 *
 * Usage: node scripts/extract-lottie.mjs <path-to>/tezy-pocket-lab/motion
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SRC = process.argv[2];
if (!SRC) throw new Error("Pass the motion/ folder path");
const OUT = path.resolve("public/lottie");
const LAB = path.resolve("public/lab");
const SIZE = { hero: 900, launch: 640, showreel: 640, "studio-camera": 560, tezy: 560 };
const DEFAULT_SIZE = 440;

let total = 0;
for (const name of await readdir(SRC)) {
  const file = path.join(SRC, name, `${name}.json`);
  let json;
  try {
    json = JSON.parse(await readFile(file, "utf8"));
  } catch {
    continue;
  }
  const size = SIZE[name] ?? DEFAULT_SIZE;
  const dir = path.join(OUT, name);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });

  const scale = size / json.w;
  for (const asset of json.assets) {
    if (!asset.p?.startsWith("data:")) continue;
    const buf = Buffer.from(asset.p.split(",")[1], "base64");
    const out = await sharp(buf).resize(Math.round(asset.w * scale)).webp({ quality: 80, alphaQuality: 90 }).toBuffer();
    const fname = `${asset.id}.webp`;
    await writeFile(path.join(dir, fname), out);
    total += out.length;
    Object.assign(asset, { u: `/lottie/${name}/`, p: fname, e: 0, w: Math.round(asset.w * scale), h: Math.round(asset.h * scale) });
  }
  // Scale the composition to the new frame size.
  json.w = Math.round(json.w * scale);
  json.h = Math.round(json.h * scale);
  for (const layer of json.layers) {
    for (const key of ["p", "a"]) {
      const prop = layer.ks?.[key];
      if (prop && !prop.a && Array.isArray(prop.k)) prop.k = prop.k.map((v, i) => (i < 2 ? v * scale : v));
    }
  }
  await writeFile(path.join(dir, "data.json"), JSON.stringify(json));

  // Posters
  const statesDir = path.join(SRC, name, "states");
  const labDir = path.join(LAB, name);
  await mkdir(labDir, { recursive: true });
  for (const st of await readdir(statesDir).catch(() => [])) {
    const out = await sharp(path.join(statesDir, st)).resize(size).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
    await writeFile(path.join(labDir, st), out);
  }
  console.log(name, json.assets.length, "frames @", size);
}
console.log("frames total", (total / 1e6).toFixed(1), "MB");
