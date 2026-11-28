"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteReply, replyToReview } from "@/actions/campus";

/** Manager: reply to one review. Shows the current reply with Edit / Remove, or a Reply button. */
export function ReplyBox({ reviewId, placeId, existing }: { reviewId: string; placeId: string; existing: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(existing ?? "");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const save = () => { setMsg(""); start(async () => { const r = await replyToReview(reviewId, placeId, text); if (r.ok) { setOpen(false); router.refresh(); } else setMsg(r.error ?? "Could not save."); }); };
  const remove = () => start(async () => { const r = await deleteReply(reviewId); if (r.ok) { setText(""); router.refresh(); } else setMsg(r.error ?? "Could not remove."); });
  if (!open) {
    return (
      <div className="mt-3">
        {existing && <p className="rounded-lg bg-olive-50 px-3 py-2 text-sm"><span className="font-pixel mr-2 text-[10px] text-leaf">YOUR REPLY</span>{existing}</p>}
        <div className="mt-1.5 flex gap-3 text-xs font-bold">
          <button type="button" className="text-brand underline" onClick={() => setOpen(true)}>{existing ? "Edit reply" : "Reply"}</button>
          {existing && <button type="button" className="text-red-700 underline" disabled={pending} onClick={remove}>Remove</button>}
          {msg && <span role="alert" className="font-semibold text-red-700">{msg}</span>}
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 space-y-2">
      <textarea className="input min-h-20" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="Reply publicly and kindly, e.g. Thanks for telling us. We have fixed the heating at the counter." aria-label="Your reply" />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-dark !min-h-9 !px-4 text-sm" disabled={pending || text.trim().length < 2} onClick={save}>{pending ? "Saving…" : "Post reply"}</button>
        <button type="button" className="btn btn-ghost !min-h-9 !px-4 text-sm" onClick={() => { setOpen(false); setText(existing ?? ""); }}>Cancel</button>
        <span className="text-xs text-ink/45">{text.length}/300 · replies are public, the student stays anonymous</span>
        {msg && <span role="alert" className="text-xs font-semibold text-red-700">{msg}</span>}
      </div>
    </div>
  );
}
