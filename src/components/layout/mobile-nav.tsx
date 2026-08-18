"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_SECTIONS } from "@/lib/nav";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function MobileNavDrawer() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted"
        aria-label="Abrir menu"
      >
        <Icon name="menu" className="h-5 w-5" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-sidebar text-sidebar-foreground flex flex-col">
            <div className="flex items-center justify-between px-5 h-16 shrink-0">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center font-bold text-white text-sm">FF</div>
                <span className="font-semibold text-white">Financeiro Família</span>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Fechar menu">
                <Icon name="x" className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 pb-6 space-y-5">
              {NAV_SECTIONS.map((section, i) => (
                <div key={i}>
                  {section.title && (
                    <p className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">
                      {section.title}
                    </p>
                  )}
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      const active = isActive(pathname, item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                            active ? "bg-sidebar-active text-white" : "text-sidebar-foreground hover:bg-sidebar-active/60 hover:text-white"
                          )}
                        >
                          <Icon name={item.icon} className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}

const BOTTOM_ITEMS = [
  { label: "Início", href: "/", icon: "home" },
  { label: "Visão", href: "/visao-geral", icon: "layout-dashboard" },
  { label: "Novo", href: "/movimentacoes/novo", icon: "plus" },
  { label: "Caixa", href: "/fluxo-de-caixa", icon: "trending-up" },
  { label: "IA", href: "/assistente", icon: "sparkles" },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-card border-t border-border pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-5">
        {BOTTOM_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const isCenter = item.label === "Novo";
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex items-center justify-center rounded-full",
                  isCenter ? "h-9 w-9 bg-primary text-white -mt-4 shadow-md shadow-primary/30" : "h-6 w-6"
                )}
              >
                <Icon name={item.icon} className={isCenter ? "h-5 w-5" : "h-5 w-5"} />
              </span>
              {!isCenter && item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
