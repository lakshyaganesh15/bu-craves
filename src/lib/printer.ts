/** Direct connection to a thermal slip printer from the browser (WebUSB or Web Serial/Bluetooth). Chrome and Edge only. */
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface PrinterConn { kind: "usb" | "serial" | "demo"; name: string; send(bytes: Uint8Array): Promise<void>; close(): Promise<void> }

export function printerSupport() {
  const has = typeof navigator !== "undefined";
  return { usb: has && "usb" in navigator, serial: has && "serial" in navigator };
}

export async function connectUsb(): Promise<PrinterConn> {
  const dev = await (navigator as any).usb.requestDevice({ filters: [{ classCode: 7 }] }); // 7 = printer class
  await dev.open();
  if (!dev.configuration) await dev.selectConfiguration(1);
  let ifn = -1, ep = -1;
  for (const i of dev.configuration.interfaces) for (const a of i.alternates) if (a.interfaceClass === 7) for (const e of a.endpoints) if (e.direction === "out") { ifn = i.interfaceNumber; ep = e.endpointNumber; }
  if (ep < 0) throw new Error("That USB device has no printer output.");
  await dev.claimInterface(ifn);
  return {
    kind: "usb", name: dev.productName || "USB printer",
    async send(bytes) { for (let o = 0; o < bytes.length; o += 4096) await dev.transferOut(ep, bytes.slice(o, o + 4096)); },
    async close() { try { await dev.close(); } catch { /* already closed */ } },
  };
}

export async function connectSerial(): Promise<PrinterConn> {
  const port = await (navigator as any).serial.requestPort();
  await port.open({ baudRate: 9600 });
  return {
    kind: "serial", name: "Bluetooth / serial printer",
    async send(bytes) { const w = port.writable.getWriter(); try { for (let o = 0; o < bytes.length; o += 512) await w.write(bytes.slice(o, o + 512)); } finally { w.releaseLock(); } },
    async close() { try { await port.close(); } catch { /* already closed */ } },
  };
}

/** A pretend printer for demos and judging: runs the same flow and builds the same bytes, but nothing is sent anywhere. */
export function connectDemo(onSend: (bytes: number) => void): PrinterConn {
  return { kind: "demo", name: "Demo printer (no hardware)", async send(bytes) { await new Promise((r) => setTimeout(r, 700)); onSend(bytes.length); }, async close() {} };
}
