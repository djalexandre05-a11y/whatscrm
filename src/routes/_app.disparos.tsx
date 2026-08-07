import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Send, Calendar, Square } from "lucide-react";
import {
  listAccounts,
  listProfiles,
  listWhatsAppTemplates,
  sendWhatsAppBroadcast,
  sendZernioDirectMessage,
  uploadMediaDirect,
} from "@/lib/zernio.functions";
import { disparosStore } from "@/lib/disparos-store";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader, Card } from "@/components/app-ui";
import { ApiGate } from "@/components/api-gate";
import { useActiveAccount } from "@/lib/account";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_app/disparos")({
  component: DisparosRoute,
});

function DisparosRoute() {
  const account = useActiveAccount();
  if (account?.provider === "meta") {
    return (
      <div className="flex h-full flex-col">
        <PageHeader title="Disparos" subtitle="Envio em massa via ZapFlow." />
        <div className="flex-1 p-6">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-6 shadow-xl text-emerald-200">
            <h2 className="text-lg font-semibold mb-2">Conta Meta Selecionada</h2>
            <p className="text-emerald-200/80">
              Esta tela é exclusiva para disparos via ZapFlow. Para fazer envios pela Meta, acesse a
              aba <b>Broadcasts</b> no menu lateral.
            </p>
          </div>
        </div>
      </div>
    );
  }
  return <ApiGate>{(apiKey) => <DisparosPage apiKey={apiKey} />}</ApiGate>;
}

type Profile = { _id: string; name: string };
type Account = {
  _id: string;
  profileId: string | { _id: string; name?: string };
  platform: string;
  username?: string;
  displayName?: string;
};
type Contact = { id: string; name: string; phone: string; tags: string[] };
type Tpl = {
  id?: string;
  _id?: string;
  name: string;
  language?: string;
  status?: string;
  components?: any[];
  defaultMediaUrl?: string;
  headerHandle?: string;
};

const CONTACTS_KEY = "zapflow.contacts";

function normalize(n: string) {
  return n.replace(/\D/g, "");
}

