/**
 * Recursively scans standard Component Props and dynamically replaces 
 * {{Object.key}} handlebar-syntax placeholders with live Context Data.
 */
export function interpolateProps(props: any, contextData: Record<string, any> = {}): any {
  if (typeof props === 'string') {
    // 1. Check if the string is EXACTLY a single variable binding
    // This allows us to maintain native strict types like booleans, numbers, arrays
    const exactMatch = props.match(/^\{\{\s*([a-zA-Z0-9_.[\]]+)\s*\}\}$/);
    if (exactMatch) {
      const path = exactMatch[1];
      const keys = path.split('.');
      let result: any = contextData;
      
      for (const key of keys) {
        if (result && typeof result === 'object') {
          // Add support for basic array indexing like users[0] -> not fully supported in this simple split
          // For simplicity, we assume strict dot notation: e.g. "users.0.name"
          result = result[key];
        } else {
          result = undefined;
          break;
        }
      }
      
      if (result !== undefined) {
        return result;
      }
    }

    // 2. Otherwise, treat it as a string interpolation template
    // e.g. "Welcome to {{company.name}}"
    return props.replace(/\{\{\s*([a-zA-Z0-9_.[\]]+)\s*\}\}/g, (match, path) => {
      const keys = path.split('.');
      let result: any = contextData;
      for (const key of keys) {
        if (result && typeof result === 'object') {
          result = result[key];
        } else {
          return match; // Keep placeholder if path is unresolvable
        }
      }
      return result !== undefined && result !== null ? String(result) : "";
    });
  }

  // Handle Arrays recursively
  if (Array.isArray(props)) {
    return props.map(item => interpolateProps(item, contextData));
  }

  // Handle nested Objects recursively
  if (typeof props === 'object' && props !== null) {
    const newObj: Record<string, any> = {};
    for (const key in props) {
      newObj[key] = interpolateProps(props[key], contextData);
    }
    return newObj;
  }

  // Return numbers, booleans, and nulls untouched
  return props;
}
