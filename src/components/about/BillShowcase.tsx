"use client";
import { useEffect, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";
import QRCode from "qrcode";
import { BillSlip } from "../BillSlip";

const SAMPLE = { no: 42, at: "2026-11-28T08:45:00Z", total: 390, items: [
  { name: "Chicken Roll", qty: 2, price: 120 }, { name: "Cold Coffee", qty: 1, price: 90 }, { name: "Peri Fries", qty: 1, price: 60 },
] };
const TALLY = [["Chicken Roll", 38], ["Cold Coffee", 27], ["Peri Fries", 19], ["Egg Puff", 11]] as const;
const STEPS = [
  ["Tap", "The counter taps what the student ordered. Prices come from the menu, never typed."],
  ["Print", "A 5 × 5 cm slip prints with the bill number, total and a QR code."],
  ["Scan", "The QR opens that outlet's rating page. One scan, ten seconds, honest feedback."],
  ["Count", "Every bill adds to today's tally, so you see exactly what sells."],
];

/** About-page showcase of counter billing: a slip prints out of a slot on a loop while the tally bars fill. */
export function BillShowcase() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  const reduce = useReducedMotion();
  const [qr, setQr] = useState<string | null>(null);
  const [loop, setLoop] = useState(0);
  useEffect(() => { QRCode.toDataURL("https://bu-craves-one.vercel.app/rate", { margin: 0, width: 280 }).then(setQr).catch(() => {}); }, []);
  useEffect(() => { if (!inView || reduce) return; const t = setInterval(() => setLoop((l) => l + 1), 6500); return () => clearInterval(t); }, [inView, reduce]);
  return (
    <div ref={ref} className="grid items-center gap-10 md:grid-cols-[1fr_1.05fr]">
      <ol className="space-y-5">
        {STEPS.map(([t, d], i) => (
          <motion.li key={t} initial={reduce ? false : { opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: i * 0.1, duration: 0.5 }} className="flex gap-4">
            <span className="font-pixel flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-ink text-sm text-star">{i + 1}</span>
            <div><h3 className="font-display text-xl font-bold tracking-[-0.01em]">{t}</h3><p className="mt-0.5 text-sm leading-relaxed text-ink/65">{d}</p></div>
          </motion.li>
        ))}
      </ol>
      <div className="relative mx-auto w-full max-w-md rounded-3xl bg-ink p-6 text-cream">
        <div className="relative mx-auto h-3 w-64 rounded-full bg-cream/20" aria-hidden="true"><span className="absolute inset-x-3 top-1 h-0.5 rounded bg-black/60" /></div>
        <div className="flex justify-center overflow-hidden" style={{ height: "calc(50mm * 1.6 + 8px)" }}>
          <motion.div key={loop} initial={reduce ? false : { y: "-102%" }} animate={{ y: 0 }} transition={{ duration: 1.6, ease: [0.22, 0.8, 0.3, 1] }} style={{ zoom: 1.6 }} className="slip-shadow"
            aria-label="Sample bill slip with QR code" role="img"><BillSlip bill={SAMPLE} placeName="Sample Outlet" qr={qr} host="bu-craves-one.vercel.app" /></motion.div>
        </div>
        <div className="mt-4 rounded-2xl bg-cream/8 p-4">
          <p className="font-pixel text-[0.65rem] uppercase tracking-widest text-star">Ordered today</p>
          <ul className="mt-3 space-y-2">
            {TALLY.map(([n, v], i) => (
              <li key={n} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-2 text-sm"><span className="truncate">{n}</span>
                <span className="h-2 overflow-hidden rounded-full bg-cream/15"><motion.span className="block h-full rounded-full bg-brand" initial={reduce ? false : { width: 0 }} whileInView={{ width: `${(v / 38) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.3 + i * 0.1 }} /></span>
                <span className="text-right font-bold tabular-nums">{v}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
