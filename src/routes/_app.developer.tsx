import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { PageHeader, Card } from "@/components/app-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Terminal,
  Key,
  Code,
  Plus,
  Trash2,
  Copy,
  Check,
  Sparkles,
  Loader2,
  BookOpen,
} from "lucide-react";
import { listSdkKeys, createSdkKey, revokeSdkKey } from "@/lib/sdk.functions";

export const Route = createFileRoute("/_app/developer")({
  component: DeveloperPage,
});

// ─── types ───────────────────────────────────────────────────────────────────

type SdkKey = {
  id: string;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  created_at: string;
};

// ─── helpers ─────────────────────────────────────────────────────────────────

function relativeTime(iso: string | null): string {
  if (!iso) return "Nunca";
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "Agora mesmo";
  if (minutes < 60) return `${minutes}m atrás`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h atrás`;
  return new Date(iso).toLocaleDateString("pt-BR");
}

// ─── main component ───────────────────────────────────────────────────────────

function DeveloperPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"keys" | "docs">("keys");
  const [origin, setOrigin] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [copied, setCopied] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  // ── server fn wrappers ──────────────────────────────────────────────────
  const listFn = useServerFn(listSdkKeys);
  const createFn = useServerFn(createSdkKey);
  const revokeFn = useServerFn(revokeSdkKey);

  const { data: keys = [], isLoading } = useQuery<SdkKey[]>({
    queryKey: ["sdk-keys", user?.id],
    queryFn: () => listFn({ data: { userId: user!.id } }) as Promise<SdkKey[]>,
    enabled: !!user?.id,
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => createFn({ data: { userId: user!.id, name } }),
    onSuccess: (res: any) => {
      setFreshKey(res.plain);
      setIsCreateOpen(false);
      setNewKeyName("");
      qc.invalidateQueries({ queryKey: ["sdk-keys"] });
      toast.success("API Key gerada! Copie agora — não será exibida novamente.");
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao gerar key"),
  });

  const revokeMutation = useMutation({
    mutationFn: (keyId: string) => revokeFn({ data: { userId: user!.id, keyId } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sdk-keys"] });
      toast.success("API Key revogada.");
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao revogar"),
  });

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied((p) => ({ ...p, [id]: true }));
    setTimeout(() => setCopied((p) => ({ ...p, [id]: false })), 2000);
    toast.success("Copiado!");
  };

  // ── code examples ───────────────────────────────────────────────────────
  const apiBase = `${origin}/api/public/sdk`;

  const curlText = `curl -X POST "${apiBase}/send-text" \\
  -H "Authorization: Bearer SUA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "phone_number_id": "SEU_PHONE_NUMBER_ID",
    "to": "+5511999999999",
    "message": "Olá! Esta é uma mensagem enviada via API ZapFlow 🚀"
  }'`;

  const curlTemplate = `curl -X POST "${apiBase}/send-template" \\
  -H "Authorization: Bearer SUA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "phone_number_id": "SEU_PHONE_NUMBER_ID",
    "to": "+5511999999999",
    "template_name": "boas_vindas",
    "language": "pt_BR",
    "variables": ["João", "ZapFlow"]
  }'`;

  const curlResponse = `{
  "status": "success",
  "message_id": "wamid.HBgNNTUxMTk..."
}`;

  // ── render ──────────────────────────────────────────────────────────────
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        title="Developer Console"
        subtitle="Gerencie API Keys e integre sistemas externos via REST API"
      />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-4xl space-y-6">
          {/* ── Fresh Key Banner ── */}
          {freshKey && (
            <div className="relative overflow-hidden rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4 shadow-lg shadow-emerald-500/10">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-emerald-300">
                    Copie sua chave agora — ela não será exibida novamente!
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-400/70">
                    Guarde em local seguro (ex: variável de ambiente).
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <code className="flex-1 truncate rounded-lg bg-black/40 px-3 py-2 font-mono text-xs text-emerald-300 select-all border border-emerald-500/20">
                      {freshKey}
                    </code>
                    <Button
                      size="sm"
                      className="shrink-0 bg-emerald-500 text-[#0b1416] hover:bg-emerald-400 gap-1.5"
                      onClick={() => copyText(freshKey, "fresh")}
                    >
                      {copied["fresh"] ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                      {copied["fresh"] ? "Copiado" : "Copiar"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="shrink-0 text-slate-400 hover:text-slate-200"
                      onClick={() => setFreshKey(null)}
                    >
                      ✕
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Tabs ── */}
          <div className="flex gap-1 border-b border-white/5 pb-0">
            {(
              [
                { id: "keys", label: "API Keys", icon: <Key className="h-4 w-4" /> },
                { id: "docs", label: "Documentação", icon: <Code className="h-4 w-4" /> },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium transition-all ${
                  tab === t.id
                    ? "border-emerald-400 text-emerald-400"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* ══ TAB: API Keys ══════════════════════════════════════════════ */}
          {tab === "keys" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-100">Chaves Ativas</h3>
                  <p className="text-xs text-slate-400">
                    Use essas chaves para integrar o ZapFlow com CRMs, n8n, Zapier ou qualquer
                    sistema externo.
                  </p>
                </div>
                <Button
                  className="gap-1.5 bg-emerald-500 text-[#0b1416] hover:bg-emerald-400"
                  onClick={() => setIsCreateOpen(true)}
                >
                  <Plus className="h-4 w-4" />
                  Gerar Chave
                </Button>
              </div>

              {/* Keys table */}
              <div className="overflow-hidden rounded-xl border border-white/5 bg-white/[0.02]">
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Carregando...
                  </div>
                ) : keys.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                    <div className="rounded-full bg-emerald-500/10 p-4">
                      <Terminal className="h-6 w-6 text-emerald-400" />
                    </div>
                    <p className="text-sm text-slate-400">Nenhuma API Key gerada ainda.</p>
                    <Button
                      size="sm"
                      className="gap-1 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                      onClick={() => setIsCreateOpen(true)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Gerar primeira chave
                    </Button>
                  </div>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/5 text-left text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Nome</th>
                        <th className="px-4 py-3">Prefixo</th>
                        <th className="px-4 py-3">Último uso</th>
                        <th className="px-4 py-3">Criada em</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {keys.map((k) => (
                        <tr key={k.id} className="transition hover:bg-white/[0.02]">
                          <td className="px-4 py-3 font-medium text-slate-200">{k.name}</td>
                          <td className="px-4 py-3">
                            <code className="rounded bg-white/5 px-2 py-0.5 font-mono text-xs text-emerald-400">
                              {k.key_prefix}••••••••••••
                            </code>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-400">
                            {relativeTime(k.last_used_at)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-400">
                            {new Date(k.created_at).toLocaleDateString("pt-BR")}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-400 hover:bg-rose-400/10 hover:text-rose-300"
                              disabled={revokeMutation.isPending}
                              onClick={() => {
                                if (
                                  confirm(
                                    `Revogar a chave "${k.name}"? Integrações que usam ela vão parar de funcionar.`,
                                  )
                                )
                                  revokeMutation.mutate(k.id);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                              <span className="ml-1 hidden sm:inline">Revogar</span>
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Info box */}
              <div className="rounded-lg border border-white/5 bg-white/[0.02] p-3.5 text-xs text-slate-400 leading-relaxed">
                <span className="font-semibold text-slate-300">🔒 Segurança: </span>
                As chaves são armazenadas como hash SHA-256 — nem você, nem nós conseguimos
                visualizá-las depois de geradas. Se perder uma chave, revogue e gere uma nova.
              </div>
            </div>
          )}

          {/* ══ TAB: Docs ════════════════════════════════════════════════ */}
          {tab === "docs" && (
            <div className="space-y-8">
              <div>
                <h3 className="text-base font-semibold text-slate-100">Referência da API REST</h3>
                <p className="text-xs text-slate-400">
                  Envie mensagens WhatsApp diretamente do seu backend com uma simples chamada HTTP.
                </p>
              </div>

              {/* Auth header */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Headers obrigatórios em todas as requisições
                </p>
                {["Authorization: Bearer SUA_API_KEY", "Content-Type: application/json"].map(
                  (h) => (
                    <div
                      key={h}
                      className="flex items-center justify-between rounded-lg border border-white/5 bg-black/20 px-3 py-2"
                    >
                      <code className="font-mono text-xs text-slate-300">{h}</code>
                    </div>
                  ),
                )}
              </div>

              {/* Endpoint 1 */}
              <EndpointCard
                method="POST"
                path="/api/public/sdk/send-text"
                description="Envia uma mensagem de texto livre para qualquer número WhatsApp."
                fields={[
                  {
                    name: "phone_number_id",
                    required: true,
                    type: "string",
                    desc: "Phone Number ID da sua conta Meta",
                  },
                  {
                    name: "to",
                    required: true,
                    type: "string",
                    desc: "Número do destinatário (ex: +5511999999999)",
                  },
                  {
                    name: "message",
                    required: true,
                    type: "string",
                    desc: "Conteúdo da mensagem de texto",
                  },
                ]}
                curl={curlText}
                response={curlResponse}
                onCopy={(id, text) => copyText(text, id)}
                copied={copied}
              />

              {/* Endpoint 2 */}
              <EndpointCard
                method="POST"
                path="/api/public/sdk/send-template"
                description="Envia um template WhatsApp pré-aprovado pela Meta."
                fields={[
                  {
                    name: "phone_number_id",
                    required: true,
                    type: "string",
                    desc: "Phone Number ID da sua conta Meta",
                  },
                  { name: "to", required: true, type: "string", desc: "Número do destinatário" },
                  {
                    name: "template_name",
                    required: true,
                    type: "string",
                    desc: "Nome do template (snake_case)",
                  },
                  {
                    name: "language",
                    required: false,
                    type: "string",
                    desc: 'Código de idioma (padrão: "pt_BR")',
                  },
                  {
                    name: "variables",
                    required: false,
                    type: "string[]",
                    desc: "Array de variáveis do corpo ({{1}}, {{2}}...)",
                  },
                  {
                    name: "components",
                    required: false,
                    type: "array",
                    desc: "Componentes completos (sobrepõe variables)",
                  },
                ]}
                curl={curlTemplate}
                response={curlResponse}
                onCopy={(id, text) => copyText(text, id)}
                copied={copied}
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Create Key Dialog ── */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-sm bg-[#0f1b1e] border-white/10">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-100">
              <Key className="h-5 w-5 text-emerald-400" />
              Nova API Key
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs text-slate-400">Nome da chave</Label>
              <Input
                autoFocus
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newKeyName.trim())
                    createMutation.mutate(newKeyName.trim());
                }}
                placeholder="ex: Integração n8n, CRM Interno..."
                className="mt-1 bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-600"
              />
            </div>
            <p className="text-xs text-slate-500">
              A chave será exibida <strong className="text-slate-400">apenas uma vez</strong> após a
              criação.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setIsCreateOpen(false)}
              className="text-slate-400"
            >
              Cancelar
            </Button>
            <Button
              disabled={!newKeyName.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate(newKeyName.trim())}
              className="gap-1.5 bg-emerald-500 text-[#0b1416] hover:bg-emerald-400"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Gerar Chave
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Endpoint Card component ─────────────────────────────────────────────────

type Field = {
  name: string;
  required: boolean;
  type: string;
  desc: string;
};

function EndpointCard({
  method,
  path,
  description,
  fields,
  curl,
  response,
  onCopy,
  copied,
}: {
  method: string;
  path: string;
  description: string;
  fields: Field[];
  curl: string;
  response: string;
  onCopy: (id: string, text: string) => void;
  copied: Record<string, boolean>;
}) {
  const curlId = `curl-${path}`;
  const respId = `resp-${path}`;

  return (
    <div className="space-y-4 border-t border-white/5 pt-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-sky-500 px-2 py-0.5 font-mono text-xs font-bold text-white">
          {method}
        </span>
        <code className="font-mono text-sm font-semibold text-slate-100">{path}</code>
        <span className="text-xs text-slate-400">— {description}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Fields */}
        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Campos do Body (JSON)
          </p>
          <div className="space-y-2">
            {fields.map((f) => (
              <div
                key={f.name}
                className="flex items-start justify-between gap-2 border-b border-white/5 pb-2 last:border-0 last:pb-0"
              >
                <div>
                  <code className="text-xs text-emerald-400">{f.name}</code>
                  {f.required && <span className="ml-1 text-rose-400 text-xs">*</span>}
                  <span className="ml-2 text-xs text-slate-500">{f.type}</span>
                </div>
                <span className="text-right text-xs text-slate-500 max-w-[180px]">{f.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* cURL */}
        <div className="flex flex-col rounded-xl border border-white/5 bg-[#0a1012] overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/5 px-4 py-2">
            <span className="font-mono text-xs text-slate-500">cURL</span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0 text-slate-500 hover:text-slate-200"
              onClick={() => onCopy(curlId, curl)}
            >
              {copied[curlId] ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-emerald-400 whitespace-pre-wrap">
            {curl}
          </pre>

          <div className="border-t border-white/5 px-4 py-2 flex items-center justify-between">
            <span className="font-mono text-xs text-slate-500">Resposta (200 OK)</span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0 text-slate-500 hover:text-slate-200"
              onClick={() => onCopy(respId, response)}
            >
              {copied[respId] ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
          <pre className="overflow-x-auto px-4 pb-4 font-mono text-[11px] leading-relaxed text-sky-400">
            {response}
          </pre>
        </div>
      </div>
    </div>
  );
}
