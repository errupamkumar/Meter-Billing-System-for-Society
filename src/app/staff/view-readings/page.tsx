// @ts-nocheck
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
import { CalendarIcon, Filter, Zap, AlertTriangle, X, Building, MapPin } from 'lucide-react';
import type { DateRange } from "react-day-picker";
import type { Meter, MeterReading } from '@/types/meter'; // Import new types

// Mock data structure for readings (replace with API call)
// Assuming MeterReading now has meterId and optionally denormalized locationDescription
// Use consistent data with enter-reading page
const mockReadings: (MeterReading & { meterLocationDescription: string, meterType: Meter['type'] })[] = [ // Added denormalized fields
  { id: 'r1', meterId: 'SN1001A', meterLocationDescription: 'Apt 101 (Block A)', meterType: 'unit', readingValue: 12050, readingDate: '2024-07-15T10:00:00Z', enteredBy: 'Bob Staff' },
  { id: 'r2', meterId: 'SN1002B', meterLocationDescription: 'Apt 102 (Block A)', meterType: 'unit', readingValue: 8765, readingDate: '2024-07-14T11:30:00Z', enteredBy: 'Eve Staff' },
  { id: 'r3', meterId: 'SN2005C', meterLocationDescription: 'Apt 205 (Block B)', meterType: 'unit', readingValue: 21340, readingDate: '2024-07-16T09:15:00Z', enteredBy: 'Bob Staff' },
  { id: 'r6', meterId: 'SN_STAIR_A', meterLocationDescription: 'Block A - Staircase', meterType: 'building_common', readingValue: 55012, readingDate: '2024-07-20T08:00:00Z', enteredBy: 'Bob Staff' },
  { id: 'r7', meterId: 'SN_LIFT_B', meterLocationDescription: 'Block B - Lift', meterType: 'building_common', readingValue: 112345, readingDate: '2024-07-20T08:05:00Z', enteredBy: 'Bob Staff' },
  { id: 'r8', meterId: 'SN_STREET_N', meterLocationDescription: 'Complex Alpha - North Street Lights', meterType: 'complex_common', readingValue: 98765, readingDate: '2024-07-21T07:00:00Z', enteredBy: 'Eve Staff' },
  { id: 'r9', meterId: 'SN_PARK', meterLocationDescription: 'Complex Alpha - Central Park', meterType: 'complex_common', readingValue: 34567, readingDate: '2024-07-21T07:05:00Z', enteredBy: 'Eve Staff' },
   // Previous readings for some meters
   { id: 'r4', meterId: 'SN1001A', meterLocationDescription: 'Apt 101 (Block A)', meterType: 'unit', readingValue: 11900, readingDate: '2024-06-15T10:05:00Z', enteredBy: 'Bob Staff', flagged: true, notes: "Reading lower than previous month." }, // Flagged example
   { id: 'r5', meterId: 'SN1002B', meterLocationDescription: 'Apt 102 (Block A)', meterType: 'unit', readingValue: 8600, readingDate: '2024-06-14T11:35:00Z', enteredBy: 'Eve Staff' },
   { id: 'r10', meterId: 'SN2005C', meterLocationDescription: 'Apt 205 (Block B)', meterType: 'unit', readingValue: 21150, readingDate: '2024-06-16T09:20:00Z', enteredBy: 'Bob Staff' },
];

// Mock meters for filtering (replace with API call) - Should align with enter-reading page meters
const mockMetersFilter: ({ id: string; locationDescription: string, type: Meter['type']})[] = [
   { id: 'all', locationDescription: 'All Meters', type: 'unit' /* Placeholder type */ },
   { id: 'SN1001A', locationDescription: 'Apt 101 (Block A)', type: 'unit' },
   { id: 'SN1002B', locationDescription: 'Apt 102 (Block A)', type: 'unit' },
   { id: 'SN2005C', locationDescription: 'Apt 205 (Block B)', type: 'unit' },
   { id: 'SN_STAIR_A', locationDescription: 'Block A - Staircase', type: 'building_common' },
   { id: 'SN_LIFT_B', locationDescription: 'Block B - Lift', type: 'building_common' },
   { id: 'SN_STREET_N', locationDescription: 'Complex Alpha - North Street Lights', type: 'complex_common' },
   { id: 'SN_PARK', locationDescription: 'Complex Alpha - Central Park', type: 'complex_common' },
   { id: 'SN_UNUSED', locationDescription: 'Apt 103 (Block A) - Vacant', type: 'unit' },
];

