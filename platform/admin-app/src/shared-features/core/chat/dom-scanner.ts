/**
 * DOM Scanner — Scans the current page for interactive elements and returns
 * a structured, truncated snapshot suitable for LLM consumption.
 *
 * Used by the Chat Overlay to give AI agents awareness of the page's
 * interactive surface area (inputs, buttons, links, toggles, etc.).
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export type PriorityTier = 0 | 1 | 2 | 3;

export interface ScannedElement {
  selector: string;
  tag: string;
  type: string;        // input type, or '' for non-inputs
  label: string;       // aria-label, associated <label>, placeholder, or inner text
  value: string;       // current value (inputs/textareas/selects)
  placeholder: string;
  disabled: boolean;
  checked: boolean | null;
  options: string[];   // for <select> only
  text: string;        // visible text (buttons, links)
  href: string;        // for <a> only
  priority: PriorityTier;
}

// ─── Priority Classification ──────────────────────────────────────────────────

const P0_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const P1_TAGS = new Set(['BUTTON']);
const P1_ROLES = new Set(['button', 'checkbox', 'switch']);
const P2_TAGS = new Set(['A']);
const P2_ROLES = new Set(['tab']);

function classifyPriority(el: Element): PriorityTier {
  const tag = el.tagName;
  if (P0_TAGS.has(tag) || el.hasAttribute('contenteditable')) return 0;
  if (P1_TAGS.has(tag) || P1_ROLES.has(el.getAttribute('role') || '')) return 1;
  if (P2_TAGS.has(tag) || P2_ROLES.has(el.getAttribute('role') || '')) return 2;
  return 3;
}

// ─── Selector Generation ──────────────────────────────────────────────────────

function buildSelector(el: Element): string {
  // Prefer id
  if (el.id) return `#${CSS.escape(el.id)}`;

  // Prefer data-ai attribute
  const dataAi = el.getAttribute('data-ai');
  if (dataAi) return `[data-ai="${CSS.escape(dataAi)}"]`;

  // Prefer name attribute (forms)
  const name = el.getAttribute('name');
  if (name) {
    const sel = `${el.tagName.toLowerCase()}[name="${CSS.escape(name)}"]`;
    if (document.querySelectorAll(sel).length === 1) return sel;
  }

  // Build a path-based selector
  const parts: string[] = [];
  let current: Element | null = el;
  while (current && current !== document.body && parts.length < 4) {
    let seg = current.tagName.toLowerCase();
    if (current.id) {
      parts.unshift(`#${CSS.escape(current.id)}`);
      break;
    }
    // nth-of-type for disambiguation
    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(c => c.tagName === current!.tagName);
      if (siblings.length > 1) {
        const idx = siblings.indexOf(current) + 1;
        seg += `:nth-of-type(${idx})`;
      }
    }
    parts.unshift(seg);
    current = current.parentElement;
  }
  return parts.join(' > ');
}

// ─── Label Extraction ─────────────────────────────────────────────────────────

function extractLabel(el: Element): string {
  // aria-label
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel) return ariaLabel.slice(0, 80);

  // Associated <label> via for/id
  if (el.id) {
    const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (label) return (label.textContent || '').trim().slice(0, 80);
  }

  // Parent label wrapper
  const parentLabel = el.closest('label');
  if (parentLabel) {
    const text = parentLabel.textContent || '';
    // Remove the element's own text to isolate the label
    const own = (el as HTMLElement).innerText || '';
    return text.replace(own, '').trim().slice(0, 80);
  }

  // aria-labelledby
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const ref = document.getElementById(labelledBy);
    if (ref) return (ref.textContent || '').trim().slice(0, 80);
  }

  // Placeholder fallback
  const placeholder = (el as HTMLInputElement).placeholder;
  if (placeholder) return placeholder.slice(0, 80);

  // Title fallback
  const title = el.getAttribute('title');
  if (title) return title.slice(0, 80);

  return '';
}

// ─── Element Scanning ─────────────────────────────────────────────────────────

const INTERACTIVE_SELECTOR = [
  'input:not([type="hidden"])',
  'textarea',
  'select',
  'button',
  'a[href]',
  '[role="button"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="tab"]',
  '[contenteditable="true"]',
].join(', ');

const RAW_CAP = 150;

function truncStr(s: string, max: number): string {
  return s.length > max ? s.slice(0, max) + '…' : s;
}

export function scanInteractiveElements(): ScannedElement[] {
  const allEls = document.querySelectorAll(INTERACTIVE_SELECTOR);
  const results: ScannedElement[] = [];

  for (let i = 0; i < allEls.length && results.length < RAW_CAP; i++) {
    const el = allEls[i] as HTMLElement;

    // Skip elements inside the chat overlay panel
    if (el.closest('.chat-overlay-panel') || el.closest('.chat-overlay-fab')) continue;

    // Skip invisible elements
    if (el.offsetParent === null && el.tagName !== 'INPUT') continue;

    const tag = el.tagName.toLowerCase();
    const inputType = (el as HTMLInputElement).type || '';

    // Extract select options
    let options: string[] = [];
    if (tag === 'select') {
      const opts = (el as HTMLSelectElement).options;
      const maxOpts = Math.min(opts.length, 10);
      for (let j = 0; j < maxOpts; j++) {
        options.push(opts[j].text.trim());
      }
      if (opts.length > 10) options.push(`+${opts.length - 10} more`);
    }

    results.push({
      selector: buildSelector(el),
      tag,
      type: inputType,
      label: extractLabel(el),
      value: truncStr((el as HTMLInputElement).value || '', 100),
      placeholder: truncStr((el as HTMLInputElement).placeholder || '', 60),
      disabled: (el as HTMLInputElement).disabled || el.getAttribute('aria-disabled') === 'true',
      checked: tag === 'input' && (inputType === 'checkbox' || inputType === 'radio')
        ? (el as HTMLInputElement).checked
        : el.getAttribute('role') === 'checkbox' || el.getAttribute('role') === 'switch'
          ? el.getAttribute('aria-checked') === 'true'
          : null,
      options,
      text: truncStr((el.innerText || el.textContent || '').trim(), 50),
      href: truncStr((el as HTMLAnchorElement).href || '', 80),
      priority: classifyPriority(el),
    });
  }

  return results;
}

// ─── Truncation & Compact Serialization ───────────────────────────────────────

const BUDGET_BYTES = 4096;

/**
 * Converts scanned elements into a compact pipe-delimited string,
 * respecting the byte budget by dropping lower-priority elements first.
 */
export function serializeSnapshot(elements: ScannedElement[]): string {
  // Sort by priority (P0 first)
  const sorted = [...elements].sort((a, b) => a.priority - b.priority);

  const header = 'selector|tag|type|label|value|placeholder|disabled';
  let lines = [header];
  let byteCount = header.length + 1; // +1 for newline

  for (const el of sorted) {
    const line = [
      el.selector,
      el.tag,
      el.type,
      el.label,
      el.value,
      el.placeholder,
      el.disabled ? 'true' : 'false',
    ].join('|');

    const lineBytes = line.length + 1;
    if (byteCount + lineBytes > BUDGET_BYTES) break;

    lines.push(line);
    byteCount += lineBytes;
  }

  return lines.join('\n');
}
