import { redirect } from 'next/navigation';

/** Moved to the finance portal (/finance/maintenance/charge-heads); kept so old links and bookmarks still work. */
export default function Moved() {
  redirect('/finance/maintenance/charge-heads');
}
