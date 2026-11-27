"use client";
import { motion } from "motion/react";

/** Gentle entrance for every page; exits stay instant so navigation never feels slow. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 0.7, 0.2, 1] }}>{children}</motion.div>;
}
