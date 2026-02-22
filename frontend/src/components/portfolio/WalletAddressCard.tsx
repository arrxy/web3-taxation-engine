"use client";

import HudCard from "@/components/ui/HudCard";

type Props = { address: string | null };

function truncateAddress(addr: string): string {
  if (addr.length <= 16) return addr;
  return `${addr.slice(0, 8)}…${addr.slice(-6)}`;
}

export default function WalletAddressCard({ address }: Props) {
  return (
    <HudCard className="p-4">
      <p className="text-[var(--muted)] text-xs uppercase tracking-wider">Wallet</p>
      <p className="text-sm font-mono text-[var(--cyan)] mt-1 break-all">
        {address ? truncateAddress(address) : "—"}
      </p>
      <p className="text-[var(--muted)] text-xs mt-2">
        Transactions shown are for the current fiscal year.
      </p>
    </HudCard>
  );
}
