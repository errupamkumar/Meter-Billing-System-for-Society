// @ts-nocheck
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { FileText, Loader2, AlertCircle, Settings, ArrowLeft, Download, Printer, Building as BuildingIcon, User, Home, Maximize, Eye, PlayCircle } from 'lucide-react';
import type { BillDto, BillDetailsLineItemDto, UnitBillingStatusDto } from '@/types/dto';
import type { ComplexLookupDto, BuildingLookupDto, UnitLookupDto } from '@/types/dto/lookup';
import Link from 'next/link';
import { format, parseISO, isValid, getYear, getMonth, subMonths } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dynamic from 'next/dynamic'; // Import dynamic

// Dynamically import html2pdf.js for client-side only usage
const html2pdf = dynamic(() => import('html2pdf.js'), { ssr: false });


// --- Helper Functions & Constants ---
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - i);
const months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
    { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
    { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' },
];

function numberToWords(num: number): string {
   if (num === undefined || num === null || isNaN(num)) return 'N/A Only';
   if (num === 0) return 'Zero Only';
    const fixedNum = num.toFixed(2);
    const [integerPartStr, decimalPartStr] = fixedNum.split('.');
    const integerPart = parseInt(integerPartStr);
    const decimalPart = parseInt(decimalPartStr);
    let words = '';
    if (integerPart > 0) words += `Number ${integerPart}`;
     if (decimalPart > 0) {
        if (words.length > 0) words += " and ";
        words += `Cents ${decimalPart}`;
     } else if (words.length === 0) {
         words = 'Zero';
     }
    return words + ' Only';
}

// --- Bill Preview Component ---
interface BillPreviewProps {
    bill: BillDto | null;
}

export const BillPreview: React.FC<BillPreviewProps> = ({ bill }) => {
    if (!bill) return null;
     const safeParseFloat = (value: string | number | null | undefined): number => {
        if (value === null || value === undefined) return 0;
        const parsed = parseFloat(String(value));
        return isNaN(parsed) ? 0 : parsed;
     };
    const {
        companyDetails, complexDetails, unitDetails, buildingDetails,
        billNumber, billDate, billMonth, billYear, dueDate,
        previousDues, credits, balanceCarriedForward, delayedPaymentCharges, currentCharges, amountDue,
        amountDueInWords, details, taxableAmountTotal, nonTaxableAmountTotal, cgstAmount, sgstAmount, totalGstAmount,
        cgstRate, sgstRate,
    } = bill;
    const residentName = unitDetails?.residentName ?? 'N/A';
    const displayBillMonth = format(new Date(billYear, billMonth - 1), 'MMM yyyy');
    const formatDateSafe = (dateString: string | undefined | null, formatString: string = 'dd-MMM-yy') => {
       if (!dateString) return 'N/A';
       try {
            // Assuming dateString is yyyy-MM-dd from backend LocalDate
            // Need to parse as such to avoid timezone issues with parseISO if time is not present
            const [year, month, day] = dateString.split('-').map(Number);
            if (!year || !month || !day) return 'Invalid Date';
            const date = new Date(year, month - 1, day);
            return isValid(date) ? format(date, formatString) : 'Invalid Date';
       } catch (error) {
           console.error("Date formatting error for:", dateString, error);
           return 'Invalid Date';
       }
    };
    const nameAddressLine1 = residentName;
    const nameAddressLine2 = unitDetails?.number ? `${unitDetails.number}, ${buildingDetails?.name ?? ''}` : buildingDetails?.name ?? '';
    const addressParts = complexDetails?.address?.split(',') ?? [];
    const nameAddressLine3 = addressParts.length > 1 ? addressParts.slice(1).join(',').trim() : (complexDetails?.address ?? '');
     const mockAccountSummary = [
         { month: 'Jul 24', amountDue: 8098, amountPaid: 7884 },
         { month: 'Jun 24', amountDue: 8749, amountPaid: 8540 },
         { month: 'May 24', amountDue: 8863, amountPaid: 4414 },
         { month: 'Apr 24', amountDue: 4414, amountPaid: 0 },
     ];
    const numPreviousDues = safeParseFloat(previousDues);
    const numCredits = safeParseFloat(credits);
    const numBalanceCarriedForward = safeParseFloat(balanceCarriedForward);
    const numDelayedPaymentCharges = safeParseFloat(delayedPaymentCharges);
    const numCurrentCharges = safeParseFloat(currentCharges);
    const numAmountDue = safeParseFloat(amountDue);
    const numTaxableAmountTotal = safeParseFloat(taxableAmountTotal);
    const numNonTaxableAmountTotal = safeParseFloat(nonTaxableAmountTotal);
    const numCgstAmount = safeParseFloat(cgstAmount);
    const numSgstAmount = safeParseFloat(sgstAmount);
    const numCgstRate = safeParseFloat(cgstRate);
    const numSgstRate = safeParseFloat(sgstRate);
    const numTotalGstAmount = safeParseFloat(totalGstAmount);
    const numAreaSqFt = safeParseFloat(unitDetails?.areaSqFt);

    return (
        <Card className="bill-preview border-2 border-black p-4 md:p-6 font-serif text-xs relative" id="bill-preview-content">
             {/* Header */}
            <div className="flex justify-between items-start mb-2">
                <div>
                    <h2 className="font-bold text-sm">{companyDetails?.name ?? 'Maintenance Company'}</h2>
                    <p className="text-[10px]">Regn. No. {companyDetails?.regnNo ?? 'N/A'}</p>
                    <p className="text-[10px]">{companyDetails?.address ?? 'N/A'}</p>
                </div>
                <div className="text-right">
                     <div className="font-bold text-lg leading-tight">ashiana</div>
                    <p className="text-xs text-gray-600 leading-tight">you are in safe hands</p>
                </div>
            </div>
            <Separator className="my-2 border-black" />
             <div className="grid grid-cols-3 gap-1 mb-1 text-[10px] leading-tight">
                 <div className="col-span-2 border border-black p-1">
                     <div className="grid grid-cols-[auto,1fr] gap-x-1 gap-y-0">
                         <div className="font-bold">Complex & Address:</div>
                         <div><span className="font-bold">{complexDetails?.name ?? 'N/A'}</span><br/>{complexDetails?.address ?? 'N/A'}</div>
                         <div className="font-bold">Unit No:</div>
                         <div className="flex justify-between"><span>{unitDetails?.number ?? 'N/A'}</span><span className="font-bold mr-1 flex items-center gap-1"><Maximize className="h-2 w-2" /> Area (sq.ft): {numAreaSqFt > 0 ? numAreaSqFt.toFixed(2) : 'N/A'}</span></div>
                         <div className="font-bold">Name Address:</div><div><span className="font-bold">{nameAddressLine1}</span><br/>{nameAddressLine2}<br/>{nameAddressLine3}</div>
                     </div>
                 </div>
                  <div className="col-span-1 border border-black p-1">
                      <div className="grid grid-cols-2 gap-x-1 gap-y-0">
                         <div className="font-bold">State:</div> <div>{complexDetails?.state ?? 'N/A'}</div>
                         <div className="font-bold">State Code:</div> <div>{complexDetails?.stateCode ?? 'N/A'}</div>
                         <div className="font-bold">SAC:</div> <div>{companyDetails?.sac ?? 'N/A'}</div>
                         <div className="font-bold">GSTIN:</div> <div>{companyDetails?.gstin ?? 'N/A'}</div>
                         <Separator className="col-span-2 my-0.5 border-black/50" />
                         <div className="font-bold">Bill No:</div> <div>{billNumber ?? 'N/A'}</div>
                         <div className="font-bold">Bill Date:</div> <div>{formatDateSafe(billDate)}</div>
                         <div className="font-bold">Bill Month:</div> <div>{displayBillMonth}</div>
                          <Separator className="col-span-2 my-0.5 border-black/50" />
                         <div className="font-bold">Due Date:</div> <div>{formatDateSafe(dueDate)}</div>
                     </div>
                  </div>
             </div>
             <div className="grid grid-cols-[1fr,1fr,1fr,1fr,1.2fr] gap-0 border border-black text-center mb-1 text-[10px]">
                <div className="border-r border-black p-0.5 font-bold">Previous Dues</div><div className="border-r border-black p-0.5 font-bold">Credits</div><div className="border-r border-black p-0.5 font-bold">Balance C/F</div><div className="border-r border-black p-0.5 font-bold">Delayed Payment Charges</div><div className="p-0.5 font-bold">Current Charges</div>
                 <div className="border-r border-t border-black p-0.5">{numPreviousDues.toFixed(2)}</div><div className="border-r border-t border-black p-0.5">{numCredits.toFixed(2)}</div><div className="border-r border-t border-black p-0.5">{numBalanceCarriedForward.toFixed(2)}</div><div className="border-r border-t border-black p-0.5">{numDelayedPaymentCharges.toFixed(2)}</div><div className="border-t border-black p-0.5">{numCurrentCharges.toFixed(2)}</div>
                 <div className="col-span-4 border-t border-black p-1 text-right font-bold">Total Amount Due</div><div className="border-t border-black p-1 text-center font-bold">{numAmountDue.toFixed(2)}</div>
                 <div className="col-span-5 border-t border-black p-1 text-left font-bold text-[9px]">Amount Due in Words : {numberToWords(numAmountDue) ?? 'N/A'}</div>
             </div>
            <div className="mb-1">
                <p className="font-bold text-center text-[11px] mb-0.5">DETAILS OF THIS BILL</p>
                <Table className="border border-black text-[10px]">
                    <TableHeader className="bg-gray-100"><TableRow className="border-b border-black"><TableHead className="h-auto p-0.5 border-r border-black font-bold w-2/5">Description</TableHead><TableHead className="h-auto p-0.5 border-r border-black font-bold text-center w-[60px]">Rate</TableHead><TableHead className="h-auto p-0.5 border-r border-black font-bold text-center w-[50px]">Unit</TableHead><TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Taxable Amt</TableHead><TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Non Taxable Amt</TableHead><TableHead className="h-auto p-0.5 font-bold text-right w-[80px]">Total</TableHead></TableRow></TableHeader>
                    <TableBody>
                        {details?.map((item: BillDetailsLineItemDto) => {
                           const numRate = safeParseFloat(item.rate); const numTaxableAmount = safeParseFloat(item.taxableAmount); const numNonTaxableAmount = safeParseFloat(item.nonTaxableAmount); const numTotal = safeParseFloat(item.total);
                           return (<TableRow key={item.id || item.description} className="border-b border-black"><TableCell className="p-0.5 border-r border-black">{item.description}</TableCell><TableCell className="p-0.5 border-r border-black text-center">{numRate > 0 ? numRate.toFixed(4) : '-'}</TableCell><TableCell className="p-0.5 border-r border-black text-center">{item.rateUnit ?? '-'}</TableCell><TableCell className="p-0.5 border-r border-black text-right">{numTaxableAmount.toFixed(2)}</TableCell><TableCell className="p-0.5 border-r border-black text-right">{numNonTaxableAmount.toFixed(2)}</TableCell><TableCell className="p-0.5 text-right">{numTotal.toFixed(2)}</TableCell></TableRow>);
                        })}
                         <TableRow className="border-b border-black font-bold"><TableCell colSpan={3} className="p-0.5 border-r border-black"></TableCell><TableCell className="p-0.5 border-r border-black text-right">{numTaxableAmountTotal.toFixed(2)}</TableCell><TableCell className="p-0.5 border-r border-black text-right">{numNonTaxableAmountTotal.toFixed(2)}</TableCell><TableCell className="p-0.5 text-right">{(numTaxableAmountTotal + numNonTaxableAmountTotal).toFixed(2)}</TableCell></TableRow>
                          {numTaxableAmountTotal > 0 && (<><TableRow className="border-b border-black"><TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">CGST @ {numCgstRate.toFixed(2)}%</TableCell><TableCell className="p-0.5 text-right">{numCgstAmount.toFixed(2)}</TableCell></TableRow><TableRow className="border-b border-black"><TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">SGST @ {numSgstRate.toFixed(2)}%</TableCell><TableCell className="p-0.5 text-right">{numSgstAmount.toFixed(2)}</TableCell></TableRow></>)}
                         <TableRow className="font-bold"><TableCell colSpan={5} className="p-0.5 border-r border-black text-right">Total</TableCell><TableCell className="p-0.5 text-right">{numCurrentCharges.toFixed(2)}</TableCell></TableRow>
                    </TableBody>
                </Table>
            </div>
              <div className="grid grid-cols-2 gap-2 mb-1 text-[10px]">
                  <div>
                     <p className="font-bold text-center mb-0.5">Account Summary for Last Four Months</p>
                      <Table className="border border-black"><TableHeader className="bg-gray-100"><TableRow className="border-b border-black"><TableHead className="h-auto p-0.5 border-r border-black font-bold">Month</TableHead><TableHead className="h-auto p-0.5 border-r border-black font-bold text-right">Amount Due</TableHead><TableHead className="h-auto p-0.5 font-bold text-right">Amount Paid</TableHead></TableRow></TableHeader>
                          <TableBody>{mockAccountSummary?.slice(0, 4).map((summary, index) => (<TableRow key={summary.month || index} className={cn(index < 3 && "border-b border-black")}><TableCell className="p-0.5 border-r border-black">{summary.month}</TableCell><TableCell className="p-0.5 border-r border-black text-right">{summary.amountDue.toLocaleString()}</TableCell><TableCell className="p-0.5 text-right">{summary.amountPaid.toLocaleString()}</TableCell></TableRow>))}{Array.from({ length: Math.max(0, 4 - (mockAccountSummary?.length ?? 0)) }).map((_, index) => (<TableRow key={`empty-${index}`} className={cn(index + (mockAccountSummary?.length ?? 0) < 3 && "border-b border-black")}><TableCell className="p-0.5 border-r border-black">&nbsp;</TableCell><TableCell className="p-0.5 border-r border-black">&nbsp;</TableCell><TableCell className="p-0.5">&nbsp;</TableCell></TableRow>))}</TableBody>
                      </Table>
                  </div>
                  <div>
                      <p className="mb-1">Visit &lt;https://ashianamaintenance.com&gt; and follow the steps.</p>
                      <ol className="list-decimal list-inside space-y-0"><li>Click on "Instant Pay"</li><li>Fill your details.</li><li>Select project name and Unit No.</li><li>Now you can make online payment through "Net Banking, Debit Card & Credit Card"</li></ol>
                  </div>
              </div>
              <div className="mb-2 text-[9px]">
                 <p className="font-bold mb-0.5">Please Note:</p>
                  <ol className="list-decimal list-inside space-y-0"><li>Always make a payment by a Local A/c Payee Cheque or Draft made in the name of "{companyDetails?.name ?? 'Maintenance Company'}"</li><li>Please note that GST on the delay payment charges is being computed for communication purposes. The liability to pay GST {(numCgstRate + numSgstRate).toFixed(2)}% on such delay charges will arise at the time of receipt of such charges.</li><li>Payments are accepted at the Cheque Drop Boxes / Maintenance Office in your Complex.</li><li>Always clear your dues before the due date to avoid incurring a penalty charge.</li><li>Whether tax is payable on reverse charge basis or not : No.</li></ol>
              </div>
             <div className="grid grid-cols-2 gap-4 items-end">
                <div><p className="font-bold text-center text-[10px]">SCAN & PAY</p><div data-placeholder="true" className="w-16 h-16 border border-black flex items-center justify-center mx-auto qr-code-placeholder"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><path d="M14 14h1v1M17 17h2v2h-2zM14 17h1v1M17 14h2v2h-2z"/></svg></div></div>
                <div className="text-center"><p className="font-bold text-[10px] mb-4">{companyDetails?.name ?? 'Maintenance Company'}</p><div className='h-8 mb-1 text-gray-400 text-xs' data-placeholder="true">[ Signature Placeholder ]</div><p className="text-[10px] border-t border-black pt-1">Authorised Signatory</p></div>
             </div>
             <Separator className="my-2 border-black/50" /><div className="text-center text-[9px]">Regd. Office: {companyDetails?.address ?? 'N/A'} Pan No. {companyDetails?.pan ?? 'N/A'}</div>
        </Card>
    );
};


// --- Page Component ---
export default function StaffGenerateBillPage() {
  const queryClient = useQueryClient();
  const [selectedScope, setSelectedScope] = useState<'UNIT' | 'BUILDING' | 'COMPLEX'>('UNIT');
  const [selectedComplexId, setSelectedComplexId] = useState<string | undefined>(undefined);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | undefined>(undefined);
  const [selectedUnitId, setSelectedUnitId] = useState<string | undefined>(undefined);
  const [generatedBill, setGeneratedBill] = useState<BillDto | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(() => getMonth(subMonths(new Date(), 1)) + 1);
  const [selectedUnitsForBatch, setSelectedUnitsForBatch] = useState<Set<string>>(new Set());
  const [eligibleUnits, setEligibleUnits] = useState<UnitBillingStatusDto[]>([]);
  
  const { data: fetchedEligibleUnits = [], isLoading: isFetchingEligibleUnits, refetch: refetchEligibleUnits } = useQuery<UnitBillingStatusDto[]>({
    queryKey: ['eligibleUnitsForBilling', selectedComplexId, selectedBuildingId, selectedUnitId, selectedYear, selectedMonth, selectedScope],
    queryFn: async () => {
        if (!selectedMonth || !selectedYear) return [];
        if (selectedScope === 'UNIT' && !selectedUnitId) return [];
        if (selectedScope === 'BUILDING' && !selectedBuildingId) return [];
        if (selectedScope === 'COMPLEX' && !selectedComplexId) return [];

        const params: any = { year: selectedYear, month: selectedMonth };
        if (selectedScope === 'COMPLEX' && selectedComplexId) params.complexId = selectedComplexId;
        if (selectedScope === 'BUILDING' && selectedBuildingId) params.buildingId = selectedBuildingId;
        if (selectedScope === 'UNIT' && selectedUnitId) params.unitId = selectedUnitId;
        
        const { data } = await api.get<UnitBillingStatusDto[]>('/billing/eligible-units', { params });
        setEligibleUnits(data); // Also update local state for immediate table render
        return data;
    },
    enabled: false, // Initially disabled, trigger manually
  });


  // --- React Query Data Fetching for Dropdowns ---
   const { data: complexes = [], isLoading: isLoadingComplexes } = useQuery<ComplexLookupDto[]>({
       queryKey: ['complexesLookupBilling'], queryFn: () => api.get<ComplexLookupDto[]>('/lookup/complexes').then(res => res.data), staleTime: Infinity,
   });
   const { data: buildings = [], isLoading: isLoadingBuildings } = useQuery<BuildingLookupDto[]>({
       queryKey: ['buildingsLookupBilling', selectedComplexId], queryFn: () => selectedComplexId ? api.get<BuildingLookupDto[]>(`/lookup/complexes/${selectedComplexId}/buildings`).then(res => res.data) : Promise.resolve([]), enabled: !!selectedComplexId, staleTime: 1000 * 60 * 5,
   });
   const { data: units = [], isLoading: isLoadingUnits } = useQuery<UnitLookupDto[]>({
       queryKey: ['unitsLookupBilling', selectedBuildingId], queryFn: () => selectedBuildingId ? api.get<UnitLookupDto[]>(`/lookup/buildings/${selectedBuildingId}/units`).then(res => res.data) : Promise.resolve([]), enabled: !!selectedBuildingId && selectedScope === 'UNIT', staleTime: 1000 * 60,
   });


  // --- Mutation for Bill Generation ---
  const billGenerationMutation = useMutation({
      mutationFn: (params: { unitId: string; year: number; month: number }) => api.post<BillDto>(`/billing/generate`, null, { params }).then(res => res.data),
      onSuccess: (data, variables) => {
          setGeneratedBill(data); // Show preview for the (last) generated bill
          setGenerationError(null);
          toast({ title: "Bill Generated", description: `Bill for Unit ${data.unitDetails?.number} for ${months.find(m=>m.value === variables.month)?.label} ${variables.year} is ready.` });
          // Update status in the eligibleUnits list
          setEligibleUnits(prev => prev.map(u => u.unitId === variables.unitId ? {...u, currentBillStatus: data.status as UnitBillingStatusDto['currentBillStatus'], existingBillId: data.id } : u));
          queryClient.invalidateQueries({ queryKey: ['userBills']}); // For resident view
          queryClient.invalidateQueries({ queryKey: ['adminDashboardStats'] }); // For admin stats
          queryClient.invalidateQueries({ queryKey: ['staffDashboardStats'] }); // For staff stats
      },
      onError: (error: any, variables) => {
          const unitNumber = eligibleUnits.find(u=>u.unitId === variables.unitId)?.unitNumber || variables.unitId;
          const errorMsg = error.response?.data?.message || error.message || "An unexpected error occurred.";
          setGenerationError(`Failed to generate bill for Unit ${unitNumber}: ${errorMsg}`);
          setGeneratedBill(null);
          toast({ title: `Bill Gen. Failed (Unit ${unitNumber})`, description: errorMsg, variant: "destructive" });
      },
  });


  // --- Event Handlers ---
   useEffect(() => { // Reset building/unit/eligible units when scope/complex changes
       setSelectedBuildingId(undefined);
       setSelectedUnitId(undefined);
       setEligibleUnits([]);
       setSelectedUnitsForBatch(new Set());
       setGeneratedBill(null); setGenerationError(null);
   }, [selectedScope, selectedComplexId]);

   useEffect(() => { // Reset unit/eligible units when building changes (if relevant scope)
       setSelectedUnitId(undefined);
       if (selectedScope !== 'UNIT') { 
          setEligibleUnits([]);
          setSelectedUnitsForBatch(new Set());
       }
       setGeneratedBill(null); setGenerationError(null);
   }, [selectedBuildingId, selectedScope]);

    useEffect(() => { // Clear previews and errors when selections change
        setGeneratedBill(null); setGenerationError(null);
        if (selectedScope === 'UNIT') {
            setEligibleUnits([]); 
            setSelectedUnitsForBatch(new Set());
        }
    }, [selectedUnitId, selectedMonth, selectedYear, selectedScope]);

  const handleFetchEligibleUnits = () => {
    if (!selectedMonth || !selectedYear) {
        toast({title: "Period Required", description: "Please select billing month and year.", variant: "destructive"});
        return;
    }
    if (selectedScope === 'UNIT' && !selectedUnitId) {
        toast({title: "Unit Required", description: "Please select a unit for 'Single Unit' scope.", variant: "destructive"});
        return;
    }
    if (selectedScope === 'BUILDING' && !selectedBuildingId) {
        toast({title: "Building Required", description: "Please select a building for 'Entire Building' scope.", variant: "destructive"});
        return;
    }
    if (selectedScope === 'COMPLEX' && !selectedComplexId) {
        toast({title: "Complex Required", description: "Please select a complex for 'Entire Complex' scope.", variant: "destructive"});
        return;
    }
    refetchEligibleUnits(); // Trigger the useQuery to fetch
  };

  const handleGenerateSingleBill = (unitId: string) => {
    if (!selectedMonth || !selectedYear) {
      toast({ title: "Selection Required", description: "Please select billing month and year.", variant: "destructive" });
      return;
    }
    billGenerationMutation.mutate({ unitId, year: selectedYear, month: selectedMonth });
  };

  const handleBatchGenerateBills = async () => {
    if (selectedUnitsForBatch.size === 0) {
        toast({ title: "No Units Selected", description: "Please select at least one unit to generate bills.", variant: "destructive" });
        return;
    }
    if (!selectedMonth || !selectedYear) {
      toast({ title: "Period Required", description: "Please select billing month and year.", variant: "destructive" });
      return;
    }

    let successCount = 0;
    let errorCount = 0;
    const totalToGenerate = selectedUnitsForBatch.size;
    let lastGeneratedBillData: BillDto | null = null;

    toast({ title: "Batch Generation Started", description: `Attempting to generate ${totalToGenerate} bills...`});

    for (const unitId of selectedUnitsForBatch) {
        try {
            const data = await billGenerationMutation.mutateAsync({ unitId, year: selectedYear, month: selectedMonth });
            lastGeneratedBillData = data; 
            successCount++;
        } catch (e) {
            errorCount++;
        }
    }

    if (lastGeneratedBillData) { 
        setGeneratedBill(lastGeneratedBillData);
    }
    setSelectedUnitsForBatch(new Set()); 

    toast({
        title: "Batch Generation Complete",
        description: `${successCount} bills generated successfully. ${errorCount} failed.`,
        variant: errorCount > 0 ? "destructive" : "default",
    });
  };


  const toggleUnitSelection = (unitId: string) => {
    setSelectedUnitsForBatch(prev => {
      const newSet = new Set(prev);
      if (newSet.has(unitId)) newSet.delete(unitId);
      else newSet.add(unitId);
      return newSet;
    });
  };

  const toggleSelectAllUnits = () => {
    if (selectedUnitsForBatch.size === eligibleUnits.length) {
      setSelectedUnitsForBatch(new Set());
    } else {
      setSelectedUnitsForBatch(new Set(eligibleUnits.map(u => u.unitId)));
    }
  };

  const handleViewBill = async (billId: string) => {
      try {
          const { data } = await api.get<BillDto>(`/billing/${billId}`);
          setGeneratedBill(data);
          setGenerationError(null);
          toast({title: "Bill Loaded", description: `Displaying bill #${data.billNumber}`});
      } catch (error:any) {
          toast({title: "Error Loading Bill", description: error.message, variant: "destructive"});
          setGeneratedBill(null);
      }
  };

  const handlePrintBill = () => { if (!generatedBill) return; let printStylesLink = document.getElementById('print-styles') as HTMLLinkElement; if (!printStylesLink) { printStylesLink = document.createElement('link'); printStylesLink.id = 'print-styles'; printStylesLink.rel = 'stylesheet'; printStylesLink.href = '/print-styles.css'; printStylesLink.media = 'print'; document.head.appendChild(printStylesLink); } setTimeout(() => { const previewElement = document.getElementById('bill-preview-content'); if (!previewElement) { console.error("Print Error: Could not find bill content element."); toast({ title: "Print Error", description: "Could not find bill content.", variant: "destructive"}); return; } window.print(); }, 500); };
  
  const handleExportPdf = () => {
    if (!generatedBill) {
      toast({ title: "No Bill Generated", description: "Please generate a bill first to export it.", variant: "destructive" });
      return;
    }
    const element = document.getElementById('bill-preview-content');
    if (!element) {
      toast({ title: "Export Error", description: "Bill preview content not found.", variant: "destructive" });
      return;
    }

    // Ensure html2pdf is loaded before calling it
    if (typeof html2pdf === 'function') {
      const opt = {
        margin:       0.5, // inches
        filename:     `Bill-${generatedBill.billNumber}-${generatedBill.unitDetails?.number}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, logging: true }, // Increased scale for better quality, logging for debug
        jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' },
        pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
      };

      toast({ title: "Generating PDF...", description: "Please wait while the PDF is being created."});

      html2pdf().from(element).set(opt).save()
        .then(() => {
          toast({ title: "PDF Exported", description: "The bill has been downloaded as a PDF." });
        })
        .catch((err) => {
          console.error("PDF Export Error:", err);
          toast({ title: "PDF Export Failed", description: "An error occurred while generating the PDF.", variant: "destructive" });
        });
    } else {
        toast({ title: "Export Error", description: "PDF generation library not loaded.", variant: "destructive" });
    }
  };


  const isGenerateDisabled = billGenerationMutation.isPending || isFetchingEligibleUnits;


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <h1 className="text-3xl font-bold flex items-center gap-2"><FileText /> Generate Bills</h1>
         <Button variant="outline" asChild><Link href="/staff/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Back</Link></Button>
      </div>
      <p className="text-muted-foreground no-print">Select scope, criteria, and billing period to generate maintenance bills.</p>

      <Card className="no-print">
        <CardHeader><CardTitle>Selection Criteria</CardTitle><CardDescription>Choose scope, specific entities, and billing period.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
             <div className="space-y-1">
                 <Label htmlFor="scope-select">Scope</Label>
                 <Select value={selectedScope} onValueChange={(val) => setSelectedScope(val as any)}>
                     <SelectTrigger id="scope-select"><SelectValue /></SelectTrigger>
                     <SelectContent><SelectItem value="UNIT">Single Unit</SelectItem><SelectItem value="BUILDING">Entire Building</SelectItem><SelectItem value="COMPLEX">Entire Complex</SelectItem></SelectContent>
                 </Select>
             </div>
             <div className="space-y-1 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                {(selectedScope === 'UNIT' || selectedScope === 'BUILDING' || selectedScope === 'COMPLEX') && (
                 <div className="space-y-1">
                     <Label htmlFor="complex-select">Complex</Label>
                     <Select value={selectedComplexId} onValueChange={setSelectedComplexId} disabled={isLoadingComplexes}>
                         <SelectTrigger id="complex-select"><SelectValue placeholder={isLoadingComplexes ? "Loading..." : "Select Complex..."} /></SelectTrigger>
                         <SelectContent>{complexes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                     </Select>
                 </div>
                )}
                {(selectedScope === 'UNIT' || selectedScope === 'BUILDING') && (
                 <div className="space-y-1">
                     <Label htmlFor="building-select">Building</Label>
                     <Select value={selectedBuildingId} onValueChange={setSelectedBuildingId} disabled={!selectedComplexId || isLoadingBuildings}>
                         <SelectTrigger id="building-select"><SelectValue placeholder={!selectedComplexId ? "Select Complex" : isLoadingBuildings ? "Loading..." : "Select Building..."} /></SelectTrigger>
                         <SelectContent>{buildings.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                     </Select>
                 </div>
                )}
             </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
             {selectedScope === 'UNIT' && (
                 <div className="space-y-1">
                     <Label htmlFor="unit-select">Unit / Wing</Label>
                     <Select value={selectedUnitId} onValueChange={setSelectedUnitId} disabled={!selectedBuildingId || isLoadingUnits}>
                         <SelectTrigger id="unit-select"><SelectValue placeholder={!selectedBuildingId ? "Select Building" : isLoadingUnits ? "Loading..." : "Select Unit..."} /></SelectTrigger>
                         <SelectContent>{units.length > 0 ? units.map(u => <SelectItem key={u.id} value={u.id}>{u.number} {u.residentName ? `(${u.residentName})` : ''}</SelectItem>) : <SelectItem value="-" disabled>No units</SelectItem>}</SelectContent>
                     </Select>
                 </div>
             )}
             <div className="space-y-1">
                <Label htmlFor="month-select">Billing Month</Label>
                <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                    <SelectTrigger id="month-select"><SelectValue /></SelectTrigger>
                    <SelectContent>{months.map(m => <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>)}</SelectContent>
                </Select>
             </div>
             <div className="space-y-1">
                <Label htmlFor="year-select">Billing Year</Label>
                <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                    <SelectTrigger id="year-select"><SelectValue /></SelectTrigger>
                    <SelectContent>{years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
                </Select>
             </div>
          </div>
        </CardContent>
         <CardFooter>
            <Button onClick={handleFetchEligibleUnits} disabled={isFetchingEligibleUnits || billGenerationMutation.isPending}>
              {isFetchingEligibleUnits ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlayCircle className="mr-2 h-4 w-4" />}
              {selectedScope === 'UNIT' ? 'Fetch Unit Status' : 'Fetch Eligible Units'}
            </Button>
         </CardFooter>
      </Card>

      {/* Eligible Units Table */}
      {eligibleUnits.length > 0 && (
        <Card className="no-print">
            <CardHeader>
                <CardTitle>Eligible Units for Billing ({eligibleUnits.length})</CardTitle>
                <CardDescription>Select units and generate their bills for {months.find(m=>m.value === selectedMonth)?.label} {selectedYear}.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-2 mb-4">
                    <Checkbox
                        id="selectAllUnits"
                        checked={selectedUnitsForBatch.size === eligibleUnits.length && eligibleUnits.length > 0}
                        onCheckedChange={toggleSelectAllUnits}
                        disabled={isFetchingEligibleUnits || billGenerationMutation.isPending}
                    />
                    <Label htmlFor="selectAllUnits" className="text-sm font-medium">Select All Units ({selectedUnitsForBatch.size} selected)</Label>
                </div>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader><TableRow><TableHead className="w-[50px]"></TableHead><TableHead>Unit No.</TableHead><TableHead>Resident</TableHead><TableHead>Building</TableHead><TableHead>Complex</TableHead><TableHead>Bill Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                        <TableBody>
                            {eligibleUnits.map(unit => (
                                <TableRow key={unit.unitId}>
                                    <TableCell><Checkbox checked={selectedUnitsForBatch.has(unit.unitId)} onCheckedChange={() => toggleUnitSelection(unit.unitId)} disabled={billGenerationMutation.isPending && selectedUnitsForBatch.has(unit.unitId)} /></TableCell>
                                    <TableCell className="font-medium">{unit.unitNumber}</TableCell>
                                    <TableCell>{unit.residentName || <Badge variant="outline">Vacant</Badge>}</TableCell>
                                    <TableCell>{unit.buildingName}</TableCell><TableCell>{unit.complexName}</TableCell>
                                    <TableCell><Badge variant={unit.currentBillStatus === 'GENERATED' || unit.currentBillStatus === 'PAID' ? 'success' : unit.currentBillStatus === 'NOT_GENERATED' ? 'outline' : 'secondary'}>{unit.currentBillStatus?.replace('_', ' ')}</Badge></TableCell>
                                    <TableCell className="text-right space-x-1">
                                        {unit.currentBillStatus === 'NOT_GENERATED' && (
                                            <Button size="sm" variant="outline" onClick={() => handleGenerateSingleBill(unit.unitId)} disabled={isGenerateDisabled}>Generate</Button>
                                        )}
                                        {unit.existingBillId && (
                                            <Button size="sm" variant="ghost" onClick={() => handleViewBill(unit.existingBillId)}><Eye className="h-4 w-4"/></Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
            <CardFooter>
                <Button onClick={handleBatchGenerateBills} disabled={isGenerateDisabled || selectedUnitsForBatch.size === 0}>
                    {billGenerationMutation.isPending && selectedUnitsForBatch.size > 0 ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <PlayCircle className="mr-2 h-4 w-4"/>}
                    Generate Bills for Selected ({selectedUnitsForBatch.size})
                </Button>
            </CardFooter>
        </Card>
      )}


      {generationError && !generatedBill && (
            <Card className="border-destructive bg-destructive/10 no-print">
                <CardHeader><CardTitle className="text-destructive flex items-center gap-2"><AlertCircle/> Error Generating Bill</CardTitle></CardHeader>
                <CardContent><p className="text-destructive">{generationError}</p></CardContent>
            </Card>
        )}
      {generatedBill && (
        <Card>
          <CardHeader className="flex flex-row justify-between items-center no-print">
             <CardTitle>Bill Preview: Unit {generatedBill.unitDetails?.number} ({months.find(m=>m.value === selectedMonth)?.label} {selectedYear})</CardTitle>
             <div className="flex gap-2">
                <Button variant="outline" onClick={handlePrintBill}><Printer className="mr-2 h-4 w-4" /> Print</Button>
                <Button onClick={handleExportPdf}><Download className="mr-2 h-4 w-4" /> Export PDF</Button>
             </div>
          </CardHeader>
          <CardContent><BillPreview bill={generatedBill} /></CardContent>
        </Card>
      )}
    </div>
  );
}
