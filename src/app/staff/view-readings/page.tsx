'use client';
// @ts-nocheck

import { useState, useMemo, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Badge } from "@/components/ui/badge";
import { cn } from '@/lib/utils';
import { format, parseISO, isValid, startOfDay, endOfDay } from 'date-fns';
import { CalendarIcon, Filter, Zap, AlertTriangle, X, Building, MapPin, Loader2 } from 'lucide-react';
import type { DateRange } from "react-day-picker";
import type { MeterDto, MeterReadingDto } from '@/types/dto'; // Import DTO types
import { api } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'; // Import Card components

// --- React Query Functions ---

const fetchAllMeters = async (): Promise<MeterDto[]> => {
  console.log("Fetching all meters for filter...");
  const { data } = await api.get<MeterDto[]>('/meters');
  console.log(`Fetched ${data.length} meters.`);
  // Add an "All Meters" option for the filter dropdown
  return [{ id: 'all', locationDescription: 'All Meters', type: 'UNIT' /* Placeholder */ }, ...data];
};

// Define the expected structure of the Page object from the backend
interface Page<T> {
    content: T[];
    totalPages: number;
    totalElements: number;
    size: number;
    number: number; // Current page number (0-based)
    // Add other Page fields if needed (first, last, etc.)
}

const fetchReadings = async (params: {
    meterId?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    flagged?: boolean | null;
    page?: number;
    size?: number;
}): Promise<Page<MeterReadingDto>> => { // Return the Page object
   console.log("Fetching readings with params:", params);
   const queryParams = new URLSearchParams();
   if (params.meterId && params.meterId !== 'all') queryParams.append('meterId', params.meterId);
   if (params.startDate) queryParams.append('startDate', params.startDate);
   if (params.endDate) queryParams.append('endDate', params.endDate);
   if (params.flagged !== null && params.flagged !== undefined) queryParams.append('flagged', String(params.flagged)); // Send boolean as string
   if (params.page !== undefined) queryParams.append('page', params.page.toString());
   if (params.size !== undefined) queryParams.append('size', params.size.toString());

    // Call the new search endpoint
    const { data } = await api.get<Page<MeterReadingDto>>(`/meter-readings/search?${queryParams.toString()}`);

    console.log(`Fetched ${data.content.length} readings (Page ${data.number + 1}/${data.totalPages}, Total: ${data.totalElements}).`);
    return data;
};


