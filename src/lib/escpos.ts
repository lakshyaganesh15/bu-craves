/** Builds the bytes a thermal slip printer understands (ESC/POS, the de-facto standard for 58 mm receipt printers). Pure, so it is unit-tested. */
export interface EscBill { no: number; at: string; total: number; place: string; items: { name: string; qty: number; price: number }[]; rateUrl: string }

const ESC = 0x1b, GS = 0x1d;
const ascii = (s: string) => [...s.replace(/₹/g, "Rs").normalize("NFKD").replace(/[^\x20-\x7e]/g, "")].map((c) => c.charCodeAt(0));
const money = (n: number) => `Rs${Number.isInteger(n) ? n : n.toFixed(2)}`;

function row(left: string, right: string, cols: number) {
  const l = left.slice(0, Math.max(1, cols - right.length - 1));
  return l + " ".repeat(Math.max(1, cols - l.length - right.length)) + right;
}

export function buildEscPos(b: EscBill, cols = 26): Uint8Array {
  const out: number[] = [];
  const text = (s: string) => out.push(...ascii(s), 0x0a);
  const when = new Date(b.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
  out.push(ESC, 0x40);                    // initialise
  out.push(ESC, 0x61, 1);                 // centre
  out.push(ESC, 0x45, 1, GS, 0x21, 0x11); // bold, double width + height
  text("BU CRAVES");
  out.push(GS, 0x21, 0x00, ESC, 0x45, 0);
  text(b.place.slice(0, cols));
  text(`Bill #${String(b.no).padStart(3, "0")}  ${when}`.slice(0, cols + 6));
  out.push(ESC, 0x61, 0);                 // left
  text("-".repeat(cols));
  const lines = b.items.length > 5 ? b.items.slice(0, 4) : b.items;
  for (const i of lines) text(row(`${i.qty}x ${i.name}`, money(i.qty * i.price), cols));
  if (b.items.length > 5) { const rest = b.items.slice(4); text(row(`+${rest.length} more items`, money(rest.reduce((n, i) => n + i.qty * i.price, 0)), cols)); }
  text("-".repeat(cols));
  out.push(ESC, 0x45, 1);
  text(row("TOTAL", money(b.total), cols));
  out.push(ESC, 0x45, 0, ESC, 0x61, 1);
  // native QR code: model 2, module size 5, error correction M
  const data = ascii(b.rateUrl), len = data.length + 3;
  out.push(GS, 0x28, 0x6b, 4, 0, 0x31, 0x41, 0x32, 0);
  out.push(GS, 0x28, 0x6b, 3, 0, 0x31, 0x43, 5);
  out.push(GS, 0x28, 0x6b, 3, 0, 0x31, 0x45, 0x31);
  out.push(GS, 0x28, 0x6b, len & 0xff, len >> 8, 0x31, 0x50, 0x30, ...data);
  out.push(GS, 0x28, 0x6b, 3, 0, 0x31, 0x51, 0x30);
  text("Loved it? Scan & rate");
  out.push(ESC, 0x64, 3);                 // feed 3 lines
  out.push(GS, 0x56, 0x42, 0x00);         // cut (ignored by printers without a cutter)
  return Uint8Array.from(out);
}
