// CSS color parsing and WCAG 2.1 contrast math for the Advanced Accessibility checks.
// Every supported format is converted to sRGB (0-255 per channel) plus alpha.

export type RGB = [number, number, number];
export type Color = { rgb: RGB; alpha: number };

const NAMED_HEX =
  "aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff beige:f5f5dc bisque:ffe4c4 black:000000 " +
  "blanchedalmond:ffebcd blue:0000ff blueviolet:8a2be2 brown:a52a2a burlywood:deb887 cadetblue:5f9ea0 chartreuse:7fff00 " +
  "chocolate:d2691e coral:ff7f50 cornflowerblue:6495ed cornsilk:fff8dc crimson:dc143c cyan:00ffff darkblue:00008b " +
  "darkcyan:008b8b darkgoldenrod:b8860b darkgray:a9a9a9 darkgreen:006400 darkgrey:a9a9a9 darkkhaki:bdb76b darkmagenta:8b008b " +
  "darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000 darksalmon:e9967a darkseagreen:8fbc8f " +
  "darkslateblue:483d8b darkslategray:2f4f4f darkslategrey:2f4f4f darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493 " +
  "deepskyblue:00bfff dimgray:696969 dimgrey:696969 dodgerblue:1e90ff firebrick:b22222 floralwhite:fffaf0 forestgreen:228b22 " +
  "fuchsia:ff00ff gainsboro:dcdcdc ghostwhite:f8f8ff gold:ffd700 goldenrod:daa520 gray:808080 green:008000 greenyellow:adff2f " +
  "grey:808080 honeydew:f0fff0 hotpink:ff69b4 indianred:cd5c5c indigo:4b0082 ivory:fffff0 khaki:f0e68c lavender:e6e6fa " +
  "lavenderblush:fff0f5 lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080 lightcyan:e0ffff " +
  "lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90 lightgrey:d3d3d3 lightpink:ffb6c1 lightsalmon:ffa07a " +
  "lightseagreen:20b2aa lightskyblue:87cefa lightslategray:778899 lightslategrey:778899 lightsteelblue:b0c4de lightyellow:ffffe0 " +
  "lime:00ff00 limegreen:32cd32 linen:faf0e6 magenta:ff00ff maroon:800000 mediumaquamarine:66cdaa mediumblue:0000cd " +
  "mediumorchid:ba55d3 mediumpurple:9370db mediumseagreen:3cb371 mediumslateblue:7b68ee mediumspringgreen:00fa9a " +
  "mediumturquoise:48d1cc mediumvioletred:c71585 midnightblue:191970 mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5 " +
  "navajowhite:ffdead navy:000080 oldlace:fdf5e6 olive:808000 olivedrab:6b8e23 orange:ffa500 orangered:ff4500 orchid:da70d6 " +
  "palegoldenrod:eee8aa palegreen:98fb98 paleturquoise:afeeee palevioletred:db7093 papayawhip:ffefd5 peachpuff:ffdab9 " +
  "peru:cd853f pink:ffc0cb plum:dda0dd powderblue:b0e0e6 purple:800080 rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f " +
  "royalblue:4169e1 saddlebrown:8b4513 salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d " +
  "silver:c0c0c0 skyblue:87ceeb slateblue:6a5acd slategray:708090 slategrey:708090 snow:fffafa springgreen:00ff7f " +
  "steelblue:4682b4 tan:d2b48c teal:008080 thistle:d8bfd8 tomato:ff6347 turquoise:40e0d0 violet:ee82ee wheat:f5deb3 " +
  "white:ffffff whitesmoke:f5f5f5 yellow:ffff00 yellowgreen:9acd32";

const NAMED = new Map<string, RGB>(
  NAMED_HEX.split(" ").map((pair) => {
    const [name, hex] = pair.split(":");
    return [name, [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB];
  }),
);

type Matrix = [RGB, RGB, RGB];

const multiply = (m: Matrix, v: RGB): RGB =>
  m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]) as RGB;

