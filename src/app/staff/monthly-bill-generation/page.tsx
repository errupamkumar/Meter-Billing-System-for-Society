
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
import { Input } from '@/components/ui/input';
import { toast } from '@/hooks/use-toast';
import { FileText, Loader2, AlertCircle, Settings, ArrowLeft, Download, Printer, Building as BuildingIcon, User, Home, Maximize, Eye, PlayCircle, CalendarCog } from 'lucide-react';
import type { BillDto, BillDetailsLineItemDto, UnitBillingStatusDto, BillItemConfigDto as BackendBillItemConfigDto } from '@/types/dto';
import type { ComplexLookupDto, BuildingLookupDto, UnitLookupDto } from '@/types/dto/lookup';
import Link from 'next/link';
import { format, parseISO, isValid, getYear, getMonth, subMonths } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { BillPreview } from '@/app/staff/generate-bills/page'; 


// --- Helper Functions & Constants ---
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - i);
const months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
    { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
    { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' },
];

// --- Page Component ---
export default function MonthlyBillGenerationPage() {
  const [selectedComplexId, setSelectedComplexId] = useState<string | undefined>(undefined);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [meterType, setMeterType] = useState<'SqFt' | 'Watt'>('SqFt');
  const [selectedMonth, setSelectedMonth] = useState<number>(() => getMonth(subMonths(new Date(), 1)) + 1);
  const [lastGeneratedBill, setLastGeneratedBill] = useState<BillDto | null>(null);
  const [currentMeterReading, setCurrentMeterReading] = useState<string>('');
  const [totalComplexSqFt, setTotalComplexSqFt] = useState<number | null>(null);
  const [totalComplexWatt, setTotalComplexWatt] = useState<number | null>(null);
  const [lastMeterReading, setLastMeterReading] = useState<string>('');
  const [totalElectricityBillAmount, setTotalElectricityBillAmount] = useState<string>('');
  const [totalElectricityAmount, setTotalElectricityAmount] = useState<string>('');
  const [billConfigItems, setBillConfigItems] = useState<{ id: string; description: string; }[]>([]); 

  const [totalDieselConsumption, setTotalDieselConsumption] = useState<string>('');
  const [dieselCostPerUnit, setDieselCostPerUnit] = useState<string>('');

  const [totalWaterConsumption, setTotalWaterConsumption] = useState<string>('');
  const [waterCostPerUnit, setWaterCostPerUnit] = useState<string>('');
  const [selectedBillConfigItems, setSelectedBillConfigItems] = useState<Set<string>>(new Set());

  // Fetch list of complexes for the complex selector
  const { data: complexes, isLoading: isLoadingComplexes } = useQuery<ComplexLookupDto[]>({
    queryKey: ['complexesLookup'],
    queryFn: () => api.get('/lookup/complexes').then(res => res.data),
  });

  // Fetch bill configuration items applicable for the selected complex and period
  const { data: billConfigItemsData, isLoading: isLoadingBillConfigItems } = useQuery<{ id: string; description: string; }[]>({
    queryKey: ['billConfigItems', selectedComplexId, selectedYear, selectedMonth],
    queryFn: () => api.get(`/api/bill-configs?complexId=${selectedComplexId}&year=${selectedYear}&month=${selectedMonth}`).then(res => res.data),
    enabled: !!selectedComplexId && !!selectedYear && !!selectedMonth,
  });

  useEffect(() => {
    if (billConfigItemsData) {
 setBillConfigItems(billConfigItemsData);
      // Auto-select some by default (adjust as needed based on backend response)
      // For now, auto-select all fetched items
      setSelectedBillConfigItems(new Set(billConfigItemsData.map(item => item.id)));
    } else {
      setBillConfigItems([]);
      setSelectedBillConfigItems(new Set());
    }
  }, [selectedComplexId, selectedYear, selectedMonth]);

  useEffect(() => {
    if (selectedComplexId) {
      // Fetch total complex Sq Ft
      api.get(`/api/complexes/${selectedComplexId}/total-sqft`)
        .then(response => setTotalComplexSqFt(response.data))
        .catch(error => {
          console.error('Error fetching total complex sqft:', error);
        });
      // Fetch total complex Watt
      api.get(`/api/complexes/${selectedComplexId}/total-watt`)
        .then(response => setTotalComplexWatt(response.data))
        .catch(error => {
          console.error('Error fetching total complex watt:', error);
        });
    }
  }, [selectedComplexId]);

  // Fetch last meter reading
  const { data: lastMeterReadingData, isLoading: isLoadingLastMeterReading } = useQuery<string>({
    queryKey: ['lastMeterReading', selectedComplexId, selectedYear, selectedMonth],
    queryFn: () => api.get(`/api/billing/last-meter-reading?complexId=${selectedComplexId}&year=${selectedYear}&month=${selectedMonth}`).then(res => res.data),
    enabled: !!selectedComplexId && !!selectedYear && !!selectedMonth,
  });
  useEffect(() => {
    setLastMeterReading(lastMeterReadingData ?? '');
  }, [lastMeterReadingData]);

  const calculatedRate = useMemo(() => {
    const totalAmount = parseFloat(totalElectricityAmount);
    if (isNaN(totalAmount) || totalAmount <= 0) return '';

    let denominator = 0;

    if (meterType === 'SqFt') {
 denominator = totalComplexSqFt || 0;
    } else { // meterType === 'Watt'
 denominator = totalComplexWatt || 0;
    }
    
    if (denominator > 0) {
      return (totalAmount / denominator).toFixed(2);
    }
    return '0.00'; // Return '0.00' if denominator is zero or less
  }, [totalElectricityAmount, meterType, totalComplexSqFt, totalComplexWatt]);

  // Calculate Meter Reading Difference
  const meterReadingDifference = useMemo(() => {
    const current = parseFloat(currentMeterReading);
    const last = parseFloat(lastMeterReading);
    if (!isNaN(current) && !isNaN(last) && current >= last) {
 return (current - last).toFixed(2);
    }
 return '';
  }, [selectedComplexId, selectedYear, selectedMonth]);

  // Calculate Total Electricity Bill Amount (Based on Rate and Denominator - though the input is for total amount directly)
  // This memo is kept to potentially calculate total amount from rate and denominator if the input field is changed to display calculated value
  const totalElectricityBillAmountCalculated = useMemo(() => {
    const rate = parseFloat(calculatedRate);
    let denominator = 0;

    if (meterType === 'SqFt') {
      denominator = totalComplexSqFt || 0;
    } else { // meterType === 'Watt'
      denominator = totalComplexWatt || 0;
    }

    if (!isNaN(rate) && denominator > 0) {
      return (rate * denominator).toFixed(2);
    }
    return '';
  }, [totalElectricityAmount, meterType, totalComplexSqFt, totalComplexWatt]);

  // Calculate Total Diesel Cost
  const totalDieselCost = useMemo(() => {
    const consumption = parseFloat(totalDieselConsumption);
    const rate = parseFloat(dieselCostPerUnit);
    if (!isNaN(consumption) && !isNaN(rate)) {
      return (consumption * rate).toFixed(2);
    }
    return '';
  }, [totalDieselConsumption, dieselCostPerUnit]);

  // Calculate Total Water Cost
  const totalWaterCost = useMemo(() => {
    const consumption = parseFloat(totalWaterConsumption);
    const rate = parseFloat(waterCostPerUnit);
    if (!isNaN(consumption) && !isNaN(rate)) {
      return (consumption * rate).toFixed(2);
    }
    return '';
  }, [totalWaterConsumption, waterCostPerUnit]);

  const handleGenerateBill = () => {
    // TODO: Implement bill generation logic
    console.log('Generating Bill:', {
      selectedComplexId,
      selectedYear,
      selectedMonth,
      lastMeterReading,
      currentMeterReading,
      totalElectricityAmount,
      selectedBillConfigItems: Array.from(selectedBillConfigItems),
    });
    // Placeholder: Simulate successful generation and show a preview
    setLastGeneratedBill({
        id: 'dummy-bill-1',
        billNumber: 'MB-2023-12-001',
        billingPeriod: `${months.find(m => m.value === selectedMonth)?.label} ${selectedYear}`,
        issueDate: new Date().toISOString(),
        dueDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString(),
        totalAmount: 150.75,
        balanceDue: 150.75,
        status: 'GENERATED',
        unitId: 'dummy-unit-id',
        unitDetails: { id: 'dummy-unit-id', number: '101' },
        billDetailsLineItems: [
            { id: 'line1', description: 'Electricity Consumption', amount: 100.50, billId: 'dummy-bill-1' },
            { id: 'line2', description: 'Service Fee', amount: 25.00, billId: 'dummy-bill-1' },
            { id: 'line3', description: 'Maintenance Charge', amount: 25.25, billId: 'dummy-bill-1' },
        ],
        payments: [],
        pdfUrl: null,
        isOverdue: false,
        complexId: selectedComplexId || '',
        complexName: complexes.find(c => c.id === selectedComplexId)?.name || 'Unknown Complex',
        residentName: 'John Doe', // Placeholder
    });
    toast({
      title: 'Bill Generation Initiated',
      description: 'Monthly bill generation process started.',
    });
  };

  const handleToggleBillConfigItem = (id: string) => {
    setSelectedBillConfigItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handlePrintBill = () => {
    if (!lastGeneratedBill) return;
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
            toast({ title: "Print Error", description: "Could not find bill content.", variant: "destructive"});
            return;
        }
        window.print();
    }, 500);
};

