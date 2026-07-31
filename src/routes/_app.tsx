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
  Network,
  Terminal,
  SquareKanban,
  Bot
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
      <div className="flex h-screen items-center justify-center bg-[#0B1120] text-slate-400">
        Carregando...
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0B1120] text-slate-100 font-sans">
      <aside className="flex w-60 shrink-0 flex-col border-r border-white/5 bg-[#0B1120]">
        <div className="flex items-center gap-3 px-5 py-6">
          <div className="grid h-8 w-8 place-items-center rounded bg-white text-[#0B1120]">
            {/* Minimalist Logo Icon */}
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2v0a2.7 2.7 0 0 1-1.59-.53l-1-1a3.1 3.1 0 0 0-4 0l-1 1A2.7 2.7 0 0 1 11 12v0a2.7 2.7 0 0 1-1.41-.53l-1-1a3.1 3.1 0 0 0-4 0l-1 1A2.7 2.7 0 0 1 2 12v-3"/></svg>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-tight">Agentise</span>
            <span className="text-sm font-bold tracking-tight text-white leading-tight">
              MEGACRM
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 px-2">
          {NAV.map((it) => {
            const active = it.to === "/" ? path === "/" : path.startsWith(it.to);
            return (
              <Link
                key={it.to}
                to={it.to}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition font-medium ${
                  active
                    ? "bg-[#172033] text-white"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                }`}
              >
                <span className={active ? "text-blue-500" : "text-slate-500"}>{it.icon}</span>
                <span>{it.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/5 px-3 py-3">
          <button
            onClick={toggle}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === "dark" ? "Modo claro" : "Modo escuro"}
          </button>
          <button
            onClick={() => signOut()}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-400 hover:bg-white/5"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
          <div className="px-3 pt-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${connected ? "bg-blue-500 shadow-[0_0_8px_theme(colors.blue.500)]" : "bg-slate-600"}`}
              />
              <span className={connected ? "text-slate-300" : "text-slate-500"}>
                {connected ? "Conectado" : "Desconectado"}
              </span>
            </div>
            <div className="mt-1 truncate">
              {connected ? activeName || "API ZapFlow" : "Adicione uma API Key"}
            </div>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
