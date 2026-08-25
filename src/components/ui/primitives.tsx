import type { ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { forwardRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const buttonVariants = {
  primary: "border border-[var(--color-action-700)] bg-[var(--color-action-700)] text-white hover:bg-[var(--color-action-800)] hover:border-[var(--color-action-800)]",
  secondary: "border border-[var(--color-ink-200)] bg-white text-[var(--color-ink-900)] hover:border-[var(--color-ink-400)] hover:bg-[var(--color-paper-50)]",
  ghost: "border border-transparent bg-transparent text-[var(--color-ink-700)] hover:text-[var(--color-ink-950)]",
  danger: "border border-[var(--color-negative-100)] bg-white text-[var(--color-negative-600)] hover:bg-[var(--color-negative-100)]",
};

const buttonSizes = {
  sm: "min-h-9 px-3 text-[13px] gap-1.5",
  md: "min-h-10 px-3.5 text-sm gap-2",
  lg: "min-h-11 px-4.5 text-sm gap-2",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonVariants; size?: keyof typeof buttonSizes };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant = "primary", size = "md", ...props }, ref) => (
  <button ref={ref} className={cn("inline-flex items-center justify-center whitespace-nowrap rounded-[5px] font-medium transition-[background-color,border-color,color] duration-150 disabled:cursor-not-allowed disabled:opacity-50", buttonVariants[variant], buttonSizes[size], className)} {...props} />
));
Button.displayName = "Button";

export function LinkButton({ href, className, variant = "primary", size = "md", children }: { href: string; className?: string; variant?: keyof typeof buttonVariants; size?: keyof typeof buttonSizes; children: React.ReactNode }) {
  return <Link href={href} className={cn("inline-flex items-center justify-center whitespace-nowrap rounded-[5px] font-medium transition-[background-color,border-color,color] duration-150", buttonVariants[variant], buttonSizes[size], className)}>{children}</Link>;
}

const fieldBase = "w-full rounded-[5px] border border-[var(--color-ink-200)] bg-white text-sm text-[var(--color-ink-900)] placeholder:text-[var(--color-ink-400)] transition-[border-color,box-shadow] duration-150 focus:border-[var(--color-brand-700)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-100)]";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => <input ref={ref} className={cn("h-11 px-3.5", fieldBase, className)} {...props} />);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => <textarea ref={ref} className={cn("px-3.5 py-3", fieldBase, className)} {...props} />);
Textarea.displayName = "Textarea";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...props }, ref) => (
  <select ref={ref} className={cn("h-11 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 20 20%22><path d=%22M5.5 7.5l4.5 4.5 4.5-4.5%22 stroke=%22%2359636f%22 stroke-width=%221.4%22 fill=%22none%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/></svg>')] bg-[length:15px] bg-[right_10px_center] bg-no-repeat px-3.5 pr-8", fieldBase, className)} {...props}>{children}</select>
));
Select.displayName = "Select";

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor?: string; hint?: string; children: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5"><label htmlFor={htmlFor} className="text-[13px] font-semibold text-[var(--color-ink-800)] sm:text-sm">{label}</label>{children}{hint ? <p className="text-[11px] leading-5 text-[var(--color-ink-500)] sm:text-xs">{hint}</p> : null}</div>;
}

export function Avatar({ src, name, size = 40, className }: { src?: string | null; name: string; size?: number; className?: string }) {
  const initials = name.split(/\s+/).slice(0, 2).map((p) => p.charAt(0)).join("").toUpperCase();
  if (src) return <img src={src} alt={name} width={size} height={size} className={cn("rounded-full object-cover ring-1 ring-black/5", className)} style={{ width: size, height: size }} />;
  return <div className={cn("flex items-center justify-center rounded-full bg-[var(--color-brand-100)] font-semibold text-[var(--color-brand-800)] ring-1 ring-black/5", className)} style={{ width: size, height: size, fontSize: size * 0.34 }} aria-hidden>{initials}</div>;
}

const badgeTones = {
  neutral: "border-[var(--color-ink-200)] text-[var(--color-ink-600)]",
  positive: "border-[var(--color-positive-100)] text-[var(--color-positive-600)]",
  pending: "border-[var(--color-pending-100)] text-[var(--color-pending-600)]",
  negative: "border-[var(--color-negative-100)] text-[var(--color-negative-600)]",
  brand: "border-[var(--color-brand-100)] text-[var(--color-brand-700)]",
};
export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof badgeTones; className?: string; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-[3px] border bg-transparent px-1.5 py-0.5 text-[11px] font-medium", badgeTones[tone], className)}>{children}</span>;
}

export function Skeleton({ className }: { className?: string }) { return <div className={cn("animate-pulse rounded-[4px] bg-[var(--color-ink-100)]", className)} />; }

export function EmptyState({ title, description, action, eyebrow }: { title: string; description?: string; action?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="tp-empty">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <p className={cn("font-semibold text-[var(--color-ink-900)]", eyebrow && "mt-2")}>{title}</p>
      {description ? <p className="mt-1.5 max-w-xl text-[13px] leading-5 text-[var(--color-ink-600)] sm:text-sm sm:leading-6">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  return <span className="group relative inline-flex">{children}<span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-max max-w-[220px] -translate-x-1/2 rounded-[4px] bg-[var(--color-ink-900)] px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">{label}</span></span>;
}
