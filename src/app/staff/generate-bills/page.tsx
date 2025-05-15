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
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { FileText, Loader2, AlertCircle, Settings, ArrowLeft, Download, Printer, Building as BuildingIcon, User, Home, Maximize } from 'lucide-react';
// Import DTO types, ensuring consistency with backend
import type { BillDto, BillDetailsLineItemDto } from '@/types/dto';
import type { ComplexLookupDto, BuildingLookupDto, UnitLookupDto } from '@/types/dto/lookup'; // Import Lookup DTOs
import Link from 'next/link';
import { format, parseISO, isValid, differenceInDays, endOfMonth, startOfMonth, subMonths, getYear, getMonth, startOfDay } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api'; // Import API client
import { useQuery, useMutation } from '@tanstack/react-query';


// --- Helper Functions ---

function numberToWords(num: number): string {
   if (num === undefined || num === null || isNaN(num)) return 'N/A Only';
   if (num === 0) return 'Zero Only';

    // Basic placeholder - use a library (e.g., number-to-words) in production
    // This is highly simplified and likely incorrect for many values
    const fixedNum = num.toFixed(2);
    const [integerPartStr, decimalPartStr] = fixedNum.split('.');
    const integerPart = parseInt(integerPartStr);
    const decimalPart = parseInt(decimalPartStr);

    let words = '';

    // Extremely basic integer part conversion (replace with library)
    if (integerPart > 0) {
       // Logic to convert integerPart to words...
       words += `Number ${integerPart}`; // Placeholder
    }

     if (decimalPart > 0) {
        if (words.length > 0) words += " and ";
        // Logic to convert decimalPart to words (as cents/paise)...
        words += `Cents ${decimalPart}`; // Placeholder
     } else if (words.length === 0) {
         words = 'Zero'; // Handle case where integer is 0 and decimal is 0
     }


    return words + ' Only';
}

// --- Bill Preview Component (Largely unchanged, uses BillDto data structure) ---

interface BillPreviewProps {
    bill: BillDto | null;
}

