export type Masker = { mask(text: string): string; unmask(text: string): string; count(): number };

const TOKEN = /\[(?:NAME|EMAIL|PHONE|ADDRESS|POLICY|SSN)_\d+\]/g;
const STREET = "Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way|Place|Pl|Terrace|Highway|Hwy|Circle|Cir|Trail|Trl|Loop|Parkway|Pkwy|Square|Alley";

// Order matters: an email is cut out before the name rules can see its parts.
const RULES: { kind: string; re: RegExp; group?: number }[] = [
  { kind: "EMAIL", re: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g },
  { kind: "SSN", re: /\b\d{3}-\d{2}-\d{4}\b/g },
  { kind: "PHONE", re: /(?:\+?\d{1,2}[\s.-]?)?(?:\(\d{3}\)\s?|\d{3}[\s.-])\d{3}[\s.-]\d{4}\b/g },
  { kind: "PHONE", re: /\b\d{3}-\d{4}\b/g },
  { kind: "ADDRESS", re: /\bP\.?\s?O\.?\s+Box\s+\d+(?:,?\s+[A-Z][a-z]+)?/gi },
  { kind: "POLICY", re: /\bpolicy\s*(?:no\.?|number|#)?\s*:?\s*((?=[A-Z0-9-]{6,})[A-Z0-9-]*\d[A-Z0-9-]*)\b/gi, group: 1 },
  { kind: "POLICY", re: /\b[A-Z]{2,4}-?\d{6,}\b/g },
  { kind: "ADDRESS", re: new RegExp(`\\b\\d{1,6}\\s+(?:[A-Z][\\w.'-]*\\s+){1,3}(?:${STREET})\\b\\.?(?:,?\\s+(?:Apt|Unit|Suite|Ste|#)\\s*\\w+)?`, "g") },
  { kind: "NAME", re: /\b(?:Mr|Mrs|Ms|Mx|Miss|Dr)\.?\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?/g },
  { kind: "NAME", re: /(?<=^|[.!?]\s)[A-Z][a-z]{2,}\s[A-Z][a-z]{2,}(?=\s(?:called|emailed|phoned|wrote|asked|asks|said|says|sent|wants|came)\b)/g },
  { kind: "NAME", re: /\b(?:named|insured|policyholder|claimant|spouse|husband|wife|neighbou?r|contact|caller|spoke with|talked to|called|email from|letter from)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g, group: 1 },
];

// shortcut: a person is found by title, by a cue word, or as two capitalised words inside a sentence. A single name, or a name at the start of a sentence with no cue, stays visible. Upgrade: a name list per claim.
const TWO_WORDS = /(?<=[a-z,]\s)([A-Z][a-z]{2,})\s([A-Z][a-z]{2,})\b/g;
const NOT_NAMES = new Set(
  "January February March April May June July August September October November December Monday Tuesday Wednesday Thursday Friday Saturday Sunday Section Coverage Loss Settlement Personal Property Department Insurance California Homeowners Hotel Vendor Policy Claim Letter Smoke Fire Water Wildfire Home Additional Living Expense Expenses"
    .split(" "),
);

export function createMasker(): Masker {
  const toToken = new Map<string, string>();
  const toOriginal = new Map<string, string>();
  const tokenFor = (kind: string, original: string) => {
    const key = `${kind}|${original}`;
    let t = toToken.get(key);
    if (!t) {
      t = `[${kind}_${toToken.size + 1}]`;
      toToken.set(key, t);
      toOriginal.set(t, original);
    }
    return t;
  };
  return {
    mask(text) {
      let out = text;
      for (const { kind, re, group } of RULES) {
        out = out.replace(re, (...m) => {
          const whole = m[0] as string;
          const part = group ? (m[group] as string) : whole;
          return group ? whole.replace(part, tokenFor(kind, part)) : tokenFor(kind, part);
        });
      }
      return out.replace(TWO_WORDS, (whole, a: string, b: string) => (NOT_NAMES.has(a) || NOT_NAMES.has(b) ? whole : tokenFor("NAME", whole)));
    },
    unmask: (text) => text.replace(TOKEN, (t) => toOriginal.get(t) ?? t),
    count: () => toToken.size,
  };
}

/**
 * A second, looser scan of masked text. Returns what it still sees, or null.
 * It is written apart from the masking rules so that one gap does not hide in both.
 */
export function findContact(masked: string): string | null {
  const t = masked.replace(TOKEN, " ").replace(/\d{4}-\d{2}-\d{2}/g, " ").replace(/\$[\d,.]+/g, " ");
  if (/\b\d{3}-\d{2}-\d{4}\b/.test(t)) return "a social security number";
  if (/\b\d{3}[-.\s]\d{4}\b/.test(t)) return "a phone number";
  if (/\bbox\s+\d+/i.test(t) && /p\W?\s?o\b/i.test(t)) return "a street address";
  if (/[^\s@]+@[^\s@]+/.test(t)) return "an email address";
  for (const run of t.match(/\d[\d\s().+-]{8,}\d/g) ?? []) if (run.replace(/\D/g, "").length >= 10) return "a phone number";
  if (new RegExp(`\\b\\d{1,6}\\s+(?:[A-Za-z][\\w.'-]*\\s+){1,3}(?:${STREET})\\b`, "i").test(t)) return "a street address";
  if (/\b[A-Z]{2,4}-?\d{6,}\b/.test(t)) return "a policy number";
  return null;
}
