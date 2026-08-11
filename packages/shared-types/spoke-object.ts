export interface FieldDef {
  path: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array' | 'null' | 'unknown';
  label?: string; // Optional human-readable label
  children?: FieldDef[]; // For nested objects or array items
}

export interface SpokeMeta {
  kind: string;
  createdAt: string; // ISO string
  source: string; // e.g. "SYSTEM", "AI_AGENT", "PAGE_BUILDER"
  jsonSchema?: any; // JSON Schema Draft-07 representation
  fieldDefs?: FieldDef[]; // Legacy flat array
}

export interface SpokeEnvelope<T = Record<string, any>> {
  _platform: T;
  _extensions: Record<string, any>;
  _meta: SpokeMeta;
}

export class SpokeObject<T extends Record<string, any> = Record<string, any>> {
  private _platform: T;
  private _extensions: Record<string, any>;
  private _meta: SpokeMeta;

  private constructor(envelope: SpokeEnvelope<T>) {
    this._platform = envelope._platform;
    this._extensions = envelope._extensions;
    this._meta = envelope._meta;
  }

  /**
   * Instantiate a completely new, empty Spoke Object.
   */
  static create<T extends Record<string, any> = Record<string, any>>(kind: string, source: string = 'SYSTEM'): SpokeObject<T> {
    return new SpokeObject<T>({
      _platform: {} as T,
      _extensions: {},
      _meta: {
        kind,
        createdAt: new Date().toISOString(),
        source,
        jsonSchema: { type: 'object', properties: {} },
      },
    });
  }

  /**
   * Hydrate a Spoke Object by wrapping an existing Platform Object.
   */
  static fromPlatform<T extends Record<string, any>>(kind: string, platformData: T, source: string = 'SYSTEM'): SpokeObject<T> {
    return new SpokeObject<T>({
      _platform: { ...platformData }, // shallow clone to freeze snapshot
      _extensions: {},
      _meta: {
        kind,
        createdAt: new Date().toISOString(),
        source,
        jsonSchema: { type: 'object', properties: {} },
      },
    });
  }

  /**
   * Rehydrate a Spoke Object from a serialized JSON envelope (e.g. from DB).
   */
  static deserialize<T extends Record<string, any>>(envelope: SpokeEnvelope<T>): SpokeObject<T> {
    // Basic validation
    if (!envelope._meta || !envelope._meta.kind) {
      throw new Error('Invalid SpokeEnvelope: missing _meta.kind');
    }
    return new SpokeObject<T>(envelope);
  }

  // --- Read/Write API ---

  /**
   * Deep set a value into the _extensions namespace, optionally coercing via a schema template.
   */
  set(path: string, value: any, schemaDef?: Record<string, any>): void {
    if (!path) return;

    let safeValue = value;
    if (schemaDef) {
        safeValue = SpokeObject.validateAndCoerce(path, value, schemaDef);
    }

    const parts = path.split('.');
    let current = this._extensions;

    for (let i = 0; i < parts.length - 1; i++) {
        const part = parts[i];
        if (current[part] === undefined || current[part] === null || typeof current[part] !== 'object') {
            current[part] = {};
        }
        current = current[part];
    }

    current[parts[parts.length - 1]] = safeValue;

    // Track schema changes
    this.updateSchema();
  }

  /**
   * Sanitize an incoming value based on the SpokeTemplate schema definitions.
   */
  static validateAndCoerce(path: string, value: any, schemaDef: Record<string, any>): any {
      const rootKey = path.split('.')[0];
      const fieldDef = schemaDef[rootKey];
      
      if (!fieldDef) return value; // No strict definition, pass through

      // Forcefully coerce basic types to prevent corrupted memory
      try {
          if (fieldDef.type === 'string') {
              if (typeof value === 'object') return JSON.stringify(value);
              return String(value);
          }
          if (fieldDef.type === 'number') {
              const parsed = Number(value);
              if (isNaN(parsed)) throw new Error('Not a number');
              return parsed;
          }
          if (fieldDef.type === 'boolean') {
              if (typeof value === 'string') return value.toLowerCase() === 'true';
              return Boolean(value);
          }
      } catch (e) {
         // Graceful degradation: return schema default or null instead of poisoning memory
         return fieldDef.default !== undefined ? fieldDef.default : null;
      }

      return value;
  }

  /**
   * Get a value by dot-notation path from the merged view.
   * Extension keys take precedence over platform keys.
   */
  get(path: string): any {
    if (!path) return undefined;

    const merged = this.view();
    const parts = path.split('.');
    let current = merged;

    for (const part of parts) {
      if (current === undefined || current === null) return undefined;
      current = current[part];
    }

    return current;
  }

  /**
   * Return a merged, read-only view of the object for rendering or passing to UI.
   * Extensions override platform properties of the same name.
   */
  view(): T & Record<string, any> {
    // Note: this is a shallow merge at the root level.
    // Deep merging could be added if needed, but often a clear override is preferred.
    return { ...this._platform, ...this._extensions } as T & Record<string, any>;
  }

  // --- De-hydration & Extraction API ---

  /**
   * Extract only the clean, original platform data structure.
   */
  extractPlatform(): T {
    return { ...this._platform };
  }

  /**
   * Extract only the fluid extension data.
   */
  extractExtensions(): Record<string, any> {
    return { ...this._extensions };
  }

  /**
   * Serialize the entire object back into an envelope for storage.
   */
  serialize(): SpokeEnvelope<T> {
    return {
      _platform: this._platform,
      _extensions: this._extensions,
      _meta: this._meta,
    };
  }

  // --- Introspection API ---

  getJsonSchema(): any {
    if (!this._meta.jsonSchema) this.updateSchema();
    return this._meta.jsonSchema;
  }

  getMeta(): SpokeMeta {
      return this._meta;
  }

  private updateSchema(): void {
    this._meta.jsonSchema = this.generateJsonSchema(this._extensions);
  }

  private generateJsonSchema(obj: any): any {
    const type = this.getTypeOf(obj);
    if (type === 'object' && obj !== null) {
        const properties: Record<string, any> = {};
        for (const key of Object.keys(obj)) {
             properties[key] = this.generateJsonSchema(obj[key]);
             properties[key].title = this.humanizeLabel(key);
        }
        return { 
            $schema: "http://json-schema.org/draft-07/schema#",
            type: 'object', 
            properties, 
            additionalProperties: true 
        };
    } else if (type === 'array') {
        return { 
            type: 'array', 
            items: obj.length > 0 ? this.generateJsonSchema(obj[0]) : {} 
        };
    } else if (type === 'date') {
        return { type: 'string', format: 'date-time' };
    } else if (type === 'null') {
        return { type: 'null' };
    } else {
        return { type: type === 'unknown' ? 'string' : type };
    }
  }

  private getTypeOf(val: any): FieldDef['type'] {
      if (val === null) return 'null';
      if (Array.isArray(val)) return 'array';
      if (val instanceof Date) return 'date';
      const t = typeof val;
      if (t === 'string' || t === 'number' || t === 'boolean' || t === 'object') {
          return t as FieldDef['type'];
      }
      return 'unknown';
  }

  private humanizeLabel(key: string): string {
      // e.g. "billingAddress" -> "Billing Address"
      return key
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (str) => str.toUpperCase())
        .trim();
  }
}
