import { Link, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Briefcase, Bot, ClipboardList, Home, LogIn, LogOut, MoreHorizontal, ScrollText, Settings, ShieldCheck, User, UserRound, Wallet } from "lucide-react";
import { Button } from "@/components/kit";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { short, useStore } from "@/lib/store";
import logoIcon from "@/assets/logo-icon-a.png";
import { useAuth } from "@/hooks/use-auth";

const items = [
  { to: "/", label: "Beranda", icon: Home },
  { to: "/tasks", label: "Tugas", icon: ClipboardList },
  { to: "/assistant", label: "Asisten", icon: Bot },
  { to: "/employer", label: "Pemberi", icon: Briefcase, role: "employer" },
  { to: "/talent", label: "Talenta", icon: User, role: "talent" },
  { to: "/verify", label: "Verifikasi", icon: ShieldCheck },
  { to: "/audit", label: "Audit", icon: ScrollText },
] as const;

const roleLabel = { talent: "Talenta", employer: "Pemberi tugas", verifier: "Verifier" };

export function AppShell({ children }: { children: ReactNode }) {
  const { wallet, disconnect } = useStore();
  const { user, loading: authLoading, signOut } = useAuth();
  const { pathname } = useLocation();
  const nav = items.filter((i) => !("role" in i) || !wallet || wallet.role === i.role);
  const primaryMobilePaths = new Set(["/tasks", "/verify", "/audit"]);
  const mobilePrimary = nav.filter((i) => primaryMobilePaths.has(i.to));
  const mobileOverflow = nav.filter((i) => !primaryMobilePaths.has(i.to));
  const moreIsActive = mobileOverflow.some((i) => pathname === i.to || (i.to !== "/" && pathname.startsWith(`${i.to}/`)));
  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-card/60 p-4 lg:flex">
        <Link to="/" className="mb-8 flex items-center gap-2 px-2 font-display text-xl font-bold"><img src={logoIcon} alt="ProveWork" width={32} height={32} className="h-8 w-8 rounded-lg" />ProveWork</Link>
        <nav className="flex flex-1 flex-col gap-1">
          {nav.map(({ to, label, icon: I }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground" activeProps={{ className: "!bg-primary/15 !text-primary" }}>
              <I className="h-4 w-4" />{label}
            </Link>
          ))}
        </nav>
        <div className="space-y-2">
          <AccountBox user={user} loading={authLoading} onSignOut={() => void signOut()} />
          <WalletBox wallet={wallet} onOut={disconnect} />
        </div>
      </aside>
      <div className="flex-1 pb-20 lg:pb-0">
        <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-3 sm:px-4 lg:hidden">
          <Link to="/" className="flex items-center gap-1.5 font-display text-lg font-bold"><img src={logoIcon} alt="ProveWork" width={24} height={24} className="h-6 w-6 rounded-md" /><span className="hidden min-[380px]:inline">ProveWork</span></Link>
          <div className="flex items-center gap-1.5">
            {mobileOverflow.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" aria-label="Menu lainnya" title="Menu lainnya" className={`h-9 w-9 p-0 ${moreIsActive ? "bg-primary/10 text-primary" : ""}`}><MoreHorizontal className="h-5 w-5" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>Navigasi</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {mobileOverflow.map(({ to, label, icon: I }) => (
                    <DropdownMenuItem key={to} asChild>
                      <Link to={to} activeOptions={{ exact: to === "/" }} activeProps={{ className: "bg-secondary text-primary" }} className="flex w-full items-center gap-2"><I className="h-4 w-4" />{label}</Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {!authLoading && (user ? (
              <Link to="/profile" aria-label="Profil saya" title="Profil saya" className="rounded-full bg-secondary p-2 text-primary"><UserRound className="h-4 w-4" /></Link>
            ) : (
              <Link to="/auth" aria-label="Masuk ke akun" title="Masuk ke akun" className="rounded-full bg-secondary p-2 text-primary"><LogIn className="h-4 w-4" /></Link>
            ))}
            {wallet && <Link to="/settings" aria-label="Pengaturan profil" title="Pengaturan profil" className="rounded-full bg-secondary p-2"><Settings className="h-4 w-4" /></Link>}
            <Link to="/connect" aria-label="Hubungkan wallet" className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold"><Wallet className="h-3.5 w-3.5 text-primary" /><span className="hidden min-[380px]:inline">{wallet ? short(wallet.address) : "Hubungkan"}</span><span className="min-[380px]:hidden">Wallet</span></Link>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-4">
          {mobilePrimary.map(({ to, label, icon: I }) => (
            <Link key={to} to={to} className="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] leading-none text-muted-foreground" activeProps={{ className: "!text-primary" }}>
              <I className="h-5 w-5" />{label}
            </Link>
          ))}
          <Link to="/connect" aria-label="Wallet" className="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] leading-none text-muted-foreground" activeProps={{ className: "!text-primary" }}>
            <Wallet className="h-5 w-5" />Wallet
          </Link>
        </div>
      </nav>
    </div>
  );
}

function AccountBox({ user, loading, onSignOut }: { user: ReturnType<typeof useAuth>["user"]; loading: boolean; onSignOut: () => void }) {
  if (loading) return <div className="h-10 animate-pulse rounded-lg bg-secondary" aria-hidden="true" />;
  if (!user) return <Link to="/auth" className="flex items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2.5 text-sm font-semibold"><LogIn className="h-4 w-4 text-primary" />Masuk untuk menyimpan profil</Link>;
  return (
    <div className="rounded-lg border border-border bg-background p-3 text-xs">
      <p className="text-muted-foreground">Akun ProveWork</p>
      <p className="mt-1 truncate font-semibold">{user.email ?? "Akun terhubung"}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Link to="/profile" className="flex items-center gap-1 text-primary"><UserRound className="h-3 w-3" />Profil saya</Link>
        <button type="button" onClick={onSignOut} className="flex items-center gap-1 text-muted-foreground hover:text-destructive"><LogOut className="h-3 w-3" />Keluar</button>
      </div>
    </div>
  );
}

function WalletBox({ wallet, onOut }: { wallet: ReturnType<typeof useStore>["wallet"]; onOut: () => void }) {
  if (!wallet) return <Link to="/connect" className="flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground"><Wallet className="h-4 w-4" />Hubungkan wallet</Link>;
  return (
    <div className="rounded-lg border border-border bg-background p-3 text-xs">
      <p className="text-muted-foreground">{roleLabel[wallet.role]} · devnet</p>
      {wallet.alias && <p className="mt-0.5 font-semibold text-foreground">{wallet.alias}</p>}
      <p className="mt-0.5 font-mono font-semibold">{short(wallet.address)}</p>
      <div className="mt-2 flex gap-2"><Link to="/settings" className="flex items-center gap-1 text-primary"><Settings className="h-3 w-3" />Profil</Link><Link to="/connect" className="text-primary">Ganti</Link><button onClick={onOut} className="flex items-center gap-1 text-muted-foreground hover:text-destructive"><LogOut className="h-3 w-3" />Putuskan</button></div>
    </div>
  );
}
