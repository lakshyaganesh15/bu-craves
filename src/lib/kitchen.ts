// Kitchen view (demo). A real feed only goes live with the written permission of the concerned authorities and the kitchen team,
// with workers' faces blurred and no audio. Until then every clip is a clearly labelled DEMO.
export interface KitchenFeed {
  /** place slug */ slug: string;
  title: string;
  /** a short pre-recorded demo clip, put the file in public/kitchen/ */ clip: { src: string; poster?: string } | null;
  /** show the live phone-camera demo panel (the outlet's manager starts it at /kitchen/live) */ live: boolean;
}

/** One shared sample clip shown on every outlet until an outlet shares its own (set  clip: { src: "/kitchen/<slug>.mp4" }  for that outlet). */
const DEMO_CLIP = { src: "/kitchen/demo.mp4", poster: "/kitchen/demo-poster.jpg" };

export const KITCHEN_FEEDS: KitchenFeed[] = [
  { slug: "gobble-mess", title: "Gobble Mess kitchen", clip: DEMO_CLIP, live: true },
  // every outlet with a manager login can run the live demo; add a clip later with  clip: { src: "/kitchen/<slug>.mp4" }
  { slug: "paid-mess", title: "Paid Mess kitchen", clip: DEMO_CLIP, live: true },
  { slug: "quench", title: "Quench kitchen", clip: DEMO_CLIP, live: true },
  { slug: "southern", title: "Southern kitchen", clip: DEMO_CLIP, live: true },
  { slug: "b2b", title: "B2B kitchen", clip: DEMO_CLIP, live: true },
  { slug: "house-of-chow", title: "House of Chow kitchen", clip: DEMO_CLIP, live: true },
  { slug: "snapeatz", title: "Snapeatz kitchen", clip: DEMO_CLIP, live: true },
  { slug: "kathi", title: "Kathi kitchen", clip: DEMO_CLIP, live: true },
];

export const feedFor = (slug: string): KitchenFeed | undefined => KITCHEN_FEEDS.find((f) => f.slug === slug);

export const KITCHEN_NOTICE =
  "Demo only. A real Kitchen view will go live only with the written permission of the concerned authorities and the kitchen team. Workers' faces are blurred and there is no audio.";
