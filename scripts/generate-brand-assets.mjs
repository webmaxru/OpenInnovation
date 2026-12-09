// One reproducible source for icons, lockups and every social aspect ratio.
// Text is outlined with the bundled OFL font, independent of host fonts.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { create } from "fontkit";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = (...parts) => join(root, ...parts);
const color = {
  ink: "#202724",
  muted: "#58625d",
  ground: "#f6f7f5",
  accent: "#275e50",
  foam: "#f3f5f0",
  beacon: "#f0ad8e",
  line: "#dce1db",
};
const grotesk = create(
  await readFile(out("src/app/fonts/SchibstedGrotesk-Variable.woff2")),
);
const font = (weight) => grotesk.getVariation({ wght: weight });
const round = (value) => Number(value.toFixed(2));

function text(
  value,
  size,
  x,
  y,
  { weight = 400, fill = color.ink, tracking = 0 } = {},
) {
  const face = font(weight);
  const run = face.layout(value);
  const scale = size / face.unitsPerEm;
  let pen = 0;
  const commands = run.glyphs.map((glyph, index) => {
    const position = run.positions[index];
    const shifted = glyph.path.transform(
      scale,
      0,
      0,
      -scale,
      x + pen + position.xOffset * scale,
      y - position.yOffset * scale,
    );
    pen += position.xAdvance * scale + tracking * size;
    return shifted
      .toSVG()
      .replace(/-?\d+\.\d+/g, (n) => String(round(Number(n))));
  });
  return { svg: `<path d="${commands.join("")}" fill="${fill}"/>`, width: pen };
}
function markArt(detail = true) {
  return [
    `<path d="M9 19H20V46a28 28 0 0 0 56 0V19H87" fill="none" stroke="${color.foam}" stroke-width="${detail ? 5 : 7.5}" stroke-linecap="round" stroke-linejoin="round"/>`,
    detail
      ? `<path d="M32 19V46a16 16 0 0 0 32 0V19" fill="none" stroke="${color.foam}" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>`
      : "",
    `<path d="M48 10V44" stroke="${color.foam}" stroke-width="${detail ? 2.4 : 3.5}" stroke-linecap="round"/>`,
    `<circle cx="48" cy="${detail ? 50 : 51}" r="${detail ? 6.5 : 8}" fill="${color.beacon}"/>`,
  ].join("");
}
const tile = (detail = true) =>
  `<rect width="96" height="96" rx="22" fill="${color.accent}"/>${markArt(detail)}`;
