'use client';

import { FolderHeart, ArrowRight } from 'lucide-react';
import Link from 'next/link';

/**
 * Saved lists exist in the Prisma schema (SavedList / SavedListLead) but the API
 * exposes no endpoint for them yet, so there is nothing real to render. This page
 * states that plainly rather than showing invented collections.
 */
export default function SavedPage() {
  return (
    <div className="p-6 lg:p-10 max-w-6xl">
      <div className="pb-6 border-b border-[var(--border)]">
        <p className="eyebrow text-[var(--muted-foreground)]">Collections</p>
        <h1 className="display-title text-[var(--primary)] text-4xl mt-2">Saved lists</h1>
      </div>

      <div className="border border-[var(--border)] mt-8 p-12 text-center">
        <div className="w-12 h-12 mx-auto bg-[var(--primary-soft)] flex items-center justify-center">
          <FolderHeart className="w-5 h-5 text-[var(--primary)]" />
        </div>
        <p className="text-[var(--foreground)] font-medium mt-5">
          Saved lists aren&apos;t available yet
        </p>
        <p className="text-sm text-[var(--muted-foreground)] mt-2 max-w-md mx-auto">
          Grouping leads into named collections is planned, but the API endpoint for it
          hasn&apos;t been built. In the meantime you can filter and export from Explore.
        </p>
        <Link
          href="/explore"
          className="btn-outline mt-6 inline-flex"
        >
          Go to Explore
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
