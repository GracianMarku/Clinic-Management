import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function SiteLink({ to, children, variant = "primary", className = "", onClick }: {
  to: string; children: ReactNode; variant?: "primary" | "outline" | "white"; className?: string; onClick?: () => void;
}) {
  return <Button onClick={onClick} nativeButton={false} render={<Link to={to} />}
    variant={variant === "outline" ? "outline" : "default"}
    className={`h-12 gap-2 rounded-full px-6 text-sm font-medium ${variant === "white" ? "bg-white text-teal-950 hover:bg-teal-50" : variant === "primary" ? "bg-teal-800 text-white hover:bg-teal-950" : "border-slate-300 bg-transparent text-slate-800 hover:bg-slate-50"} ${className}`}>
    {children}
  </Button>;
}
