"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BookOpenText, FolderKanban, History, Languages } from "lucide-react";

import { ApiStatusIndicator } from "@/components/layout/api-status-indicator";
import { UserMenu } from "@/components/layout/user-menu";
import { SettingsNav } from "@/components/settings/settings-nav";
import { cn } from "@/lib/utils";

const appName = "MxPage";
const sidebarSizes = { min: 200, max: 320, initial: 240, step: 8 };
const sidebarWidthKey = "mxpage:sidebar-width";

function snapWidth(width: number) {
  return Math.max(sidebarSizes.min, Math.min(sidebarSizes.max, Math.round(width / sidebarSizes.step) * sidebarSizes.step));
}

const navItems = [
  { href: "/", label: "一键详情页", icon: FolderKanban },
  { href: "/translate", label: "详情页翻译", icon: Languages },
  { href: "/xiaohongshu", label: "小红书图文", icon: BookOpenText },
  { href: "/history", label: "我的作品", icon: History },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isDetailFlow = /^\/projects\/[^/]+\/flow\//.test(pathname);
  const [width, setWidth] = useState(sidebarSizes.initial);
  const drag = useRef<{ id: number; x: number; width: number } | null>(null);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(sidebarWidthKey);
      if (saved && Number.isFinite(Number(saved))) setWidth(snapWidth(Number(saved)));
    } catch { /* Storage is optional. */ }
  }, []);
  function saveWidth(value: number) {
    const next = snapWidth(value);
    setWidth(next);
    try { localStorage.setItem(sidebarWidthKey, String(next)); } catch { /* Keep the session width. */ }
  }
  const isSettings = pathname === "/settings" || pathname.startsWith("/settings/") || pathname === "/monitor/usage";
  const activeNavHref = navItems.find(item => item.href !== "/" && (pathname === item.href || pathname.startsWith(`${item.href}/`)))?.href
    ?? (pathname === "/tasks" || /^\/projects\/[^/]+\/(editor|export)(\/|$)/.test(pathname) ? "/history" : "/");
  return (
    <div className="min-h-screen text-foreground" style={{ "--sidebar-width": `${width}px` } as CSSProperties}>
      <div className="mx-auto min-h-screen max-w-[1600px] px-4 py-5 md:px-6">
        <aside
          id="desktop-sidebar"
          className="fixed top-5 z-40 hidden h-[calc(100vh-2.5rem)] w-[var(--sidebar-width)] rounded-[2rem] border border-border bg-card shadow-soft md:block"
          style={{ left: "max(1.5rem, calc((100vw - 1600px) / 2 + 1.5rem))" }}
        >
          <div className="scrollbar-hidden flex h-full flex-col overflow-y-auto rounded-[inherit] p-5">
          <Link
            href="/"
            className="flex items-center gap-4 rounded-2xl border border-border bg-background p-4"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-white">
              <img src="/brand-icon.ico" alt={appName} className="h-full w-full object-cover" suppressHydrationWarning />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-lg font-semibold leading-6 tracking-normal text-slate-950 dark:text-white">{appName}</p>
              <p className="truncate text-xs leading-5 tracking-[0.02em] text-muted-foreground">AI 商品图文工作台</p>
            </div>
          </Link>

          {isSettings ? <div className="mt-6"><SettingsNav /></div> : <nav aria-label="主导航" className="mt-6 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={activeNavHref === item.href ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    activeNavHref === item.href
                      ? "bg-secondary font-medium text-foreground ring-1 ring-inset ring-border"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>}

          <div className="mt-auto pt-6">
            <UserMenu />
          </div>
          </div>
          <div role="separator" tabIndex={0} aria-orientation="vertical" aria-label="调整侧栏宽度" aria-controls="desktop-sidebar"
            aria-valuemin={sidebarSizes.min} aria-valuemax={sidebarSizes.max} aria-valuenow={width} aria-valuetext={`${width} 像素`}
            title="左右拖动调整宽度，也可使用方向键"
            className="group absolute left-[calc(100%+1px)] top-8 bottom-8 flex w-4 touch-none select-none items-center justify-center rounded-full outline-none cursor-col-resize"
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return;
              drag.current = { id: e.pointerId, x: e.clientX, width };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
              const start = drag.current;
              if (start?.id === e.pointerId) setWidth(snapWidth(start.width + e.clientX - start.x));
            }}
            onPointerUp={e => {
              const start = drag.current;
              if (start?.id === e.pointerId) saveWidth(start.width + e.clientX - start.x);
            }}
            onPointerCancel={() => { if (drag.current) setWidth(drag.current.width); }}
            onLostPointerCapture={() => { drag.current = null; }}
            onKeyDown={e => {
              const keys: Record<string, number> = { ArrowLeft: width - sidebarSizes.step, ArrowRight: width + sidebarSizes.step, Home: sidebarSizes.min, End: sidebarSizes.max };
              if (Object.hasOwn(keys, e.key)) { e.preventDefault(); saveWidth(keys[e.key]); }
            }}
          ><span className="h-10 w-1 rounded-full bg-border group-hover:bg-muted-foreground group-focus-visible:bg-foreground group-active:bg-foreground"/></div>
        </aside>

        <main className="min-w-0 rounded-[2rem] border border-border bg-card p-5 shadow-soft md:ml-[calc(var(--sidebar-width)+1rem)] md:min-h-[calc(100vh-2.5rem)] md:px-6 md:py-5">
          <div className="mb-4 flex min-w-0 flex-wrap items-center justify-between gap-3 border-b pb-4">
            <div className="flex items-center gap-4">
              <div className="shrink-0 md:hidden"><UserMenu compact /></div>
              {isHome
                ? <div id="home-create-mode" className="empty:hidden" />
                : !isDetailFlow && <span className="hidden text-sm font-medium md:block">{isSettings ? "设置" : navItems.find(item => item.href === activeNavHref)?.label}</span>}
            </div>
            <ApiStatusIndicator modelOnly={isHome || isDetailFlow} />
          </div>
          {isSettings ? <div className="mb-6 border-b border-border pb-4 md:hidden"><SettingsNav mobile /></div> : <nav aria-label="移动端主导航" className="mb-6 flex flex-wrap gap-2 border-b border-border pb-4 md:hidden">
            {navItems.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={activeNavHref === href ? "page" : undefined} className={cn("flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", activeNavHref === href ? "bg-secondary font-medium text-foreground ring-1 ring-inset ring-border" : "text-muted-foreground hover:bg-accent hover:text-foreground")}>
                <Icon aria-hidden="true" className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </nav>}
          {children}
        </main>
      </div>
    </div>
  );
}
