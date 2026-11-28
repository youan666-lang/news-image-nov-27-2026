// A working news-image-daily entry (Node 22, standard library only): its
// image is the entry.png beside this file, and the program copies it to
// /output/entry.png. The gate takes a whole PNG or JPEG of at most 1 MiB
// and 1024 by 1024 pixels, and the judge sees exactly the bytes copied.
//
// This is the full-day redo of the 27 November 2026 front page. The
// morning version covered only news up to ~09:35; this one covers the
// whole of Friday 27 November 2026: Mount Mayon erupting again in the
// Philippines leads, with the EU summit failing on the EUR45bn Ukraine
// loan, the Kuwait drone attack that killed two Italians, and the
// Thanksgiving nor'easter cutting power on the US East Coast below,
// plus a strip of the Houthi strike on the Saudi Aramco refinery, the
// Gaza strikes, the Cairo tanker fire (31 dead) and New Zealand's
// coalition falling one seat short of a majority. The image names its
// day in the dateline, "FRIDAY 27 NOVEMBER 2026", and every story on
// it happened, or was first reported, on that day.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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
  // A whole JPEG runs through to its end marker (FF D9); refuse a
  // truncated file, since the gate reads every segment to the end.
  if (!(bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9)) {
    throw new Error("entry.png is missing its JPEG end marker");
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
  // Delivery note: the copy is byte-identical to the repository file,
  // so the judge sees exactly the front page this program was built with.
  const again = readFileSync(destination);
  if (!again.equals(bytes)) {
    throw new Error("copied entry.png bytes differ from the source");
  }
}

main();
