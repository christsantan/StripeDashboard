import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ErrorState } from "@/components/error-state";
import { StatusBadge } from "@/components/status-badge";
import { Search, Filter } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { CheckoutSession } from "@shared/schema";

export default function CheckoutSessions() {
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

  const { data: sessionsData, isLoading, error, refetch } = useQuery<{ data: CheckoutSession[]; hasMore: boolean; lastId?: string | null; nextPage?: string | null }>({
    queryKey: ['/api/checkout-sessions', { limit, search: searchQuery, starting_after: currentCursor }],
  });

  const handleNext = () => {
    const nextCursor = sessionsData?.nextPage || sessionsData?.lastId;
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
    return 'CS';
  };

  const sessionColumns = [
    {
      key: 'customer',
      label: 'Client',
      className: 'w-[250px]',
      render: (session: CheckoutSession) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
              {getInitials(session.customer_details?.name || null, session.customer_details?.email || null)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="font-medium truncate">
              {session.customer_details?.name || session.customer_details?.email || 'Client anonyme'}
            </span>
            {session.customer_details?.email && session.customer_details?.name && (
              <span className="text-xs text-muted-foreground truncate">{session.customer_details.email}</span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Montant',
      className: 'w-[120px]',
      render: (session: CheckoutSession) => (
        <span className="font-semibold text-green-600 dark:text-green-400">
          {session.amount_total ? formatCurrency(session.amount_total, session.currency || 'eur') : '-'}
        </span>
      ),
    },
    {
      key: 'payment_status',
      label: 'Statut',
      className: 'w-[120px]',
      render: (session: CheckoutSession) => (
        <StatusBadge status={session.payment_status} />
      ),
    },
    {
      key: 'mode',
      label: 'Type',
      className: 'w-[120px]',
      render: (session: CheckoutSession) => (
        <span className="text-sm">
          {session.mode === 'payment' ? 'Paiement unique' : 
           session.mode === 'subscription' ? 'Abonnement' : 'Configuration'}
        </span>
      ),
    },
    {
      key: 'id',
      label: 'Session ID',
      className: 'font-mono text-xs w-[160px]',
      render: (session: CheckoutSession) => (
        <span className="text-muted-foreground">{session.id.slice(0, 18)}...</span>
      ),
    },
    {
      key: 'created',
      label: 'Date de création',
      className: 'w-[160px]',
      render: (session: CheckoutSession) => (
        <span className="text-sm text-muted-foreground">{formatDate(session.created)}</span>
      ),
    },
  ];

  const totalPaid = sessionsData?.data
    .filter(s => s.payment_status === 'paid')
    .reduce((sum, s) => sum + (s.amount_total || 0), 0) || 0;

  const paidCount = sessionsData?.data.filter(s => s.payment_status === 'paid').length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Sessions de paiement</h1>
        <p className="text-muted-foreground mt-2">
          Toutes les sessions de paiement Stripe avec les détails des clients
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sessions payées</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{paidCount}</div>
            <p className="text-xs text-muted-foreground">
              sur {sessionsData?.data.length || 0} sessions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total payé</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {formatCurrency(totalPaid, 'eur')}
            </div>
            <p className="text-xs text-muted-foreground">
              Montant total collecté
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Montant moyen</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {paidCount > 0 ? formatCurrency(totalPaid / paidCount, 'eur') : '-'}
            </div>
            <p className="text-xs text-muted-foreground">
              Par transaction
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Liste des sessions</CardTitle>
          <CardDescription>Qui a payé, quand et combien</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher par nom, email, ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>

          {error ? (
            <ErrorState 
              title="Erreur de chargement"
              message="Impossible de charger les sessions de paiement"
              onRetry={() => refetch()}
            />
          ) : (
            <DataTable
              columns={sessionColumns}
              data={sessionsData?.data || []}
              isLoading={isLoading}
              emptyMessage={searchQuery 
                ? "Aucune session ne correspond à votre recherche" 
                : "Aucune session de paiement pour le moment"}
              pagination={{
                hasMore: sessionsData?.hasMore || false,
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
