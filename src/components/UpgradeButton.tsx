
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Crown, Sparkles, Loader2 } from "lucide-react";
import { openBilling } from "@/lib/premium";

interface UpgradeButtonProps {
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline" | "ghost";
  className?: string;
  showText?: boolean;
}

const UpgradeButton: React.FC<UpgradeButtonProps> = ({ 
  size = "default", 
  variant = "default",
  className = "",
  showText = true 
}) => {
  const [isUpgrading, setIsUpgrading] = useState(false);

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    await openBilling("checkout");
    setIsUpgrading(false);
  };

  return (
    <Button
      onClick={handleUpgrade}
      disabled={isUpgrading}
      size={size}
      variant={variant}
      className={`bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white font-semibold ${className}`}
    >
      {isUpgrading ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          {showText && "Processing..."}
        </>
      ) : (
        <>
          <Crown className="w-4 h-4 mr-2" />
          {showText && "Upgrade to Premium"}
        </>
      )}
    </Button>
  );
};

export default UpgradeButton;
