import { createFileRoute, Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  MessageCircle,
  LayoutDashboard,
  Users,
  FileText,
  Megaphone,
  UsersRound,
  Zap,
  Settings,
  Sun,
  Moon,
  PlugZap,
  Radio,
  Terminal,
  Kanban,
  GitBranch,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/components/auth-provider";
import { LogOut } from "lucide-react";
import { useAccounts } from "@/lib/account";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

type NavItem = { to: string; label: string; icon: ReactNode };

const NAV: NavItem[] = [
  { to: "/", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { to: "/crm", label: "CRM", icon: <Kanban className="h-4 w-4" /> },
  { to: "/chat", label: "Chat", icon: <MessageCircle className="h-4 w-4" /> },
  { to: "/conectar", label: "Conectar WhatsApp", icon: <PlugZap className="h-4 w-4" /> },
  { to: "/contatos", label: "Contatos", icon: <Users className="h-4 w-4" /> },
  { to: "/templates", label: "Templates", icon: <FileText className="h-4 w-4" /> },
  { to: "/disparos", label: "Disparos", icon: <Megaphone className="h-4 w-4" /> },
  { to: "/broadcasts", label: "Broadcasts", icon: <Radio className="h-4 w-4" /> },
  { to: "/grupos", label: "Grupos", icon: <UsersRound className="h-4 w-4" /> },
  { to: "/respostas", label: "Respostas", icon: <Zap className="h-4 w-4" /> },
  { to: "/developer", label: "Developer", icon: <Terminal className="h-4 w-4" /> },
  { to: "/config", label: "Configuração", icon: <Settings className="h-4 w-4" /> },
  {
    to: "/fluxos",
    label: "Fluxos de Automação",
    icon: <GitBranch className="h-4 w-4 text-indigo-500" />,
  },
];

function AppLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const { user, isLoading, signOut } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      navigate({ to: "/login" });
    }
  }, [user, isLoading, navigate]);
  const { accounts } = useAccounts();
  const [connected, setConnected] = useState(false);
  const [activeName, setActiveName] = useState<string>("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (code) {
      // Clear the URL so we don't process the code twice
      window.history.replaceState({}, document.title, window.location.pathname);

      // Store the code temporarily in localStorage so /conectar can pick it up
      // or we can just redirect to /conectar?code=...
      navigate({ to: "/conectar", search: { code } as any });
    }
  }, [navigate]);

  useEffect(() => {
    if (accounts && accounts.length > 0) {
      setConnected(true);
      const active = accounts.find((a: any) => a.active) || accounts[0];
      setActiveName(active?.name || "");
    } else {
      setConnected(false);
      setActiveName("");
    }
  }, [accounts]);

  if (isLoading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#0a1428] text-slate-400">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-600 border-t-emerald-400" />
          Carregando...
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0a1428] text-slate-100">
      <aside className="flex w-[260px] shrink-0 flex-col border-r border-white/[0.06] bg-[#0c182f]">
        <div className="flex items-center gap-3 border-b border-white/[0.06] bg-[#0a1428]/50 px-5 py-[18px] backdrop-blur-sm">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/20">
            <MessageCircle className="h-[18px] w-[18px] text-[#0b1416]" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-bold leading-tight tracking-tight text-slate-50">
              ZapFlow
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              V1.1
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Operação
          </p>
          {NAV.map((it) => {
            const active = it.to === "/" ? path === "/" : path.startsWith(it.to);
            return (
              <Link
                key={it.to}
                to={it.to}
                className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] transition-all duration-200 ${
                  active
                    ? "bg-emerald-500/10 font-semibold text-emerald-300 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"
                }`}
              >
                <span
                  className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-emerald-300 to-emerald-500 transition-opacity ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
                <span
                  className={
                    active ? "text-emerald-300" : "text-slate-500 group-hover:text-slate-300"
                  }
                >
                  {it.icon}
                </span>
                <span className="font-medium">{it.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-white/[0.06] bg-[#0a1428]/40 px-3 py-3">
          <div className="mb-2 rounded-xl border border-white/[0.08] bg-gradient-to-b from-white/[0.05] to-white/[0.02] px-3 py-3 text-xs shadow-sm">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full shadow-[0_0_8px_currentColor] ${
                  connected ? "bg-emerald-400 text-emerald-400" : "bg-slate-500 text-slate-500"
                }`}
              />
              <span className={`font-semibold ${connected ? "text-slate-200" : "text-slate-500"}`}>
                {connected ? "Conectado" : "Desconectado"}
              </span>
            </div>
            <div className="mt-1.5 truncate text-slate-500">
              {connected ? activeName || "API ZapFlow" : "Adicione uma API Key"}
            </div>
          </div>
          <button
            onClick={toggle}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-slate-300 transition-colors hover:bg-white/[0.04] hover:text-slate-100"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === "dark" ? "Modo claro" : "Modo escuro"}
          </button>
          <button
            onClick={() => signOut()}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-rose-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </div>
      </aside>

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden page-gradient">
        <Outlet />
      </main>
    </div>
  );
}
