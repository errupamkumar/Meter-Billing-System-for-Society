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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, LabelList } from "recharts";
import { format, parseISO, differenceInDays, isValid } from 'date-fns';
import { History, BarChart as BarChartIcon } from 'lucide-react';

// Mock data structure for a user's reading history (replace with API call)
interface ReadingHistoryEntry {
  id: string;
  readingValue: number;
  readingDate: string; // ISO date string
  usageSinceLast?: number; // Calculated kWh usage
  daysSinceLast?: number; // Calculated days
}

// Assume this data is fetched for the logged-in user
const mockHistory: ReadingHistoryEntry[] = [
  { id: 'rh6', readingValue: 12345, readingDate: '2024-08-10T09:00:00Z' }, // Current (no usage yet)
  { id: 'rh5', readingValue: 12050, readingDate: '2024-07-15T10:00:00Z' },
  { id: 'rh4', readingValue: 11900, readingDate: '2024-06-15T10:05:00Z' },
  { id: 'rh3', readingValue: 11720, readingDate: '2024-05-16T09:30:00Z' },
  { id: 'rh2', readingValue: 11550, readingDate: '2024-04-15T09:00:00Z' },
  { id: 'rh1', readingValue: 11380, readingDate: '2024-03-15T08:45:00Z' },
];

// Function to calculate usage (can be done on backend or frontend)
function calculateUsage(history: ReadingHistoryEntry[]): ReadingHistoryEntry[] {
  const sortedHistory = [...history].sort((a, b) => parseISO(b.readingDate).getTime() - parseISO(a.readingDate).getTime());
  return sortedHistory.map((entry, index, arr) => {
    if (index < arr.length - 1) {
      const prevEntry = arr[index + 1];
      const currentDate = parseISO(entry.readingDate);
      const prevDate = parseISO(prevEntry.readingDate);
       if (isValid(currentDate) && isValid(prevDate)) {
            entry.usageSinceLast = entry.readingValue - prevEntry.readingValue;
            entry.daysSinceLast = differenceInDays(currentDate, prevDate);
       }
    }
    return entry;
  });
}

const chartConfig = {
  usage: {
    label: "Usage (kWh)",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;


export default function UserHistoryPage() {
  const [historyData] = useState<ReadingHistoryEntry[]>(calculateUsage(mockHistory));

  const chartData = useMemo(() => {
    return historyData
      .filter(entry => entry.usageSinceLast !== undefined) // Only show entries with calculated usage
      .map(entry => ({
        month: format(parseISO(entry.readingDate), 'MMM yyyy'), // Group by month of the reading
        usage: entry.usageSinceLast,
      }))
      .reverse(); // Reverse to show oldest first
  }, [historyData]);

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
          <ChartContainer config={chartConfig} className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 5 }}>
                     <CartesianGrid vertical={false} strokeDasharray="3 3" />
                     <XAxis
                         dataKey="month"
                         tickLine={false}
                         axisLine={false}
                         tickMargin={8}
                         // tickFormatter={(value) => value.slice(0, 3)} // Short month name
                     />
                    <YAxis
                         tickLine={false}
                         axisLine={false}
                         tickMargin={8}
                         // width={80} // Adjust if labels are long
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
                    <TableHead>Meter Reading (kWh)</TableHead>
                    <TableHead>Usage Since Last (kWh)</TableHead>
                    <TableHead>Days Since Last</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {historyData.length > 0 ? (
                    historyData.map((entry) => (
                    <TableRow key={entry.id}>
                        <TableCell>{format(parseISO(entry.readingDate), 'PPP p')}</TableCell>
                        <TableCell className="font-medium">{entry.readingValue.toLocaleString()}</TableCell>
                        <TableCell>{entry.usageSinceLast?.toLocaleString() ?? '-'}</TableCell>
                         <TableCell>{entry.daysSinceLast ?? '-'}</TableCell>
                    </TableRow>
                    ))
                ) : (
                    <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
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
