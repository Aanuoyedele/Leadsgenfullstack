'use client';

import { FolderHeart, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Page, PageHeader, EmptyState } from '@/components/dashboard/ui';

/**
 * Saved lists exist in the Prisma schema (SavedList / SavedListLead) but the API
 * exposes no endpoint for them yet, so there is nothing real to render. This page
 * states that plainly rather than showing invented collections.
 */
export default function SavedPage() {
  return (
    <Page>
      <PageHeader eyebrow="Collections" title="Saved" accent="lists" />
      <EmptyState
        icon={<FolderHeart className="h-6 w-6" />}
        title="Saved lists aren't available yet"
        body="Grouping leads into named collections is planned, but the API endpoint for it hasn't been built. In the meantime you can filter and export from Leads."
        action={
          <Link href="/explore" className="btn-primary">
            Go to Leads
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    </Page>
  );
}
