'use client';

import { useState, useMemo } from 'react';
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
import { format, parseISO, isValid } from 'date-fns';
import { CalendarIcon, Filter, Building, AlertTriangle, X } from 'lucide-react';
import type { DateRange } from "react-day-picker";

// Mock data structure for readings (replace with API call)
interface MeterReading {
  id: string;
  apartmentId: string;
  apartmentNumber: string; // Denormalized
  readingValue: number;
  readingDate: string; // ISO date string
  enteredBy: string; // Staff name or ID
  notes?: string;
  flagged?: boolean; // Indicates potential issue
}

const mockReadings: MeterReading[] = [
  { id: 'r1', apartmentId: 'apt101', apartmentNumber: 'Apt 101', readingValue: 12050, readingDate: '2024-07-15T10:00:00Z', enteredBy: 'Bob Staff' },
  { id: 'r2', apartmentId: 'apt102', apartmentNumber: 'Apt 102', readingValue: 8765, readingDate: '2024-07-14T11:30:00Z', enteredBy: 'Eve Staff' },
  { id: 'r3', apartmentId: 'bldgB205', apartmentNumber: 'Building B, Apt 205', readingValue: 21340, readingDate: '2024-07-16T09:15:00Z', enteredBy: 'Bob Staff' },
   { id: 'r4', apartmentId: 'apt101', apartmentNumber: 'Apt 101', readingValue: 11900, readingDate: '2024-06-15T10:05:00Z', enteredBy: 'Bob Staff', flagged: true, notes: "Reading lower than previous month." }, // Flagged example
  { id: 'r5', apartmentId: 'apt102', apartmentNumber: 'Apt 102', readingValue: 8600, readingDate: '2024-06-14T11:35:00Z', enteredBy: 'Eve Staff' },
  // Add more mock data...
];

// Mock apartments for filtering (replace with API call)
const mockApartmentsFilter = [
   { id: 'all', number: 'All Apartments' },
   { id: 'apt101', number: 'Apt 101' },
   { id: 'apt102', number: 'Apt 102' },
   { id: 'bldgB205', number: 'Building B, Apt 205' },
];

export default function StaffViewReadingsPage() {
  const [readings] = useState<MeterReading[]>(mockReadings); // Replace with fetched data
  const [filterApartmentId, setFilterApartmentId] = useState<string>('all');
  const [filterDateRange, setFilterDateRange] = useState<DateRange | undefined>(undefined);
   const [filterFlagged, setFilterFlagged] = useState<boolean>(false);

  const filteredReadings = useMemo(() => {
    return readings.filter(reading => {
      const readingDate = parseISO(reading.readingDate);
      if (!isValid(readingDate)) return false; // Skip invalid dates

      const matchesApartment = filterApartmentId === 'all' || reading.apartmentId === filterApartmentId;

      let matchesDate = true;
      if (filterDateRange?.from && filterDateRange?.to) {
        matchesDate = readingDate >= filterDateRange.from && readingDate <= filterDateRange.to;
      } else if (filterDateRange?.from) {
         matchesDate = readingDate >= filterDateRange.from;
      } else if (filterDateRange?.to) {
         matchesDate = readingDate <= filterDateRange.to;
      }

      const matchesFlagged = !filterFlagged || reading.flagged === true;


      return matchesApartment && matchesDate && matchesFlagged;
    });
  }, [readings, filterApartmentId, filterDateRange, filterFlagged]);

   const clearFilters = () => {
       setFilterApartmentId('all');
       setFilterDateRange(undefined);
       setFilterFlagged(false);
     };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">View Meter Readings</h1>

      {/* Filters Section */}
      <div className="flex flex-wrap items-center gap-4 p-4 border rounded-md bg-card">
          <h3 className="text-lg font-semibold mr-4 flex items-center gap-2"><Filter className="h-5 w-5"/> Filters</h3>
         <Select value={filterApartmentId} onValueChange={setFilterApartmentId}>
            <SelectTrigger className="w-full md:w-[250px]">
               <SelectValue placeholder="Filter by Apartment" />
             </SelectTrigger>
            <SelectContent>
              {mockApartmentsFilter.map(apt => (
                <SelectItem key={apt.id} value={apt.id}>
                    <div className="flex items-center gap-2">
                       {apt.id !== 'all' && <Building className="h-4 w-4 text-muted-foreground" />}
                       {apt.number}
                    </div>
                </SelectItem>
              ))}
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

           {(filterApartmentId !== 'all' || filterDateRange || filterFlagged) && (
             <Button variant="ghost" onClick={clearFilters} className="text-muted-foreground w-full md:w-auto">
                <X className="mr-2 h-4 w-4"/> Clear Filters
              </Button>
           )}
      </div>


      {/* Readings Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Apartment</TableHead>
              <TableHead>Reading (kWh)</TableHead>
              <TableHead>Reading Date</TableHead>
              <TableHead>Entered By</TableHead>
               <TableHead>Status</TableHead>
              <TableHead>Notes</TableHead>
              {/* Add Actions column if needed (e.g., Edit/Delete reading - requires permissions) */}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredReadings.length > 0 ? (
              filteredReadings.map((reading) => (
                <TableRow key={reading.id} className={cn(reading.flagged && "bg-destructive/10 hover:bg-destructive/20")}>
                  <TableCell className="font-medium">{reading.apartmentNumber}</TableCell>
                  <TableCell>{reading.readingValue.toLocaleString()}</TableCell>
                  <TableCell>{format(parseISO(reading.readingDate), 'PPp')}</TableCell> {/* Format date and time */}
                  <TableCell>{reading.enteredBy}</TableCell>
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
                <TableCell colSpan={6} className="h-24 text-center">
                  No readings found matching your filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {/* Add Pagination component here if needed */}
    </div>
  );
}
