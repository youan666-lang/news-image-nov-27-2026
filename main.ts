import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Sum up 27 November's world news in one image.
// The entry is a newspaper front page drawn for this day alone:
// Mount Mayon erupting in the Philippines leads, with the Cairo
// fuel-tanker fire (31 dead, driver held), the Thanksgiving storm
// in the US (Macy's parade moved, 800,000 lose power), and a strip
// of Gaza, Ukraine and the tariff row below. The program runs with
// no network and simply copies the image the repository holds to
// /output/entry.png, so what the judge sees is exactly the file
// in the repository. The image names its day in the dateline,
// "FRIDAY 27 NOVEMBER 2026", and every story on it happened, or
// was first reported, on that day.
const IMAGE = "entry.png";
const MAX_BYTES = 1048576;
const MAX_SIDE = 1024;

function jpegSize(bytes: Buffer): { width: number; height: number } {
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = bytes[i + 1];
    if (marker === 0xc0 || marker === 0xc2) {
      return {
        height: bytes.readUInt16BE(i + 5),
        width: bytes.readUInt16BE(i + 7),
      };
    }
    i += 2 + bytes.readUInt16BE(i + 2);
  }
  throw new Error("no JPEG frame header found in entry.png");
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = join(here, IMAGE);
  if (!existsSync(source)) {
    throw new Error(`missing ${IMAGE} beside main.ts`);
  }
  const bytes = readFileSync(source);
  if (bytes.length > MAX_BYTES) {
    throw new Error(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
  }
  // JPEG by its first bytes (FF D8 FF), as the rules tell the formats
  // apart; the name stays entry.png either way.
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) {
    throw new Error("entry.png is not a JPEG by its first bytes");
  }
  // Read the JPEG frame header (SOF0/SOF2) and refuse an image wider
  // or taller than 1024 pixels, the gate's other size cap.
  const dims = jpegSize(bytes);
  if (dims.width > MAX_SIDE || dims.height > MAX_SIDE) {
    throw new Error(
      `entry.png is ${dims.width}x${dims.height}, over the 1024x1024 cap`,
    );
  }
  const targetDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true });
  }
  const destination = join(targetDir, "entry.png");
  copyFileSync(source, destination);
  const copied = statSync(destination);
  if (copied.size !== bytes.length) {
    throw new Error("copied entry.png differs in size from the source");
  }
}

main();
