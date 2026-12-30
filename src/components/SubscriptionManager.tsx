
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Crown, Settings, Loader2 } from "lucide-react";
import { openBilling } from "@/lib/premium";
import { toast } from "sonner";

interface SubscriptionManagerProps {
  isPaid: boolean;
  onRefreshStatus: () => void;
}

const SubscriptionManager: React.FC<SubscriptionManagerProps> = ({ 
  isPaid, 
  onRefreshStatus 
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleManageSubscription = async () => {
    setIsLoading(true);
    await openBilling("portal");
    setIsLoading(false);
  };

  const handleRefreshStatus = () => {
    onRefreshStatus();
    toast.success("Subscription status refreshed!");
  };

  if (!isPaid) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="flex items-center gap-1 border-yellow-400 text-yellow-700 hover:bg-yellow-50"
        onClick={handleRefreshStatus}
      >
        <Crown size={16} />
        Refresh Status
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className="flex items-center gap-1 border-emerald-400 text-emerald-900 hover:bg-emerald-100"
      onClick={handleManageSubscription}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : (
        <Settings size={16} />
      )}
      Manage Subscription
    </Button>
  );
};

export default SubscriptionManager;
