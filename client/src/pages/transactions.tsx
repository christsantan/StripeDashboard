import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { ErrorState } from "@/components/error-state";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Download } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Charge } from "@shared/schema";

interface EnrichedCharge extends Charge {
  refund_date?: number;
  failure_message?: string;
}

export default function Transactions() {
  const [cursors, setCursors] = useState<string[]>([]);
  const [currentCursor, setCurrentCursor] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState("");
  const [prevSearchQuery, setPrevSearchQuery] = useState("");
  const limit = 25;

  if (searchQuery !== prevSearchQuery) {
    setCursors([]);
    setCurrentCursor(undefined);
    setPrevSearchQuery(searchQuery);
  }

  const { data: transactionsData, isLoading, error, refetch } = useQuery<{ data: EnrichedCharge[]; hasMore: boolean; lastId?: string | null; nextPage?: string | null }>({
    queryKey: ['/api/transactions', { limit, search: searchQuery, starting_after: currentCursor }],
  });

  const handleNext = () => {
    const nextCursor = transactionsData?.nextPage || transactionsData?.lastId;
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

  const getStatusLabel = (charge: EnrichedCharge) => {
    if (charge.refunded) return 'Remboursé';
    if (charge.paid && charge.status === 'succeeded') return 'Réussi';
    if (charge.status === 'failed') return 'En échec';
    if (charge.status === 'pending') return 'En attente';
    return 'Annulé';
  };

  const getPaymentMethodDisplay = (charge: EnrichedCharge) => {
    const details = charge.payment_method_details;
    if (!details) return '-';
    
    if (details.type === 'card' && details.card) {
      return `•••• ${details.card.last4}`;
    }
    
    return details.type;
  };

  const getCustomerEmail = (charge: EnrichedCharge) => {
    if (charge.billing_details?.email) return charge.billing_details.email;
    if (charge.receipt_email) return charge.receipt_email;
    if (charge.customer && typeof charge.customer === 'object') {
      return (charge.customer as any).email || '-';
    }
    return '-';
  };

  const transactionColumns = [
    {
      key: 'amount',
      label: 'Montant',
      className: 'w-[120px]',
      render: (transaction: EnrichedCharge) => (
        <div className="flex flex-col">
          <span className="font-semibold">
            {formatCurrency(transaction.amount, transaction.currency)}
          </span>
          <span className="text-xs text-muted-foreground uppercase">{transaction.currency}</span>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'État',
      className: 'w-[130px]',
      render: (transaction: EnrichedCharge) => (
        <StatusBadge status={getStatusLabel(transaction)} />
      ),
    },
    {
      key: 'payment_method',
      label: 'Moyen de paiement',
      className: 'w-[140px]',
      render: (transaction: EnrichedCharge) => (
        <div className="flex items-center gap-2">
          {transaction.payment_method_details?.card && (
            <Badge variant="outline" className="font-mono text-xs">
              {transaction.payment_method_details.card.brand.toUpperCase()}
            </Badge>
          )}
          <span className="font-mono text-sm">{getPaymentMethodDisplay(transaction)}</span>
        </div>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      className: 'w-[180px]',
      render: (transaction: EnrichedCharge) => (
        <span className="text-sm truncate">
          {transaction.description || '-'}
        </span>
      ),
    },
    {
      key: 'customer',
      label: 'Client',
      className: 'w-[200px]',
      render: (transaction: EnrichedCharge) => (
        <span className="text-sm truncate">
          {getCustomerEmail(transaction)}
        </span>
      ),
    },
    {
      key: 'created',
      label: 'Date',
      className: 'w-[160px]',
      render: (transaction: EnrichedCharge) => (
        <span className="text-sm text-muted-foreground">{formatDate(transaction.created)}</span>
      ),
    },
    {
      key: 'refund_date',
      label: 'Date du remboursement',
      className: 'w-[180px]',
      render: (transaction: EnrichedCharge) => (
        <span className="text-sm text-muted-foreground">
          {transaction.refunded && transaction.refund_date 
            ? formatDate(transaction.refund_date) 
            : '—'}
        </span>
      ),
    },
    {
      key: 'failure_message',
      label: 'Motif du refus',
      className: 'w-[200px]',
      render: (transaction: EnrichedCharge) => (
        <span className="text-sm text-red-600 dark:text-red-400">
          {transaction.failure_message || '—'}
        </span>
      ),
    },
  ];

  const stats = transactionsData?.data.reduce((acc, t) => {
    acc.total++;
    if (t.paid && t.status === 'succeeded' && !t.refunded) acc.succeeded++;
    if (t.refunded) acc.refunded++;
    if (t.status === 'failed') acc.failed++;
    return acc;
  }, { total: 0, succeeded: 0, refunded: 0, failed: 0 }) || { total: 0, succeeded: 0, refunded: 0, failed: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
        <p className="text-muted-foreground mt-2">
          Toutes vos transactions Stripe avec détails complets
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tous</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Réussis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.succeeded}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Remboursés</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.refunded}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">En échec</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.failed}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Liste des transactions</CardTitle>
              <CardDescription>Historique complet de vos paiements</CardDescription>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Rechercher par client, description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error ? (
            <ErrorState 
              title="Erreur de chargement"
              message="Impossible de charger les transactions"
              onRetry={() => refetch()}
            />
          ) : (
            <DataTable
              columns={transactionColumns}
              data={transactionsData?.data || []}
              isLoading={isLoading}
              emptyMessage={searchQuery 
                ? "Aucune transaction ne correspond à votre recherche" 
                : "Aucune transaction pour le moment"}
              pagination={{
                hasMore: transactionsData?.hasMore || false,
                onNext: handleNext,
                onPrevious: handlePrevious,
                canGoPrevious: cursors.length > 0,
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
