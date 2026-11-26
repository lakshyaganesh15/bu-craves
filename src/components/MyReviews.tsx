"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteMyReview, updateMyReview } from "@/actions/reviews";
import { ReviewFields, type ReviewDraft } from "./ReviewFields";
import { Stars } from "./Stars";
import { NeverAgainBadge } from "./RatingLine";
import { tagLabel, isNegativeTag } from "@/lib/tags";
import { MEAL_LABEL, isMeal } from "@/lib/menu";
import { DishArt } from "./art/DishArt";

export interface MyReview {
  id: string; dishName: string; placeName: string; placeSlug: string; isRestaurant: boolean;
  quality: number; delivery: number | null; comment: string | null; neverAgain: boolean; createdAt: string; hidden: boolean; category: string; tags: string[]; meal: string | null;
}

export function MyReviews({ reviews }: { reviews: MyReview[] }) {
  if (!reviews.length) {
    return (
      <div className="card p-8 text-center">
        <DishArt category="plate" className="mx-auto h-16 w-16" rounded="rounded-3xl" />
        <p className="font-display mt-3 text-xl font-bold">You haven&apos;t rated anything yet</p>
        <p className="mt-1 text-sm text-ink/60">Your first rating takes under 10 seconds.</p>
        <Link href="/rate" className="btn btn-primary mt-4">Rate a dish</Link>
      </div>
    );
  }
  return <ul className="space-y-3">{reviews.map((r) => <Row key={r.id} r={r} />)}</ul>;
}

function Row({ r }: { r: MyReview }) {
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [draft, setDraft] = useState<ReviewDraft>({ quality: r.quality, delivery: r.delivery ?? 0, comment: r.comment ?? "", neverAgain: r.neverAgain, tags: r.tags });
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const save = () => {
    setError("");
    if (!draft.quality) return setError("Please choose a star rating.");
    if (r.isRestaurant && !draft.delivery) return setError("Please rate the delivery too.");
    start(async () => {
      const res = await updateMyReview({
        reviewId: r.id, quality: draft.quality, delivery: r.isRestaurant ? draft.delivery : null, comment: draft.comment,
        neverAgain: !r.isRestaurant && draft.neverAgain, tags: draft.tags,
      });
      if (res.ok) setEditing(false); else setError(res.error ?? "Could not save.");
    });
  };
  const del = () => start(async () => {
    const res = await deleteMyReview(r.id);
    if (!res.ok) setError(res.error ?? "Could not delete.");
  });

  return (
    <li className="card p-4">
      <div className="flex items-center gap-3">
        <DishArt category={r.category} name={r.dishName} className="h-12 w-12" rounded="rounded-xl" />
        <div className="min-w-0 flex-1">
          <Link href={`/places/${r.placeSlug}`} className="block truncate font-bold hover:underline">{r.dishName}</Link>
          <span className="text-sm text-ink/55">{r.placeName}</span>
        </div>
        <span className="text-xs text-ink/45">{new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span>
      </div>
      {r.hidden && <p className="mt-2 rounded-xl bg-red-50 p-2 text-xs text-red-700">This review was removed by a moderator and no longer counts.</p>}

      {editing ? (
        <div className="mt-4 space-y-4">
          <ReviewFields draft={draft} onChange={setDraft} isRestaurant={r.isRestaurant} />
          {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button className="btn btn-primary !min-h-11" onClick={save} disabled={pending}>{pending ? "Saving…" : "Save"}</button>
            <button className="btn btn-ghost !min-h-11" onClick={() => { setEditing(false); setError(""); }}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Stars value={r.quality} size={16} />
            {r.delivery != null && <span className="text-xs text-ink/55">Delivery {r.delivery}/5</span>}
            {r.neverAgain && <NeverAgainBadge />}
          </div>
          {r.meal && isMeal(r.meal) && <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-bold text-ink/60">{MEAL_LABEL[r.meal]}</span>}
          {r.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {r.tags.map((t) => (
                <span key={t} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${isNegativeTag(t) ? "bg-red-50 text-red-700" : "bg-emerald-50 text-leaf"}`}>{tagLabel(t)}</span>
              ))}
            </div>
          )}
          {r.comment && <p className="mt-2 whitespace-pre-line break-words text-ink/80">{r.comment}</p>}
          {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}
          {!r.hidden && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn btn-ghost !min-h-10 text-sm" onClick={() => setEditing(true)}>Edit</button>
              {confirmDel ? (
                <>
                  <button className="btn btn-danger !min-h-10 text-sm" onClick={del} disabled={pending}>{pending ? "Deleting…" : "Yes, delete"}</button>
                  <button className="btn btn-ghost !min-h-10 text-sm" onClick={() => setConfirmDel(false)}>Keep</button>
                </>
              ) : (
                <button className="btn btn-ghost !min-h-10 text-sm text-red-700" onClick={() => setConfirmDel(true)}>Delete</button>
              )}
            </div>
          )}
        </>
      )}
    </li>
  );
}
