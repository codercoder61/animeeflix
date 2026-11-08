import { cn } from "cn"

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-7 shrink-0 overflow-hidden rounded-md",
        className
      )}
    >
      <svg viewBox="0 0 64 64" aria-hidden="true" className="size-full">
        <rect width="64" height="64" fill="#070818" />
        <path
          fill="#8B86F4"
          d="M26.50 17.33 L14.30 46.73 L18.50 48.47 L30.70 19.07Z"
        />
        <path
          fill="#8B86F4"
          d="M30.13 15.15 L45.53 48.75 L49.67 46.85 L34.27 13.25Z"
        />
        <path fill="#FFFFFF" d="M29.00 31.12 L29.00 41.38 L37.31 36.25Z" />
      </svg>
    </span>
  )
}