const handleExportPdf = async () => {
    if (!lastGeneratedBill) return;
    const element = document.getElementById('bill-preview-content');
    if (!element) { toast({ title: "Export Error", description: "Bill preview content not found.", variant: "destructive" }); return; }
    if (typeof window !== 'undefined') {
        try {
            const html2pdfModule = await import('html2pdf.js');
            const html2pdf = html2pdfModule.default;
            const opt = { margin: 0.5, filename: `MonthlyBill-${lastGeneratedBill.billNumber}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }};
            toast({ title: "Generating PDF..."});
            html2pdf().from(element).set(opt).save()
              .then(() => toast({ title: "PDF Exported"}))
              .catch((err:any) => toast({ title: "PDF Export Failed", description: err.message, variant: "destructive" }));
        } catch (error) { toast({ title: "Export Error", description: "PDF lib error.", variant: "destructive"});}
    }
};

  const isProcessing = false; // Placeholder for loading state

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <h1 className="text-3xl font-bold flex items-center gap-2"><CalendarCog /> Monthly Bill Generation</h1>
         <Button variant="outline" asChild><Link href="/staff/dashboard"><ArrowLeft className="mr-2 h-4 w-4" /> Back</Link></Button>
      </div>
      <p className="text-muted-foreground no-print">Generate bills for all selected units in a complex for a specific month and year.</p>
      <Card className="no-print">
        <CardHeader>
            <CardTitle>Billing Period & Scope</CardTitle>
            
            <CardDescription>Select the complex and the billing period.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
             <div className="space-y-1">
                 <Label htmlFor="complex-select-monthly">Complex {isLoadingComplexes ? <Loader2 className="h-4 w-4 animate-spin inline-block ml-2" /> : ''}</Label>
                 <Select value={selectedComplexId} onValueChange={setSelectedComplexId} disabled={isLoadingComplexes || isProcessing}>
                     <SelectTrigger id="complex-select-monthly"><SelectValue placeholder={isLoadingComplexes ? "Loading..." : "Select Complex..."} /></SelectTrigger>
 <SelectContent>
 {isLoadingComplexes ? (
 <SelectItem value="loading" disabled>Loading...</SelectItem>
 ) : (complexes || []).map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
 </SelectContent>
                 </Select>
             </div>
             <div className="space-y-1">
                <Label htmlFor="month-select-monthly">Billing Month</Label>
                <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))} disabled={isProcessing}>
                    <SelectTrigger id="month-select-monthly"><SelectValue /></SelectTrigger>
                    <SelectContent>{months.map(m => <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>)}</SelectContent>
                </Select>
             </div>
             <div className="space-y-1">
                <Label htmlFor="year-select-monthly">Billing Year</Label>
                <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))} disabled={isProcessing}>
                    <SelectTrigger id="year-select-monthly"><SelectValue /></SelectTrigger>
                    <SelectContent>{years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
                </Select>
             </div>
        </CardContent>
      </Card>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="no-print">
          <CardHeader>
              <CardTitle>Meter Readings</CardTitle>
              <CardDescription>Enter the current and last meter readings for the complex and the electricity rate.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
              {/* Toggle for Calculation Basis */}
              <div className="flex gap-2 mb-4">
                <Button variant={meterType === 'SqFt' ? 'default' : 'outline'} onClick={() => setMeterType('SqFt')}>Sq Ft</Button>
                <Button variant={meterType === 'Watt' ? 'default' : 'outline'} onClick={() => setMeterType('Watt')}>Watt</Button>
              </div>
               {/* Last Meter Reading Input */}
               <div className="space-y-1"><Label htmlFor="last-meter-reading">Last Meter Reading</Label><Input id="last-meter-reading" type="number" value={lastMeterReading} onChange={(e) => setLastMeterReading(e.target.value)} placeholder="Auto-fetched (Editable)" disabled={!selectedComplexId || isProcessing} /></div>
               {/* Current Meter Reading Input */}
               <div className="space-y-1"><Label htmlFor="current-meter-reading">Current Meter Reading</Label><Input id="current-meter-reading" type="number" value={currentMeterReading} onChange={(e) => setCurrentMeterReading(e.target.value)} placeholder="Enter current reading" disabled={!selectedComplexId || isProcessing} min={lastMeterReading ? parseFloat(lastMeterReading) : 0}/></div>
               {/* Calculated Rate Input */}
               <div className="space-y-1"><Label htmlFor="electricity-rate">{meterType === 'SqFt' ? 'Rate per Sq Ft ($)' : 'Rate per Watt ($)'}</Label><Input id="electricity-rate" type="number" value={calculatedRate} readOnly disabled /></div>

               <div className="space-y-1">
                 <Label htmlFor="total-electricity-bill-amount">Total Electricity Bill Amount ($)</Label>
                 <Input id="total-electricity-bill-amount" type="number" value={totalElectricityAmount} readOnly disabled />
               </div>
          </CardContent>
        </Card>

       <Card className="no-print">
          <CardHeader>
              <CardTitle>Diesel Consumption</CardTitle>
              <CardDescription>Enter the total diesel consumption and cost per unit for the complex.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="total-diesel-consumption">Total Diesel Consumption</Label>
              <Input id="total-diesel-consumption" type="number" value={totalDieselConsumption} onChange={(e) => setTotalDieselConsumption(e.target.value)} placeholder="Enter consumption" disabled={!selectedComplexId || isProcessing} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="diesel-cost-per-unit">Cost per Unit ($)</Label>
              <Input id="diesel-cost-per-unit" type="number" value={dieselCostPerUnit} onChange={(e) => setDieselCostPerUnit(e.target.value)} placeholder="Enter cost per unit" disabled={!selectedComplexId || isProcessing} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="total-diesel-cost">Total Diesel Cost ($)</Label>
              <Input id="total-diesel-cost" type="number" value={totalDieselCost} readOnly disabled />
            </div>
          </CardContent>
        </Card>

       <Card className="no-print">
          <CardHeader>
              <CardTitle>Water Charges</CardTitle>
              <CardDescription>Enter the total water consumption and cost per unit for the complex.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="total-water-consumption">Total Water Consumption</Label>
              <Input id="total-water-consumption" type="number" value={totalWaterConsumption} onChange={(e) => setTotalWaterConsumption(e.target.value)} placeholder="Enter consumption" disabled={!selectedComplexId || isProcessing} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="water-cost-per-unit">Cost per Unit ($)</Label>
              <Input id="water-cost-per-unit" type="number" value={waterCostPerUnit} onChange={(e) => setWaterCostPerUnit(e.target.value)} placeholder="Enter cost per unit" disabled={!selectedComplexId || isProcessing} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="total-water-cost">Total Water Cost ($)</Label>
              <Input id="total-water-cost" type="number" value={totalWaterCost} readOnly disabled />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="no-print">
        <CardHeader>
          <CardTitle>Bill Configuration Items</CardTitle>
          <CardDescription>Select the applicable bill items for this billing period.</CardDescription>
        </CardHeader>
        <CardContent>
          {billConfigItems.length === 0 && !selectedComplexId && (
            <p className="text-muted-foreground">Select a complex to view applicable bill items.</p>
          )}
          {selectedComplexId && billConfigItems.length === 0 && (
            <p className="text-muted-foreground">No applicable bill items found for this complex and period.</p>
          )}
          <div className="space-y-2">
            {billConfigItems.map((item) => (
              <div key={item.id} className="flex items-center space-x-2">
                <Checkbox id={`item-${item.id}`} checked={selectedBillConfigItems.has(item.id)} onCheckedChange={() => handleToggleBillConfigItem(item.id)} disabled={isProcessing} />
                <Label htmlFor={`item-${item.id}`}>{item.description}</Label>
              </div>
            ))}
          </div>
        </CardContent>
        <CardFooter>
                    <div className="space-y-1">
                        <Button onClick={handleGenerateBill} disabled={!selectedComplexId || isProcessing}>
                            {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlayCircle className="mr-2 h-4 w-4" />}
                            Generate Bills
                        </Button>
                    </div>
                </CardFooter>
 </Card>

      {lastGeneratedBill && (
        <Card>
          <CardHeader className="flex flex-row justify-between items-center no-print">
             <CardTitle>Last Generated Bill Preview: Unit {lastGeneratedBill.unitDetails?.number}</CardTitle>
             <div className="flex gap-2">
                <Button variant="outline" onClick={handlePrintBill}><Printer className="mr-2 h-4 w-4" /> Print</Button>
                <Button onClick={handleExportPdf}><Download className="mr-2 h-4 w-4" /> Export PDF</Button>
             </div>
          </CardHeader>
          <CardContent><BillPreview bill={lastGeneratedBill} /></CardContent>
        </Card>
      )}
    </div>
  );
}
