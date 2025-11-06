import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ErrorState } from "@/components/error-state";
import { Search, Filter } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Customer } from "@shared/schema";

export default function Customers() {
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

  const { data: customersData, isLoading, error, refetch } = useQuery<{ data: Customer[]; hasMore: boolean; lastId?: string | null; nextPage?: string | null }>({
    queryKey: ['/api/customers', { limit, search: searchQuery, starting_after: currentCursor }],
  });

  const handleNext = () => {
    const nextCursor = customersData?.nextPage || customersData?.lastId;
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

  const getInitials = (name: string | null, email: string | null): string => {
    if (name) {
      const parts = name.split(' ');
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return name.slice(0, 2).toUpperCase();
    }
    if (email) {
      return email.slice(0, 2).toUpperCase();
    }
    return 'CU';
  };

  const customerColumns = [
    {
      key: 'customer',
      label: 'Nom',
      className: 'w-[250px]',
      render: (customer: Customer) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
              {getInitials(customer.name, customer.email)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="font-medium truncate">
              {customer.name || customer.email || 'Client anonyme'}
            </span>
            {customer.email && customer.name && (
              <span className="text-xs text-muted-foreground truncate">{customer.email}</span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'E-mail',
      className: 'w-[200px]',
      render: (customer: Customer) => (
        <span className="text-sm truncate">
          {customer.email || '-'}
        </span>
      ),
    },
    {
      key: 'created',
      label: 'Créé le',
      className: 'w-[140px]',
      render: (customer: Customer) => (
        <span className="text-sm text-muted-foreground">{formatDate(customer.created)}</span>
      ),
    },
    {
      key: 'totalSpent',
      label: 'Total des dépenses',
      className: 'w-[140px]',
      render: (customer: Customer) => (
        <span className="font-semibold text-green-600 dark:text-green-400">
          {formatCurrency(customer.totalSpent || 0, customer.currency || 'eur')}
        </span>
      ),
    },
    {
      key: 'paymentCount',
      label: 'Paiements',
      className: 'w-[100px] text-center',
      render: (customer: Customer) => (
        <span className="text-sm font-medium">
          {customer.paymentCount || 0}
        </span>
      ),
    },
    {
      key: 'totalRefunded',
      label: 'Remboursements',
      className: 'w-[140px]',
      render: (customer: Customer) => (
        <span className={`font-semibold ${(customer.totalRefunded || 0) > 0 ? 'text-red-600 dark:text-red-400' : ''}`}>
          {formatCurrency(customer.totalRefunded || 0, customer.currency || 'eur')}
        </span>
      ),
    },
    {
      key: 'latestPayment',
      label: 'Dernier paiement',
      className: 'w-[160px]',
      render: (customer: Customer) => (
        <span className="text-sm text-muted-foreground">
          {customer.latestPayment ? formatDate(customer.latestPayment) : '-'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2" data-testid="text-page-title">Clients</h1>
        <p className="text-muted-foreground">Tous vos clients avec leurs statistiques de paiement</p>
      </div>

      {error && (
        <ErrorState 
          title="Failed to load customers"
          message={(error as Error).message}
          onRetry={() => refetch()}
        />
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Répertoire des clients</CardTitle>
              <CardDescription>Tous vos clients Stripe avec statistiques enrichies</CardDescription>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Rechercher par nom, email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-customers"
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
            data={customersData?.data || []}
            columns={customerColumns}
            isLoading={isLoading}
            emptyMessage="Aucun client trouvé"
            pagination={{
              hasMore: customersData?.hasMore || false,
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
