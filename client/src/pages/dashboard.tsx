import { useQuery } from "@tanstack/react-query";
import { MetricCard } from "@/components/metric-card";
import { DollarSign, CreditCard, Users, Package } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import { ErrorState } from "@/components/error-state";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { DashboardMetrics, PaymentIntent } from "@shared/schema";

export default function Dashboard() {
  const { data: metrics, isLoading: metricsLoading, error: metricsError, refetch: refetchMetrics } = useQuery<DashboardMetrics>({
    queryKey: ['/api/metrics'],
  });

  const { data: recentPaymentsResponse, isLoading: paymentsLoading, error: paymentsError } = useQuery<{ data: PaymentIntent[] }>({
    queryKey: ['/api/payments', { limit: 5 }],
  });

  const recentPayments = recentPaymentsResponse?.data || [];

  const paymentColumns = [
    {
      key: 'id',
      label: 'Payment ID',
      className: 'font-mono text-xs',
      render: (payment: PaymentIntent) => (
        <span className="text-muted-foreground">{payment.id.slice(0, 20)}...</span>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (payment: PaymentIntent) => (
        <span className="font-semibold">{formatCurrency(payment.amount, payment.currency)}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (payment: PaymentIntent) => <StatusBadge status={payment.status} />,
    },
    {
      key: 'created',
      label: 'Date',
      render: (payment: PaymentIntent) => (
        <span className="text-sm text-muted-foreground">{formatDate(payment.created)}</span>
      ),
    },
  ];

  if (metricsError) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold mb-2" data-testid="text-page-title">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your Stripe account activity</p>
        </div>
        <ErrorState 
          title="Failed to load dashboard metrics"
          message={(metricsError as Error).message}
          onRetry={() => refetchMetrics()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2" data-testid="text-page-title">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your Stripe account activity</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {metricsLoading ? (
          [...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="h-20 animate-pulse bg-muted rounded" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <MetricCard
              title="Total Revenue"
              value={formatCurrency(metrics?.totalRevenue || 0)}
              icon={DollarSign}
              description="All-time revenue"
            />
            <MetricCard
              title="Payments"
              value={metrics?.paymentCount || 0}
              icon={CreditCard}
              description="Total payment intents"
            />
            <MetricCard
              title="Customers"
              value={metrics?.customerCount || 0}
              icon={Users}
              description="Active customers"
            />
            <MetricCard
              title="Products"
              value={metrics?.productCount || 0}
              icon={Package}
              description="Active products"
            />
          </>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Payments</CardTitle>
          <CardDescription>Latest payment intents from your Stripe account</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            data={recentPayments || []}
            columns={paymentColumns}
            isLoading={paymentsLoading}
            emptyMessage="No recent payments found"
          />
        </CardContent>
      </Card>
    </div>
  );
}
