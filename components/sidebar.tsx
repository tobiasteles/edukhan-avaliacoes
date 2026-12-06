"use client";

import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { SidebarItem } from "./sidebar-item";
import { logout } from "@/actions/auth";
import { BarChart3, LayoutDashboard, LogOut, Megaphone, ShoppingBag } from "lucide-react";

type Props = {
  className?: string;
};

export const Sidebar = ({ className }: Props) => {
  return (
    <div
      className={cn(
        "flex bg-white h-full lg:w-[256px] lg:fixed left-0 top-0 px-4 border-r-2 flex-col",
        className
      )}
    >
        <Link href="/dashboard">
      <div className="pt-8 pl-4 pb-7 flex items-center gap-x-3 max-w-full overflow-hidden">
        <Image src="/SIMBOLO-3.png" height={50} width={50} alt="Logo" />
        <h1 className="text-xl lg:text-lg font-extrabold text-blue-700 tracking-wide wrap-break-word w-full">
          Avaliações
        </h1>
      </div>
      </Link>
      <div className="flex flex-col gap-y-2 flex-1">
        <SidebarItem label="Painel" href="/dashboard" icon={LayoutDashboard} />
        <SidebarItem label="Progresso" href="/progress" icon={BarChart3} />
        <SidebarItem label="Anúncios" href="/announcements" icon={Megaphone} />
        <SidebarItem label="Lojinha" href="/pointBank" icon={ShoppingBag} />
      </div>
      <div className="p-4">
        <form action={logout}>
          <button
            type="submit"
            className="flex items-center gap-x-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </form>
      </div>
    </div>
    
  );
};
