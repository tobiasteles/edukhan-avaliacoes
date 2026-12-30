"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bloco, type NomeDoBloco } from "@/components/brand/bloco";

type Props = {
  label: string;
  bloco: NomeDoBloco;
  href: string;
};

export const SidebarItem = ({
  label,
  bloco,
  href,
}: Props) => {
  const pathname = usePathname();
  const active = pathname === href;

  return (
    <Button
      variant="ghost"
      className={`justify-start h-13 gap-x-3 ${active ? "bg-ek-azul/10 text-ek-azul" : "text-ek-tinta"}`}
      asChild
    >
      <Link href={href} aria-current={active ? "page" : undefined}>
        <Bloco nome={bloco} />
        {label}
      </Link>
    </Button>
  );
};