export default function StaffViewReadingsPage() {
  const [readings] = useState<(MeterReading & { meterLocationDescription: string, meterType: Meter['type'] })[]>(mockReadings); // Replace with fetched data
  const [filterMeterId, setFilterMeterId] = useState<string>('all');
  const [filterDateRange, setFilterDateRange] = useState<DateRange | undefined>(undefined);
   const [filterFlagged, setFilterFlagged] = useState<boolean>(false);

  const filteredReadings = useMemo(() => {
    return readings
      .filter(reading => {
        const readingDate = parseISO(reading.readingDate);
        if (!isValid(readingDate)) return false; // Skip invalid dates

        const matchesMeter = filterMeterId === 'all' || reading.meterId === filterMeterId;

        let matchesDate = true;
        if (filterDateRange?.from && filterDateRange?.to) {
          const fromDateStart = new Date(filterDateRange.from.setHours(0, 0, 0, 0));
          const toDateEnd = new Date(filterDateRange.to.setHours(23, 59, 59, 999));
          matchesDate = readingDate >= fromDateStart && readingDate <= toDateEnd;
        } else if (filterDateRange?.from) {
           const fromDateStart = new Date(filterDateRange.from.setHours(0, 0, 0, 0));
           matchesDate = readingDate >= fromDateStart;
        } else if (filterDateRange?.to) {
           const toDateEnd = new Date(filterDateRange.to.setHours(23, 59, 59, 999));
           matchesDate = readingDate <= toDateEnd;
        }

        const matchesFlagged = !filterFlagged || reading.flagged === true;


        return matchesMeter && matchesDate && matchesFlagged;
      })
      .sort((a, b) => parseISO(b.readingDate).getTime() - parseISO(a.readingDate).getTime()); // Sort by date descending
  }, [readings, filterMeterId, filterDateRange, filterFlagged]);

   const clearFilters = () => {
       setFilterMeterId('all');
       setFilterDateRange(undefined);
       setFilterFlagged(false);
     };

  const getIconForMeterType = (type: Meter['type']) => {
      switch(type) {
          case 'unit': return <Building className="h-4 w-4 text-muted-foreground mr-2" />;
          case 'building_common': return <Building className="h-4 w-4 text-muted-foreground mr-2" />;
          case 'complex_common': return <MapPin className="h-4 w-4 text-muted-foreground mr-2" />;
          default: return <Zap className="h-4 w-4 text-muted-foreground mr-2" />;
      }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">View Meter Readings</h1>

      {/* Filters Section */}
      <div className="flex flex-wrap items-center gap-4 p-4 border rounded-md bg-card">
          <h3 className="text-lg font-semibold mr-4 flex items-center gap-2"><Filter className="h-5 w-5"/> Filters</h3>
         <Select value={filterMeterId} onValueChange={setFilterMeterId}>
            <SelectTrigger className="w-full md:w-[300px]">
               <SelectValue placeholder="Filter by Meter" />
             </SelectTrigger>
            <SelectContent>
              {mockMetersFilter.map(meter => (
                <SelectItem key={meter.id} value={meter.id}>
                    <div className="flex items-center gap-2">
                       {meter.id !== 'all' ? getIconForMeterType(meter.type) : null}
                       <span>{meter.locationDescription} {meter.id !== 'all' ? `(${meter.id})` : ''}</span>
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

           {(filterMeterId !== 'all' || filterDateRange || filterFlagged) && (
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
              <TableHead>Meter Location</TableHead>
               <TableHead>Meter ID</TableHead>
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
                  <TableCell className="font-medium flex items-center gap-2">
                      {getIconForMeterType(reading.meterType)}
                      {reading.meterLocationDescription}
                  </TableCell>
                   <TableCell className="text-muted-foreground font-mono">{reading.meterId}</TableCell>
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
                <TableCell colSpan={7} className="h-24 text-center">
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
