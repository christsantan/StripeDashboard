import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, XCircle, AlertCircle } from "lucide-react";

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const getStatusConfig = (status: string) => {
    const normalized = status.toLowerCase();
    
    if (normalized === 'succeeded' || normalized === 'paid') {
      return {
        variant: 'default' as const,
        icon: CheckCircle2,
        label: 'Succeeded',
        className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800',
      };
    }
    
    if (normalized === 'processing' || normalized === 'requires_confirmation') {
      return {
        variant: 'secondary' as const,
        icon: Clock,
        label: 'Processing',
        className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800',
      };
    }
    
    if (normalized === 'canceled' || normalized === 'cancelled' || normalized === 'failed') {
      return {
        variant: 'destructive' as const,
        icon: XCircle,
        label: 'Canceled',
        className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800',
      };
    }
    
    if (normalized === 'requires_payment_method' || normalized === 'requires_action') {
      return {
        variant: 'secondary' as const,
        icon: AlertCircle,
        label: 'Requires Action',
        className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800',
      };
    }
    
    return {
      variant: 'secondary' as const,
      icon: Clock,
      label: status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' '),
      className: '',
    };
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className={`flex items-center gap-1 w-fit ${config.className}`}>
      <Icon className="h-3 w-3" />
      <span className="text-xs font-medium">{config.label}</span>
    </Badge>
  );
}
