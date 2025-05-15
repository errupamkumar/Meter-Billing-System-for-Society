// @ts-nocheck
'use client';

import { useState, useEffect, Suspense, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { toast } from '@/hooks/use-toast';
import { Loader2, BookUser, CalendarIcon, Download, Printer, RefreshCw, Filter, X } from 'lucide-react';
import { format, parseISO, isValid, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import type { LedgerEntryDto, LedgerRequestDto, UnitDto } from '@/types/dto';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';


interface CurrentUser {
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
}

const fetchUserPrimaryUnitDetails = async (userId: string): Promise<UnitDto | null> => {
  try {
    // Attempt to get units directly associated with the user via UnitResident
    const unitResidentResponse = await api.get<UnitResident[]>(`/users/${userId}/units`); // Endpoint returning List<UnitResident>
    if (unitResidentResponse.data && unitResidentResponse.data.length > 0) {
      // Assuming the first association is the primary one for ledger purposes
      const primaryUnitAssociation = unitResidentResponse.data[0];
      if (primaryUnitAssociation.unit && primaryUnitAssociation.unit.id) {
          // Fetch full details of that unit
          const unitDetailsResponse = await api.get<UnitDto>(`/units/${primaryUnitAssociation.unit.id}`);
          return unitDetailsResponse.data;
      }
    }
    // Fallback if no direct association found, or if the above endpoint isn't fully implemented
    // This might need adjustment based on actual data model for "primary unit"
    const { data: allUserUnits } = await api.get<UnitDto[]>(`/units?residentUserId=${userId}`); // Example fallback
    return allUserUnits && allUserUnits.length > 0 ? allUserUnits[0] : null;

  } catch (error) {
    console.error("Error fetching primary unit for user:", userId, error);
    // Check if it's a 404, meaning user might not be assigned to any unit
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }
    throw error; // Re-throw other errors
  }
};

const fetchLedgerEntries = async (params: LedgerRequestDto): Promise<LedgerEntryDto[]> => {
  const { data } = await api.get<LedgerEntryDto[]>('/ledger', { params });
  return data;
};

function Loading() {
  return (
    <div className="flex flex-col items-center justify-center h-64">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading your account ledger...</p>
    </div>
  );
}

function UserLedgerPageContent() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<CurrentUser>({ userId: null, userName: null, userEmail: null });
  const [userLoadedFromStorage, setUserLoadedFromStorage] = useState(false);

  const defaultDateRange: DateRange = {
    from: startOfMonth(subMonths(new Date(), 1)), 
    to: endOfMonth(new Date()), 
  };
  const [dateRange, setDateRange] = useState<DateRange | undefined>(defaultDateRange);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedUserId = localStorage.getItem('userId');
      const storedUserName = localStorage.getItem('userName');
      const storedUserEmail = localStorage.getItem('userEmail');

      const validUserId = storedUserId && storedUserId !== "undefined" && storedUserId !== "null" && storedUserId.trim() !== "";
      const validUserName = storedUserName && storedUserName !== "undefined" && storedUserName !== "null";
      const validUserEmail = storedUserEmail && storedUserEmail !== "undefined" && storedUserEmail !== "null";

      if (validUserId) {
        setCurrentUser({
          userId: storedUserId,
          userName: validUserName ? storedUserName : 'User',
          userEmail: validUserEmail ? storedUserEmail : 'N/A',
        });
      }
      setUserLoadedFromStorage(true);
    }
  }, []); // Empty dependency array, runs once on mount

  const { data: primaryUnit, isLoading: isLoadingUnit, error: unitError } = useQuery({
    queryKey: ['userPrimaryUnit', currentUser.userId],
    queryFn: () => fetchUserPrimaryUnitDetails(currentUser.userId!),
    enabled: !!currentUser.userId && userLoadedFromStorage,
  });

  const ledgerQueryParams: LedgerRequestDto | null = useMemo(() => {
    if (!currentUser.userId || !primaryUnit?.id || !dateRange?.from || !dateRange?.to) {
      return null;
    }
    return {
      userId: currentUser.userId,
      unitId: primaryUnit.id,
      fromDate: format(dateRange.from, 'yyyy-MM-dd'),
      toDate: format(dateRange.to, 'yyyy-MM-dd'),
    };
  }, [currentUser.userId, primaryUnit?.id, dateRange]);

  const { data: ledgerEntries = [], isLoading: isLoadingLedger, error: ledgerError, refetch: refetchLedger } = useQuery({
    queryKey: ['ledgerEntries', ledgerQueryParams],
    queryFn: () => fetchLedgerEntries(ledgerQueryParams!),
    enabled: !!ledgerQueryParams,
  });

  useEffect(() => {
    if (userLoadedFromStorage && !currentUser.userId) {
      toast({
        title: 'Authentication Required',
        description: 'Could not identify logged-in user. Please try logging in again.',
        variant: 'destructive',
      });
       // Redirect to login page if user ID is not found after checking localStorage
       router.push('/');
    }
  }, [userLoadedFromStorage, currentUser.userId, toast, router]);


  const handleFetchLedger = () => {
    if (!ledgerQueryParams) {
        toast({title: "Missing Information", description: "Please ensure user, unit, and date range are set.", variant: "destructive"});
        return;
    }
    refetchLedger();
  };
  
  const handlePrintLedger = () => {
    const printStylesLink = document.createElement('link');
    printStylesLink.id = 'print-styles-ledger';
    printStylesLink.rel = 'stylesheet';
    printStylesLink.href = '/print-styles.css'; 
    printStylesLink.media = 'print';
    document.head.appendChild(printStylesLink);

    setTimeout(() => {
        window.print();
    }, 500); 
  };

  const handleExportPdf = async () => {
    const element = document.getElementById('ledger-content-to-print');
    if (!element) {
      toast({ title: "Export Error", description: "Ledger content not found for PDF export.", variant: "destructive" });
      return;
    }
    if (typeof window !== 'undefined') {
        try {
            const html2pdfModule = await import('html2pdf.js');
            const html2pdf = html2pdfModule.default;
            const opt = {
              margin:       [0.5, 0.25, 0.5, 0.25], 
              filename:     `Ledger-${currentUser.userName?.replace(' ', '_') || 'User'}-${format(new Date(), 'yyyyMMdd')}.pdf`,
              image:        { type: 'jpeg', quality: 0.95 },
              html2canvas:  { scale: 2, useCORS: true, letterRendering: true },
              jsPDF:        { unit: 'in', format: 'a4', orientation: 'portrait' }
            };
            toast({ title: "Generating PDF...", description: "Please wait." });
            html2pdf().from(element).set(opt).save()
              .then(() => toast({ title: "PDF Exported" }))
              .catch((err:any) => toast({ title: "PDF Export Failed", description: err.message, variant: "destructive" }));
        } catch (error) {
             console.error("Failed to load html2pdf.js for ledger:", error);
            toast({ title: "Export Error", description: "PDF generation library could not be loaded.", variant: "destructive"});
        }
    }
  };

  if (!userLoadedFromStorage || (currentUser.userId && isLoadingUnit)) { // Keep loading if userId is present but unit is loading
    return <Loading />;
  }

  if (!currentUser.userId) {
    return (
        <Card className="max-w-2xl mx-auto mt-10">
            <CardHeader><CardTitle>Access Denied</CardTitle></CardHeader>
            <CardContent><p className="text-destructive">Could not identify logged-in user. Please try logging in again.</p></CardContent>
        </Card>
    );
  }
  if (unitError || !primaryUnit) {
    return (
        <Card className="max-w-2xl mx-auto mt-10 border-destructive">
            <CardHeader><CardTitle className="text-destructive">Unit Information Error</CardTitle></CardHeader>
            <CardContent><p>Could not load your unit details. This is required to view the ledger. Please ensure you are assigned to a unit, or contact support.</p></CardContent>
        </Card>
    );
  }

  return (
    <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
            <h1 className="text-3xl font-bold flex items-center gap-2"><BookUser /> Account Ledger</h1>
            <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={handlePrintLedger}><Printer className="mr-2 h-4 w-4" /> Print</Button>
                <Button variant="outline" onClick={handleExportPdf}><Download className="mr-2 h-4 w-4" /> Export PDF</Button>
            </div>
        </div>
        <p className="text-muted-foreground no-print">View your detailed account statement including bills and payments.</p>

        <Card className="no-print">
            <CardHeader><CardTitle className="flex items-center gap-2"><Filter />Filter Ledger</CardTitle></CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-4 items-end">
                 <div className="flex-grow">
                    <Label htmlFor="date-range-picker" className="text-sm font-medium">Date Range</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            id="date-range-picker"
                            variant={"outline"}
                            className={cn("w-full justify-start text-left font-normal mt-1", !dateRange && "text-muted-foreground")}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateRange?.from ? (
                            dateRange.to ? (
                                <>{format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}</>
                            ) : (format(dateRange.from, "LLL dd, y"))
                            ) : (<span>Pick a date range</span>)}
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            initialFocus
                            mode="range"
                            defaultMonth={dateRange?.from}
                            selected={dateRange}
                            onSelect={setDateRange}
                            numberOfMonths={2}
                        />
                        </PopoverContent>
                    </Popover>
                 </div>
                 <Button onClick={handleFetchLedger} disabled={isLoadingLedger || !ledgerQueryParams}>
                    {isLoadingLedger ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                    Fetch Ledger
                 </Button>
            </CardContent>
        </Card>

        <div id="ledger-content-to-print">
            <Card className="print-only:border-none print-only:shadow-none">
                <CardHeader className="print-only:text-center">
                    <CardTitle className="text-2xl print:text-xl">Account Ledger Statement</CardTitle>
                    <CardDescription className="print:text-xs">
                        For: {currentUser.userName} ({currentUser.userEmail}) <br />
                        Unit: {primaryUnit.number} {primaryUnit.buildingName ? `, ${primaryUnit.buildingName}` : ''} {primaryUnit.complexName ? `, ${primaryUnit.complexName}` : ''}
                        {dateRange?.from && dateRange.to && (
                            <span className="block">Period: {format(dateRange.from, 'PPP')} to {format(dateRange.to, 'PPP')}</span>
                        )}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoadingLedger ? (
                        <div className="text-center py-10 no-print"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /><p className="mt-2">Loading ledger entries...</p></div>
                    ) : ledgerError ? (
                        <p className="text-destructive text-center py-10 no-print">Error loading ledger: {(ledgerError as Error).message}</p>
                    ) : ledgerEntries.length === 0 && ledgerQueryParams ? (
                        <p className="text-muted-foreground text-center py-10">No ledger entries found for the selected period.</p>
                    ) : !ledgerQueryParams && ledgerEntries.length === 0 ? (
                         <p className="text-muted-foreground text-center py-10">Please select a date range and fetch the ledger.</p>
                    ) : (
                        <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                            <TableRow>
                                <TableHead className="print:text-xs">Date</TableHead>
                                <TableHead className="print:text-xs">Narration</TableHead>
                                <TableHead className="text-right print:text-xs">Debit</TableHead>
                                <TableHead className="text-right print:text-xs">Credit</TableHead>
                                <TableHead className="text-right print:text-xs">Balance</TableHead>
                            </TableRow>
                            </TableHeader>
                            <TableBody>
                            {ledgerEntries.map((entry, index) => {
                                const debit = entry.debitAmount ? parseFloat(entry.debitAmount.toString()) : 0;
                                const credit = entry.creditAmount ? parseFloat(entry.creditAmount.toString()) : 0;
                                const balance = parseFloat(entry.balanceAfterTransaction.toString());
                                return (
                                <TableRow key={entry.id || `entry-${index}`}>
                                    <TableCell className="print:text-xs">{format(parseISO(entry.entryDate), 'dd-MMM-yyyy')}</TableCell>
                                    <TableCell className="print:text-xs">
                                        {entry.narration}
                                        {entry.documentNumber && entry.documentNumber !== "OpeningBalance" && <span className="block text-xs text-muted-foreground print:hidden">Ref: {entry.documentNumber}</span>}
                                    </TableCell>
                                    <TableCell className="text-right print:text-xs">{debit > 0 ? debit.toFixed(2) : '-'}</TableCell>
                                    <TableCell className="text-right print:text-xs">{credit > 0 ? credit.toFixed(2) : '-'}</TableCell>
                                    <TableCell className="text-right font-medium print:text-xs">{balance.toFixed(2)}</TableCell>
                                </TableRow>
                                );
                            })}
                            </TableBody>
                        </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

export default function UserLedgerPage() {
    return (
      <Suspense fallback={<Loading />}>
        <UserLedgerPageContent />
      </Suspense>
    );
}