import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ErrorState } from "@/components/error-state";
import { Search, Filter } from "lucide-react";
import { formatCurrency, formatDate, getPaymentMethodDisplay } from "@/lib/utils";
import type { Charge } from "@shared/schema";

export default function Charges() {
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

  const { data: chargesData, isLoading, error, refetch } = useQuery<{ data: Charge[]; hasMore: boolean; lastId?: string | null; nextPage?: string | null }>({
    queryKey: ['/api/charges', { limit, search: searchQuery, starting_after: currentCursor }],
  });

  const handleNext = () => {
    const nextCursor = chargesData?.nextPage || chargesData?.lastId;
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

  const chargeColumns = [
    {
      key: 'id',
      label: 'Charge ID',
      className: 'font-mono text-xs w-[180px]',
      render: (charge: Charge) => (
        <div className="flex flex-col">
          <span className="text-foreground font-medium">{charge.id.slice(0, 20)}...</span>
          {charge.description && (
            <span className="text-xs text-muted-foreground mt-0.5">{charge.description}</span>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      className: 'w-[120px]',
      render: (charge: Charge) => (
        <div className="flex flex-col">
          <span className="font-semibold text-base">{formatCurrency(charge.amount, charge.currency)}</span>
          {charge.amount_refunded > 0 && (
            <span className="text-xs text-amber-600 dark:text-amber-400">
              Refunded: {formatCurrency(charge.amount_refunded, charge.currency)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      className: 'w-[140px]',
      render: (charge: Charge) => <StatusBadge status={charge.paid ? 'succeeded' : charge.status} />,
    },
    {
      key: 'payment_method',
      label: 'Payment Method',
      className: 'w-[150px]',
      render: (charge: Charge) => (
        <span className="text-sm">
          {charge.payment_method_details ? (
            getPaymentMethodDisplay(
              charge.payment_method_details.type,
              charge.payment_method_details.card?.brand,
              charge.payment_method_details.card?.last4
            )
          ) : (
            <span className="text-muted-foreground">N/A</span>
          )}
        </span>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      className: 'w-[150px]',
      render: (charge: Charge) => (
        <span className="text-sm">
          {charge.customer ? (
            <span className="font-mono text-xs text-muted-foreground">{charge.customer.slice(0, 15)}...</span>
          ) : (
            <span className="text-muted-foreground italic">Guest</span>
          )}
        </span>
      ),
    },
    {
      key: 'created',
      label: 'Date',
      className: 'w-[160px]',
      render: (charge: Charge) => (
        <span className="text-sm text-muted-foreground">{formatDate(charge.created)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2" data-testid="text-page-title">Charges</h1>
        <p className="text-muted-foreground">View all charges and transactions</p>
      </div>

      {error && (
        <ErrorState 
          title="Failed to load charges"
          message={(error as Error).message}
          onRetry={() => refetch()}
        />
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Charge History</CardTitle>
              <CardDescription>All charges from your Stripe account</CardDescription>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search charges..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-charges"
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
            data={chargesData?.data || []}
            columns={chargeColumns}
            isLoading={isLoading}
            emptyMessage="No charges found"
            pagination={{
              hasMore: chargesData?.hasMore || false,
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
