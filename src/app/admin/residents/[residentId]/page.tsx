'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, User, Mail, CheckCircle, XCircle, Building, Home, Maximize, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import Link from 'next/link';

// Define the ResidentDetailDto interface matching the backend DTO
interface ResidentDetailDto {
    userId: string;
    name: string;
    email: string;
    role: string;
    status: string;
    unitId?: string;
    unitNumber?: string;
    areaSqFt?: number | string;
    relationshipType?: string;
    buildingId?: string;
    buildingName?: string;
    buildingType?: string;
    complexId?: string;
    complexName?: string;
    complexAddress?: string;
    complexState?: string;
    complexStateCode?: string;
    companyId?: string;
    companyName?: string;
}

// --- React Query Function ---
const fetchResidentDetails = async (userId: string): Promise<ResidentDetailDto> => {
    if (!userId) {
        throw new Error("User ID is required to fetch resident details.");
    }
    console.log(`Fetching resident details for user ID: ${userId}...`);
    const { data } = await api.get<ResidentDetailDto>(`/residents/${userId}`);
    console.log("Fetched resident details:", data);
    return data;
};

export default function ResidentDetailPage() {
    const params = useParams();
    const router = useRouter();
    const residentId = params.residentId as string;

    const { data: resident, isLoading, error } = useQuery<ResidentDetailDto>({
        queryKey: ['residentDetails', residentId],
        queryFn: () => fetchResidentDetails(residentId),
        enabled: !!residentId, // Only run query if residentId is available
    });

    const getRoleBadgeVariant = (role: string | undefined): 'default' | 'secondary' | 'outline' => {
        switch (role?.toUpperCase()) {
          case 'ADMIN': return 'default';
          case 'STAFF': return 'secondary';
          case 'RESIDENT': return 'outline';
          default: return 'outline';
        }
    };

    const formatArea = (area: number | string | undefined | null): string => {
        if (area === null || area === undefined) return 'N/A';
        const num = typeof area === 'string' ? parseFloat(area) : area;
        return isNaN(num) ? 'N/A' : num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    // --- Loading State ---
    if (isLoading) {
        return (
            <div className="space-y-6">
                <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Card>
                    <CardHeader>
                        <CardTitle>Loading Resident Details...</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </CardContent>
                </Card>
            </div>
        );
    }

    // --- Error State ---
    if (error || !resident) {
        return (
            <div className="space-y-6">
                <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Card className="border-destructive">
                    <CardHeader>
                        <CardTitle className="text-destructive">Error Loading Resident Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p>Could not load details for this resident.</p>
                        {error && <p className="text-sm text-destructive/80 mt-2">Error: {(error as Error).message}</p>}
                    </CardContent>
                </Card>
            </div>
        );
    }

    // --- Success State ---
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold flex items-center gap-2">
                    <User className="h-7 w-7" /> Resident Details
                </h1>
                <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to User List
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{resident.name}</CardTitle>
                    <CardDescription>User ID: {resident.userId}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span>{resident.email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge variant={getRoleBadgeVariant(resident.role)}>
                                {resident.role?.charAt(0)}{resident.role?.slice(1).toLowerCase()}
                            </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                            {resident.status?.toUpperCase() === 'ACTIVE' ? (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : (
                                <XCircle className="h-4 w-4 text-red-600" />
                            )}
                            <Badge variant={resident.status?.toUpperCase() === 'ACTIVE' ? 'secondary' : 'destructive'}>
                                {resident.status?.charAt(0)}{resident.status?.slice(1).toLowerCase()}
                            </Badge>
                        </div>
                    </div>

                    <Separator />

                    <h3 className="text-lg font-semibold pt-2">Residence Information</h3>
                    {resident.unitId ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                            <div className="flex items-center gap-2">
                                <Home className="h-4 w-4 text-muted-foreground" />
                                <span><span className="font-medium">Complex:</span> {resident.complexName ?? 'N/A'} ({resident.complexId})</span>
                            </div>
                             <div className="flex items-center gap-2 md:col-span-2">
                                <Tag className="h-4 w-4 text-muted-foreground" />
                                <span><span className="font-medium">Address:</span> {resident.complexAddress ?? 'N/A'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Building className="h-4 w-4 text-muted-foreground" />
                                <span><span className="font-medium">Building:</span> {resident.buildingName ?? 'N/A'} {resident.buildingType ? `(${resident.buildingType})` : ''} ({resident.buildingId})</span>
                            </div>
                             <div className="flex items-center gap-2">
                                <Tag className="h-4 w-4 text-muted-foreground" />
                                <span><span className="font-medium">Unit:</span> {resident.unitNumber ?? 'N/A'} ({resident.unitId})</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Tag className="h-4 w-4 text-muted-foreground" />
                                <span><span className="font-medium">Relationship:</span> {resident.relationshipType ?? 'N/A'}</span>
                            </div>
                             <div className="flex items-center gap-2">
                                <Maximize className="h-4 w-4 text-muted-foreground" />
                                <span><span className="font-medium">Area:</span> {formatArea(resident.areaSqFt)} sq. ft.</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Tag className="h-4 w-4 text-muted-foreground" />
                                <span><span className="font-medium">Company:</span> {resident.companyName ?? 'N/A'}</span>
                            </div>
                        </div>
                    ) : (
                        <p className="text-muted-foreground">This user is not currently assigned to a unit.</p>
                    )}
                </CardContent>
                <CardFooter>
                    {/* Add actions like 'Edit User' or 'Assign to Unit' if needed */}
                     {/* Changed: Link wraps Button, removed asChild from Button */}
                     <Link href={`/admin/users`} passHref>
                       <Button variant="outline">Edit User Account</Button> {/* Link back to main user edit page */}
                     </Link>
                </CardFooter>
            </Card>
        </div>
    );
}
