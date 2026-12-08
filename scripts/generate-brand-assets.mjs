// Generates every brand asset from code: the fjord mark, wordmark lockups,
// favicon/app icons and the social share images. Text is converted to outlines
// with the self-hosted brand fonts so the output never depends on installed
// fonts. Run with: npm run brand
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { create } from "fontkit";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = (...parts) => join(root, ...parts);
const COLOR = {
  deep: "#061a25",
  ink: "#0a2230",
  water: "#103447",
  glacier: "#5cc3c0",
  foam: "#e9f4f3",
  mist: "#b9d2d6",
  ground: "#eef3f2",
  beacon: "#e8664a",
};

const grotesk = create(
  await readFile(out("src/app/fonts/SchibstedGrotesk-Variable.woff2")),
);
const spectral = create(
  await readFile(out("src/app/fonts/Spectral-Italic.woff2")),
);

const round = (value) => Number(value.toFixed(2));

// Converts text to a single SVG path. Origin is the left end of the baseline.
function outline(font, text, size, { x = 0, y = 0, tracking = 0 } = {}) {
  const run = font.layout(text);
  const scale = size / font.unitsPerEm;
  let pen = 0;
  const commands = [];
  run.glyphs.forEach((glyph, index) => {
    const position = run.positions[index];
    const shifted = glyph.path.transform(
      scale,
      0,
      0,
      -scale,
      x + pen + position.xOffset * scale,
      y - position.yOffset * scale,
    );
    commands.push(
      shifted.toSVG().replace(/-?\d+\.\d+/g, (n) => String(round(Number(n)))),
    );
    pen += position.xAdvance * scale + tracking * size;
  });
  return { d: commands.join(""), width: pen - tracking * size };
}
const bold = (weight) => grotesk.getVariation({ wght: weight });
const text = (font, value, size, props, fill, opacity = 1) => {
  const { center, ...rest } = props;
  const placed =
    center === undefined
      ? rest
      : { ...rest, x: center - outline(font, value, size, rest).width / 2 };
  const { d, width } = outline(font, value, size, placed);
  return {
    width,
    svg: `<path d="${d}" fill="${fill}"${opacity === 1 ? "" : ` fill-opacity="${opacity}"`}/>`,
  };
};

