import Image from "next/image";
import Link from "next/link";

export function AppHeader({ title }: { title?: string }) {
  return (
    <header className="flex items-center justify-between">
      <Link href="/" className="flex items-center gap-3">
        <Image src="/ymm/owl.png" alt="Your Money Mentor" width={36} height={36} priority />
        <div>
          <div className="text-xs text-[var(--ymm-text-muted)]">Your Money Mentor</div>
          <div className="text-base font-semibold leading-tight">{title ?? "Interactive prototypes"}</div>
        </div>
      </Link>

      <nav className="flex items-center gap-2">
        <Link
          href="/credit-sim"
          className="rounded-full px-3 py-1.5 text-sm font-medium"
          style={{ background: "var(--ymm-border)" }}
        >
          Credit Sim
        </Link>
        <Link
          href="/subscription-audit"
          className="rounded-full px-3 py-1.5 text-sm font-medium"
          style={{ background: "var(--ymm-border)" }}
        >
          Audit
        </Link>
      </nav>
    </header>
  );
}
