export class ManifestValidationError extends Error {
  readonly path: string;

  constructor(message: string, path: string = '') {
    super(path ? `Manifest validation error at '${path}': ${message}` : `Manifest validation error: ${message}`);
    this.name = 'ManifestValidationError';
    this.path = path;
  }
}

export function validateManifest(raw: unknown): import('./types.ts').DatasetManifest {
  if (!raw || typeof raw !== 'object') {
    throw new ManifestValidationError('Manifest must be a non-null object', '$');
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj.id !== 'string' || obj.id.trim() === '') {
    throw new ManifestValidationError('Missing or invalid required string field "id"', '$.id');
  }

  if (typeof obj.title !== 'string' || obj.title.trim() === '') {
    throw new ManifestValidationError('Missing or invalid required string field "title"', '$.title');
  }

  if (obj.description !== undefined && typeof obj.description !== 'string') {
    throw new ManifestValidationError('Field "description" must be a string if provided', '$.description');
  }

  const validSamplingModes = new Set(['discrete', 'interpolated', 'dynamic']);
  if (typeof obj.sampling !== 'string' || !validSamplingModes.has(obj.sampling)) {
    throw new ManifestValidationError(`Invalid sampling mode "${obj.sampling}". Must be 'discrete' | 'interpolated' | 'dynamic'`, '$.sampling');
  }

  if (!Array.isArray(obj.parameters)) {
    throw new ManifestValidationError('Field "parameters" must be an array', '$.parameters');
  }

  obj.parameters.forEach((param, pIdx) => {
    const pPath = `$.parameters[${pIdx}]`;
    if (!param || typeof param !== 'object') {
      throw new ManifestValidationError('Parameter must be an object', pPath);
    }
    const p = param as Record<string, unknown>;
    if (typeof p.id !== 'string' || p.id.trim() === '') {
      throw new ManifestValidationError('Parameter missing or invalid "id"', `${pPath}.id`);
    }
    if (typeof p.label !== 'string' || p.label.trim() === '') {
      throw new ManifestValidationError('Parameter missing or invalid "label"', `${pPath}.label`);
    }
    if (p.symbol !== undefined && typeof p.symbol !== 'string') {
      throw new ManifestValidationError('Parameter "symbol" must be a string', `${pPath}.symbol`);
    }
    if (p.unit !== undefined && typeof p.unit !== 'string') {
      throw new ManifestValidationError('Parameter "unit" must be a string', `${pPath}.unit`);
    }
    if (typeof p.sampling !== 'string' || !validSamplingModes.has(p.sampling)) {
      throw new ManifestValidationError(`Invalid parameter sampling mode "${p.sampling}"`, `${pPath}.sampling`);
    }
    if (!Array.isArray(p.values) || p.values.length === 0) {
      throw new ManifestValidationError('Parameter "values" must be a non-empty array', `${pPath}.values`);
    }
    p.values.forEach((v, vIdx) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new ManifestValidationError(`Parameter value at index ${vIdx} must be a finite number`, `${pPath}.values[${vIdx}]`);
      }
    });
    // Check sorted and valid/unique
    for (let i = 1; i < p.values.length; i++) {
      if ((p.values[i] as number) <= (p.values[i - 1] as number)) {
        throw new ManifestValidationError('Parameter "values" must be strictly sorted in ascending order', `${pPath}.values`);
      }
    }
    if (p.defaultValue !== undefined && (typeof p.defaultValue !== 'number' || !Number.isFinite(p.defaultValue))) {
      throw new ManifestValidationError('Parameter "defaultValue" must be a finite number', `${pPath}.defaultValue`);
    }
  });

  if (obj.initialConditions !== undefined) {
    if (!Array.isArray(obj.initialConditions)) {
      throw new ManifestValidationError('Field "initialConditions" must be an array', '$.initialConditions');
    }
    obj.initialConditions.forEach((ic, icIdx) => {
      const icPath = `$.initialConditions[${icIdx}]`;
      if (!ic || typeof ic !== 'object') {
        throw new ManifestValidationError('Initial condition must be an object', icPath);
      }
      const item = ic as Record<string, unknown>;
      if (typeof item.id !== 'string' || item.id.trim() === '') {
        throw new ManifestValidationError('Initial condition missing or invalid "id"', `${icPath}.id`);
      }
      if (typeof item.label !== 'string' || item.label.trim() === '') {
        throw new ManifestValidationError('Initial condition missing or invalid "label"', `${icPath}.label`);
      }
      if (!item.values || typeof item.values !== 'object') {
        throw new ManifestValidationError('Initial condition "values" must be an object map', `${icPath}.values`);
      }
      for (const [k, v] of Object.entries(item.values as Record<string, unknown>)) {
        if (typeof v !== 'number' || !Number.isFinite(v)) {
          throw new ManifestValidationError(`Initial condition value for "${k}" must be a finite number`, `${icPath}.values.${k}`);
        }
      }
    });
  }

  if (obj.observables !== undefined) {
    if (!Array.isArray(obj.observables)) {
      throw new ManifestValidationError('Field "observables" must be an array', '$.observables');
    }
    obj.observables.forEach((obs, obsIdx) => {
      const obsPath = `$.observables[${obsIdx}]`;
      if (!obs || typeof obs !== 'object') {
        throw new ManifestValidationError('Observable must be an object', obsPath);
      }
      const o = obs as Record<string, unknown>;
      if (typeof o.id !== 'string' || o.id.trim() === '') {
        throw new ManifestValidationError('Observable missing or invalid "id"', `${obsPath}.id`);
      }
      if (typeof o.label !== 'string' || o.label.trim() === '') {
        throw new ManifestValidationError('Observable missing or invalid "label"', `${obsPath}.label`);
      }
    });
  }

  if (!Array.isArray(obj.entries)) {
    throw new ManifestValidationError('Field "entries" must be an array', '$.entries');
  }

  obj.entries.forEach((entry, eIdx) => {
    const ePath = `$.entries[${eIdx}]`;
    if (!entry || typeof entry !== 'object') {
      throw new ManifestValidationError('Dataset entry must be an object', ePath);
    }
    const ent = entry as Record<string, unknown>;
    if (typeof ent.id !== 'string' || ent.id.trim() === '') {
      throw new ManifestValidationError('Entry missing or invalid "id"', `${ePath}.id`);
    }
    if (!ent.params || typeof ent.params !== 'object') {
      throw new ManifestValidationError('Entry missing or invalid "params" object', `${ePath}.params`);
    }
    for (const [k, v] of Object.entries(ent.params as Record<string, unknown>)) {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new ManifestValidationError(`Entry param "${k}" must be a finite number`, `${ePath}.params.${k}`);
      }
    }
    if (ent.initialConditionId !== undefined && typeof ent.initialConditionId !== 'string') {
      throw new ManifestValidationError('Entry "initialConditionId" must be a string', `${ePath}.initialConditionId`);
    }
    if (typeof ent.binaryUrl !== 'string' || ent.binaryUrl.trim() === '') {
      throw new ManifestValidationError('Entry missing or invalid "binaryUrl"', `${ePath}.binaryUrl`);
    }
    if (ent.byteLength !== undefined && (typeof ent.byteLength !== 'number' || ent.byteLength < 0)) {
      throw new ManifestValidationError('Entry "byteLength" must be a non-negative number', `${ePath}.byteLength`);
    }
    if (!ent.fields || typeof ent.fields !== 'object' || Array.isArray(ent.fields)) {
      throw new ManifestValidationError('Entry missing or invalid "fields" dictionary', `${ePath}.fields`);
    }

    const validDTypes = new Set(['float32', 'float64', 'int32']);
    for (const [fieldName, fieldSpec] of Object.entries(ent.fields as Record<string, unknown>)) {
      const fPath = `${ePath}.fields.${fieldName}`;
      if (!fieldSpec || typeof fieldSpec !== 'object') {
        throw new ManifestValidationError('Field specification must be an object', fPath);
      }
      const fs = fieldSpec as Record<string, unknown>;
      if (typeof fs.name !== 'string' || fs.name.trim() === '') {
        throw new ManifestValidationError('Field spec missing or invalid "name"', `${fPath}.name`);
      }
      if (typeof fs.dtype !== 'string' || !validDTypes.has(fs.dtype)) {
        throw new ManifestValidationError(`Invalid binary dtype "${fs.dtype}". Must be 'float32' | 'float64' | 'int32'`, `${fPath}.dtype`);
      }
      if (!Array.isArray(fs.shape) || fs.shape.length === 0) {
        throw new ManifestValidationError('Field spec "shape" must be a non-empty array of positive integers', `${fPath}.shape`);
      }
      let product = 1;
      fs.shape.forEach((dim, dIdx) => {
        if (typeof dim !== 'number' || !Number.isInteger(dim) || dim <= 0) {
          throw new ManifestValidationError(`Shape dimension at index ${dIdx} must be a positive integer`, `${fPath}.shape[${dIdx}]`);
        }
        product *= dim;
      });
      if (typeof fs.offset !== 'number' || !Number.isInteger(fs.offset) || fs.offset < 0) {
        throw new ManifestValidationError('Field spec "offset" must be a non-negative integer', `${fPath}.offset`);
      }
      if (typeof fs.length !== 'number' || !Number.isInteger(fs.length) || fs.length <= 0) {
        throw new ManifestValidationError('Field spec "length" must be a positive integer', `${fPath}.length`);
      }
      if (product !== fs.length) {
        throw new ManifestValidationError(`Product of shape dimensions (${product}) must equal field length (${fs.length})`, `${fPath}.length`);
      }
    }
  });

  if (!obj.metadata || typeof obj.metadata !== 'object') {
    throw new ManifestValidationError('Manifest missing or invalid required "metadata" object', '$.metadata');
  }
  const meta = obj.metadata as Record<string, unknown>;
  if (typeof meta.numericalMethod !== 'string' || meta.numericalMethod.trim() === '') {
    throw new ManifestValidationError('Metadata missing or invalid required "numericalMethod"', '$.metadata.numericalMethod');
  }
  if (typeof meta.version !== 'string' || meta.version.trim() === '') {
    throw new ManifestValidationError('Metadata missing or invalid required "version"', '$.metadata.version');
  }
  if (typeof meta.provenance !== 'string' || meta.provenance.trim() === '') {
    throw new ManifestValidationError('Metadata missing or invalid required "provenance"', '$.metadata.provenance');
  }
  if (!meta.units || typeof meta.units !== 'object' || Array.isArray(meta.units)) {
    throw new ManifestValidationError('Metadata missing or invalid required "units" dictionary', '$.metadata.units');
  }

  return raw as import('./types.js').DatasetManifest;
}
