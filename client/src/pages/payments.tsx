import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ErrorState } from "@/components/error-state";
import { Search, Filter } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { PaymentIntent } from "@shared/schema";

export default function Payments() {
  const [cursors, setCursors] = useState<string[]>([]);
  const [currentCursor, setCurrentCursor] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState("");
  const [prevSearchQuery, setPrevSearchQuery] = useState("");
  const limit = 25;

  // Reset cursors when search query changes
  if (searchQuery !== prevSearchQuery) {
    setCursors([]);
    setCurrentCursor(undefined);
    setPrevSearchQuery(searchQuery);
  }

  const { data: paymentsData, isLoading, error, refetch } = useQuery<{ data: PaymentIntent[]; hasMore: boolean; lastId?: string | null; nextPage?: string | null }>({
    queryKey: ['/api/payments', { limit, search: searchQuery, starting_after: currentCursor }],
  });

  const handleNext = () => {
    const nextCursor = paymentsData?.nextPage || paymentsData?.lastId;
    if (nextCursor) {
      setCursors([...cursors, currentCursor || '']);
      setCurrentCursor(nextCursor);
    }
  };

  const handlePrevious = () => {
    if (cursors.length > 0) {
      const newCursors = [...cursors];
      const previousCursor = newCursors.pop();
      setCursors(newCursors);
      setCurrentCursor(previousCursor || undefined);
    }
  };

  const paymentColumns = [
    {
      key: 'id',
      label: 'Payment ID',
      className: 'font-mono text-xs w-[180px]',
      render: (payment: PaymentIntent) => (
        <div className="flex flex-col">
          <span className="text-foreground font-medium">{payment.id.slice(0, 20)}...</span>
          {payment.description && (
            <span className="text-xs text-muted-foreground mt-0.5">{payment.description}</span>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      className: 'w-[120px]',
      render: (payment: PaymentIntent) => (
        <span className="font-semibold text-base">{formatCurrency(payment.amount, payment.currency)}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      className: 'w-[140px]',
      render: (payment: PaymentIntent) => <StatusBadge status={payment.status} />,
    },
    {
      key: 'customer',
      label: 'Customer',
      className: 'w-[150px]',
      render: (payment: PaymentIntent) => (
        <span className="text-sm">
          {payment.customer ? (
            <span className="font-mono text-xs text-muted-foreground">{payment.customer.slice(0, 15)}...</span>
          ) : (
            <span className="text-muted-foreground italic">Guest</span>
          )}
        </span>
      ),
    },
    {
      key: 'payment_method',
      label: 'Payment Method',
      className: 'w-[140px]',
      render: (payment: PaymentIntent) => (
        <span className="text-sm text-muted-foreground">
          {payment.payment_method ? 'Card' : 'Not set'}
        </span>
      ),
    },
    {
      key: 'created',
      label: 'Date',
      className: 'w-[160px]',
      render: (payment: PaymentIntent) => (
        <span className="text-sm text-muted-foreground">{formatDate(payment.created)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2" data-testid="text-page-title">Payments</h1>
        <p className="text-muted-foreground">View and manage all payment intents</p>
      </div>

      {error && (
        <ErrorState 
          title="Failed to load payments"
          message={(error as Error).message}
          onRetry={() => refetch()}
        />
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Payment Intents</CardTitle>
              <CardDescription>All payment intents from your Stripe account</CardDescription>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search payments..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-payments"
                />
              </div>
              <Button variant="outline" size="icon" data-testid="button-filter">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={paymentsData?.data || []}
            columns={paymentColumns}
            isLoading={isLoading}
            emptyMessage="No payments found"
            pagination={{
              hasMore: paymentsData?.hasMore || false,
              onNext: handleNext,
              onPrevious: handlePrevious,
              canGoPrevious: cursors.length > 0,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
