// Kitchen view (demo). A real feed only goes live with the written permission of the concerned authorities and the kitchen team,
// with workers' faces blurred and no audio. Until then every clip is a clearly labelled DEMO.
export interface KitchenFeed {
  /** place slug */ slug: string;
  title: string;
  /** a short pre-recorded demo clip, put the file in public/kitchen/ */ clip: { src: string; poster?: string } | null;
  /** show the live phone-camera demo panel (the outlet's manager starts it at /kitchen/live) */ live: boolean;
}

export const KITCHEN_FEEDS: KitchenFeed[] = [
  { slug: "gobble-mess", title: "Gobble Mess kitchen", clip: { src: "/kitchen/demo.mp4", poster: "/kitchen/demo-poster.jpg" }, live: true },
  // every outlet with a manager login can run the live demo; add a clip later with  clip: { src: "/kitchen/<slug>.mp4" }
  { slug: "paid-mess", title: "Paid Mess kitchen", clip: null, live: true },
  { slug: "quench", title: "Quench kitchen", clip: null, live: true },
  { slug: "southern", title: "Southern kitchen", clip: null, live: true },
  { slug: "b2b", title: "B2B kitchen", clip: null, live: true },
  { slug: "house-of-chow", title: "House of Chow kitchen", clip: null, live: true },
  { slug: "snapeatz", title: "Snapeatz kitchen", clip: null, live: true },
  { slug: "kathi", title: "Kathi kitchen", clip: null, live: true },
];

export const feedFor = (slug: string): KitchenFeed | undefined => KITCHEN_FEEDS.find((f) => f.slug === slug);

export const KITCHEN_NOTICE =
  "Demo only. A real Kitchen view will go live only with the written permission of the concerned authorities and the kitchen team. Workers' faces are blurred and there is no audio.";
