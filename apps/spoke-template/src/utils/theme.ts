export function hexToHslString(hex: string): string {
  // Convert hex to rgb
  hex = hex.replace(/^#/, '');
  let r = 0, g = 0, b = 0;
  if (hex.length === 3) {
    r = parseInt(hex[0] + hex[0], 16);
    g = parseInt(hex[1] + hex[1], 16);
    b = parseInt(hex[2] + hex[2], 16);
  } else if (hex.length === 6) {
    r = parseInt(hex.substring(0, 2), 16);
    g = parseInt(hex.substring(2, 4), 16);
    b = parseInt(hex.substring(4, 6), 16);
  }
  
  // Convert rgb to hsl
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function applyThemeVariables(config: any) {
  if (!config) return;
  const root = document.documentElement;
  
  if (config.primaryColor) {
    const hsl = hexToHslString(config.primaryColor);
    root.style.setProperty('--primary', hsl);
    root.style.setProperty('--ring', hsl);
  }
  if (config.accentColor) {
    const hsl = hexToHslString(config.accentColor);
    root.style.setProperty('--accent', hsl);
  }
  if (config.fontFamily) {
    root.style.setProperty('--font-sans', `"${config.fontFamily}", sans-serif`);
    root.style.setProperty('--font-heading', `"${config.fontFamily}", sans-serif`);
  }
  if (config.borderRadius) {
    root.style.setProperty('--radius', config.borderRadius);
  }
}
