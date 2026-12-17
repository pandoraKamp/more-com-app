/* eslint-disable no-bitwise -- reading packed PNG bytes and sub-byte samples */
import { inflate } from 'pako';

/**
 * What's behind a logo's lettering, read from its top-left pixel:
 * - transparent: no background (the lettering is drawn on alpha)
 * - light / dark: an opaque background, with its luminance (0..1)
 */
export type LogoBackground =
  | { kind: 'transparent' }
  | { kind: 'light'; luminance: number }
  | { kind: 'dark'; luminance: number };

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// Rec. 709 luminance weights (shared with the WhiteLogo colour matrices)
export const LUMA = { r: 0.2126, g: 0.7152, b: 0.0722 };

const luminance = (r: number, g: number, b: number) => LUMA.r * r + LUMA.g * g + LUMA.b * b;

type Pixel = { r: number; g: number; b: number; a: number };

const readUint32 = (bytes: Uint8Array, offset: number) =>
  ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;

const chunkType = (bytes: Uint8Array, offset: number) =>
  String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);

/**
 * Top-left pixel of a PNG, as 0..1 channels. The first pixel of the first scanline (also the first
 * pixel of Adam7 pass 1) never depends on a neighbour, whatever the row filter, so its raw bytes
 * after inflate are the real values. Null if it isn't a PNG this can read.
 */
export const readPngTopLeftPixel = (bytes: Uint8Array): Pixel | null => {
  if (bytes.length < 8 || PNG_SIGNATURE.some((byte, i) => bytes[i] !== byte)) return null;

  let bitDepth = 0;
  let colorType = -1;
  let palette: Uint8Array | null = null;
  let transparency: Uint8Array | null = null;
  const idat: Uint8Array[] = [];

  let offset = 8;
  while (offset + 8 <= bytes.length) {
    const length = readUint32(bytes, offset);
    const type = chunkType(bytes, offset + 4);
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'PLTE') palette = data;
    else if (type === 'tRNS') transparency = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    offset += 12 + length;
  }
  if (colorType < 0 || !idat.length) return null;

  const compressed = new Uint8Array(idat.reduce((sum, part) => sum + part.length, 0));
  let position = 0;
  idat.forEach((part) => {
    compressed.set(part, position);
    position += part.length;
  });
  // Skip the scanline's filter byte
  const raw = inflate(compressed).subarray(1);

  const max = 2 ** bitDepth - 1;
  // One sample: 16-bit takes the high byte, sub-byte depths the leading bits of the first byte
  const sample = (index: number) => {
    if (bitDepth === 16) return raw[index * 2] / 255;
    if (bitDepth < 8) return (raw[0] >> (8 - bitDepth)) / max;
    return raw[index] / 255;
  };
  const sampleRaw = (index: number) =>
    bitDepth === 16 ? (raw[index * 2] << 8) | raw[index * 2 + 1] : bitDepth < 8 ? raw[0] >> (8 - bitDepth) : raw[index];

  switch (colorType) {
    case 0: {
      // Grayscale; tRNS marks one grey value as transparent
      const gray = sample(0);
      const transparent = transparency && sampleRaw(0) === ((transparency[0] << 8) | transparency[1]);
      return { r: gray, g: gray, b: gray, a: transparent ? 0 : 1 };
    }
    case 2: {
      // RGB; tRNS marks one colour as transparent
      const transparent =
        transparency &&
        [0, 1, 2].every(
          (channel) => sampleRaw(channel) === ((transparency![channel * 2] << 8) | transparency![channel * 2 + 1]),
        );
      return { r: sample(0), g: sample(1), b: sample(2), a: transparent ? 0 : 1 };
    }
    case 3: {
      // Palette; tRNS holds per-entry alpha
      if (!palette) return null;
      const index = bitDepth < 8 ? raw[0] >> (8 - bitDepth) : raw[0];
      const alpha = transparency && index < transparency.length ? transparency[index] / 255 : 1;
      return {
        r: palette[index * 3] / 255,
        g: palette[index * 3 + 1] / 255,
        b: palette[index * 3 + 2] / 255,
        a: alpha,
      };
    }
    case 4:
      return { r: sample(0), g: sample(0), b: sample(0), a: sample(1) };
    case 6:
      return { r: sample(0), g: sample(1), b: sample(2), a: sample(3) };
    default:
      return null;
  }
};

/** A downloaded logo: its background (null if unreadable) and its bytes as a data URI to draw. */
export type LoadedLogo = { background: LogoBackground | null; dataUri: string | null };

const classify = (pixel: Pixel | null): LogoBackground | null => {
  if (!pixel) return null;
  if (pixel.a < 0.5) return { kind: 'transparent' };
  const lum = luminance(pixel.r, pixel.g, pixel.b);
  return lum < 0.5 ? { kind: 'dark', luminance: lum } : { kind: 'light', luminance: lum };
};

const toDataUri = (bytes: Uint8Array, mimeType: string) => {
  // btoa takes a binary string; build it in chunks to stay under the argument-count limit
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
};

const requests = new Map<string, Promise<LoadedLogo>>();
const loaded = new Map<string, LoadedLogo>();

/**
 * Downloads the logo once: classifies its background from the top-left pixel and keeps the bytes
 * as a data URI, so it can be drawn without a second download. Never rejects (a network error
 * gives { background: null, dataUri: null }). Successful downloads are cached per URL.
 */
export const loadLogo = (uri: string): Promise<LoadedLogo> => {
  const pending = requests.get(uri);
  if (pending) return pending;

  const request = fetch(uri)
    .then(async (response) => {
      const bytes = new Uint8Array(await response.arrayBuffer());
      const mimeType = response.headers.get('content-type')?.split(';')[0] || 'image/png';
      return { background: classify(readPngTopLeftPixel(bytes)), dataUri: toDataUri(bytes, mimeType) };
    })
    .then((logo: LoadedLogo) => {
      loaded.set(uri, logo);
      return logo;
    })
    .catch((): LoadedLogo => {
      // Not cached: a later load (retry, reopening the venue) downloads it again
      requests.delete(uri);
      return { background: null, dataUri: null };
    });
  requests.set(uri, request);
  return request;
};

/** The logo if loadLogo already finished for this URL (e.g. preloaded while the skeleton shows). */
export const peekLogo = (uri: string): LoadedLogo | undefined => loaded.get(uri);