function DisparosPage({ apiKey }: { apiKey: string }) {
  const { user } = useAuth();
  const profilesFn = useServerFn(listProfiles);
  const accountsFn = useServerFn(listAccounts);
  const tplsFn = useServerFn(listWhatsAppTemplates);
  const sendFn = useServerFn(sendWhatsAppBroadcast);
  const directFn = useServerFn(sendZernioDirectMessage);
  const uploadFn = useServerFn(uploadMediaDirect);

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

  const [profileId, setProfileId] = useState("");
  const [accountId, setAccountId] = useState("");

  const [jobState, setJobState] = useState(disparosStore.getState());

  useEffect(() => {
    const unsubscribe = disparosStore.subscribe(setJobState);
    return () => {
      unsubscribe();
    };
  }, []);

  const [name, setName] = useState("");
  const [numbersText, setNumbersText] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [groupId, setGroupId] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [templateLang, setTemplateLang] = useState("pt_BR");
  const [templateMappings, setTemplateMappings] = useState<
    Record<string, { type: "field" | "custom"; value: string }>
  >({});

  useEffect(() => {
    if (!templateName || !accountId) {
      setTemplateMappings({});
      return;
    }
    try {
      const saved = localStorage.getItem(`zapflow.tplMap.${accountId}.${templateName}`);
      if (saved) setTemplateMappings(JSON.parse(saved));
      else setTemplateMappings({});
    } catch {
      setTemplateMappings({});
    }
  }, [templateName, accountId]);

  useEffect(() => {
    if (!templateName || !accountId) return;
    localStorage.setItem(
      `zapflow.tplMap.${accountId}.${templateName}`,
      JSON.stringify(templateMappings),
    );
  }, [templateMappings, templateName, accountId]);

  const [fallback, setFallback] = useState("");
  const [interval, setInterval] = useState(2);
  const [scheduledAt, setScheduledAt] = useState("");

  const waAccounts = useMemo(
    () =>
      accounts.filter((a) => {
        const linkedProfileId = typeof a.profileId === "string" ? a.profileId : a.profileId?._id;
        return a.platform === "whatsapp" && (!profileId || linkedProfileId === profileId);
      }),
    [accounts, profileId],
  );

  const [contacts, setContacts] = useState<Contact[]>([]);
  useEffect(() => {
    if (!user) return;
    supabase
      .from("user_contacts")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setContacts(data);
      });
  }, [user]);

  const allTags = useMemo(() => {
    const s = new Set<string>();
    contacts.forEach((c) => c.tags.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [contacts]);

  const tplsQ = useQuery({
    queryKey: ["z", "templates", apiKey, accountId],
    queryFn: () => tplsFn({ data: { apiKey, accountId } }),
    enabled: !!accountId,
    staleTime: 0,
    retry: 2,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  const templates: Tpl[] = useMemo(() => {
    const d = tplsQ.data as any;
    const list: Tpl[] = d?.templates ?? d?.data ?? (Array.isArray(d) ? d : []);
    return list;
  }, [tplsQ.data]);

  const finalNumbers = useMemo(() => {
    const set = new Set<string>();
    numbersText.split(/[\s,;]+/).forEach((n) => {
      const d = normalize(n);
      if (d) set.add(d);
    });
    if (selectedTags.length) {
      contacts.forEach((c) => {
        if (c.tags.some((t) => selectedTags.includes(t))) set.add(normalize(c.phone));
      });
    }
    return Array.from(set);
  }, [numbersText, selectedTags, contacts]);

  const pasteClipboard = async () => {
    try {
      const t = await navigator.clipboard.readText();
      setNumbersText((prev) => (prev ? prev + "\n" : "") + t);
    } catch {
      toast.error("Não foi possível ler o clipboard");
    }
  };
  const copyFinal = async () => {
    try {
      await navigator.clipboard.writeText(finalNumbers.join("\n"));
      toast.success("Copiado");
    } catch {
      toast.error("Falha ao copiar");
    }
  };

  const mutation = useMutation({
    mutationFn: async (payload: { scheduled: boolean }) => {
      const selectedTpl = templates.find((x) => x.name === templateName);
      const originalComps = (selectedTpl as any)?.components || [];
      const bodyComp = originalComps.find((c: any) => c.type === "BODY" || c.type === "body");

      const mappings = (() => {
        if (!bodyComp || Object.keys(templateMappings).length === 0) return undefined;
        const variablesMatch = (bodyComp.text || "").match(/\{\{(\d+)\}\}/g) || [];
        const variables = Array.from(
          new Set(variablesMatch.map((v: string) => v.replace(/\D/g, ""))),
        ).sort((a: any, b: any) => Number(a) - Number(b)) as string[];

        if (variables.length === 0) return undefined;

        const res: Record<string, { field: string; customValue: string }> = {};
        variables.forEach((v) => {
          const mapping = templateMappings[v];
          if (!mapping) {
            res[v] = { field: "custom", customValue: `{{${v}}}` };
          } else if (mapping.type === "field") {
            res[v] = { field: mapping.value, customValue: "" };
          } else {
            res[v] = { field: "custom", customValue: mapping.value || `{{${v}}}` };
          }
        });
        return res;
      })();

      let globalZernioMediaUrl: string | undefined = undefined;
      const headerComp = (selectedTpl as any)?.components?.find(
        (c: any) => c.type === "HEADER" || c.type === "header",
      );
      if (headerComp && ["IMAGE", "VIDEO", "DOCUMENT"].includes(headerComp.format?.toUpperCase())) {
        const mediaUrl =
          (selectedTpl as any)?.defaultMediaUrl ||
          (selectedTpl as any)?.headerHandle ||
          headerComp.example?.header_handle?.[0] ||
          headerComp.example?.header_url?.[0];

        if (mediaUrl) {
          globalZernioMediaUrl = mediaUrl;
          if (
            mediaUrl.startsWith("http") &&
            !mediaUrl.includes("zernio.com") &&
            !mediaUrl.includes("z-api")
          ) {
            try {
              const proxiedUrl = `${window.location.origin}/api/media/proxy?url=${encodeURIComponent(mediaUrl)}`;
              const response = await fetch(proxiedUrl);
              if (response.ok) {
                const blob = await response.blob();
                const form = new FormData();
                form.append("apiKey", apiKey);
                form.append("file", blob, "template-media");
                form.append("contentType", blob.type || "application/octet-stream");
                const res = await uploadFn({ data: form });
                if (res && res.url) globalZernioMediaUrl = res.url;
              }
            } catch (err) {
              console.error("Erro ao fazer upload da mídia do template:", err);
            }
          }
        }
      }

      if (payload.scheduled) {
        let components: any[] | undefined = undefined;
        if (globalZernioMediaUrl && headerComp) {
          components = [
            {
              type: "header",
              parameters: [
                {
                  type: headerComp.format.toLowerCase(),
                  [headerComp.format.toLowerCase()]: globalZernioMediaUrl.startsWith("http")
                    ? { link: globalZernioMediaUrl }
                    : { id: globalZernioMediaUrl },
                },
              ],
            },
          ];
        }

        return sendFn({
          data: {
            apiKey,
            profileId,
            accountId,
            name: name || `Disparo ${new Date().toLocaleString("pt-BR")}`,
            to: groupId ? undefined : finalNumbers,
            templateName: templateName || undefined,
            templateLanguage: templateLang,
            mappings,
            components,
            message: fallback || undefined,
            intervalSeconds: interval,
            scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
          },
        });
      } else {
        let sent = 0;
        let failed = 0;
        const logs: string[] = [];
        disparosStore.setState({ total: finalNumbers.length, sent, failed, logs, isSending: true });

        // Run in background so component can unmount
        (async () => {
          for (const phone of finalNumbers) {
            // Check if cancelled by user
            if (disparosStore.isCancelled()) {
              logs.unshift(`⛔ Envio interrompido pelo usuário`);
              disparosStore.setState({
                total: finalNumbers.length,
                sent,
                failed,
                logs: [...logs],
                isSending: false,
              });
              break;
            }

            try {
              const contact = contacts.find((c) => normalize(c.phone) === phone);

              let templateComponents: any[] | undefined = undefined;
              let headerMedia: { type: string; link?: string; id?: string } | undefined = undefined;
              let attachmentUrl: string | undefined = undefined;
              let attachmentType: string | undefined = undefined;

              if (
                headerComp &&
                ["IMAGE", "VIDEO", "DOCUMENT"].includes(headerComp.format?.toUpperCase())
              ) {
                if (globalZernioMediaUrl) {
                  attachmentUrl = globalZernioMediaUrl;
                  attachmentType = headerComp.format.toLowerCase();

                  headerMedia = { type: headerComp.format.toLowerCase() };
                  if (globalZernioMediaUrl.startsWith("http"))
                    headerMedia.link = globalZernioMediaUrl;
                  else headerMedia.id = globalZernioMediaUrl;

                  templateComponents = [
                    {
                      type: "header",
                      parameters: [
                        {
                          type: headerComp.format.toLowerCase(),
                          [headerComp.format.toLowerCase()]: globalZernioMediaUrl.startsWith("http")
                            ? { link: globalZernioMediaUrl }
                            : { id: globalZernioMediaUrl },
                        },
                      ],
                    },
                  ];
                }
              }

              const templateParamsData: string[] = [];
              const bodyComp = (selectedTpl as any)?.components?.find(
                (c: any) => c.type === "BODY" || c.type === "body",
              ) || {
                text: (selectedTpl as any)?.body,
              };
              if (bodyComp && bodyComp.text) {
                const variablesMatch = bodyComp.text.match(/\{\{(\d+)\}\}/g) || [];
                const variables = Array.from(
                  new Set(variablesMatch.map((v: string) => v.replace(/\D/g, ""))),
                ).sort((a: any, b: any) => Number(a) - Number(b)) as string[];

                if (variables.length > 0) {
                  const parameters = variables.map((v) => {
                    const m = mappings ? mappings[v] : undefined;
                    let value = `{{${v}}}`;
                    if (m) {
                      if (m.field === "name") value = contact?.name || value;
                      else if (m.field === "phone") value = contact?.phone || value;
                      else value = m.customValue || value;
                    }
                    templateParamsData.push(value);
                    return { type: "text", text: value };
                  });

                  templateComponents = templateComponents || [];
                  templateComponents.push({
                    type: "body",
                    parameters,
                  });
                }
              }

              await directFn({
                data: {
                  apiKey,
                  accountId,
                  participantId: phone,
                  templateName: templateName || undefined,
                  language: templateLang,
                  templateParams: templateParamsData,
                  template: templateComponents
                    ? {
                        name: templateName,
                        language: templateLang,
                        components: templateComponents,
                      }
                    : undefined,
                  headerMedia,
                  attachmentUrl,
                  attachmentType,
                  message: fallback || undefined,
                },
              });
              sent++;
              logs.unshift(`✅ ${phone} enviado com sucesso`);
            } catch (e: any) {
              failed++;
              logs.unshift(`❌ ${phone} falhou: ${e.message}`);
            }
            disparosStore.setState({
              total: finalNumbers.length,
              sent,
              failed,
              logs: [...logs],
              isSending: sent + failed < finalNumbers.length,
            });

            if (
              interval > 0 &&
              sent + failed < finalNumbers.length &&
              !disparosStore.isCancelled()
            ) {
              await new Promise((r) => setTimeout(r, interval * 1000));
            }
          }
        })();

        return { scheduled: false, sent: 0, failed: 0, background: true };
      }
    },
    onSuccess: (res: any, v) => {
      if (v.scheduled) {
        toast.success("Disparo agendado!");
      } else {
        toast.success("Disparo iniciado em segundo plano!");
      }
      setNumbersText("");
      setSelectedTags([]);
    },
    onError: (e: Error) => {
      toast.error(e.message);
      disparosStore.setState(null);
    },
  });

  const canSend =
    !!profileId && !!accountId && (groupId || finalNumbers.length > 0) && !!templateName;
  const destCount = groupId ? 1 : finalNumbers.length;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title="Disparos" subtitle="Envie mensagens WhatsApp em massa" />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-4xl space-y-4">
          <Card title="Conta">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Perfil">
                <Select
                  value={profileId}
                  onValueChange={(v) => {
                    setProfileId(v);
                    setAccountId("");
                  }}
                >
                  <SelectTrigger className="border-white/10 bg-[#0b1416]">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {profiles.map((p) => (
                      <SelectItem key={p._id} value={p._id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Conta WhatsApp">
                <Select
                  value={accountId}
                  onValueChange={(value) => {
                    setAccountId(value);
                    setTemplateName("");
                  }}
                  disabled={!profileId}
                >
                  <SelectTrigger className="border-white/10 bg-[#0b1416]">
                    <SelectValue placeholder={waAccounts.length ? "Selecione" : "Sem contas WA"} />
                  </SelectTrigger>
                  <SelectContent>
                    {waAccounts.map((a) => (
                      <SelectItem key={a._id} value={a._id}>
                        {a.displayName || a.username || a._id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Nome do disparo (opcional)">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Promoção Semanal"
                  className="border-white/10 bg-[#0b1416]"
                />
              </Field>
            </div>
          </Card>

          <Card title="Destinatários">
            <Label className="text-xs uppercase tracking-wide text-slate-400">
              Números (um por linha, ou separados por vírgula/ponto-e-vírgula)
            </Label>
            <Textarea
              value={numbersText}
              onChange={(e) => setNumbersText(e.target.value)}
              rows={6}
              placeholder={"5511999999999\n5511888888888, 5511777777777"}
              className="mt-2 border-white/10 bg-[#0b1416] font-mono text-sm"
            />
            <div className="mt-2 flex flex-wrap gap-4 text-sm">
              <button
                type="button"
                onClick={pasteClipboard}
                className="text-emerald-400 hover:underline"
              >
                Colar do clipboard
              </button>
              <button
                type="button"
                onClick={copyFinal}
                className="text-emerald-400 hover:underline"
              >
                Copiar números da lista final
              </button>
              <button
                type="button"
                onClick={() => setNumbersText("")}
                className="text-emerald-400 hover:underline"
              >
                Limpar
              </button>
            </div>

            <div className="mt-6">
              <Label className="text-xs uppercase tracking-wide text-slate-400 mb-2 block">
                Ou selecione por tags de contatos
              </Label>
              <div className="flex flex-wrap gap-4 mt-3">
                {allTags.length === 0 && (
                  <span className="text-sm text-slate-500">Nenhuma tag salva em Contatos</span>
                )}
                {allTags.map((t) => {
                  const isSelected = selectedTags.includes(t);
                  return (
                    <label
                      key={t}
                      className={`flex items-center gap-2 cursor-pointer transition-colors px-3 py-1.5 rounded-md border text-sm ${
                        isSelected
                          ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-400"
                          : "bg-[#0b1416] border-white/10 text-slate-300 hover:border-emerald-500/30"
                      }`}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) => {
                          setSelectedTags((prev) =>
                            checked ? [...prev, t] : prev.filter((tag) => tag !== t),
                          );
                        }}
                      />
                      <span>{t}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <Field label="Disparar para um Grupo ao invés de contatos individuais? (Opcional)">
                <Select
                  value={groupId || "none"}
                  onValueChange={(v) => setGroupId(v === "none" ? "" : v)}
                >
                  <SelectTrigger className="border-white/10 bg-[#0b1416]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      Não (Enviar individualmente para a lista acima)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </Card>

          <Card title="Mensagem">
            <Field label="Template aprovado (obrigatório fora da janela 24h)">
              <Select
                value={templateName || "none"}
                onOpenChange={(open) => {
                  if (open && accountId) void tplsQ.refetch();
                }}
                onValueChange={(v) => {
                  if (v === "none") {
                    setTemplateName("");
                    return;
                  }
                  setTemplateName(v);
                  const t = templates.find((x) => x.name === v);
                  if (t?.language) setTemplateLang(t.language);
                }}
              >
                <SelectTrigger className="border-white/10 bg-[#0b1416]">
                  <SelectValue
                    placeholder={
                      !accountId
                        ? "Selecione uma conta WhatsApp primeiro"
                        : tplsQ.isFetching
                          ? "Sincronizando templates..."
                          : templates.length === 0
                            ? "Nenhum template encontrado"
                            : "-- selecione --"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">-- selecione --</SelectItem>
                  {templates.map((t) => {
                    const st = (t.status ?? "").toUpperCase();
                    const badge = st && st !== "APPROVED" ? ` [${st}]` : "";
                    return (
                      <SelectItem key={(t.id ?? t._id ?? t.name) as string} value={t.name}>
                        {t.name} ({t.language}){badge}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {tplsQ.isError && (
                <p className="mt-1 text-xs text-red-400">
                  Erro ao buscar templates:{" "}
                  {tplsQ.error instanceof Error ? tplsQ.error.message : "falha na API"}
                </p>
              )}
              {accountId && !tplsQ.isFetching && !tplsQ.isError && templates.length === 0 && (
                <p className="mt-1 text-xs text-amber-400">
                  Nenhum template nesta conta. Abra o seletor novamente para sincronizar.
                </p>
              )}
              {templates.length > 0 && (
                <p className="mt-1 text-xs text-emerald-400">
                  {templates.length} template{templates.length === 1 ? "" : "s"} sincronizado
                  {templates.length === 1 ? "" : "s"}.
                </p>
              )}
            </Field>

            {/* Template Variables Mapping UI */}
            {(() => {
              const selectedTpl = templates.find((x) => x.name === templateName);
              const bodyText = (selectedTpl as any)?.components?.find(
                (c: any) => c.type === "BODY",
              )?.text;
              if (!bodyText) return null;

              const variablesMatch = bodyText.match(/\{\{(\d+)\}\}/g) || [];
              const variables = Array.from(
                new Set(variablesMatch.map((v: string) => v.replace(/\D/g, ""))),
              ).sort((a: any, b: any) => Number(a) - Number(b)) as string[];

              if (variables.length === 0) return null;

              return (
                <div className="mt-6 space-y-4">
                  <div className="rounded-lg bg-[#111b1e] p-4 text-sm text-slate-300 whitespace-pre-wrap border border-white/5">
                    {bodyText}
                  </div>

                  <div className="space-y-3">
                    {variables.map((v) => (
                      <div
                        key={v}
                        className="flex items-start sm:items-center gap-3 flex-col sm:flex-row"
                      >
                        <div className="w-12 text-sm text-slate-400 font-mono pt-2 sm:pt-0">
                          {`{{${v}}}`}
                        </div>
                        <div className="flex-1 w-full flex gap-2">
                          <Select
                            value={
                              templateMappings[v]?.type === "field"
                                ? templateMappings[v].value
                                : templateMappings[v]?.type === "custom"
                                  ? "custom"
                                  : ""
                            }
                            onValueChange={(val) => {
                              if (val === "custom") {
                                setTemplateMappings((prev) => ({
                                  ...prev,
                                  [v]: { type: "custom", value: "" },
                                }));
                              } else {
                                setTemplateMappings((prev) => ({
                                  ...prev,
                                  [v]: { type: "field", value: val },
                                }));
                              }
                            }}
                          >
                            <SelectTrigger className="border-white/10 bg-[#0b1416] w-full sm:w-[200px]">
                              <SelectValue placeholder="Selecione o campo..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="name">Nome do Contato</SelectItem>
                              <SelectItem value="phone">Telefone</SelectItem>
                              <SelectItem value="custom">Texto Personalizado...</SelectItem>
                            </SelectContent>
                          </Select>

                          {templateMappings[v]?.type === "custom" && (
                            <Input
                              placeholder="Digite o valor..."
                              value={templateMappings[v].value}
                              onChange={(e) =>
                                setTemplateMappings((prev) => ({
                                  ...prev,
                                  [v]: { type: "custom", value: e.target.value },
                                }))
                              }
                              className="border-white/10 bg-[#0b1416] flex-1"
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </Card>

          <Card title="Envio">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Intervalo entre envios (segundos)">
                <Input
                  type="number"
                  min={0}
                  value={interval}
                  onChange={(e) => setInterval(Math.max(0, Number(e.target.value) || 0))}
                  className="border-white/10 bg-[#0b1416]"
                />
              </Field>
              <Field label="Agendar disparo (opcional)">
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="border-white/10 bg-[#0b1416]"
                />
              </Field>
            </div>
            <div className="mt-6 flex items-center justify-between">
              <div className="flex gap-2">
                <Button
                  onClick={() => mutation.mutate({ scheduled: false })}
                  disabled={!canSend || jobState?.isSending || mutation.isPending}
                  className="bg-emerald-500 text-[#0b1416] hover:bg-emerald-400"
                >
                  {mutation.isPending || jobState?.isSending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span className="ml-2">
                    {mutation.isPending || jobState?.isSending ? "Enviando..." : "Enviar Agora"}
                  </span>
                </Button>
                <Button
                  onClick={() => mutation.mutate({ scheduled: true })}
                  disabled={!canSend || !scheduledAt || mutation.isPending || jobState?.isSending}
                  variant="ghost"
                  className="text-emerald-400 hover:bg-white/5"
                >
                  <Calendar className="h-4 w-4" />
                  <span className="ml-2">Agendar</span>
                </Button>
                {(jobState?.isSending || mutation.isPending) && (
                  <Button
                    onClick={() => {
                      disparosStore.cancel();
                      disparosStore.setState(null);
                      mutation.reset();
                    }}
                    variant="ghost"
                    className="text-red-400 hover:bg-red-500/10 hover:text-red-300 border border-red-500/30"
                  >
                    <Square className="h-4 w-4 fill-red-400" />
                    <span className="ml-2">Parar e Apagar</span>
                  </Button>
                )}
              </div>
              <div className="text-sm text-slate-400">
                {destCount} destinatário{destCount === 1 ? "" : "s"}
              </div>
            </div>

            {jobState && (
              <div className="mt-8 rounded-xl border border-white/5 bg-[#0b1416] p-6 shadow-xl relative">
                {!jobState.isSending && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => disparosStore.setState(null)}
                    className="absolute top-4 right-4 text-slate-400 hover:text-white"
                  >
                    Fechar
                  </Button>
                )}
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">
                  Progresso do Disparo {jobState.isSending ? "(Em andamento)" : "(Concluído)"}
                </h3>
                <div className="mb-6 flex gap-4">
                  <div className="flex-1 rounded border border-emerald-500/20 bg-emerald-500/10 p-4 text-center">
                    <div className="text-2xl font-bold text-emerald-400">{jobState.sent}</div>
                    <div className="text-xs text-emerald-400/80 uppercase">Enviados</div>
                  </div>
                  <div className="flex-1 rounded border border-red-500/20 bg-red-500/10 p-4 text-center">
                    <div className="text-2xl font-bold text-red-400">{jobState.failed}</div>
                    <div className="text-xs text-red-400/80 uppercase">Falhas</div>
                  </div>
                  <div className="flex-1 rounded border border-white/10 bg-white/5 p-4 text-center">
                    <div className="text-2xl font-bold text-slate-300">{jobState.total}</div>
                    <div className="text-xs text-slate-500 uppercase">Total</div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{
                      width: `${((jobState.sent + jobState.failed) / jobState.total) * 100}%`,
                    }}
                  />
                </div>

                <div className="space-y-1.5 overflow-y-auto max-h-48 text-xs font-mono text-slate-400 rounded bg-[#0f1b1e] p-3 border border-white/5">
                  {jobState.logs.length === 0 && (
                    <span className="opacity-50">Aguardando inícios...</span>
                  )}
                  {jobState.logs.map((log, i) => (
                    <div
                      key={i}
                      className={log.startsWith("✅") ? "text-emerald-400" : "text-red-400"}
                    >
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wide text-slate-400">{label}</Label>
      {children}
    </div>
  );
}
