'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, PlusCircle, Trash2, Edit, Zap, Building, Home, MapPin, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
 import {
   AlertDialog,
   AlertDialogAction,
   AlertDialogCancel,
   AlertDialogContent,
   AlertDialogDescription,
   AlertDialogFooter,
   AlertDialogHeader,
   AlertDialogTitle,
   AlertDialogTrigger,
 } from "@/components/ui/alert-dialog";
 import { toast } from '@/hooks/use-toast';
 import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
 // Use DTO type which aligns better with backend responses
 import type { MeterDto } from '@/types/dto';
 import { format, parseISO, isValid } from 'date-fns';

// --- React Query Functions ---

const fetchMeters = async (): Promise<MeterDto[]> => {
    console.log("Fetching meters...");
    // Use the existing endpoint that fetches all meters
    const { data } = await api.get<MeterDto[]>('/meters');
    console.log(`Fetched ${data.length} meters.`);
    return data;
};

const deleteMeter = async (meterId: string): Promise<void> => {
    console.log(`Deleting meter ${meterId} via API...`);
    await api.delete(`/meters/${meterId}`); // Assuming DELETE /api/meters/{id} endpoint
    console.log(`Meter ${meterId} deleted successfully.`);
};

// Add mutation functions for create/update if a modal is implemented

export default function AdminMetersPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');

  // --- Data Fetching ---
  const { data: meters = [], isLoading, error } = useQuery<MeterDto[]>({
    queryKey: ['meters'],
    queryFn: fetchMeters,
  });

  // --- Mutations ---
   const deleteMutation = useMutation({
     mutationFn: deleteMeter,
     onSuccess: (_, meterId) => {
       toast({ title: "Meter Deleted", description: "The meter record has been removed." });
       queryClient.invalidateQueries({ queryKey: ['meters'] }); // Refetch meters list
     },
     onError: (error: any, meterId) => {
       console.error(`Error deleting meter ${meterId}:`, error);
       toast({
         title: 'Error Deleting Meter',
         description: error.response?.data?.message || error.message || 'Could not remove the meter.',
         variant: 'destructive',
       });
     },
   });


  const filteredMeters = meters.filter(meter =>
     meter.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
     meter.locationDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
     (meter.ownerId && meter.ownerId.toLowerCase().includes(searchTerm.toLowerCase()))
  );

   const getIconForMeterType = (type: MeterDto['type']) => {
      switch(type) {
          case 'UNIT': return <Building className="h-4 w-4 text-muted-foreground" />;
          case 'BUILDING_COMMON': return <Building className="h-4 w-4 text-muted-foreground" />;
          case 'COMPLEX_COMMON': return <Home className="h-4 w-4 text-muted-foreground" />; // Changed to Home for complex
          default: return <Zap className="h-4 w-4 text-muted-foreground" />;
      }
  };

  const getBadgeForMeterType = (type: MeterDto['type']) => {
      switch(type) {
          case 'UNIT': return <Badge variant="outline">Unit</Badge>;
          case 'BUILDING_COMMON': return <Badge variant="secondary">Building Common</Badge>;
          case 'COMPLEX_COMMON': return <Badge variant="default">Complex Common</Badge>;
          default: return <Badge variant="destructive">Unknown</Badge>;
      }
  }

  const formatDateSafe = (dateString: string | undefined | null) => {
      if (!dateString) return 'N/A';
      try {
          const date = parseISO(dateString);
          return isValid(date) ? format(date, 'PP') : 'Invalid Date'; // Format as 'Sep 15, 2024'
      } catch {
          return 'Invalid Date';
      }
  };

   // --- Loading and Error States ---
   if (isLoading) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold flex items-center gap-2"><Zap /> Manage Meters</h1>
         <Card>
           <CardHeader>
             <CardTitle>Loading Meters...</CardTitle>
           </CardHeader>
           <CardContent>
             <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
           </CardContent>
         </Card>
       </div>
     );
   }

   if (error) {
     return (
       <div className="space-y-6">
         <h1 className="text-3xl font-bold flex items-center gap-2"><Zap /> Manage Meters</h1>
         <Card className="border-destructive">
           <CardHeader><CardTitle className="text-destructive">Error Loading Meters</CardTitle></CardHeader>
           <CardContent><p>Could not load meter data. Please try again later. Error: {error.message}</p></CardContent>
         </Card>
       </div>
     );
   }

   return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold flex items-center gap-2"><Zap /> Manage Meters</h1>
         <div className="flex gap-2">
           <Button disabled> {/* TODO: Implement Add Meter Modal */}
             <PlusCircle className="mr-2 h-4 w-4" /> Add New Meter
           </Button>
         </div>
      </div>

       <Input
          placeholder="Search by Meter ID, Location, or Owner ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />

       <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Meter ID (Serial)</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Owner / Location</TableHead>
               <TableHead>Last Reading</TableHead>
               <TableHead>Last Reading Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMeters.length > 0 ? (
              filteredMeters.map((meter) => (
                <TableRow key={meter.id}>
                  <TableCell className="font-medium font-mono">{meter.id}</TableCell>
                  <TableCell>{getBadgeForMeterType(meter.type)}</TableCell>
                   <TableCell>
                      <div className="flex items-center gap-2">
                         {getIconForMeterType(meter.type)}
                         {/* Use locationDescription which should be user-friendly */}
                         <span>{meter.locationDescription} <span className="text-muted-foreground">(Owner ID: {meter.ownerId})</span></span>
                      </div>
                   </TableCell>
                   <TableCell>{meter.lastReading !== undefined && meter.lastReading !== null ? parseFloat(meter.lastReading.toString()).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : 'N/A'}</TableCell>
                   <TableCell>{formatDateSafe(meter.lastReadingDate)}</TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                       <DropdownMenu>
                         <DropdownMenuTrigger asChild>
                           <Button variant="ghost" className="h-8 w-8 p-0" disabled={deleteMutation.isPending && deleteMutation.variables === meter.id}>
                             <span className="sr-only">Open menu</span>
                             <MoreHorizontal className="h-4 w-4" />
                           </Button>
                         </DropdownMenuTrigger>
                         <DropdownMenuContent align="end">
                           <DropdownMenuLabel>Actions</DropdownMenuLabel>
                           <DropdownMenuItem
                              onClick={() => console.log(`Editing meter ${meter.id}`)} // Trigger edit modal
                              disabled // TODO: Implement Edit Modal
                           >
                             <Edit className="mr-2 h-4 w-4" />
                             Edit Details
                           </DropdownMenuItem>
                           <DropdownMenuSeparator />
                           <AlertDialogTrigger asChild>
                              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Meter
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                         </DropdownMenuContent>
                       </DropdownMenu>

                       {/* Delete Confirmation Dialog */}
                       <AlertDialogContent>
                         <AlertDialogHeader>
                           <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                           <AlertDialogDescription>
                             This action cannot be undone. This will permanently delete the meter record
                             with ID <span className="font-semibold font-mono">{meter.id}</span> ({meter.locationDescription}). Associated readings will also be deleted or archived based on policy.
                           </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                           <AlertDialogCancel>Cancel</AlertDialogCancel>
                           <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => deleteMutation.mutate(meter.id)}
                              disabled={deleteMutation.isPending}
                            >
                             {deleteMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                             Delete Meter
                           </AlertDialogAction>
                         </AlertDialogFooter>
                       </AlertDialogContent>
                     </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center"> {/* Adjusted colspan */}
                  No meters found matching your criteria.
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
