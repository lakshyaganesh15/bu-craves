import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card mx-auto mt-10 max-w-md p-8 text-center">
      <h1 className="font-display text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-ink/70">That page doesn't exist, or you don't have access to it.</p>
      <Link href="/" className="btn btn-primary mt-5">Back to home</Link>
    </div>
  );
}
