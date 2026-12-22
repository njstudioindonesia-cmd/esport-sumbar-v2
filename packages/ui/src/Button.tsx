import React from "react";
import { twMerge } from "tailwind-merge";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    const sizeClasses = {
      sm: "h-9 px-3.5 text-xs gap-1.5 min-h-[36px]",
      md: "h-11 px-5 text-sm gap-2 min-h-[44px]",
      lg: "h-12 px-6 text-base gap-2.5 min-h-[48px]",
    }[size];

    const variantClasses = {
      // WCAG AA 5.10:1 (#FFFFFF on #D91147) & 6.65:1 hover (#B80D3B)
      primary:
        "bg-[#D91147] text-white hover:bg-[#B80D3B] active:bg-[#9E0B33] font-bold border border-transparent",
      // Solid matte tonal secondary
      secondary:
        "bg-[#1C1F29] text-[#F7F6F2] hover:bg-[#252936] border border-white/[0.12] hover:border-white/25 font-semibold",
      // WCAG AA 4.83:1 (#FFFFFF on #D92D20)
      danger:
        "bg-[#D92D20] text-white hover:bg-[#B42318] active:bg-[#912018] font-bold border border-transparent",
      // Clean ghost action
      ghost:
        "bg-transparent text-[#A8ABB6] hover:text-[#F7F6F2] hover:bg-white/[0.06] border border-transparent font-medium",
    }[variant];

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={twMerge(
          "inline-flex items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#D91147] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C10] disabled:opacity-45 disabled:cursor-not-allowed",
          sizeClasses,
          variantClasses,
          className
        )}
        {...props}
      >
        {isLoading ? (
          <span
            aria-hidden="true"
            className="w-4 h-4 border-2 border-white/25 border-t-white rounded-full animate-spin"
          />
        ) : (
          leftIcon
        )}
        <span>{children}</span>
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = "Button";