export default function StaffViewReadingsPage() {
  const [filterMeterId, setFilterMeterId] = useState<string>('all');
  const [filterDateRange, setFilterDateRange] = useState<DateRange | undefined>(undefined);
  const [filterFlagged, setFilterFlagged] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Fetch meters for the filter dropdown
  const { data: metersFilter = [], isLoading: isLoadingMeters, error: metersError } = useQuery<MeterDto[]>({
    queryKey: ['allMetersForFilter'],
    queryFn: fetchAllMeters,
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Fetch readings based on filters
   const queryParams = useMemo(() => ({
        meterId: filterMeterId !== 'all' ? filterMeterId : null,
        startDate: filterDateRange?.from ? format(startOfDay(filterDateRange.from), "yyyy-MM-dd'T'HH:mm:ss") : null,
        endDate: filterDateRange?.to ? format(endOfDay(filterDateRange.to), "yyyy-MM-dd'T'HH:mm:ss") : null,
        flagged: filterFlagged ? true : null,
        page: currentPage,
        size: pageSize,
    }), [filterMeterId, filterDateRange, filterFlagged, currentPage, pageSize]);


   const { data: pageData, isLoading: isLoadingReadings, error: readingsError, refetch } = useQuery<Page<MeterReadingDto>>({
        queryKey: ['readings', queryParams], // Query key includes filters
        queryFn: () => fetchReadings(queryParams),
        // keepPreviousData: true, // Keep previous data while loading new page/filters
    });

   // Extract readings and pagination info from pageData
   const readings = pageData?.content ?? [];
   const totalPages = pageData?.totalPages ?? 0;
   const totalElements = pageData?.totalElements ?? 0;


   // Refetch readings when filters change (handled by React Query based on queryKey)
   // useEffect(() => {
   //     refetch(); // Not strictly needed if keepPreviousData is false, but good for clarity
   // }, [queryParams, refetch]);

   // Reset page number when filters (other than page) change
    useEffect(() => {
        setCurrentPage(0); // Reset to first page when filters change
    }, [filterMeterId, filterDateRange, filterFlagged, pageSize]);


  const clearFilters = () => {
    setFilterMeterId('all');
    setFilterDateRange(undefined);
    setFilterFlagged(false);
    setCurrentPage(0); // Also reset page when clearing filters
  };

  const handlePageChange = (newPage: number) => {
        if (newPage >= 0 && newPage < totalPages) {
            setCurrentPage(newPage);
        }
    };


  const getIconForMeterType = (type: MeterDto['type'] | undefined) => {
    if (!type) return <Zap className="h-4 w-4 text-muted-foreground mr-2" />;
    switch (type) {
      case 'UNIT': return <Building className="h-4 w-4 text-muted-foreground mr-2" />;
      case 'BUILDING_COMMON': return <Building className="h-4 w-4 text-muted-foreground mr-2" />;
      case 'COMPLEX_COMMON': return <MapPin className="h-4 w-4 text-muted-foreground mr-2" />;
      default: return <Zap className="h-4 w-4 text-muted-foreground mr-2" />;
    }
  }

  const displayReadings = readings; // Already paginated by backend

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">View Meter Readings</h1>

      {/* Filters Section */}
      <div className="flex flex-wrap items-center gap-4 p-4 border rounded-md bg-card">
          <h3 className="text-lg font-semibold mr-4 flex items-center gap-2"><Filter className="h-5 w-5"/> Filters</h3>
         <Select value={filterMeterId} onValueChange={setFilterMeterId} disabled={isLoadingMeters}>
            <SelectTrigger className="w-full md:w-[300px]">
               <SelectValue placeholder="Filter by Meter" />
             </SelectTrigger>
            <SelectContent>
              {isLoadingMeters ? (
                 <SelectItem value="loading" disabled>Loading meters...</SelectItem>
               ) : metersError ? (
                  <SelectItem value="error" disabled>Error loading meters</SelectItem>
               ) : (
                 metersFilter.map(meter => (
                    <SelectItem key={meter.id} value={meter.id}>
                        <div className="flex items-center gap-2">
                           {getIconForMeterType(meter.type)}
                           <span>{meter.locationDescription} {meter.id !== 'all' ? `(${meter.id})` : ''}</span>
                        </div>
                    </SelectItem>
                  ))
               )}
            </SelectContent>
         </Select>

         <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full justify-start text-left font-normal md:w-[280px]",
                  !filterDateRange && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {filterDateRange?.from ? (
                  filterDateRange.to ? (
                    <>
                      {format(filterDateRange.from, "LLL dd, y")} -{" "}
                      {format(filterDateRange.to, "LLL dd, y")}
                    </>
                  ) : (
                    format(filterDateRange.from, "LLL dd, y")
                  )
                ) : (
                  <span>Filter by Date Range</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={filterDateRange?.from}
                selected={filterDateRange}
                onSelect={setFilterDateRange}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>

           <Button
              variant={filterFlagged ? "destructive" : "outline"}
              onClick={() => setFilterFlagged(!filterFlagged)}
              className="w-full md:w-auto"
            >
              <AlertTriangle className="mr-2 h-4 w-4"/>
              {filterFlagged ? "Showing Flagged Only" : "Show Flagged Only"}
            </Button>

           {(filterMeterId !== 'all' || filterDateRange || filterFlagged) && (
             <Button variant="ghost" onClick={clearFilters} className="text-muted-foreground w-full md:w-auto">
                <X className="mr-2 h-4 w-4"/> Clear Filters
              </Button>
           )}
      </div>


      {/* Readings Table */}
      <div className="rounded-md border">
         {isLoadingReadings && !pageData ? ( // Show loader only on initial load
             <div className="p-4 text-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin inline mr-2" /> Loading readings...</div>
         ) : readingsError ? (
             <div className="p-4 text-center text-destructive">Error loading readings. Please try adjusting filters or try again later.</div>
         ) : (
            <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Meter Location</TableHead>
                    <TableHead>Meter ID</TableHead>
                    <TableHead>Reading (kWh)</TableHead>
                    <TableHead>Reading Date</TableHead>
                    <TableHead>Period</TableHead> {/* New Column */}
                    <TableHead>Entered By</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Notes</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {displayReadings.length > 0 ? (
                    displayReadings.map((reading) => (
                        <TableRow key={reading.id} className={cn(reading.flagged && "bg-destructive/10 hover:bg-destructive/20")}>
                        <TableCell className="font-medium flex items-center gap-2">
                            {getIconForMeterType(reading.meterType)}
                            {reading.meterLocationDescription}
                        </TableCell>
                        <TableCell className="text-muted-foreground font-mono">{reading.meterId}</TableCell>
                         <TableCell>{(typeof reading.readingValue === 'string' ? parseFloat(reading.readingValue) : reading.readingValue)?.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2})}</TableCell>
                         <TableCell>{isValid(parseISO(reading.readingDate)) ? format(parseISO(reading.readingDate), 'PPp') : 'Invalid Date'}</TableCell>
                         <TableCell className="text-xs text-muted-foreground">
                           {reading.readingMonth && reading.readingYear ? `${reading.readingMonth}/${reading.readingYear}` : '-'}
                         </TableCell> {/* New Cell */}
                         <TableCell>{reading.enteredByUserName || reading.enteredByUserId || 'N/A'}</TableCell>
                        <TableCell>
                            {reading.flagged && (
                                <Badge variant="destructive">
                                    <AlertTriangle className="mr-1 h-3 w-3"/> Flagged
                                </Badge>
                            )}
                            {!reading.flagged && (
                                <Badge variant="secondary">Normal</Badge>
                            )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{reading.notes || '-'}</TableCell>
                        </TableRow>
                    ))
                    ) : (
                    <TableRow>
                        <TableCell colSpan={8} className="h-24 text-center"> {/* Adjusted Colspan */}
                        No readings found matching your filters.
                        </TableCell>
                    </TableRow>
                    )}
                </TableBody>
            </Table>
         )}
      </div>
      {/* Pagination Controls */}
       {totalPages > 1 && (
           <div className="flex items-center justify-end space-x-2 py-4">
              <span className="text-sm text-muted-foreground">
                 Page {currentPage + 1} of {totalPages} ({totalElements} items)
              </span>
               <Button
                   variant="outline"
                   size="sm"
                   onClick={() => handlePageChange(currentPage - 1)}
                   disabled={currentPage === 0 || isLoadingReadings}
               >
                   Previous
               </Button>
               <Button
                   variant="outline"
                   size="sm"
                   onClick={() => handlePageChange(currentPage + 1)}
                   disabled={currentPage >= totalPages - 1 || isLoadingReadings}
               >
                   Next
               </Button>
           </div>
       )}
    </div>
  );
}
