import type {
  BinaryDType,
  BinaryFieldSpec,
  DatasetEntry,
  DatasetManifest,
  DecodedDatasetEntry,
  TypedArray,
} from './types.ts';
import { validateManifest } from './validator.ts';

export function bytesPerElement(dtype: BinaryDType): number {
  switch (dtype) {
    case 'float32':
    case 'int32':
      return 4;
    case 'float64':
      return 8;
    default:
      throw new Error(`Unsupported dtype: ${dtype}`);
  }
}

export function decodeBinaryField(buffer: ArrayBuffer, spec: BinaryFieldSpec): TypedArray {
  const bpe = bytesPerElement(spec.dtype);
  const requiredBytes = spec.offset + spec.length * bpe;

  if (buffer.byteLength < requiredBytes) {
    throw new Error(
      `Buffer byteLength (${buffer.byteLength}) is smaller than required bytes (${requiredBytes}) for field "${spec.name}"`
    );
  }

  const byteOffset = spec.offset;
  const length = spec.length;

  let typedArray: TypedArray;

  // Check alignment for zero-copy view
  const alignment = bpe;
  if (byteOffset % alignment === 0) {
    switch (spec.dtype) {
      case 'float32':
        typedArray = new Float32Array(buffer, byteOffset, length);
        break;
      case 'float64':
        typedArray = new Float64Array(buffer, byteOffset, length);
        break;
      case 'int32':
        typedArray = new Int32Array(buffer, byteOffset, length);
        break;
      default:
        throw new Error(`Unsupported dtype: ${spec.dtype}`);
    }
  } else {
    // Unaligned view: copy slice to an aligned buffer
    const sliced = buffer.slice(byteOffset, byteOffset + length * bpe);
    switch (spec.dtype) {
      case 'float32':
        typedArray = new Float32Array(sliced);
        break;
      case 'float64':
        typedArray = new Float64Array(sliced);
        break;
      case 'int32':
        typedArray = new Int32Array(sliced);
        break;
      default:
        throw new Error(`Unsupported dtype: ${spec.dtype}`);
    }
  }

  return typedArray;
}

export function decodeDatasetBuffer(buffer: ArrayBuffer, entry: DatasetEntry): DecodedDatasetEntry {
  const fields: Record<string, TypedArray> = {};
  for (const [key, spec] of Object.entries(entry.fields)) {
    fields[key] = decodeBinaryField(buffer, spec);
  }
  return {
    entry,
    fields,
    byteLength: buffer.byteLength,
  };
}

interface CacheItem<T> {
  value: T;
  sizeBytes: number;
  lastAccessed: number;
}

export interface DatasetLoaderOptions {
  maxCacheBytes?: number;
  maxManifestEntries?: number;
  fetcher?: typeof globalThis.fetch;
}

export class DatasetLoader {
  private maxCacheBytes: number;
  private maxManifestEntries: number;
  private fetcher: typeof globalThis.fetch;

  private manifestCache = new Map<string, CacheItem<DatasetManifest>>();
  private binaryCache = new Map<string, CacheItem<ArrayBuffer>>();
  private currentBinaryBytes = 0;

  constructor(options?: DatasetLoaderOptions) {
    this.maxCacheBytes = options?.maxCacheBytes ?? 64 * 1024 * 1024; // 64 MB
    this.maxManifestEntries = options?.maxManifestEntries ?? 32;
    this.fetcher = options?.fetcher ?? globalThis.fetch;
  }

  async loadManifest(url: string, signal?: AbortSignal): Promise<DatasetManifest> {
    if (this.manifestCache.has(url)) {
      const item = this.manifestCache.get(url)!;
      item.lastAccessed = Date.now();
      // Move to end of Map for LRU freshness
      this.manifestCache.delete(url);
      this.manifestCache.set(url, item);
      return item.value;
    }

    const response = await this.fetcher(url, { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch manifest from ${url}: ${response.status} ${response.statusText}`);
    }
    const json = await response.json();
    const manifest = validateManifest(json);

    // Evict manifest cache if needed
    if (this.manifestCache.size >= this.maxManifestEntries) {
      const oldestKey = this.manifestCache.keys().next().value;
      if (oldestKey !== undefined) {
        this.manifestCache.delete(oldestKey);
      }
    }

    // Estimate manifest size
    const approxSize = JSON.stringify(manifest).length * 2;
    this.manifestCache.set(url, {
      value: manifest,
      sizeBytes: approxSize,
      lastAccessed: Date.now(),
    });

    return manifest;
  }

  async loadBinary(url: string, signal?: AbortSignal): Promise<ArrayBuffer> {
    if (this.binaryCache.has(url)) {
      const item = this.binaryCache.get(url)!;
      item.lastAccessed = Date.now();
      this.binaryCache.delete(url);
      this.binaryCache.set(url, item);
      return item.value;
    }

    const response = await this.fetcher(url, {
      signal,
      headers: {
        'Accept-Encoding': 'gzip, deflate, br',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch binary data from ${url}: ${response.status} ${response.statusText}`);
    }

    const buffer = await response.arrayBuffer();
    const sizeBytes = buffer.byteLength;

    // Evict binary cache by byte size
    while (this.currentBinaryBytes + sizeBytes > this.maxCacheBytes && this.binaryCache.size > 0) {
      const oldestKey = this.binaryCache.keys().next().value;
      if (oldestKey !== undefined) {
        const oldestItem = this.binaryCache.get(oldestKey)!;
        this.currentBinaryBytes -= oldestItem.sizeBytes;
        this.binaryCache.delete(oldestKey);
      } else {
        break;
      }
    }

    if (sizeBytes <= this.maxCacheBytes) {
      this.binaryCache.set(url, {
        value: buffer,
        sizeBytes,
        lastAccessed: Date.now(),
      });
      this.currentBinaryBytes += sizeBytes;
    }

    return buffer;
  }

  async loadEntry(entry: DatasetEntry, signal?: AbortSignal): Promise<DecodedDatasetEntry> {
    const buffer = await this.loadBinary(entry.binaryUrl, signal);
    return decodeDatasetBuffer(buffer, entry);
  }

  findEntry(
    manifest: DatasetManifest,
    params: Record<string, number>,
    initialConditionId?: string
  ): DatasetEntry | undefined {
    const EPS = 1e-9;
    return manifest.entries.find((entry) => {
      // Check initial condition match if specified
      if (initialConditionId !== undefined && entry.initialConditionId !== initialConditionId) {
        return false;
      }

      // Check all parameter keys
      const entryParams = entry.params;
      const paramKeys = Object.keys(params);
      
      for (const key of paramKeys) {
        const targetVal = params[key];
        const entryVal = entryParams[key];
        if (entryVal === undefined || Math.abs(entryVal - (targetVal ?? 0)) > EPS) {
          return false;
        }
      }

      // Also ensure no extra parameter mismatch
      for (const key of Object.keys(entryParams)) {
        if (params[key] === undefined) {
          return false;
        }
      }

      return true;
    });
  }

  clearCache(): void {
    this.manifestCache.clear();
    this.binaryCache.clear();
    this.currentBinaryBytes = 0;
  }
}

export const defaultDatasetLoader = new DatasetLoader();