// The mark: a glacial U-valley cross-section, depth contours, and a plumb line
// ending in the red sounding that fixes the official submission.
function markArt({ detail = true } = {}) {
  const stroke = detail ? 5 : 7.5;
  return [
    `<path d="M9 19H20V46a28 28 0 0 0 56 0V19H87" fill="none" stroke="${COLOR.glacier}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`,
    detail
      ? `<path d="M32 19V46a16 16 0 0 0 32 0V19" fill="none" stroke="${COLOR.glacier}" stroke-opacity=".55" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
      : "",
    `<path d="M48 10V44" stroke="${COLOR.foam}" stroke-width="${detail ? 2.4 : 3.5}" stroke-linecap="round"/>`,
    `<circle cx="48" cy="${detail ? 50 : 51}" r="${detail ? 6.5 : 8}" fill="${COLOR.beacon}"/>`,
  ].join("");
}
const tile = (inner, { radius = 22, fill = COLOR.ink } = {}) =>
  `<rect width="96" height="96" rx="${radius}" fill="${fill}"/>${inner}`;
const svgDoc = (viewBox, body, { title } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${title ? ' role="img"' : ""}>${title ? `<title>${title}</title>` : ""}${body}</svg>\n`;

const markSvg = svgDoc("0 0 96 96", tile(markArt()), {
  title: "OpenInnovation mark",
});
const iconSvg = svgDoc("0 0 96 96", tile(markArt({ detail: false })), {
  title: "OpenInnovation",
});

// Wordmark lockups. Height 48, mark tile at the left.
function lockup({ wordColor }) {
  const size = 31;
  const word = text(
    bold(700),
    "OpenInnovation",
    size,
    {
      x: 62,
      y: 24 + (grotesk.capHeight * size) / grotesk.unitsPerEm / 2,
      tracking: -0.018,
    },
    wordColor,
  );
  const width = Math.ceil(62 + word.width + 2);
  return svgDoc(
    `0 0 ${width} 48`,
    `<g transform="scale(.5)">${tile(markArt())}</g>${word.svg}`,
    { title: "OpenInnovation" },
  );
}

// Contour family shared by the share images: nested U curves with the water
// surface, plumb line and sounding.
function fjordPlate({ cx, wallTop, wallBottom, radius, scale = 1 }) {
  const parts = [];
  const u = (inset, opacity, width) => {
    const r = radius - inset;
    const left = cx - r;
    const right = cx + r;
    parts.push(
      `<path d="M${left} ${wallTop}V${wallBottom}A${r} ${r} 0 0 0 ${right} ${wallBottom}V${wallTop}" fill="none" stroke="${COLOR.glacier}" stroke-opacity="${opacity}" stroke-width="${width}"/>`,
    );
  };
  [
    [-92, 0.1, 1.5],
    [-58, 0.16, 1.5],
    [-26, 0.26, 1.5],
    [0, 0.85, 3.5 * scale],
    [34, 0.5, 2],
    [74, 0.38, 2],
    [118, 0.3, 2],
    [166, 0.22, 2],
  ].forEach(([inset, opacity, width]) => {
    u(inset, opacity, width);
  });
  return parts.join("");
}

function ogSvg() {
  const cx = 930;
  const surface = 190;
  const plumbEnd = 440;
  const head = text(
    bold(800),
    "Ideas deserve",
    78,
    { x: 72, y: 322, tracking: -0.03 },
    "#ffffff",
  );
  const head2 = text(
    bold(800),
    "a fair path",
    78,
    { x: 72, y: 404, tracking: -0.03 },
    "#ffffff",
  );
  const head3 = text(
    bold(800),
    "to impact.",
    78,
    { x: 72, y: 486, tracking: -0.03 },
    "#ffffff",
  );
  const sub = text(
    bold(500),
    "Run complete innovation events.",
    27,
    { x: 74, y: 548 },
    COLOR.mist,
  );
  const live = text(
    spectral,
    "Live work",
    27,
    { x: cx - 262, y: surface - 22 },
    COLOR.foam,
  );
  // Centered under the sounding so it stays inside the valley and the safe margin.
  const sounding = text(
    spectral,
    "Official submission",
    27,
    { center: cx, y: plumbEnd + 68 },
    COLOR.foam,
  );
  const soundingNote = text(
    spectral,
    "what judges review",
    20,
    { center: cx, y: plumbEnd + 96 },
    COLOR.mist,
    0.8,
  );
  const lockupSize = 42;
  const word = text(
    bold(700),
    "OpenInnovation",
    lockupSize,
    {
      x: 160,
      y: 85 + (grotesk.capHeight * lockupSize) / grotesk.unitsPerEm / 2,
      tracking: -0.018,
    },
    "#ffffff",
  );
  const figures = [
    ["12", 740, 262],
    ["27", 1010, 300],
    ["41", 800, 392],
    ["9", 1060, 232],
    ["34", 1090, 392],
  ]
    .map(
      ([n, x, y]) => text(spectral, n, 19, { x, y }, COLOR.glacier, 0.55).svg,
    )
    .join("");
  const ticks = Array.from({ length: 6 }, (_, i) => {
    const y = surface + 34 * (i + 1);
    return `<path d="M${cx - 7} ${y}H${cx + 7}" stroke="${COLOR.foam}" stroke-opacity=".7" stroke-width="2"/>`;
  }).join("");
  const wavePath = `M${cx - 232} ${surface}${Array.from({ length: 8 }, () => "q14.5 -13 29 0t29 0").join("")}`;
  return svgDoc(
    `0 0 1200 630`,
    [
      `<rect width="1200" height="630" fill="${COLOR.ink}"/>`,
      `<clipPath id="water"><rect x="${cx - 232}" y="${surface - 30}" width="464" height="60"/></clipPath>`,
      fjordPlate({ cx, wallTop: -20, wallBottom: 330, radius: 232 }),
      `<g clip-path="url(#water)"><path d="${wavePath}" fill="none" stroke="${COLOR.glacier}" stroke-width="4" stroke-linecap="round"/></g>`,
      figures,
      `<path d="M${cx} ${surface}V${plumbEnd - 14}" stroke="${COLOR.foam}" stroke-width="2.5"/>`,
      ticks,
      `<circle cx="${cx}" cy="${plumbEnd}" r="30" fill="none" stroke="${COLOR.beacon}" stroke-opacity=".45" stroke-width="2"/>`,
      `<circle cx="${cx}" cy="${plumbEnd}" r="14" fill="${COLOR.beacon}"/>`,
      live.svg,
      sounding.svg,
      soundingNote.svg,
      `<g transform="translate(72 52) scale(.7)">${tile(markArt())}</g>`,
      word.svg,
      head.svg,
      head2.svg,
      head3.svg,
      sub.svg,
      `<rect x="12" y="12" width="1176" height="606" rx="6" fill="none" stroke="${COLOR.glacier}" stroke-opacity=".25"/>`,
    ].join(""),
    { title: "OpenInnovation share image" },
  );
}

const squareIcon = (inner, { scale = 1 } = {}) =>
  svgDoc(
    "0 0 96 96",
    `<rect width="96" height="96" fill="${COLOR.ink}"/><g transform="translate(48 48) scale(${scale}) translate(-48 -48)">${inner}</g>`,
  );

async function png(svg, size, file, options = {}) {
  const buffer = await sharp(Buffer.from(svg), { density: 384 })
    .resize(size.width ?? size, size.height ?? size, options)
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(file, buffer);
  return buffer;
}

function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + images.length * 16;
  const entries = images.map(({ size, buffer }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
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
  lockup({ wordColor: COLOR.ink }),
);
await writeFile(
  out("public/brand/openinnovation-lockup-dark.svg"),
  lockup({ wordColor: "#ffffff" }),
);
await writeFile(out("src/app/icon.svg"), iconSvg);

const icoImages = [];
for (const size of [16, 32, 48]) {
  icoImages.push({
    size,
    buffer: await sharp(Buffer.from(iconSvg), { density: 384 })
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toBuffer(),
  });
}
await writeFile(out("src/app/favicon.ico"), ico(icoImages));

await png(squareIcon(markArt()), 180, out("src/app/apple-icon.png"));
await png(markSvg, 192, out("public/icons/icon-192.png"));
await png(markSvg, 512, out("public/icons/icon-512.png"));
await png(
  squareIcon(markArt(), { scale: 0.72 }),
  512,
  out("public/icons/icon-maskable-512.png"),
);

const share = ogSvg();
await writeFile(out("public/brand/openinnovation-share.svg"), share);
await png(
  share,
  { width: 1200, height: 630 },
  out("src/app/opengraph-image.png"),
);
await png(
  share,
  { width: 1200, height: 630 },
  out("src/app/twitter-image.png"),
);
await png(
  share,
  { width: 1280, height: 640 },
  out("public/brand/github-social-preview.png"),
  { fit: "cover" },
);
const alt =
  "OpenInnovation: Ideas deserve a fair path to impact. A fjord cross-section with a plumb line fixing the official submission beneath the moving surface of live work.";
await writeFile(out("src/app/opengraph-image.alt.txt"), alt);
await writeFile(out("src/app/twitter-image.alt.txt"), alt);

console.log("Brand assets written.");
