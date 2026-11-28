import { describe, expect, it } from "vitest";
import { buildEscPos } from "@/lib/escpos";

const bill = { no: 7, at: "2026-11-28T08:45:00Z", total: 390, place: "Quench", rateUrl: "https://bu-craves-one.vercel.app/rate?place=quench", items: [{ name: "Chicken Roll", qty: 2, price: 120 }, { name: "Cold Coffee", qty: 1, price: 150 }] };
const str = (b: Uint8Array) => String.fromCharCode(...b);

describe("ESC/POS slip", () => {
  it("initialises the printer, prints the bill, a native QR code and cuts", () => {
    const b = buildEscPos(bill);
    expect([...b.slice(0, 2)]).toEqual([0x1b, 0x40]);
    const s = str(b);
    expect(s).toContain("BU CRAVES");
    expect(s).toContain("Bill #007");
    expect(s).toContain("2x Chicken Roll");
    expect(s).toContain("Rs240");
    expect(s).toContain("TOTAL");
    expect(s).toContain("Rs390");
    expect(s).toContain(bill.rateUrl); // QR payload
    expect(s).toContain("\x1d(k"); // QR commands
    expect([...b.slice(-4)]).toEqual([0x1d, 0x56, 0x42, 0x00]);
  });
  it("is plain ASCII (no rupee glyph or accents a cheap printer would garble) and folds long bills", () => {
    const many = { ...bill, place: "Café ₹", items: Array.from({ length: 8 }, (_, i) => ({ name: `Dish ${i}`, qty: 1, price: 10 })) };
    const s = str(buildEscPos(many));
    expect(s).toContain("Cafe Rs");
    expect(s).toContain("+4 more items");
    expect(s).not.toContain("Dish 7");
  });
});
