// @ts-nocheck
'use client';

import { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, LabelList } from "recharts";
import { format, parseISO, differenceInDays, isValid } from 'date-fns';
import { History, BarChart as BarChartIcon, Loader2 } from 'lucide-react';
// Use DTO which aligns with backend
import type { MeterReadingDto } from '@/types/dto';

// Interface for processed history entries with calculated usage
interface ProcessedReadingHistoryEntry extends MeterReadingDto {
  usageSinceLast?: number; // Calculated kWh usage
  daysSinceLast?: number; // Calculated days
}

// Interface for the Page object from backend
interface Page<T> {
    content: T[];
    totalPages: number;
    totalElements: number;
    // ... other pagination fields
}


// --- React Query Function ---
const fetchUserReadingHistory = async (): Promise<MeterReadingDto[]> => {
    console.log("Fetching user reading history...");
    // Expect Page<MeterReadingDto> from the backend
    const { data } = await api.get<Page<MeterReadingDto>>('/meter-readings/my-history');
    console.log(`Fetched ${data.content.length} reading history entries.`);
    return data.content; // Return only the content array
};

// Function to calculate usage (can be done on backend or frontend)
function calculateUsage(history: MeterReadingDto[] | undefined): ProcessedReadingHistoryEntry[] {
  if (!history) return [];
  // Ensure history is sorted by date descending before calculating
  const sortedHistory = [...history].sort((a, b) => parseISO(b.readingDate).getTime() - parseISO(a.readingDate).getTime());

  return sortedHistory.map((entry, index, arr): ProcessedReadingHistoryEntry => {
    const processedEntry: ProcessedReadingHistoryEntry = { ...entry };
    if (index < arr.length - 1) {
      const prevEntry = arr[index + 1];
      const currentDate = parseISO(entry.readingDate);
      const prevDate = parseISO(prevEntry.readingDate);
      const currentValue = typeof entry.readingValue === 'string' ? parseFloat(entry.readingValue) : entry.readingValue;
      const prevValue = typeof prevEntry.readingValue === 'string' ? parseFloat(prevEntry.readingValue) : prevEntry.readingValue;

      if (isValid(currentDate) && isValid(prevDate) && currentValue >= prevValue) {
        processedEntry.usageSinceLast = currentValue - prevValue;
        processedEntry.daysSinceLast = differenceInDays(currentDate, prevDate);
      } else {
          // Handle cases with invalid dates or negative usage (flagged?)
          processedEntry.usageSinceLast = undefined;
          processedEntry.daysSinceLast = undefined;
      }
    }
    return processedEntry;
  });
}

const chartConfig = {
  usage: {
    label: "Usage (kWh)",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;


export default function UserHistoryPage() {
  // Fetch raw history data
  const { data: rawHistory, isLoading, error } = useQuery<MeterReadingDto[]>({
    queryKey: ['userReadingHistory'],
    queryFn: fetchUserReadingHistory,
  });

  // Calculate usage once raw data is available
  const historyData = useMemo(() => calculateUsage(rawHistory), [rawHistory]);

  const chartData = useMemo(() => {
    return historyData // Use historyData which has usageSinceLast
      .filter(entry => entry.usageSinceLast !== undefined && entry.usageSinceLast >= 0) // Only show entries with valid calculated usage
      .map(entry => ({
        // Use readingMonth and readingYear if available for grouping
        month: entry.readingMonth && entry.readingYear ? `${entry.readingMonth}/${entry.readingYear.toString().slice(-2)}` : format(parseISO(entry.readingDate), 'M/yy'),
        usage: entry.usageSinceLast,
      }))
      .reverse(); // Reverse to show oldest first on the chart
  }, [historyData]);

  // --- Loading State ---
  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2"><History className="h-7 w-7"/> Reading History</h1>
        <Card>
          <CardHeader><CardTitle>Loading History...</CardTitle></CardHeader>
          <CardContent><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></CardContent>
        </Card>
      </div>
    );
  }

  // --- Error State ---
  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2"><History className="h-7 w-7"/> Reading History</h1>
        <Card className="border-destructive">
          <CardHeader><CardTitle className="text-destructive">Error Loading History</CardTitle></CardHeader>
          <CardContent>
            <p>Could not load your reading history. Please try again later.</p>
            <p className="text-sm text-destructive/80 mt-2">Error: {(error as Error).message}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <History className="h-7 w-7"/> Reading History
      </h1>
      <p className="text-muted-foreground">View your past meter readings and electricity usage.</p>

      {/* Usage Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
             <BarChartIcon className="h-5 w-5"/> Monthly Usage Trend
          </CardTitle>
          <CardDescription>Electricity consumed between readings (kWh).</CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length > 0 ? (
              <ChartContainer config={chartConfig} className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 5 }}>
                        <CartesianGrid vertical={false} strokeDasharray="3 3" />
                        <XAxis
                            dataKey="month"
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                        />
                        <YAxis
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                            />
                        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dashed" />} />
                        <Bar dataKey="usage" fill="var(--color-usage)" radius={4}>
                            <LabelList
                                position="top"
                                offset={8}
                                className="fill-foreground"
                                fontSize={11}
                            />
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
          ) : (
              <p className="text-muted-foreground text-center p-4">Not enough data to display usage trend.</p>
          )}
        </CardContent>
      </Card>

      {/* History Table */}
      <Card>
         <CardHeader>
            <CardTitle>Detailed Readings</CardTitle>
         </CardHeader>
         <CardContent>
            <div className="rounded-md border">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Reading Date</TableHead>
                    <TableHead>Period (M/YYYY)</TableHead>
                    <TableHead>Meter Reading (kWh)</TableHead>
                    <TableHead>Usage Since Last (kWh)</TableHead>
                    <TableHead>Days Since Last</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {(historyData || []).length > 0 ? (
                    historyData.map((entry) => {
                       const readingValueNum = typeof entry.readingValue === 'string' ? parseFloat(entry.readingValue) : entry.readingValue;
                       return (
                            <TableRow key={entry.id}>
                                <TableCell>{isValid(parseISO(entry.readingDate)) ? format(parseISO(entry.readingDate), 'PPp') : 'Invalid Date'}</TableCell>
                                <TableCell className="text-muted-foreground text-xs">
                                   {entry.readingMonth && entry.readingYear ? `${entry.readingMonth}/${entry.readingYear}` : '-'}
                                </TableCell>
                                <TableCell className="font-medium">{readingValueNum?.toLocaleString()}</TableCell>
                                <TableCell>{entry.usageSinceLast?.toLocaleString() ?? '-'}</TableCell>
                                <TableCell>{entry.daysSinceLast ?? '-'}</TableCell>
                            </TableRow>
                       );
                    })
                ) : (
                    <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                        No reading history available.
                    </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
            </div>
         </CardContent>
      </Card>
       {/* Add Pagination if history is long */}
    </div>
  );
}
