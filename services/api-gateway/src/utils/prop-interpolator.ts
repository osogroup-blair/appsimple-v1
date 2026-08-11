/**
 * Backend Prop Interpolator
 * Recursively scans generic queries and dynamically replaces 
 * {{Object.key}} placeholders with mid-flight Context Data graph values.
 */
export function interpolateJSON(obj: any, contextData: Record<string, any> = {}): any {
  if (typeof obj === 'string') {
    const exactMatch = obj.match(/^\{\{\s*([a-zA-Z0-9_.[\]]+)\s*\}\}$/);
    if (exactMatch) {
      const path = exactMatch[1];
      const keys = path.split('.');
      let result: any = contextData;
      
      for (const key of keys) {
        if (result && typeof result === 'object') {
          result = result[key];
        } else {
          result = undefined;
          break;
        }
      }
      
      if (result !== undefined) {
        // If result is string castable to integer, cast it so prisma queries don't fail ID lookups on integer vs UUID string natively
        if (typeof result === 'string' && /^\d+$/.test(result) && result.length < 15) { // very naive heuristic (prevent casting UUIDs that happen to look like numbers etc, but Prisma does strict type checking, this gets complex)
          //Actually let's keep it exact type. 
        }
        return result;
      }
    }

    return obj.replace(/\{\{\s*([a-zA-Z0-9_.[\]]+)\s*\}\}/g, (match, path) => {
      const keys = path.split('.');
      let result: any = contextData;
      for (const key of keys) {
        if (result && typeof result === 'object') {
          result = result[key];
        } else {
          return match;
        }
      }
      return result !== undefined && result !== null ? String(result) : "";
    });
  }

  if (Array.isArray(obj)) {
    return obj.map(item => interpolateJSON(item, contextData));
  }

  if (typeof obj === 'object' && obj !== null) {
    const newObj: Record<string, any> = {};
    for (const key in obj) {
      newObj[key] = interpolateJSON(obj[key], contextData);
    }
    return newObj;
  }

  return obj;
}
