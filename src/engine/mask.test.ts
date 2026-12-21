import { describe, expect, it } from "vitest";
import { createMasker, findContact } from "./mask";

describe("masker", () => {
  const text = "Mail maria.lopez@example.com or call (415) 555-0134 or 415.555.0199. Home at 221 Maple Street, Apt 4. Policy number HO-1234567. Spoke with Maria Lopez and Mr Chen. The insured Dana Whitfield agreed.";
  it("replaces emails, phones, addresses, policy numbers and names", () => {
    const m = createMasker();
    const out = m.mask(text);
    for (const secret of ["maria.lopez", "555-0134", "555.0199", "221 Maple", "1234567", "Lopez", "Chen", "Dana", "Whitfield"]) expect(out).not.toContain(secret);
    expect(out).toMatch(/\[EMAIL_1\]/);
    expect(findContact(out)).toBeNull();
  });
  it("uses one token for one value and restores the original", () => {
    const m = createMasker();
    const a = m.mask("Mr Chen called. Then Mr Chen wrote.");
    expect(a.match(/\[NAME_\d\]/g)).toHaveLength(2);
    expect(new Set(a.match(/\[NAME_\d\]/g)).size).toBe(1);
    expect(m.unmask(a)).toBe("Mr Chen called. Then Mr Chen wrote.");
    expect(m.count()).toBe(1);
  });
  it("keeps dates, money and policy words", () => {
    const m = createMasker();
    const t = "On 2027-01-14 the policy holder asked for $2,380. Section I, Coverage C. Told PH meals are not covered.";
    expect(m.mask(t)).toBe(t);
  });
  it("leaves a token that it does not know", () => {
    expect(createMasker().unmask("[NAME_9] left")).toBe("[NAME_9] left");
  });
});

describe("findContact", () => {
  it("finds what the masking rules miss", () => {
    expect(findContact("Call +44 20 7946 0958")).toBe("a phone number");
    expect(findContact("write to a@b.co")).toBe("an email address");
    expect(findContact("lives at 12 oak street")).toBe("a street address");
    expect(findContact("number AB123456")).toBe("a policy number");
  });
  it("accepts dates, money and tokens", () => {
    expect(findContact("2027-01-14 and 2027-02-20, $2,380.00, [PHONE_1] [EMAIL_2]")).toBeNull();
  });
});
