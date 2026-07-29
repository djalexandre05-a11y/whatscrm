import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  X,
  Loader2,
  ShieldCheck,
  Smartphone,
  Copy,
  Pencil,
  Trash2,
  CheckCircle2,
  Facebook,
  BookOpen,
} from "lucide-react";
import { exchangeMetaCode } from "@/lib/meta.functions";
import { PageHeader } from "@/components/app-ui";
import { connectMetaWhatsApp } from "@/lib/meta.functions";
import { useAccounts, type ZapAccount } from "@/lib/account";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/auth-provider";

export const Route = createFileRoute("/_app/conectar")({
  component: NumbersPage,
  validateSearch: (search: Record<string, unknown>) => {
    return {
      code: search.code as string | undefined,
    };
  },
});

type Num = ZapAccount & {
  displayName?: string;
  phone?: string;
  status?: string;
  quality?: string;
  messagingLimit?: string | number;
  phoneNumberId?: string;
};

function NumbersPage() {
  const { accounts: nums, loading, refetch } = useAccounts();
  const [localList, setLocalList] = useState<Num[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Num | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    setLocalList(nums as Num[]);
  }, [nums]);

  const remove = async (num: Num) => {
    const targetPhoneId = num.phoneNumberId || num.id;
    const targetId = num.id;

    // Optimistic UI removal
    setLocalList((prev) =>
      prev.filter(
        (a) => a.id !== targetId && a.phoneNumberId !== targetPhoneId && a.id !== targetPhoneId,
      ),
    );

    try {
      // 1. Delete from Supabase user_meta_accounts by id and phone_number_id
      if (targetId) {
        await supabase.from("user_meta_accounts").delete().eq("id", targetId);
      }
      if (targetPhoneId) {
        await supabase.from("user_meta_accounts").delete().eq("phone_number_id", targetPhoneId);
      }

      // 2. Delete from localStorage
      const stored = localStorage.getItem("zapflow.accounts");
      if (stored) {
        let list = JSON.parse(stored);
        list = list.filter(
          (a: any) =>
            a.id !== targetId &&
            a.phoneNumberId !== targetId &&
            a.id !== targetPhoneId &&
            a.phoneNumberId !== targetPhoneId,
        );
        localStorage.setItem("zapflow.accounts", JSON.stringify(list));
      }

      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new Event("accounts-updated"));
      if (refetch) refetch();

      toast.success("Número removido com sucesso");
    } catch (e) {
      console.error("Erro ao remover:", e);
      toast.error("Erro ao remover número");
      if (refetch) refetch();
    }
  };

  const displayList = localList;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-8">
      <PageHeader
        title="WhatsApp Business Numbers"
        subtitle="Conecte, registre e verifique números associados à sua conta WhatsApp Business (WABA)."
        right={
          <button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#0b1416] hover:bg-emerald-400 transition-colors"
          >
            <Plus className="h-4 w-4" /> Connect WhatsApp Number
          </button>
        }
      />

      <div className="mt-4 overflow-hidden rounded-xl border border-white/5 bg-[#0f1a1c]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3">Display Name</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Quality Rating</th>
              <th className="px-5 py-3">Messaging Limit</th>
              <th className="px-5 py-3">Phone Number ID</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-500">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
                  <div className="mt-2">Carregando seus números...</div>
                </td>
              </tr>
            ) : displayList.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-500">
                  Nenhum número conectado ainda. Clique em{" "}
                  <span className="text-slate-300">Connect WhatsApp Number</span> para começar.
                </td>
              </tr>
            ) : (
              displayList.map((n) => (
                <tr key={n.id} className="text-slate-200">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-500/10 text-emerald-400">
                        <Smartphone className="h-5 w-5" />
                      </span>
                      <div>
                        <div className="font-semibold text-slate-100">
                          {(n as any).displayName || n.name}
                        </div>
                        {(n as any).phone && (
                          <div className="text-xs text-slate-500">{(n as any).phone}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" /> {(n as any).status || "Active"}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-medium text-emerald-400">
                    {(n as any).quality || "GREEN"}
                  </td>
                  <td className="px-5 py-4">
                    <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-200">
                      {(n as any).messagingLimit || "250"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0b1416] px-3 py-1.5 text-xs text-slate-300">
                      <span className="font-mono">{n.phoneNumberId || n.id}</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(n.phoneNumberId || n.id);
                          toast.success("Copiado para área de transferência");
                        }}
                        className="text-slate-500 hover:text-slate-200 transition-colors"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditing(n);
                          setOpen(true);
                        }}
                        className="rounded-md border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 transition-colors"
                        title="Editar"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => remove(n)}
                        className="rounded-md border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20 transition-colors"
                        title="Remover"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {open && (
        <ConnectModal
          initial={editing}
          onClose={() => setOpen(false)}
          onDone={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function ConnectModal({
  initial,
  onClose,
  onDone,
}: {
  initial: Num | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { code: urlCode } = Route.useSearch();

  // -- State for credentials --
  const [accessToken, setAccessToken] = useState((initial as any)?.accessToken || "");
  const [wabaId, setWabaId] = useState((initial as any)?.wabaId || "");
  const [phoneNumberId, setPhoneNumberId] = useState(initial?.phoneNumberId || "");
  const [pin, setPin] = useState("");
  const [verifyToken, setVerifyToken] = useState("");

  // -- State for UI --
  const [tab, setTab] = useState<"facebook" | "manual">("facebook");
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const connect = useServerFn(connectMetaWhatsApp);

  // Handle URL code from Facebook OAuth redirect
  useEffect(() => {
    if (urlCode && step === 1) {
      handleFacebookCodeExchange(urlCode);
    }
  }, [urlCode]);

  const handleFacebookCodeExchange = async (code: string) => {
    setIsLoading(true);
    try {
      setStep(2);
      toast.success("Código recebido! Trocando por token de acesso...");

      const redirectUri = window.location.origin + "/conectar";
      const token = await exchangeMetaCode({ data: { code, redirectUri } });

      toast.success("Autenticado! Buscando contas na Meta...");
      setAccessToken(token);

      await fetchMetaAccounts(token);
    } catch (err: any) {
      toast.error(err.message || "Falha ao trocar o código do Facebook.");
      setStep(1);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMetaAccounts = async (token: string) => {
    try {
      // Fetch WABAs
      const wabaResponse = await fetch(
        `https://graph.facebook.com/v21.0/me/client_whatsapp_business_accounts?access_token=${token}`
      );
      const wabaData = await wabaResponse.json();

      if (wabaData.data && wabaData.data.length > 0) {
        const wId = wabaData.data[0].id;
        setWabaId(wId);

        // Fetch Phone Numbers
        const phoneResponse = await fetch(
          `https://graph.facebook.com/v21.0/${wId}/phone_numbers?access_token=${token}`
        );
        const phoneData = await phoneResponse.json();

        if (phoneData.data && phoneData.data.length > 0) {
          setPhoneNumberId(phoneData.data[0].id);
          toast.success("Conta do WhatsApp localizada com sucesso!");
        } else {
          toast.info("Nenhum número encontrado. Preencha manualmente.");
        }
      } else {
        toast.info("Nenhum WhatsApp Business Account encontrado. Preencha manualmente.");
      }

      setTab("manual");
      setStep(3);
    } catch (error) {
      console.error("Erro ao buscar contas Meta:", error);
      toast.info("Erro ao buscar contas. Preencha os dados manualmente.");
      setTab("manual");
      setStep(3);
    }
  };

  // -- FB SDK Init --
  useEffect(() => {
    if (document.getElementById("facebook-jssdk")) return;

    (window as any).fbAsyncInit = function () {
      (window as any).FB.init({
        appId: '984619687637341',
        autoLogAppEvents: true,
        xfbml: true,
        version: 'v21.0'
      });
    };

    const js = document.createElement("script");
    js.id = "facebook-jssdk";
    js.src = "https://connect.facebook.net/pt_BR/sdk.js";
    document.body.appendChild(js);
  }, []);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("Usuário não autenticado");

      if (!accessToken.trim() || !wabaId.trim() || !phoneNumberId.trim()) {
        throw new Error("Todos os campos obrigatórios devem ser preenchidos");
      }

      return connect({
        data: {
          userId: user.id,
          accessToken: accessToken.trim(),
          wabaId: wabaId.trim(),
          phoneNumberId: phoneNumberId.trim(),
          pin: pin.trim() || undefined,
          verifyToken: verifyToken.trim() || undefined
        },
      });
    },
    onSuccess: async (res: any) => {
      const acc = res?.account || {};
      const id = initial?.id || acc.id || phoneNumberId;

      const newAccount = {
        id,
        name: acc.name || `WhatsApp ${phoneNumberId}`,
        provider: "meta",
        token: accessToken,
        apiKey: accessToken,
        accessToken: accessToken,
        wabaId: wabaId,
        phoneNumberId: phoneNumberId,
        active: true,
        displayName: acc.display_phone_number || acc.name || `WhatsApp ${phoneNumberId}`,
        status: acc.status || "active",
        quality: acc.quality_rating || "GREEN",
        messagingLimit: acc.messaging_limit_tier || "250",
        registered: res.registered || false,
      };

      try {
        const stored = localStorage.getItem("zapflow.accounts");
        let list = stored ? JSON.parse(stored) : [];
        list = list.map((a: any) => ({ ...a, active: false }));

        list = list.filter(
          (a: any) => a.id !== id && a.phoneNumberId !== phoneNumberId
        );
        list.push(newAccount);

        localStorage.setItem("zapflow.accounts", JSON.stringify(list));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("accounts-updated"));

        if (res.registrationError) {
          toast.warning(`Conectado, mas erro ao registrar: ${res.registrationError}`);
        } else if (res.registered) {
          toast.success(`Conectado e registrado com sucesso: ${newAccount.displayName}`);
        } else {
          toast.success(`Conectado com sucesso: ${newAccount.displayName}`);
        }

        onDone();
        navigate({ to: "/chat" });
      } catch (err: any) {
        console.error("Erro ao salvar conta localmente:", err);
        toast.error("Erro ao salvar conta localmente.");
      }
    },
    onError: (e: any) => {
      const message = e?.message || "Falha ao conectar. Verifique suas credenciais.";
      toast.error(message);
    },
  });

  // --- Handlers for Facebook SDK login ---
  const handleFacebookLogin = () => {
    if (!(window as any).FB) {
      toast.error("O SDK do Facebook ainda está carregando. Tente novamente em 2 segundos.");
      return;
    }

    const FB = (window as any).FB;
    FB.login(
      (response: any) => {
        if (response.authResponse) {
          const code = response.authResponse.code;
          const directToken = response.authResponse.accessToken;

          if (code) {
            handleFacebookCodeExchange(code);
          } else if (directToken) {
            setAccessToken(directToken);
            fetchMetaAccounts(directToken);
          } else {
            toast.error("Erro ao obter credenciais do Facebook.");
          }
        } else {
          toast.error("Login cancelado ou não autorizado.");
        }
      },
      {
        scope: "whatsapp_business_management,whatsapp_business_messaging"
      }
    );
  };

  const isStepValid = () => {
    if (step === 3) {
      return accessToken.trim() && wabaId.trim() && phoneNumberId.trim();
    }
    return true;
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#121c1f] p-6 shadow-2xl flex flex-col max-h-[90vh]"
      >
        <div className="mb-6 flex items-start justify-between shrink-0">
          <div>
            <h2 className="text-xl font-bold text-slate-100">
              {initial ? "Editar Conta WhatsApp" : "Conectar Conta WhatsApp"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Escolha o método preferido para conectar e verificar seu número WhatsApp Business.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-slate-200 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* --- Tabs --- */}
        <div className="flex gap-4 border-b border-white/10 px-2 shrink-0">
          <button
            onClick={() => { setTab("facebook"); setStep(1); }}
            className={`border-b-2 py-3 text-sm font-semibold transition-all ${tab === "facebook"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-300"
              }`}
          >
            Conectar via Facebook
          </button>
          <button
            onClick={() => { setTab("manual"); setStep(1); }}
            className={`border-b-2 py-3 text-sm font-semibold transition-all ${tab === "manual"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-300"
              }`}
          >
            Configuração Manual
          </button>
        </div>

        {/* --- Content Area --- */}
        <div className="mt-6 flex-1 overflow-y-auto min-h-[300px]">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
            </div>
          ) : tab === "facebook" ? (
            <div className="flex flex-col items-start gap-4 pt-4">
              <p className="text-sm text-slate-300 leading-relaxed max-w-md">
                Faça login com sua conta do Facebook para conectar automaticamente suas contas
                WhatsApp Business (WABA) e números de telefone.
              </p>
              <button
                onClick={handleFacebookLogin}
                className="mt-2 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-500 transition-colors"
              >
                <Facebook className="h-5 w-5" />
                Conectar via Facebook
              </button>
            </div>
          ) : (
            <div className="flex flex-col h-full rounded-xl border border-white/5 bg-[#0f1719] p-5">
              {/* Progress Bar */}
              <div className="mb-4 flex items-center justify-between shrink-0">
                <div className="flex gap-2 w-1/3">
                  <div className={`h-1.5 w-full rounded-full ${step >= 1 ? "bg-emerald-500" : "bg-white/10"}`} />
                  <div className={`h-1.5 w-full rounded-full ${step >= 2 ? "bg-emerald-500" : "bg-white/10"}`} />
                  <div className={`h-1.5 w-full rounded-full ${step >= 3 ? "bg-emerald-500" : "bg-white/10"}`} />
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-500">
                  <BookOpen className="h-4 w-4" /> PASSO {step} DE 3
                </div>
              </div>

              <div className="flex-1 overflow-y-auto">
                {step === 1 && (
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-slate-100 mb-4">Criar Aplicação Meta Developer</h3>
                    <ul className="space-y-4 text-sm text-slate-300">
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">1</span>
                        <p>Acesse o <a href="https://developers.facebook.com" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">Meta for Developers Portal</a> e faça login com sua conta do Facebook.</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">2</span>
                        <p>Clique em <strong>Criar App</strong> no canto superior direito do console.</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">3</span>
                        <p>Selecione <strong>Business</strong> como tipo de aplicação, preencha o nome e email.</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">4</span>
                        <p>Localize o produto <strong>WhatsApp</strong> no catálogo e clique em <strong>Configurar</strong>.</p>
                      </li>
                    </ul>
                  </div>
                )}
                {step === 2 && (
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-slate-100 mb-4">Gerar Token de Acesso</h3>
                    <ul className="space-y-4 text-sm text-slate-300">
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">1</span>
                        <p>No menu lateral, acesse <strong>WhatsApp &gt; API Setup</strong>.</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">2</span>
                        <p>Copie seu <strong>Access Token</strong> (temporário ou permanente do System User).</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">3</span>
                        <p>Copie o <strong>Phone Number ID</strong> e o <strong>WABA ID</strong> da mesma página.</p>
                      </li>
                    </ul>
                  </div>
                )}
                {step === 3 && (
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-slate-100 mb-2">Inserir Credenciais</h3>
                    <p className="text-xs text-slate-400 mb-4">Cole as chaves obtidas no portal da Meta.</p>

                    <div className="space-y-3">
                      <Field
                        label="Access Token"
                        value={accessToken}
                        set={setAccessToken}
                        placeholder="EAABsbCS…"
                        type="password"
                        required
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <Field
                          label="WABA ID"
                          value={wabaId}
                          set={setWabaId}
                          placeholder="123456789012345"
                          required
                        />
                        <Field
                          label="Phone Number ID"
                          value={phoneNumberId}
                          set={setPhoneNumberId}
                          placeholder="987654321098765"
                          required
                        />
                      </div>

                      <div className="pt-2 border-t border-white/5 mt-4">
                        <h4 className="text-xs font-medium text-slate-300 mb-3">Registro Automático (Opcional)</h4>
                        <div className="grid grid-cols-2 gap-3">
                          <Field
                            label="PIN (Two-Step)"
                            value={pin}
                            set={setPin}
                            placeholder="6 dígitos"
                            type="password"
                          />
                          <Field
                            label="Verify Token"
                            value={verifyToken}
                            set={setVerifyToken}
                            placeholder="Token webhook"
                            type="password"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Wizard Footer */}
              <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4 shrink-0">
                <button
                  onClick={() => setStep(step - 1)}
                  disabled={step === 1 || mutation.isPending}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-400 hover:bg-white/5 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                >
                  Anterior
                </button>
                {step < 3 ? (
                  <button
                    onClick={() => setStep(step + 1)}
                    className="rounded-lg border border-emerald-500/30 text-emerald-400 px-4 py-2 text-sm font-medium hover:bg-emerald-500/10 transition-colors"
                  >
                    Próximo Passo
                  </button>
                ) : (
                  <button
                    onClick={() => mutation.mutate()}
                    disabled={mutation.isPending || !isStepValid()}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-2 text-sm font-bold text-[#0b1416] hover:bg-emerald-400 disabled:opacity-50 transition-colors"
                  >
                    {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {initial ? "Salvar Alterações" : "Conectar Conta"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  set,
  placeholder,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  placeholder: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1">
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
        {label} {required && <span className="text-rose-400">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/50 focus:outline-none transition-colors"
      />
    </div>
  );
}