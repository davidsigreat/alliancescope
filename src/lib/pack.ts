import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";

/**
 * Shrinks large data before it's saved with "use cache: remote", where every read and write costs by
 * size (per 8 KB). Events and lists come out at about a fifth. Only for plain data: like in JSON,
 * undefined properties are left out, and a Map, Set or Date wouldn't survive.
 */
export type Packed<T> = string & { readonly __holds?: T };

/** Higher settings are several times slower and save almost nothing more. */
const QUALITY = 5;

export const packText = (text: string): Packed<string> =>
  brotliCompressSync(text, { params: { [constants.BROTLI_PARAM_QUALITY]: QUALITY, [constants.BROTLI_PARAM_SIZE_HINT]: text.length } }).toString("base64");

/** The text given to packText, or the JSON of what was given to pack. */
export const unpackText = (packed: Packed<unknown>): string => brotliDecompressSync(Buffer.from(packed, "base64")).toString("utf8");

export const pack = <T>(value: T): Packed<T> => packText(JSON.stringify(value)) as Packed<T>;

export const unpack = <T>(packed: Packed<T>): T => JSON.parse(unpackText(packed)) as T;
