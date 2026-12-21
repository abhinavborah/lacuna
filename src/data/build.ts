import { ClaimFileSchema, type ClaimFile, type Entry, type Provision, type Tray } from "@/contract";
import { makeNoise, type Peril } from "./noise";

type Kind = Entry["kind"];
type Author = Entry["author"];

/** One entry written by hand. `n` is how many noise entries come before it. */
export type Planted = { n: number; key: string; date: string; kind: Kind; author: Author; text: string; amount?: number; letterId?: string };

const mk = (kind: Kind, author: Author) => (n: number, key: string, date: string, text: string, amount?: number): Planted => ({
  n,
  key,
  date,
  kind,
  author,
  text,
  ...(amount === undefined ? {} : { amount }),
});
export const note = mk("note", "adjuster");
export const call = mk("call", "adjuster");
export const phCall = mk("call", "policyholder");
export const phMail = mk("email", "policyholder");
export const adjMail = mk("email", "adjuster");
export const vMail = mk("email", "vendor");
export const invoice = mk("invoice", "vendor");
export const pay = mk("payment", "system");
export const sys = mk("system", "system");
export const letter = (n: number, key: string, date: string, letterId: string, text: string, amount?: number): Planted => ({
  ...mk("letter", "adjuster")(n, key, date, text, amount),
  letterId,
});

export type Split = "dev" | "heldout";
export type LabelItem = { id: string; name: string; aliases: string[]; tray: "needs_letter" | "cannot_tell" | "letter_sent" | "closed"; entryIds: string[]; note: string };
export type ClaimLabel = { claimId: string; split: Split; items: LabelItem[] };

/** keys is a space separated list of planted keys that prove the label. */
export const item = (id: string, name: string, tray: LabelItem["tray"], keys: string, noteText: string, aliases: string[] = []) => ({ id, name, tray, keys, noteText, aliases });
type ItemSpec = ReturnType<typeof item>;

export type Meta = {
  id: string;
  title: string;
  state: string;
  status: ClaimFile["status"];
  lossDate: string;
  noticeDate: string;
  runDate: string;
  form: string;
  provisions: Provision[];
  peril: Peril;
  /** Noise entries after the last planted entry. */
  tail: number;
};

const day = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const iso = (d: number) => new Date(d * 86_400_000).toISOString().slice(0, 10);

/** Deterministic: the same input always gives the same claim. */
export function build(meta: Meta, planted: Planted[], specs: ItemSpec[], split: Split): { claim: ClaimFile; label: ClaimLabel } {
  const { makeNext } = makeNoise(meta.id, meta.peril);
  const slots: ({ planted: Planted } | { planted: null })[] = [];
  for (const p of planted) {
    for (let i = 0; i < p.n; i++) slots.push({ planted: null });
    slots.push({ planted: p });
  }
  for (let i = 0; i < meta.tail; i++) slots.push({ planted: null });

  const anchors = [{ idx: -1, d: day(meta.noticeDate) }];
  slots.forEach((s, idx) => s.planted && anchors.push({ idx, d: day(s.planted.date) }));
  anchors.push({ idx: slots.length, d: day(meta.runDate) });

  const keyToId = new Map<string, string>();
  const entries: Entry[] = slots.map((s, idx) => {
    const id = `E${idx + 1}`;
    if (s.planted) {
      const { key, date, kind, author, text, amount, letterId } = s.planted;
      keyToId.set(key, id);
      return { id, date, kind, author, text, ...(amount === undefined ? {} : { amount }), ...(letterId ? { letterId } : {}) };
    }
    let b = 1;
    while (anchors[b].idx < idx) b++;
    const a = anchors[b - 1];
    const d = a.d + Math.floor(((idx - a.idx) * (anchors[b].d - a.d)) / (anchors[b].idx - a.idx));
    return { id, date: iso(d), ...makeNext() };
  });

  const claim = ClaimFileSchema.parse({
    id: meta.id,
    title: meta.title,
    state: meta.state,
    status: meta.status,
    lossDate: meta.lossDate,
    noticeDate: meta.noticeDate,
    runDate: meta.runDate,
    policy: { form: meta.form, provisions: meta.provisions },
    entries,
  });
  const items: LabelItem[] = specs.map((s) => ({
    id: s.id,
    name: s.name,
    aliases: s.aliases,
    tray: s.tray satisfies Tray,
    entryIds: s.keys.split(" ").map((k) => {
      const id = keyToId.get(k);
      if (!id) throw new Error(`${meta.id}: unknown key ${k} in item ${s.id}`);
      return id;
    }),
    note: s.noteText,
  }));
  return { claim, label: { claimId: meta.id, split, items } };
}
