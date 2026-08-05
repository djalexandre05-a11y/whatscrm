import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageCircle, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate({ to: "/" });
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Preencha todos os campos");
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);

    if (error) {
      toast.error("Credenciais inválidas ou erro no servidor");
    } else if (data.user) {
      const token = crypto.randomUUID();
      await supabase.from("user_sessions").upsert({ user_id: data.user.id, session_token: token });
      localStorage.setItem("zapflow.session", token);

      toast.success("Login efetuado com sucesso!");
      navigate({ to: "/" });
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-background text-foreground lg:grid-cols-[1.15fr_1fr]">
      {/* Painel institucional */}
      <aside className="relative hidden overflow-hidden border-r border-white/[0.06] lg:flex lg:flex-col lg:justify-between lg:p-14">
        <div aria-hidden className="pointer-events-none absolute inset-0 page-gradient" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />

        <div className="relative flex items-center gap-3 fade-in">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/20">
            <MessageCircle className="h-5 w-5 text-[#0b1416]" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-50">ZapFlow</span>
          <span className="rounded-md border border-white/[0.12] bg-white/[0.04] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            V1.1
          </span>
        </div>

        <div className="relative max-w-xl slide-up">
          <p className="text-label text-emerald-300">Plataforma corporativa de WhatsApp</p>
          <h2 className="mt-5 text-[2.75rem] font-bold leading-[1.08] tracking-tight text-slate-50">
            Atendimento, campanhas e automações em um só console.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-slate-400">
            Centralize conversas, dispare broadcasts com a API oficial da Meta e acompanhe
            resultados em tempo real, com segurança de nível empresarial.
          </p>

          <dl className="mt-12 grid grid-cols-3 gap-6 border-t border-white/[0.06] pt-8">
            {[
              { k: "Uptime", v: "99,9%" },
              { k: "Mensagens/mês", v: "1M+" },
              { k: "API oficial", v: "Meta" },
            ].map((i) => (
              <div key={i.k} className="slide-up" style={{ animationDelay: `${150}ms` }}>
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {i.k}
                </dt>
                <dd className="mt-1.5 text-2xl font-bold tracking-tight text-slate-100">{i.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="relative text-xs text-slate-600">
          © {new Date().getFullYear()} ZapFlow. Todos os direitos reservados.
        </p>
      </aside>

      {/* Formulário */}
      <main className="relative flex items-center justify-center px-5 py-12 sm:px-10 page-gradient">
        <div className="w-full max-w-[420px] slide-up">
          <div className="mb-10 flex flex-col items-center text-center lg:hidden">
            <div className="grid h-13 w-13 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/20">
              <MessageCircle className="h-6 w-6 text-[#0b1416]" />
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-50">ZapFlow</h1>
          </div>

          <div className="glass-card p-8 sm:p-9">
            <h1 className="text-2xl font-bold tracking-tight text-slate-50">
              Acessar O ZapFlow V1.1
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Use suas credenciais corporativas para continuar.
            </p>

            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              <div className="space-y-2">
                <label className="text-label">E-mail</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="h-12 border-white/[0.10] bg-black/20 px-4 text-slate-100 placeholder:text-slate-500 focus-visible:ring-offset-0"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-label">Senha</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-12 border-white/[0.10] bg-black/20 px-4 text-slate-100 placeholder:text-slate-500 focus-visible:ring-offset-0"
                  required
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="mt-3 h-12 w-full bg-gradient-to-r from-emerald-400 to-emerald-600 text-base font-semibold text-[#0b1416] shadow-lg shadow-emerald-500/20 transition-all hover:brightness-105 hover:shadow-emerald-500/30"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Entrar no sistema"}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            Ambiente protegido · Conexão criptografada
          </p>
        </div>
      </main>
    </div>
  );
}
