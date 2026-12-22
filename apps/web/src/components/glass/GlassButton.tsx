"use client";

import React, { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { MOTION_SPRINGS } from "./MotionPresets";

export interface GlassButtonProps
  extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "tinted";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children?: React.ReactNode;
}

export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      className,
      variant = "secondary",
      size = "md",
      isLoading = false,
      disabled = false,
      leftIcon,
      rightIcon,
      children,
      ...props
    },
    ref
  ) => {
    const isInteractive = !disabled && !isLoading;

    const baseClasses =
      "relative inline-flex items-center justify-center font-semibold transition-colors cursor-pointer " +
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D79] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05051A] " +
      "disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none";

    const variantClasses = {
      primary:
        "bg-[#D91147] hover:bg-[#B80D3B] active:bg-[#9E0B33] text-white font-bold border border-transparent",
      secondary:
        "bg-[#14143A] hover:bg-[#1D1D4A] active:bg-[#25255C] text-white border border-white/[0.12] hover:border-[#6A7396]",
      ghost:
        "bg-transparent hover:bg-white/[0.06] active:bg-white/[0.10] text-[#B8C0D8] hover:text-white border border-transparent font-medium",
      danger:
        "bg-[#D92D20] hover:bg-[#B42318] active:bg-[#912018] text-white font-bold border border-transparent",
      tinted:
        "bg-[#D91147]/16 hover:bg-[#D91147]/25 text-white border border-[#D91147]/45",
    };

    const sizeClasses = {
      sm: "h-9 min-h-[36px] px-3.5 text-xs rounded-lg gap-1.5",
      md: "h-11 min-h-[44px] px-5 text-sm rounded-lg gap-2",
      lg: "h-12 min-h-[48px] px-6 text-base rounded-lg gap-2.5",
      icon: "h-11 w-11 min-h-[44px] min-w-[44px] p-0 rounded-lg",
    };

    return (
      <motion.button
        ref={ref}
        whileTap={isInteractive ? { scale: 0.98 } : undefined}
        transition={MOTION_SPRINGS.snappy}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        className={cn(
          baseClasses,
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading && (
          <Loader2
            className={cn(
              "w-4 h-4 animate-spin text-current",
              children ? "mr-1" : ""
            )}
            aria-hidden="true"
          />
        )}
        {!isLoading && leftIcon && (
          <span className="inline-flex shrink-0" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        {children}
        {!isLoading && rightIcon && (
          <span className="inline-flex shrink-0" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </motion.button>
    );
  }
);

GlassButton.displayName = "GlassButton";
