import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function PublicNotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-7xl items-center px-4 py-16 sm:px-6 lg:px-8">
      <section className="w-full rounded-3xl border border-slate-200/80 bg-white/95 p-8 text-center shadow-sm sm:p-12">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-200 bg-sky-50 text-sky-700">
          <Compass aria-hidden="true" className="h-6 w-6" />
        </span>
        <p className="mt-5 text-xs font-bold tracking-widest text-sky-600 uppercase">404 · Page Not Found</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          This page is outside the portfolio map.
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          The link may be outdated or the page may have moved. Return to the portfolio or browse the available sections.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to Home
        </Link>
      </section>
    </div>
  );
}
