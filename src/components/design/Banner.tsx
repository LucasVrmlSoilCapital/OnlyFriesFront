import React from "react";
import { Badge } from "./Badge";

interface BannerProps {
  variant: "alert" | "neutral";
  tag: string;
  children: React.ReactNode;
}

export const Banner: React.FC<BannerProps> = ({ variant, tag, children }) => (
  <div
    role={variant === "alert" ? "alert" : undefined}
    className="flex items-center gap-inside rounded-block border-line border-ink bg-paper p-inside font-body text-body text-ink shadow-hard"
  >
    <Badge variant={variant}>{tag}</Badge>
    <p>{children}</p>
  </div>
);