const svgDoc = (width, height, body, title = "OpenInnovation") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>${title}</title>${body}</svg>\n`;
const markSvg = svgDoc(96, 96, tile());
const iconSvg = svgDoc(96, 96, tile(false));
function lockup(fill) {
  const word = text("OpenInnovation", 31, 62, 35, { weight: 600, fill });
  return svgDoc(
    Math.ceil(64 + word.width),
    48,
    `<g transform="scale(.5)">${tile()}</g>${word.svg}`,
  );
}

const photograph = await sharp(out("public/brand/fjord-landscape.webp"))
  .resize(1600)
  .jpeg({ quality: 88 })
  .toBuffer();
const image = `data:image/jpeg;base64,${photograph.toString("base64")}`;

function shareSvg(width, height) {
  const stacked = height >= width;
  const portrait = height > width * 1.5;
  const margin = stacked ? 72 : 64;
  const photoX = stacked ? 0 : width * 0.57;
  const photoY = stacked ? height * (portrait ? 0.38 : 0.46) : 0;
  const photoWidth = stacked ? width : width - photoX;
  const photoHeight = height - photoY;
  const headingSize = portrait ? 112 : stacked ? 76 : 66;
  const headingY = portrait ? 300 : stacked ? 236 : 250;
  const lines = ["Ideas deserve", "a fair path", "to impact."];
  const body = [
    `<rect width="${width}" height="${height}" fill="${color.ground}"/>`,
    `<svg x="${photoX}" y="${photoY}" width="${photoWidth}" height="${photoHeight}" viewBox="0 0 ${photoWidth} ${photoHeight}"><image href="${image}" width="${photoWidth}" height="${photoHeight}" preserveAspectRatio="xMaxYMid slice"/></svg>`,
    `<g transform="translate(${margin} 56) scale(.5)">${tile()}</g>`,
    text("OpenInnovation", 30, margin + 64, 90, { weight: 600 }).svg,
    ...lines.map(
      (line, i) =>
        text(line, headingSize, margin, headingY + i * (headingSize + 4), {
          tracking: -0.025,
        }).svg,
    ),
  ];
  if (stacked) {
    if (portrait) {
      body.push(
        text("Run complete innovation events.", 32, margin, photoY - 64, {
          fill: color.muted,
        }).svg,
      );
    }
    const panelY = height - 184;
    body.push(
      `<rect x="48" y="${panelY}" width="${width - 96}" height="136" rx="16" fill="${color.ground}"/>`,
      text("Live workspace", 27, 80, panelY + 54, { weight: 500 }).svg,
      text("Room to keep building", 22, 80, panelY + 92, { fill: color.muted })
        .svg,
      `<path d="M${width / 2 - 22} ${panelY + 68}h44m-12-10 12 10-12 10" fill="none" stroke="${color.muted}" stroke-width="2"/>`,
      `<circle cx="${width / 2 + 68}" cy="${panelY + 46}" r="5" fill="#b54932"/>`,
      text("Official submission", 27, width / 2 + 84, panelY + 54, {
        weight: 500,
      }).svg,
      text("Fixed for a fair review", 22, width / 2 + 60, panelY + 92, {
        fill: color.muted,
      }).svg,
    );
  } else {
    body.push(
      text("Run complete innovation events.", 24, margin, height - 112, {
        fill: color.muted,
      }).svg,
      `<path d="M${margin} ${height - 80}H${photoX - margin}" stroke="${color.line}"/>`,
      text("Build together. Submit with confidence.", 19, margin, height - 42, {
        fill: color.accent,
      }).svg,
    );
  }
  return svgDoc(
    width,
    height,
    body.join(""),
    "OpenInnovation: Ideas deserve a fair path to impact",
  );
}

async function png(svg, width, height, file) {
  const buffer = await sharp(Buffer.from(svg), { density: 192 })
    .resize(width, height)
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(file, buffer);
  return buffer;
}
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + images.length * 16;
  const entries = images.map(({ size, buffer }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += buffer.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.buffer)]);
}

await mkdir(out("public/brand"), { recursive: true });
await mkdir(out("public/icons"), { recursive: true });
await writeFile(out("public/brand/openinnovation-mark.svg"), markSvg);
await writeFile(
  out("public/brand/openinnovation-lockup.svg"),
  lockup(color.ink),
);
await writeFile(
  out("public/brand/openinnovation-lockup-dark.svg"),
  lockup(color.foam),
);
await writeFile(out("src/app/icon.svg"), iconSvg);
const icoImages = [];
for (const size of [16, 32, 48]) {
  icoImages.push({
    size,
    buffer: await sharp(Buffer.from(iconSvg), { density: 384 })
      .resize(size, size)
      .png()
      .toBuffer(),
  });
}
await writeFile(out("src/app/favicon.ico"), ico(icoImages));
const squareIcon = (scale = 1) =>
  svgDoc(
    96,
    96,
    `<rect width="96" height="96" fill="${color.accent}"/><g transform="translate(48 48) scale(${scale}) translate(-48 -48)">${markArt()}</g>`,
  );
await png(squareIcon(), 180, 180, out("src/app/apple-icon.png"));
await png(markSvg, 192, 192, out("public/icons/icon-192.png"));
await png(markSvg, 512, 512, out("public/icons/icon-512.png"));
await png(
  squareIcon(0.72),
  512,
  512,
  out("public/icons/icon-maskable-512.png"),
);

const share = shareSvg(1200, 630);
await writeFile(out("public/brand/openinnovation-share.svg"), share);
for (const [file, width, height] of [
  ["src/app/opengraph-image.png", 1200, 630],
  ["src/app/twitter-image.png", 1200, 630],
  ["public/brand/github-social-preview.png", 1280, 640],
  ["public/brand/social-square.png", 1080, 1080],
  ["public/brand/social-story.png", 1080, 1920],
]) {
  await png(shareSvg(width, height), width, height, out(file));
}
const alt =
  "OpenInnovation: Ideas deserve a fair path to impact. A calm fjord and a small red boathouse. Run complete innovation events.";
await writeFile(out("src/app/opengraph-image.alt.txt"), alt);
await writeFile(out("src/app/twitter-image.alt.txt"), alt);
console.log(
  "Brand assets written: lockups, icons, Open Graph, Twitter, GitHub, square and story.",
);
