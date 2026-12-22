import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

/** @param {Record<string, any>} props */
function Spinner({ className, ...props }) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={cn("animate-spin text-current", className)}
      {...props}
    />
  );
}

export { Spinner };