const BillPreview: React.FC<BillPreviewProps> = ({ bill }) => {
    if (!bill) return null;

     const safeParseFloat = (value: string | number | null | undefined): number => {
        if (value === null || value === undefined) return 0;
        const parsed = parseFloat(String(value));
        return isNaN(parsed) ? 0 : parsed;
     };

    const {
        companyDetails, complexDetails, unitDetails, // userDetails removed, use unitDetails.residentName
        buildingDetails,
        billNumber, billDate, billMonth, billYear, dueDate,
        previousDues, credits, balanceCarriedForward, delayedPaymentCharges, currentCharges, amountDue,
        amountDueInWords, details, taxableAmountTotal, nonTaxableAmountTotal, cgstAmount, sgstAmount, totalGstAmount,
        cgstRate, sgstRate,
        // accountSummary, // Assuming account summary isn't part of BillDto directly
    } = bill;

    const residentName = unitDetails?.residentName ?? 'N/A';
    const displayBillMonth = format(new Date(billYear, billMonth - 1), 'MMM yyyy');

    const formatDateSafe = (dateString: string | undefined | null, formatString: string = 'dd-MMM-yy') => {
       if (!dateString) return 'N/A';
       try {
            // Dates from backend are likely already LocalDate strings (YYYY-MM-DD)
            const date = parseISO(dateString + 'T00:00:00Z'); // Add time part for parseISO
            return isValid(date) ? format(date, formatString) : 'Invalid Date';
       } catch (error) {
           console.error("Date formatting error:", error);
           return 'Invalid Date';
       }
    };

    const nameAddressLine1 = residentName;
    const nameAddressLine2 = unitDetails?.number ? `${unitDetails.number}, ${buildingDetails?.name ?? ''}` : buildingDetails?.name ?? '';
    const addressParts = complexDetails?.address?.split(',') ?? [];
    const nameAddressLine3 = addressParts.length > 1 ? addressParts.slice(1).join(',').trim() : (complexDetails?.address ?? '');

    // Mock Account Summary Data (should be fetched if needed)
     const mockAccountSummary = [
         { month: 'Jul 24', amountDue: 8098, amountPaid: 7884 },
         { month: 'Jun 24', amountDue: 8749, amountPaid: 8540 },
         { month: 'May 24', amountDue: 8863, amountPaid: 4414 },
         { month: 'Apr 24', amountDue: 4414, amountPaid: 0 },
     ];

     // Safe numeric values for calculations and display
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

             {/* Address and Bill Info Block */}
             <div className="grid grid-cols-3 gap-1 mb-1 text-[10px] leading-tight">
                 {/* Col 1: Complex/Unit/Name */}
                 <div className="col-span-2 border border-black p-1">
                     <div className="grid grid-cols-[auto,1fr] gap-x-1 gap-y-0">
                         <div className="font-bold">Complex & Address:</div>
                         <div>
                             <span className="font-bold">{complexDetails?.name ?? 'N/A'}</span><br/>
                             {complexDetails?.address ?? 'N/A'}
                         </div>
                         <div className="font-bold">Unit No:</div>
                         <div className="flex justify-between">
                              <span>{unitDetails?.number ?? 'N/A'}</span>
                              <span className="font-bold mr-1 flex items-center gap-1">
                                 <Maximize className="h-2 w-2" /> Area (sq.ft): {numAreaSqFt > 0 ? numAreaSqFt.toFixed(2) : 'N/A'}
                             </span>
                         </div>
                         <div className="font-bold">Name Address:</div>
                          <div>
                              <span className="font-bold">{nameAddressLine1}</span><br/>
                               {nameAddressLine2}<br/>
                               {nameAddressLine3}
                          </div>
                     </div>
                 </div>
                  {/* Col 2: Bill Details */}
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

            {/* Amount Summary Block */}
             <div className="grid grid-cols-[1fr,1fr,1fr,1fr,1.2fr] gap-0 border border-black text-center mb-1 text-[10px]">
                <div className="border-r border-black p-0.5 font-bold">Previous Dues</div>
                <div className="border-r border-black p-0.5 font-bold">Credits</div>
                <div className="border-r border-black p-0.5 font-bold">Balance C/F</div>
                <div className="border-r border-black p-0.5 font-bold">Delayed Payment Charges</div>
                <div className="p-0.5 font-bold">Current Charges</div>
                 <div className="border-r border-t border-black p-0.5">{numPreviousDues.toFixed(2)}</div>
                 <div className="border-r border-t border-black p-0.5">{numCredits.toFixed(2)}</div>
                 <div className="border-r border-t border-black p-0.5">{numBalanceCarriedForward.toFixed(2)}</div>
                 <div className="border-r border-t border-black p-0.5">{numDelayedPaymentCharges.toFixed(2)}</div>
                 <div className="border-t border-black p-0.5">{numCurrentCharges.toFixed(2)}</div>
                 <div className="col-span-4 border-t border-black p-1 text-right font-bold">Total Amount Due</div>
                 <div className="border-t border-black p-1 text-center font-bold">{numAmountDue.toFixed(2)}</div>
                 <div className="col-span-5 border-t border-black p-1 text-left font-bold text-[9px]">Amount Due in Words : {numberToWords(numAmountDue) ?? 'N/A'}</div>
             </div>

            {/* Details Table */}
            <div className="mb-1">
                <p className="font-bold text-center text-[11px] mb-0.5">DETAILS OF THIS BILL</p>
                <Table className="border border-black text-[10px]">
                    <TableHeader className="bg-gray-100">
                        <TableRow className="border-b border-black">
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold w-2/5">Description</TableHead>
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-center w-[60px]">Rate</TableHead>
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-center w-[50px]">Unit</TableHead>
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Taxable Amt</TableHead>
                            <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right w-[80px]">Non Taxable Amt</TableHead>
                            <TableHead className="h-auto p-0.5 font-bold text-right w-[80px]">Total</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {details?.map((item: BillDetailsLineItemDto) => {
                           const numRate = safeParseFloat(item.rate);
                           const numTaxableAmount = safeParseFloat(item.taxableAmount);
                           const numNonTaxableAmount = safeParseFloat(item.nonTaxableAmount);
                           const numTotal = safeParseFloat(item.total);
                           return (
                               <TableRow key={item.id || item.description} className="border-b border-black">
                                   <TableCell className="p-0.5 border-r border-black">{item.description}</TableCell>
                                   <TableCell className="p-0.5 border-r border-black text-center">{numRate > 0 ? numRate.toFixed(4) : '-'}</TableCell>
                                   <TableCell className="p-0.5 border-r border-black text-center">{item.rateUnit ?? '-'}</TableCell>
                                   <TableCell className="p-0.5 border-r border-black text-right">{numTaxableAmount.toFixed(2)}</TableCell>
                                   <TableCell className="p-0.5 border-r border-black text-right">{numNonTaxableAmount.toFixed(2)}</TableCell>
                                   <TableCell className="p-0.5 text-right">{numTotal.toFixed(2)}</TableCell>
                               </TableRow>
                            );
                        })}
                         <TableRow className="border-b border-black font-bold">
                             <TableCell colSpan={3} className="p-0.5 border-r border-black"></TableCell>
                              <TableCell className="p-0.5 border-r border-black text-right">{numTaxableAmountTotal.toFixed(2)}</TableCell>
                              <TableCell className="p-0.5 border-r border-black text-right">{numNonTaxableAmountTotal.toFixed(2)}</TableCell>
                              <TableCell className="p-0.5 text-right">{(numTaxableAmountTotal + numNonTaxableAmountTotal).toFixed(2)}</TableCell>
                         </TableRow>
                          {numTaxableAmountTotal > 0 && (
                              <>
                                 <TableRow className="border-b border-black">
                                      <TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">CGST @ {numCgstRate.toFixed(2)}%</TableCell>
                                      <TableCell className="p-0.5 text-right">{numCgstAmount.toFixed(2)}</TableCell>
                                  </TableRow>
                                 <TableRow className="border-b border-black">
                                      <TableCell colSpan={5} className="p-0.5 border-r border-black text-right font-bold">SGST @ {numSgstRate.toFixed(2)}%</TableCell>
                                      <TableCell className="p-0.5 text-right">{numSgstAmount.toFixed(2)}</TableCell>
                                  </TableRow>
                              </>
                          )}
                         <TableRow className="font-bold">
                              <TableCell colSpan={5} className="p-0.5 border-r border-black text-right">Total</TableCell>
                              <TableCell className="p-0.5 text-right">{numCurrentCharges.toFixed(2)}</TableCell>
                          </TableRow>
                    </TableBody>
                </Table>
            </div>

             {/* Account Summary and Payment Instructions */}
              <div className="grid grid-cols-2 gap-2 mb-1 text-[10px]">
                  <div>
                     <p className="font-bold text-center mb-0.5">Account Summary for Last Four Months</p>
                      <Table className="border border-black">
                         <TableHeader className="bg-gray-100">
                             <TableRow className="border-b border-black">
                                 <TableHead className="h-auto p-0.5 border-r border-black font-bold">Month</TableHead>
                                 <TableHead className="h-auto p-0.5 border-r border-black font-bold text-right">Amount Due</TableHead>
                                 <TableHead className="h-auto p-0.5 font-bold text-right">Amount Paid</TableHead>
                             </TableRow>
                         </TableHeader>
                          <TableBody>
                              {mockAccountSummary?.slice(0, 4).map((summary, index) => (
                                 <TableRow key={summary.month || index} className={cn(index < 3 && "border-b border-black")}>
                                     <TableCell className="p-0.5 border-r border-black">{summary.month}</TableCell>
                                     <TableCell className="p-0.5 border-r border-black text-right">{summary.amountDue.toLocaleString()}</TableCell>
                                     <TableCell className="p-0.5 text-right">{summary.amountPaid.toLocaleString()}</TableCell>
                                 </TableRow>
                              ))}
                              {Array.from({ length: Math.max(0, 4 - (mockAccountSummary?.length ?? 0)) }).map((_, index) => (
                                  <TableRow key={`empty-${index}`} className={cn(index + (mockAccountSummary?.length ?? 0) < 3 && "border-b border-black")}>
                                      <TableCell className="p-0.5 border-r border-black">&nbsp;</TableCell>
                                      <TableCell className="p-0.5 border-r border-black">&nbsp;</TableCell>
                                      <TableCell className="p-0.5">&nbsp;</TableCell>
                                  </TableRow>
                              ))}
                          </TableBody>
                      </Table>
                  </div>
                  <div>
                      <p className="mb-1">
                         Visit &lt;https://ashianamaintenance.com&gt; and follow the steps.
                      </p>
                      <ol className="list-decimal list-inside space-y-0">
                         <li>Click on "Instant Pay"</li>
                         <li>Fill your details.</li>
                         <li>Select project name and Unit No.</li>
                          <li>Now you can make online payment through "Net Banking, Debit Card & Credit Card"</li>
                      </ol>
                  </div>
              </div>

              {/* Please Note Section */}
              <div className="mb-2 text-[9px]">
                 <p className="font-bold mb-0.5">Please Note:</p>
                  <ol className="list-decimal list-inside space-y-0">
                      <li>Always make a payment by a Local A/c Payee Cheque or Draft made in the name of "{companyDetails?.name ?? 'Maintenance Company'}"</li>
                      <li>Please note that GST on the delay payment charges is being computed for communication purposes. The liability to pay GST {(numCgstRate + numSgstRate).toFixed(2)}% on such delay charges will arise at the time of receipt of such charges.</li>
                      <li>Payments are accepted at the Cheque Drop Boxes / Maintenance Office in your Complex.</li>
                      <li>Always clear your dues before the due date to avoid incurring a penalty charge.</li>
                      <li>Whether tax is payable on reverse charge basis or not : No.</li>
                  </ol>
              </div>

             {/* QR Code and Signature */}
             <div className="grid grid-cols-2 gap-4 items-end">
                <div>
                    <p className="font-bold text-center text-[10px]">SCAN & PAY</p>
                     <div data-placeholder="true" className="w-16 h-16 border border-black flex items-center justify-center mx-auto qr-code-placeholder">
                         <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><path d="M14 14h1v1M17 17h2v2h-2zM14 17h1v1M17 14h2v2h-2z"/></svg>
                     </div>
                 </div>
                <div className="text-center">
                    <p className="font-bold text-[10px] mb-4">{companyDetails?.name ?? 'Maintenance Company'}</p>
                     <div className='h-8 mb-1 text-gray-400 text-xs' data-placeholder="true">[ Signature Placeholder ]</div>
                    <p className="text-[10px] border-t border-black pt-1">Authorised Signatory</p>
                </div>
             </div>

             {/* Footer */}
             <Separator className="my-2 border-black/50" />
             <div className="text-center text-[9px]">
                 Regd. Office: {companyDetails?.address ?? 'N/A'} Pan No. {companyDetails?.pan ?? 'N/A'}
             </div>
        </Card>
    );
};

