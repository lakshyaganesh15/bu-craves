import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 24, p: SVGProps<SVGSVGElement>) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, ...p });

export const IconSearch = ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
export const IconArrow = ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const IconCheck = ({ size, ...p }: P) => <svg {...base(size, { strokeWidth: 3, ...p })}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const IconHome = ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M3 11l9-7.5L21 11M5.5 9.5V20h13V9.5M10 20v-5h4v5" /></svg>;
export const IconCompass = ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" /></svg>;
export const IconUser = ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></svg>;
export const IconMess = ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7 0 2 1 3 3.5 3" /></svg>;
export const IconCup = ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M5 5h14l-1.5 15a1 1 0 0 1-1 .9h-9a1 1 0 0 1-1-.9L5 5zM5.5 10h13M9 5l1-2h4l1 2" /></svg>;
export const IconScooter = ({ size, ...p }: P) => <svg {...base(size, p)}><circle cx="6" cy="17" r="3" /><circle cx="18" cy="17" r="3" /><path d="M9 17h6l-2-8H9M13 9h3l2 8M4 9h4v4H4z" /></svg>;
export const IconSpark = ({ size, ...p }: P) => <svg {...base(size, { fill: "currentColor", stroke: "none", ...p })}><path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zM19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9L19 15z" /></svg>;
export const IconStar = ({ size, ...p }: P) => <svg {...base(size, { fill: "currentColor", stroke: "none", ...p })}><path d="M12 2.5l2.94 6.1 6.56.9-4.8 4.6 1.2 6.6L12 17.5 6.1 20.7l1.2-6.6-4.8-4.6 6.56-.9L12 2.5z" /></svg>;
export const IconHeart = ({ size, ...p }: P) => <svg {...base(size, { fill: "currentColor", stroke: "none", ...p })}><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.2 1.1 4 2.3C10.8 6.1 12 5 14 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z" /></svg>;
export const IconFlag = ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>;
export const IconPlus = ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M12 5v14M5 12h14" /></svg>;
export const IconLogout = ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4M16 17l5-5-5-5M21 12H9" /></svg>;
export const IconCopy = ({ size, ...p }: P) => <svg {...base(size, p)}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a1 1 0 0 1 1-1h10" /></svg>;
export const IconRefresh = ({ size, ...p }: P) => <svg {...base(size, p)}><path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4" /></svg>;