const XYZ_D65_TO_LINEAR_SRGB: Matrix = [
  [3.2409699419045226, -1.537383177570094, -0.4986107602930034],
  [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559],
  [0.05563007969699366, -0.20397695888897652, 1.0569715142428786],
];
const D50_TO_D65: Matrix = [
  [0.9554734527042182, -0.023098536874261423, 0.0632593086610217],
  [-0.028369706963208136, 1.0099954580058226, 0.021041398966943008],
  [0.012314001688319899, -0.020507696433477912, 1.3303659366080753],
];
const LINEAR_P3_TO_XYZ: Matrix = [
  [0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
  [0.2289745640697488, 0.6917385218365064, 0.079286914093745],
  [0, 0.04511338185890264, 1.043944368900976],
];
const LINEAR_REC2020_TO_XYZ: Matrix = [
  [0.6369580483012914, 0.14461690358620832, 0.1688809751641721],
  [0.2627002120112671, 0.6779980715188708, 0.05930171646986196],
  [0, 0.028072693049087428, 1.060985057710791],
];
const LINEAR_A98_TO_XYZ: Matrix = [
  [0.5766690429101305, 0.1855582379065463, 0.1882286462349947],
  [0.29734497525053605, 0.6273635662554661, 0.07529145849399788],
  [0.02703136138641234, 0.07068885253582723, 0.9913375368376388],
];

const srgbDecode = (c: number) => {
  const a = Math.abs(c);
  return Math.sign(c) * (a <= 0.04045 ? a / 12.92 : Math.pow((a + 0.055) / 1.055, 2.4));
};
const srgbEncode = (c: number) => {
  const a = Math.abs(c);
  return Math.sign(c) * (a <= 0.0031308 ? a * 12.92 : 1.055 * Math.pow(a, 1 / 2.4) - 0.055);
};
const rec2020Decode = (c: number) => {
  const alpha = 1.09929682680944;
  const beta = 0.018053968510807;
  const a = Math.abs(c);
  return Math.sign(c) * (a < beta * 4.5 ? a / 4.5 : Math.pow((a + alpha - 1) / alpha, 1 / 0.45));
};
const a98Decode = (c: number) => Math.sign(c) * Math.pow(Math.abs(c), 563 / 256);

const clamp255 = (v: number) => Math.min(255, Math.max(0, v));

function fromLinearSrgb(linear: RGB): RGB {
  return linear.map((c) => clamp255(srgbEncode(c) * 255)) as RGB;
}

const fromXyzD65 = (xyz: RGB) => fromLinearSrgb(multiply(XYZ_D65_TO_LINEAR_SRGB, xyz));
const fromXyzD50 = (xyz: RGB) => fromXyzD65(multiply(D50_TO_D65, xyz));

function labToXyzD50(l: number, a: number, b: number): RGB {
  const kappa = 24389 / 27;
  const epsilon = 216 / 24389;
  const white: RGB = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585];
  const f1 = (l + 16) / 116;
  const f0 = a / 500 + f1;
  const f2 = f1 - b / 200;
  const x = f0 ** 3 > epsilon ? f0 ** 3 : (116 * f0 - 16) / kappa;
  const y = l > kappa * epsilon ? f1 ** 3 : l / kappa;
  const z = f2 ** 3 > epsilon ? f2 ** 3 : (116 * f2 - 16) / kappa;
  return [x * white[0], y * white[1], z * white[2]];
}

function oklabToSrgb(l: number, a: number, b: number): RGB {
  const lc = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mc = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const sc = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return fromLinearSrgb([
    4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc,
    -1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc,
    -0.0041960863 * lc - 0.7034186147 * mc + 1.707614701 * sc,
  ]);
}

function hslToSrgb(h: number, s: number, l: number): RGB {
  const hue = ((h % 360) + 360) % 360;
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)].map((c) => clamp255(c * 255)) as RGB;
}

function hwbToSrgb(h: number, w: number, b: number): RGB {
  if (w + b >= 1) {
    const gray = clamp255((w / (w + b)) * 255);
    return [gray, gray, gray];
  }
  return hslToSrgb(h, 1, 0.5).map((c) => clamp255(c * (1 - w - b) + w * 255)) as RGB;
}

// Parses one numeric channel. `percentScale` maps 100% to that value; bare numbers are returned as-is.
function channel(token: string, percentScale: number): number | null {
  if (token === "none") return 0;
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%?)$/.exec(token);
  if (!m) return null;
  const n = Number(m[1]);
  return m[2] ? (n / 100) * percentScale : n;
}

function hueValue(token: string): number | null {
  if (token === "none") return 0;
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|rad|grad|turn)?$/.exec(token);
  if (!m) return null;
  const n = Number(m[1]);
  switch (m[2]) {
    case "rad": return (n * 180) / Math.PI;
    case "grad": return n * 0.9;
    case "turn": return n * 360;
    default: return n;
  }
}

function alphaValue(token: string | undefined): number | null {
  if (token === undefined) return 1;
  const a = channel(token, 1);
  return a === null ? null : Math.min(1, Math.max(0, a));
}

// Splits "a b c / d" or "a, b, c, d" into three channel tokens and an optional alpha token.
function splitArgs(body: string): { parts: string[]; alpha?: string } | null {
  const [main, slashAlpha, extra] = body.split("/");
  if (extra !== undefined) return null;
  const parts = main.trim().split(/\s*,\s*|\s+/).filter(Boolean);
  if (slashAlpha !== undefined) {
    if (parts.length !== 3) return null;
    return { parts, alpha: slashAlpha.trim() };
  }
  if (parts.length === 4) return { parts: parts.slice(0, 3), alpha: parts[3] };
  return parts.length === 3 ? { parts } : null;
}

