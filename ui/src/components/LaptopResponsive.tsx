import type { HTMLAttributes } from "react";

export function LaptopResponsive({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={`laptop-responsive ${className}`}
    />
  );
}
