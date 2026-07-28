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

      toast.success("Número removido");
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
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#0b1416] hover:bg-emerald-400"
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
                          toast.success("Copiado");
                        }}
                        className="text-slate-500 hover:text-slate-200"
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
                        className="rounded-md border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10"
                        title="Editar"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => remove(n)}
                        className="rounded-md border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20"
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
  
  const connect = useServerFn(connectMetaWhatsApp);

  useEffect(() => {
    if (urlCode && step === 1) {
      setStep(2);
      toast.success("Código recebido! Trocando por token de acesso seguro...");
      const redirectUri = window.location.origin + "/conectar";
      
      exchangeMetaCode({ data: { code: urlCode, redirectUri } })
        .then(token => {
          toast.success("Autenticado! Buscando contas na Meta...");
          setAccessToken(token);

          // Fetch WABAs
          fetch(`https://graph.facebook.com/v19.0/me/client_whatsapp_business_accounts?access_token=${token}`)
            .then(r => r.json())
            .then(data => {
              if (data.data && data.data.length > 0) {
                const wId = data.data[0].id;
                setWabaId(wId);
                
                // Fetch Phone Numbers
                fetch(`https://graph.facebook.com/v19.0/${wId}/phone_numbers?access_token=${token}`)
                  .then(r => r.json())
                  .then(pData => {
                    if (pData.data && pData.data.length > 0) {
                      setPhoneNumberId(pData.data[0].id);
                      toast.success("Conta do WhatsApp localizada com sucesso!");
                    } else {
                      toast.info("Não foi possível encontrar um número, preencha manualmente.");
                    }
                    setTab("manual");
                    setStep(3);
                  })
                  .catch(() => {
                    setTab("manual");
                    setStep(3);
                  });
              } else {
                toast.info("Nenhum WhatsApp Business Account encontrado. Preencha manualmente.");
                setTab("manual");
                setStep(3);
              }
            })
            .catch(e => {
               console.error("Erro Graph API", e);
               toast.info("Preencha o WABA e Phone Number ID manualmente.");
               setTab("manual");
               setStep(3);
            });
        })
        .catch(err => {
          toast.error(err.message || "Falha ao trocar o código do Facebook.");
          setStep(1);
        });
    }
  }, [urlCode, step]);

  // --- FB SDK Init ---
  useEffect(() => {
    if (document.getElementById("facebook-jssdk")) return;
    
    (window as any).fbAsyncInit = function() {
      (window as any).FB.init({
        appId            : '984619687637341',
        autoLogAppEvents : true,
        xfbml            : true,
        version          : 'v19.0'
      });
    };

    const js = document.createElement("script");
    js.id = "facebook-jssdk";
    js.src = "https://connect.facebook.net/pt_BR/sdk.js";
    document.body.appendChild(js);
  }, []);

  const mut = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error("Usuário não autenticado");
      return connect({
        data: { userId: user.id, accessToken, wabaId, phoneNumberId, pin, verifyToken },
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
        accessToken,
        wabaId,
        phoneNumberId,
        active: true,
      };

      try {
        const stored = localStorage.getItem("zapflow.accounts");
        let list = stored ? JSON.parse(stored) : [];
        list = list.map((a: any) => ({ ...a, active: false })); // deactivate others

        // Remove if exists
        list = list.filter((a: any) => a.id !== id && a.phoneNumberId !== phoneNumberId);
        list.push(newAccount);

        localStorage.setItem("zapflow.accounts", JSON.stringify(list));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("accounts-updated"));
        
        if (res.registrationError) {
           toast.error(`Conectado, mas erro ao registrar: ${res.registrationError}`);
        } else if (res.registered) {
           toast.success(`Conectado e registrado: ${acc.name || phoneNumberId} — abrindo chat`);
        } else {
           toast.success(`Conectado: ${acc.name || phoneNumberId} — abrindo chat`);
        }
        
        onDone();
        navigate({ to: "/chat" });
      } catch (err: any) {
        console.error("Erro ao salvar conta localmente:", err);
        toast.error("Erro ao salvar conta localmente.");
      }
    },
    onError: (e: any) => toast.error(e?.message || "Falha ao conectar"),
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
        if (response.authResponse && response.authResponse.code) {
          const code = response.authResponse.code;
          toast.success("Código recebido! Trocando por token de acesso seguro...");
          
          setStep(2);

          (async () => {
            let token = "";
            try {
              // Note: Many times the JS SDK implicitly uses the exact page URL.
              // Now that App Domains is fixed, window.location.href will perfectly match
              // the implicit redirect_uri that the JS SDK sends.
              const redirectUri = window.location.href;
              token = await exchangeMetaCode({ data: { code, redirectUri } });
            } catch (err: any) {
               toast.error(err.message || "Falha ao trocar o código do Facebook.");
               setStep(1);
               return;
            }

            toast.success("Autenticado! Buscando contas na Meta...");
            setAccessToken(token);

            // Fetch WABAs
            fetch(`https://graph.facebook.com/v19.0/me/client_whatsapp_business_accounts?access_token=${token}`)
              .then(r => r.json())
              .then(data => {
                if (data.data && data.data.length > 0) {
                  const wId = data.data[0].id;
                  setWabaId(wId);
                  
                  // Fetch Phone Numbers
                  fetch(`https://graph.facebook.com/v19.0/${wId}/phone_numbers?access_token=${token}`)
                    .then(r => r.json())
                    .then(pData => {
                      if (pData.data && pData.data.length > 0) {
                        setPhoneNumberId(pData.data[0].id);
                        toast.success("Conta do WhatsApp localizada com sucesso!");
                      } else {
                        toast.info("Não foi possível encontrar um número, preencha manualmente.");
                      }
                      setTab("manual");
                      setStep(3);
                    })
                    .catch(() => {
                      setTab("manual");
                      setStep(3);
                    });
                } else {
                  toast.info("Nenhum WhatsApp Business Account encontrado. Preencha manualmente.");
                  setTab("manual");
                  setStep(3);
                }
              })
              .catch(e => {
                 console.error("Erro Graph API", e);
                 toast.info("Preencha o WABA e Phone Number ID manualmente.");
                 setTab("manual");
                 setStep(3);
              });
          })();
        } else {
          toast.error("Login cancelado ou não autorizado.");
        }
      },
      {
        config_id: "1577653617352672",
        response_type: "code", // REQUIRED for Embedded Signup
        override_default_response_type: true,
        extras: {
          setup: {},
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#121c1f] p-6 shadow-2xl flex flex-col"
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-100">
              {initial ? "Edit WhatsApp Account" : "Connect WhatsApp Account"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Choose your preferred method to link and verify your WhatsApp Business number.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* --- Tabs --- */}
        <div className="flex gap-4 border-b border-white/10 px-2">
          <button
            onClick={() => { setTab("facebook"); setStep(1); }}
            className={`border-b-2 py-3 text-sm font-semibold transition-all ${
              tab === "facebook"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            Connect via Facebook (SDK)
          </button>
          <button
            onClick={() => { setTab("manual"); setStep(1); }}
            className={`border-b-2 py-3 text-sm font-semibold transition-all ${
              tab === "manual"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            Manual Setup
          </button>
        </div>

        {/* --- Content Area --- */}
        <div className="mt-6 flex-1 min-h-[300px]">
          {tab === "facebook" && (
            <div className="flex flex-col items-start gap-4 pt-4">
              <p className="text-sm text-slate-300 leading-relaxed max-w-md">
                Log in with your Facebook account to automatically link your WhatsApp Business Accounts (WABA) and phone numbers.
              </p>
              <button
                onClick={handleFacebookLogin}
                className="mt-2 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-500 transition-colors"
              >
                <Facebook className="h-5 w-5" />
                Link via Facebook
              </button>
            </div>
          )}

          {tab === "manual" && (
            <div className="flex flex-col h-full rounded-xl border border-white/5 bg-[#0f1719] p-5 relative">
              {/* Progress Bar */}
              <div className="mb-4 flex items-center justify-between">
                <div className="flex gap-2 w-1/3">
                  <div className={`h-1.5 w-full rounded-full ${step >= 1 ? "bg-emerald-500" : "bg-white/10"}`} />
                  <div className={`h-1.5 w-full rounded-full ${step >= 2 ? "bg-emerald-500" : "bg-white/10"}`} />
                  <div className={`h-1.5 w-full rounded-full ${step >= 3 ? "bg-emerald-500" : "bg-white/10"}`} />
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-500">
                  <BookOpen className="h-4 w-4" /> STEP {step} OF 3
                </div>
              </div>

              <div className="flex-1">
                {step === 1 && (
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-slate-100 mb-4">Create a Meta Developer Application</h3>
                    <ul className="space-y-4 text-sm text-slate-300">
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">1</span>
                        <p>Navigate to the <a href="https://developers.facebook.com" target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline">Meta for Developers Portal</a> and sign in with your Facebook account.</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">2</span>
                        <p>Click the <strong>Create App</strong> button in the top-right section of your app console.</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">3</span>
                        <p>Select <strong>Business</strong> as the application type, type your App name/email, and submit.</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">4</span>
                        <p>Locate the <strong>WhatsApp</strong> product card in the catalog and click <strong>Set Up</strong>.</p>
                      </li>
                    </ul>
                  </div>
                )}
                {step === 2 && (
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-slate-100 mb-4">Generate Access Token</h3>
                    <ul className="space-y-4 text-sm text-slate-300">
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">1</span>
                        <p>In the left sidebar, navigate to <strong>WhatsApp &gt; API Setup</strong>.</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">2</span>
                        <p>Copy your Temporary Access Token (or generate a permanent System User token in Business Settings).</p>
                      </li>
                      <li className="flex gap-3">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-400">3</span>
                        <p>Copy your <strong>Phone Number ID</strong> and <strong>WhatsApp Business Account ID (WABA)</strong> from the same page.</p>
                      </li>
                    </ul>
                  </div>
                )}
                {step === 3 && (
                  <div className="space-y-4">
                    <h3 className="text-base font-bold text-slate-100 mb-2">Enter Credentials</h3>
                    <p className="text-xs text-slate-400 mb-4">Paste the keys you got from the Meta portal here.</p>
                    
                    <div className="space-y-3">
                      <Field label="Access Token" value={accessToken} set={setAccessToken} ph="EAABsbCS…" type="password" />
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="WABA ID" value={wabaId} set={setWabaId} ph="123456789012345" />
                        <Field label="Phone Number ID" value={phoneNumberId} set={setPhoneNumberId} ph="987654321098765" />
                      </div>
                      
                      <div className="pt-2 border-t border-white/5 mt-4">
                        <h4 className="text-xs font-medium text-slate-300 mb-3">Automatic Registration (Optional)</h4>
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="PIN (Two-Step)" value={pin} set={setPin} ph="6 digits" type="password" />
                          <Field label="Verify Token" value={verifyToken} set={setVerifyToken} ph="Webhook token" type="password" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Wizard Footer */}
              <div className="mt-8 flex items-center justify-between border-t border-white/5 pt-4">
                <button
                  onClick={() => setStep(step - 1)}
                  disabled={step === 1}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-400 hover:bg-white/5 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  Previous
                </button>
                {step < 3 ? (
                  <button
                    onClick={() => setStep(step + 1)}
                    className="rounded-lg border border-emerald-500/30 text-emerald-400 px-4 py-2 text-sm font-medium hover:bg-emerald-500/10"
                  >
                    Next Step
                  </button>
                ) : (
                  <button
                    onClick={() => mut.mutate()}
                    disabled={mut.isPending || !accessToken.trim() || !wabaId.trim() || !phoneNumberId.trim()}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-2 text-sm font-bold text-[#0b1416] hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {mut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {initial ? "Save Changes" : "Connect Account"}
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
  ph,
  type = "text",
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  ph: string;
  type?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={ph}
        className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/50 focus:outline-none"
      />
    </div>
  );
}
