import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listAccounts, listProfiles, listConversations } from "@/lib/zernio.functions";
import { fetchIncomingMessages } from "@/lib/incoming.functions";
import { PageHeader, StatCard, Card } from "@/components/app-ui";
import { MessageCircle, Users, Radio, CheckCircle2, ArrowRight } from "lucide-react";
import { useMemo } from "react";
import { ApiGate } from "@/components/api-gate";
import { useActiveAccount, type ZapAccount } from "@/lib/account";

function DashboardRoute() {
  const account = useActiveAccount();
  if (account?.provider === "meta") return <MetaDashboard account={account} />;
  return <ApiGate>{(apiKey) => <Dashboard apiKey={apiKey} />}</ApiGate>;
}

export const Route = createFileRoute("/_app/")({ component: DashboardRoute });

function MetaDashboard({ account }: { account: ZapAccount }) {
  const incomingFn = useServerFn(fetchIncomingMessages);
  const incQ = useQuery({
    queryKey: ["meta", "incoming", account.phoneNumberId],
    queryFn: () => incomingFn({ data: { phoneNumberId: account.phoneNumberId! } }),
    enabled: !!account.phoneNumberId,
    refetchInterval: 10000,
  });
  const rows =
    (
      incQ.data as
        { messages?: Array<{ from_number: string; from_name: string | null }> } | undefined
    )?.messages ?? [];
  const uniqueContacts = new Set(rows.map((r) => r.from_number)).size;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title="Dashboard" subtitle={`WhatsApp · ${account.name}`} />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Mensagens recebidas"
            value={rows.length}
            icon={<MessageCircle className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Contatos únicos"
            value={uniqueContacts}
            icon={<Users className="h-5 w-5" />}
            accent="sky"
          />
          <StatCard
            label="Número conectado"
            value={1}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Provedor"
            value={"Meta"}
            icon={<Radio className="h-5 w-5" />}
            accent="violet"
          />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card title="Conta Meta">
            <ul className="space-y-2.5 text-sm">
              {[
                { label: "Nome", value: account.name },
                { label: "Phone Number ID", value: account.phoneNumberId },
                { label: "WABA ID", value: account.wabaId },
              ].map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.03] px-4 py-2.5 transition-colors hover:bg-white/[0.05]"
                >
                  <span className="text-slate-400">{item.label}</span>
                  <span className="font-medium text-slate-200">{item.value}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Ações rápidas">
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                { to: "/chat", label: "Abrir Chat", accent: true },
                { to: "/templates", label: "Templates", accent: false },
                { to: "/disparos", label: "Disparos", accent: false },
                { to: "/contatos", label: "Contatos", accent: false },
              ].map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className={`group flex items-center justify-between rounded-lg px-4 py-3 transition-all ${
                    action.accent
                      ? "border border-emerald-500/20 bg-gradient-to-br from-emerald-500/12 to-emerald-500/4 text-emerald-300 hover:from-emerald-500/18 hover:to-emerald-500/6"
                      : "border border-white/[0.06] bg-white/[0.03] text-slate-200 hover:bg-white/[0.05]"
                  }`}
                >
                  <span className="font-medium">{action.label}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

type Profile = { _id: string; name: string };
type Account = {
  _id: string;
  profileId: string;
  platform: string;
  username?: string;
  displayName?: string;
};

function Dashboard({ apiKey }: { apiKey: string }) {
  const profilesFn = useServerFn(listProfiles);
  const accountsFn = useServerFn(listAccounts);
  const convsFn = useServerFn(listConversations);

  const profilesQ = useQuery({
    queryKey: ["z", "profiles", apiKey],
    queryFn: () => profilesFn({ data: { apiKey } }),
  });
  const accountsQ = useQuery({
    queryKey: ["z", "accounts", apiKey],
    queryFn: () => accountsFn({ data: { apiKey } }),
  });

  const profiles: Profile[] =
    (profilesQ.data as { profiles?: Profile[] } | undefined)?.profiles ?? [];
  const accounts: Account[] =
    (accountsQ.data as { accounts?: Account[] } | undefined)?.accounts ?? [];
  const firstProfile = profiles[0]?._id;

  const convsQ = useQuery({
    queryKey: ["z", "dash-convs", apiKey, firstProfile],
    queryFn: () =>
      convsFn({ data: { apiKey, profileId: firstProfile, sortOrder: "desc", limit: 100 } }),
    enabled: !!firstProfile,
  });
  const convs = (convsQ.data as { data?: Array<{ unreadCount?: number }> } | undefined)?.data ?? [];

  const unread = useMemo(() => convs.reduce((n, c) => n + (c.unreadCount || 0), 0), [convs]);
  const waAccounts = accounts.filter((a) => a.platform === "whatsapp");

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title="Dashboard" subtitle="Visão geral das suas contas e conversas" />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Conversas"
            value={convs.length}
            icon={<MessageCircle className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            label="Não lidas"
            value={unread}
            icon={<Radio className="h-5 w-5" />}
            accent="sky"
          />
          <StatCard
            label="Contas conectadas"
            value={accounts.length}
            icon={<Users className="h-5 w-5" />}
            accent="violet"
          />
          <StatCard
            label="WhatsApp"
            value={waAccounts.length}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card title="Perfis ZapFlow">
            {profiles.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhum perfil encontrado.</p>
            ) : (
              <ul className="space-y-2.5">
                {profiles.map((p) => (
                  <li
                    key={p._id}
                    className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.03] px-4 py-2.5 text-sm transition-colors hover:bg-white/[0.05]"
                  >
                    <span className="font-medium text-slate-200">{p.name}</span>
                    <span className="text-xs text-slate-500">{p._id.slice(-6)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Contas conectadas">
            {accounts.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhuma conta.</p>
            ) : (
              <ul className="max-h-72 space-y-2.5 overflow-y-auto">
                {accounts.map((a) => (
                  <li
                    key={a._id}
                    className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.03] px-4 py-2.5 text-sm transition-colors hover:bg-white/[0.05]"
                  >
                    <span className="truncate font-medium text-slate-200">
                      {a.displayName || a.username || a._id}
                    </span>
                    <span className="rounded-full border border-emerald-500/15 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      {a.platform}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
