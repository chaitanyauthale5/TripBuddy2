import { cn } from "@/lib/utils";

type Props = {
  name: string;
  color: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeMap = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
};

export function Avatar({ name, color, size = "md", className }: Props) {
  const initials = name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold text-white ring-2 ring-background",
        sizeMap[size],
        className,
      )}
      style={{ background: color }}
      aria-label={name}
    >
      {initials}
    </div>
  );
}

export function AvatarStack({ members, max = 4 }: { members: { name: string; avatarColor: string }[]; max?: number }) {
  const visible = members.slice(0, max);
  const rest = members.length - visible.length;
  return (
    <div className="flex -space-x-2">
      {visible.map((m, i) => (
        <Avatar key={i} name={m.name} color={m.avatarColor} size="sm" />
      ))}
      {rest > 0 && (
        <div className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground ring-2 ring-background">
          +{rest}
        </div>
      )}
    </div>
  );
}
