export type SamplingMode = 'discrete' | 'interpolated' | 'dynamic';
export type BinaryDType = 'float32' | 'float64' | 'int32';
export type TypedArray = Float32Array | Float64Array | Int32Array;

export interface ParameterAxis {
  id: string;
  label: string;
  symbol?: string;
  unit?: string;
  sampling: SamplingMode;
  values: number[];
  defaultValue?: number;
  description?: string;
}

export interface InitialConditionSpec {
  id: string;
  label: string;
  values: Record<string, number>;
  description?: string;
}

export interface BinaryFieldSpec {
  name: string;
  dtype: BinaryDType;
  shape: number[];
  offset: number;
  length: number;
  unit?: string;
  symbol?: string;
  label?: string;
}

export interface ProvenanceMetadata {
  numericalMethod: string;
  timeResolution?: string;
  tolerances?: string | Record<string, number>;
  version: string;
  provenance: string;
  units: Record<string, string>;
  generatedAt?: string;
}

export interface DatasetEntry {
  id: string;
  params: Record<string, number>;
  initialConditionId?: string;
  binaryUrl: string;
  byteLength?: number;
  fields: Record<string, BinaryFieldSpec>;
  sampling?: SamplingMode;
}

export interface DatasetManifest {
  id: string;
  title: string;
  description?: string;
  sampling: SamplingMode;
  parameters: ParameterAxis[];
  initialConditions?: InitialConditionSpec[];
  observables?: Array<{
    id: string;
    label: string;
    symbol?: string;
    unit?: string;
  }>;
  entries: DatasetEntry[];
  metadata: ProvenanceMetadata;
}

export interface DecodedDatasetEntry {
  entry: DatasetEntry;
  fields: Record<string, TypedArray>;
  byteLength: number;
}
