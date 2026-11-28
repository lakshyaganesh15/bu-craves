import type { BillLine } from "@/actions/billing";

export interface SlipData { no: number; at: string; total: number; items: BillLine[] }
const MAX_LINES = 5;

const fmtDate = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
export const inr = (n: number) => `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;

/**
 * The 5 cm x 5 cm bill slip. Sized in millimetres so the preview and the printout match 1:1 (the preview is only scaled up for viewing).
 * More than 5 dishes: the first 4 are listed, the rest are folded into one "+N more" line; the total is always the full total.
 */
export function BillSlip({ bill, placeName, qr, host }: { bill: SlipData; placeName: string; qr: string | null; host: string }) {
  const more = bill.items.length > MAX_LINES;
  const lines = more ? bill.items.slice(0, MAX_LINES - 1) : bill.items;
  const rest = more ? bill.items.slice(MAX_LINES - 1) : [];
  return (
    <div className="slip">
      <div className="slip-head">
        <span className="slip-brand">bu<b>craves</b></span>
        <span className="slip-no">#{String(bill.no).padStart(3, "0")}</span>
      </div>
      <p className="slip-meta"><span className="slip-place">{placeName}</span><span>{fmtDate(bill.at)}</span></p>
      <ul className="slip-items">
        {lines.map((l, i) => <li key={i}><span className="slip-q">{l.qty}×</span><span className="slip-n">{l.name}</span><span className="slip-p">{inr(l.qty * l.price)}</span></li>)}
        {more && <li><span className="slip-q">+{rest.length}</span><span className="slip-n">more items</span><span className="slip-p">{inr(rest.reduce((n, l) => n + l.qty * l.price, 0))}</span></li>}
      </ul>
      <p className="slip-total"><span>TOTAL</span><span>{inr(bill.total)}</span></p>
      <div className="slip-foot">
        <p className="slip-cta"><b>Loved it?</b><br />Scan &amp; rate<br /><span>{host}</span></p>
        {qr ? /* eslint-disable-next-line @next/next/no-img-element */ <img className="slip-qr" src={qr} alt="QR code to rate this meal" /> : <span className="slip-qr" />}
      </div>
    </div>
  );
}
