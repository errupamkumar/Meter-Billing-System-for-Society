import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Gauge, History, FileText, CreditCard, AlertCircle } from "lucide-react";
import Link from "next/link";

export default function UserDashboardPage() {
  // Mock data - replace with actual data fetching for the logged-in user
  const userData = {
    currentReading: 12345,
    lastMonthUsage: 150, // kWh
    currentBillAmount: 45.67,
    billDueDate: "2024-08-15",
    paymentStatus: "Due", // or "Paid", "Overdue"
  };

  const isOverdue = userData.paymentStatus === "Overdue";

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Resident Dashboard</h1>
      <p className="text-muted-foreground">Your apartment's electricity usage and billing.</p>

      {isOverdue && (
         <Card className="border-destructive bg-destructive/10">
           <CardHeader className="flex flex-row items-center gap-4 space-y-0">
             <AlertCircle className="h-6 w-6 text-destructive" />
             <div>
               <CardTitle className="text-destructive">Payment Overdue</CardTitle>
               <CardDescription className="text-destructive/80">
                 Your bill payment is past the due date. Please pay immediately to avoid disconnection.
               </CardDescription>
             </div>
           </CardHeader>
           <CardContent>
              <Button asChild variant="destructive">
                  <Link href="/user/payment">Pay Now</Link>
              </Button>
           </CardContent>
         </Card>
      )}

       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Meter Reading</CardTitle>
            <Gauge className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userData.currentReading.toLocaleString()} <span className="text-sm text-muted-foreground">kWh</span></div>
            <p className="text-xs text-muted-foreground">As of today</p>
             <Button asChild variant="link" size="sm" className="p-0 h-auto mt-2">
                <Link href="/user/history">View History</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Bill</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${isOverdue ? 'text-destructive' : ''}`}>${userData.currentBillAmount.toFixed(2)}</div>
            <p className={`text-xs ${isOverdue ? 'text-destructive/80 font-semibold' : 'text-muted-foreground'}`}>
              Due: {new Date(userData.billDueDate).toLocaleDateString()} ({userData.paymentStatus})
            </p>
             <Button asChild size="sm" className="mt-2">
                  <Link href="/user/payment">Make Payment</Link>
              </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Month's Usage</CardTitle>
             <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userData.lastMonthUsage} <span className="text-sm text-muted-foreground">kWh</span></div>
            <p className="text-xs text-muted-foreground">Compared to previous month</p>
             {/* Optionally add a small chart or comparison */}
          </CardContent>
        </Card>

      </div>

       <Card>
        <CardHeader>
          <CardTitle>Quick Links</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
           <Button asChild variant="secondary">
             <Link href="/user/bills">
               <FileText className="mr-2 h-4 w-4" /> View Past Bills
             </Link>
           </Button>
            <Button asChild variant="secondary">
             <Link href="/user/history">
               <History className="mr-2 h-4 w-4" /> View Reading History
             </Link>
           </Button>
           <Button asChild>
             <Link href="/user/payment">
               <CreditCard className="mr-2 h-4 w-4" /> Make Payment
             </Link>
           </Button>
        </CardContent>
      </Card>

    </div>
  );
}