function parseFunction(name: string, body: string): Color | null {
  if (/\b(from|calc|var|env)\b|\(/.test(body)) return null;

  if (name === "color") {
    const tokens = body.split("/");
    if (tokens.length > 2) return null;
    const [space, ...values] = tokens[0].trim().split(/\s+/);
    if (values.length !== 3) return null;
    const alpha = alphaValue(tokens[1]?.trim());
    const v = values.map((t) => channel(t, 1));
    if (alpha === null || v.some((n) => n === null)) return null;
    const c = v as RGB;
    let rgb: RGB | null = null;
    switch (space) {
      case "srgb": rgb = c.map((x) => clamp255(x * 255)) as RGB; break;
      case "srgb-linear": rgb = fromLinearSrgb(c); break;
      case "display-p3": rgb = fromXyzD65(multiply(LINEAR_P3_TO_XYZ, c.map(srgbDecode) as RGB)); break;
      case "rec2020": rgb = fromXyzD65(multiply(LINEAR_REC2020_TO_XYZ, c.map(rec2020Decode) as RGB)); break;
      case "a98-rgb": rgb = fromXyzD65(multiply(LINEAR_A98_TO_XYZ, c.map(a98Decode) as RGB)); break;
      case "xyz":
      case "xyz-d65": rgb = fromXyzD65(c); break;
      case "xyz-d50": rgb = fromXyzD50(c); break;
    }
    return rgb ? { rgb, alpha } : null;
  }

  const args = splitArgs(body);
  if (!args) return null;
  const alpha = alphaValue(args.alpha);
  if (alpha === null) return null;
  const [p0, p1, p2] = args.parts;

  const num = (token: string, scale: number) => channel(token, scale);
  let rgb: RGB | null = null;
  switch (name) {
    case "rgb":
    case "rgba": {
      const v = [num(p0, 255), num(p1, 255), num(p2, 255)];
      if (v.every((n) => n !== null)) rgb = (v as RGB).map(clamp255) as RGB;
      break;
    }
    case "hsl":
    case "hsla": {
      const h = hueValue(p0);
      const s = num(p1, 100);
      const l = num(p2, 100);
      if (h !== null && s !== null && l !== null) rgb = hslToSrgb(h, Math.min(1, Math.max(0, s / 100)), Math.min(1, Math.max(0, l / 100)));
      break;
    }
    case "hwb": {
      const h = hueValue(p0);
      const w = num(p1, 100);
      const b = num(p2, 100);
      if (h !== null && w !== null && b !== null) rgb = hwbToSrgb(h, Math.max(0, w / 100), Math.max(0, b / 100));
      break;
    }
    case "lab": {
      const l = num(p0, 100);
      const a = num(p1, 125);
      const b = num(p2, 125);
      if (l !== null && a !== null && b !== null) rgb = fromXyzD50(labToXyzD50(l, a, b));
      break;
    }
    case "lch": {
      const l = num(p0, 100);
      const c = num(p1, 150);
      const h = hueValue(p2);
      if (l !== null && c !== null && h !== null) {
        const rad = (h * Math.PI) / 180;
        rgb = fromXyzD50(labToXyzD50(l, c * Math.cos(rad), c * Math.sin(rad)));
      }
      break;
    }
    case "oklab": {
      const l = num(p0, 1);
      const a = num(p1, 0.4);
      const b = num(p2, 0.4);
      if (l !== null && a !== null && b !== null) rgb = oklabToSrgb(l, a, b);
      break;
    }
    case "oklch": {
      const l = num(p0, 1);
      const c = num(p1, 0.4);
      const h = hueValue(p2);
      if (l !== null && c !== null && h !== null) {
        const rad = (h * Math.PI) / 180;
        rgb = oklabToSrgb(l, c * Math.cos(rad), c * Math.sin(rad));
      }
      break;
    }
  }
  return rgb ? { rgb, alpha } : null;
}

// Returns the color, "transparent", or null when the value is missing or cannot be resolved to a color.
export function parseColor(value: string | undefined): Color | null | "transparent" {
  if (!value) return null;
  const v = value.trim().toLowerCase().replace(/\s*!important$/, "");
  if (v === "transparent") return "transparent";
  const named = NAMED.get(v);
  if (named) return { rgb: named, alpha: 1 };
  const hex = /^#([0-9a-f]{3,8})$/.exec(v);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return { rgb: [n(0), n(2), n(4)], alpha: h.length === 8 ? n(6) / 255 : 1 };
  }
  const fn = /^([a-z-]+)\(\s*(.*?)\s*\)$/.exec(v);
  if (!fn) return null;
  const color = parseFunction(fn[1], fn[2]);
  if (color && color.alpha <= 0) return "transparent";
  return color;
}

// Finds the color token in a `background` shorthand, keeping functions like `hsl(0 0% 0%)` intact.
export function shorthandColor(value: string): string | undefined {
  const tokens: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (/\s/.test(ch) && depth === 0) {
      if (current) tokens.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current) tokens.push(current);
  return tokens.find((token) => parseColor(token) !== null);
}

// Composites a possibly translucent color over an opaque backdrop.
export function blendColor(color: Color, backdrop: RGB): RGB {
  if (color.alpha >= 1) return color.rgb;
  return [0, 1, 2].map((i) => color.rgb[i] * color.alpha + backdrop[i] * (1 - color.alpha)) as RGB;
}

function luminance([r, g, b]: RGB): number {
  const ch = (c: number) => srgbDecode(clamp255(c) / 255);
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

export function contrastRatio(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