// --- Component ---

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - i);
const months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
    { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
    { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' },
];

// --- React Query Functions ---

const fetchComplexes = async (): Promise<ComplexLookupDto[]> => {
    const { data } = await api.get<ComplexLookupDto[]>('/lookup/complexes');
    return data;
};

const fetchBuildings = async (complexId: string | null): Promise<BuildingLookupDto[]> => {
    if (!complexId) return [];
    const { data } = await api.get<BuildingLookupDto[]>(`/lookup/complexes/${complexId}/buildings`);
    return data;
};

const fetchUnits = async (buildingId: string | null): Promise<UnitLookupDto[]> => {
    if (!buildingId) return [];
    const { data } = await api.get<UnitLookupDto[]>(`/lookup/buildings/${buildingId}/units`);
    return data;
};

const generateBillMutationFn = async (params: { unitId: string; year: number; month: number }): Promise<BillDto> => {
    const { data } = await api.post<BillDto>(`/billing/generate`, null, { params });
    return data;
};


export default function StaffGenerateBillPage() {
  const [selectedComplexId, setSelectedComplexId] = useState<string | undefined>(undefined);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | undefined>(undefined);
  const [selectedUnitId, setSelectedUnitId] = useState<string | undefined>(undefined);
  const [generatedBill, setGeneratedBill] = useState<BillDto | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  // Default to previous month (adjust month index for JS Date)
  const [selectedMonth, setSelectedMonth] = useState<number>(() => getMonth(subMonths(new Date(), 1)) + 1);


  // --- React Query Data Fetching ---
   const { data: complexes = [], isLoading: isLoadingComplexes } = useQuery<ComplexLookupDto[]>({
       queryKey: ['complexesLookup'], // Use lookup key
       queryFn: fetchComplexes,
       staleTime: Infinity, // Complexes rarely change
   });

   const { data: buildings = [], isLoading: isLoadingBuildings } = useQuery<BuildingLookupDto[]>({
       queryKey: ['buildingsLookup', selectedComplexId], // Use lookup key, depend on complex
       queryFn: () => fetchBuildings(selectedComplexId || null),
       enabled: !!selectedComplexId, // Only fetch when complex is selected
       staleTime: 1000 * 60 * 5, // Cache for 5 mins
   });

   const { data: units = [], isLoading: isLoadingUnits } = useQuery<UnitLookupDto[]>({
       queryKey: ['unitsLookup', selectedBuildingId], // Use lookup key, depend on building
       queryFn: () => fetchUnits(selectedBuildingId || null),
       enabled: !!selectedBuildingId, // Only fetch when building is selected
       staleTime: 1000 * 60, // Cache for 1 min
   });

   // --- Mutation for Bill Generation ---
    const billGenerationMutation = useMutation({
        mutationFn: generateBillMutationFn,
        onSuccess: (data) => {
            setGeneratedBill(data);
            setGenerationError(null);
            toast({ title: "Bill Preview Generated", description: `Preview for Unit ${data.unitDetails?.number} for ${months.find(m=>m.value === selectedMonth)?.label} ${selectedYear} is ready.` });
        },
        onError: (error: any) => {
            const errorMsg = error.response?.data?.message || error.message || "An unexpected error occurred during bill calculation.";
            console.error("Bill generation failed:", error);
            setGenerationError(errorMsg);
            setGeneratedBill(null);
            toast({ title: "Calculation Failed", description: errorMsg, variant: "destructive" });
        },
    });


   // Reset dependent selections
   useEffect(() => {
       setSelectedBuildingId(undefined);
       setSelectedUnitId(undefined);
       setGeneratedBill(null);
       setGenerationError(null);
   }, [selectedComplexId]);

   useEffect(() => {
       setSelectedUnitId(undefined);
       setGeneratedBill(null);
       setGenerationError(null);
   }, [selectedBuildingId]);

   useEffect(() => {
       setGeneratedBill(null);
       setGenerationError(null);
   }, [selectedUnitId, selectedMonth, selectedYear]);


  const handleGenerateBillPreview = () => {
    if (!selectedUnitId || !selectedMonth || !selectedYear) {
      toast({ title: "Selection Required", description: "Please select a complex, building, unit, month, and year.", variant: "destructive" });
      return;
    }
    setGeneratedBill(null); // Clear previous preview
    setGenerationError(null);

    billGenerationMutation.mutate({ unitId: selectedUnitId, year: selectedYear, month: selectedMonth });
  };

    const handleExportPdf = () => {
        if (!generatedBill) return;
        toast({ title: "Export PDF (Not Implemented)", description: "Functionality to generate PDF bill needs to be added." });
        // TODO: Implement PDF generation/download, potentially via backend endpoint
        console.log("Exporting Bill as PDF:", generatedBill);
    };

    const handlePrintBill = () => {
        if (!generatedBill) return;
        let printStylesLink = document.getElementById('print-styles') as HTMLLinkElement;
        if (!printStylesLink) {
            printStylesLink = document.createElement('link');
            printStylesLink.id = 'print-styles';
            printStylesLink.rel = 'stylesheet';
            printStylesLink.href = '/print-styles.css';
            printStylesLink.media = 'print';
            document.head.appendChild(printStylesLink);
        }
        setTimeout(() => {
            const previewElement = document.getElementById('bill-preview-content');
            if (!previewElement) {
                console.error("Print Error: Could not find bill content element.");
                toast({ title: "Print Error", description: "Could not find bill content.", variant: "destructive"});
                return;
            }
            window.print();
        }, 500);
    };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <FileText /> Generate Bill
        </h1>
         <Button variant="outline" asChild>
             <Link href="/staff/dashboard">
                 <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
             </Link>
         </Button>
      </div>
      <p className="text-muted-foreground no-print">
        Select a unit and billing period (month/year) to calculate and preview its maintenance bill.
      </p>

      <Card className="no-print">
        <CardHeader>
          <CardTitle>Selection Criteria</CardTitle>
          <CardDescription>Choose the complex, building, unit, and billing period.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
             <div className="space-y-1">
                 <Label htmlFor="complex-select">Complex</Label>
                 <Select
                     value={selectedComplexId}
                     onValueChange={setSelectedComplexId}
                     disabled={isLoadingComplexes}
                 >
                     <SelectTrigger id="complex-select">
                         <SelectValue placeholder={isLoadingComplexes ? "Loading..." : "Select Complex..."} />
                     </SelectTrigger>
                     <SelectContent>
                         {complexes.map(complex => (
                             <SelectItem key={complex.id} value={complex.id}>
                                 {complex.name}
                             </SelectItem>
                         ))}
                     </SelectContent>
                 </Select>
             </div>

             <div className="space-y-1">
                 <Label htmlFor="building-select">Building</Label>
                 <Select
                    value={selectedBuildingId}
                    onValueChange={setSelectedBuildingId}
                    disabled={!selectedComplexId || isLoadingBuildings}
                 >
                     <SelectTrigger id="building-select">
                         <SelectValue placeholder={!selectedComplexId ? "Select Complex First" : isLoadingBuildings ? "Loading..." : "Select Building..."} />
                     </SelectTrigger>
                     <SelectContent>
                         {buildings.map(building => (
                             <SelectItem key={building.id} value={building.id}>
                                 {building.name} {building.type ? `(${building.type})` : ''}
                             </SelectItem>
                         ))}
                     </SelectContent>
                 </Select>
             </div>

              <div className="space-y-1">
                 <Label htmlFor="unit-select">Unit / Wing</Label>
                 <Select
                    value={selectedUnitId}
                    onValueChange={setSelectedUnitId}
                    disabled={!selectedBuildingId || isLoadingUnits}
                 >
                     <SelectTrigger id="unit-select">
                         <SelectValue placeholder={!selectedBuildingId ? "Select Building First" : isLoadingUnits ? "Loading..." : "Select Unit/Wing..."} />
                     </SelectTrigger>
                     <SelectContent>
                         {units.length > 0 ? units.map(unit => (
                             <SelectItem key={unit.id} value={unit.id}>
                                 {unit.number} {unit.residentName ? `(${unit.residentName})` : '(Vacant?)'}
                             </SelectItem>
                         )) : <SelectItem value="-" disabled>No units found</SelectItem>}
                     </SelectContent>
                 </Select>
             </div>

             <div className="space-y-1">
                <Label htmlFor="month-select">Billing Month</Label>
                <Select
                    value={selectedMonth.toString()}
                    onValueChange={(value) => setSelectedMonth(parseInt(value))}
                >
                    <SelectTrigger id="month-select">
                        <SelectValue placeholder="Select Month..." />
                    </SelectTrigger>
                    <SelectContent>
                        {months.map(month => (
                            <SelectItem key={month.value} value={month.value.toString()}>
                                {month.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
             </div>

             <div className="space-y-1">
                <Label htmlFor="year-select">Billing Year</Label>
                <Select
                    value={selectedYear.toString()}
                    onValueChange={(value) => setSelectedYear(parseInt(value))}
                >
                    <SelectTrigger id="year-select">
                        <SelectValue placeholder="Select Year..." />
                    </SelectTrigger>
                    <SelectContent>
                        {years.map(year => (
                            <SelectItem key={year} value={year.toString()}>
                                {year}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
             </div>
          </div>

        </CardContent>
         <CardFooter>
            <Button onClick={handleGenerateBillPreview} disabled={billGenerationMutation.isPending || !selectedUnitId}>
              {billGenerationMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating Preview...</span>
                </div>
              ) : (
                'Generate Bill Preview'
              )}
            </Button>
         </CardFooter>
      </Card>

      {/* Bill Preview Section */}
       {generationError && !generatedBill && (
            <Card className="border-destructive bg-destructive/10 no-print">
                <CardHeader>
                     <CardTitle className="text-destructive flex items-center gap-2"><AlertCircle/> Error Generating Bill</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-destructive">{generationError}</p>
                </CardContent>
            </Card>
        )}
      {generatedBill && (
        <Card>
          <CardHeader className="flex flex-row justify-between items-center no-print">
             <CardTitle>Bill Preview for Unit {generatedBill.unitDetails?.number} ({months.find(m=>m.value === selectedMonth)?.label} {selectedYear})</CardTitle>
             <div className="flex gap-2">
                <Button variant="outline" onClick={handlePrintBill}>
                    <Printer className="mr-2 h-4 w-4" /> Print Bill
                </Button>
                <Button onClick={handleExportPdf} disabled>
                    <Download className="mr-2 h-4 w-4" /> Export as PDF
                </Button>
             </div>
          </CardHeader>
          <CardContent>
              <BillPreview bill={generatedBill} />
          </CardContent>
        </Card>
      )}

    </div>
  );
}
