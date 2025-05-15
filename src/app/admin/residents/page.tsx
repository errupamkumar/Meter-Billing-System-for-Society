'use client';

import { useState, useMemo } from 'react';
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye, User, Loader2, Search } from 'lucide-react';
import Link from 'next/link';
import type { ResidentDetailDto } from '@/types/dto'; // Using ResidentDetailDto as it contains relevant info

// --- React Query Function ---
const fetchResidents = async (): Promise<ResidentDetailDto[]> => {
    console.log("Fetching residents list...");
    // Assuming backend endpoint /api/residents returns a list of ResidentDetailDto
    // This might need adjustment based on backend implementation
    const { data } = await api.get<ResidentDetailDto[]>('/residents');
    console.log(`Fetched ${data.length} residents.`);
    return data;
};


export default function AdminResidentsPage() {
  const [searchTerm, setSearchTerm] = useState('');

  // --- Data Fetching ---
  const { data: residents = [], isLoading, error } = useQuery<ResidentDetailDto[]>({
    queryKey: ['residentsList'],
    queryFn: fetchResidents,
  });

  const filteredResidents = useMemo(() => {
      if (!searchTerm) return residents;
      const lowerSearchTerm = searchTerm.toLowerCase();
      return residents.filter(res =>
         res.name?.toLowerCase().includes(lowerSearchTerm) ||
         res.email?.toLowerCase().includes(lowerSearchTerm) ||
         res.unitNumber?.toLowerCase().includes(lowerSearchTerm) ||
         res.buildingName?.toLowerCase().includes(lowerSearchTerm) ||
         res.complexName?.toLowerCase().includes(lowerSearchTerm)
      );
  }, [residents, searchTerm]);


  const getStatusBadgeVariant = (status: string | undefined): 'secondary' | 'destructive' | 'outline' => {
     switch (status?.toUpperCase()) {
       case 'ACTIVE': return 'secondary';
       case 'INACTIVE': return 'destructive';
       default: return 'outline';
     }
   };

  // --- Loading State ---
  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2"><User /> View Residents</h1>
        <Card>
          <CardHeader>
            <CardTitle>Loading Residents...</CardTitle>
          </CardHeader>
          <CardContent>
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Error State ---
  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold flex items-center gap-2"><User /> View Residents</h1>
        <Card className="border-destructive">
          <CardHeader><CardTitle className="text-destructive">Error Loading Residents</CardTitle></CardHeader>
          <CardContent><p>Could not load resident data. Please try again later. Error: {(error as Error).message}</p></CardContent>
        </Card>
      </div>
    );
  }

  // --- Success State ---
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2"><User /> View Residents</h1>
      <p className="text-muted-foreground">Search and view details of all residents in the system.</p>

      <div className="flex items-center gap-4">
         <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
               placeholder="Search by name, email, unit, building..."
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="pl-10"
             />
         </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>Building</TableHead>
              <TableHead>Complex</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredResidents.length > 0 ? (
              filteredResidents.map((resident) => (
                <TableRow key={resident.userId}>
                  <TableCell className="font-medium">{resident.name}</TableCell>
                  <TableCell>{resident.email}</TableCell>
                  <TableCell>{resident.unitNumber || 'N/A'}</TableCell>
                  <TableCell>{resident.buildingName || 'N/A'}</TableCell>
                  <TableCell>{resident.complexName || 'N/A'}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(resident.status)}>
                      {resident.status?.charAt(0)}{resident.status?.slice(1).toLowerCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                     {/* Fixed: Link wraps Button, removed asChild from Button */}
                    <Link href={`/admin/residents/${resident.userId}`} title="View Details" passHref>
                      <Button variant="ghost" size="icon" aria-label="View Details">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  {searchTerm ? 'No residents found matching your search.' : 'No residents found.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
       {/* Add Pagination if needed */}
    </div>
  );
}
