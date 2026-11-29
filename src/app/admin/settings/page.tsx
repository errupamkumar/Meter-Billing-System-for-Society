import { redirect } from 'next/navigation';

/** Moved to the finance portal (/finance/maintenance/bill-format); kept so old links and bookmarks still work. */
export default function Moved() {
  redirect('/finance/maintenance/bill-format');
}
