import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { listUserLicenses, createAdminUser, updateAdminLicense } from "@/lib/admin.functions";
import { useAuth } from "@/components/auth-provider";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, Plus, Key, Calendar, Trash2 } from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/_app/admin" as any)({
  beforeLoad: ({ context }) => {
    // Only allow admin role. (Checked properly in auth-provider, but we add a safety redirect here if possible)
    // The actual protection logic is in _app.tsx but we can add some here if we have context.
  },
  component: AdminPage,
});

function AdminPage() {
  const { user, license } = useAuth();
  const [showNewUser, setShowNewUser] = useState(false);
  const [newUser, setNewUser] = useState({
    email: "",
    password: "",
    status: "active" as "active" | "expired" | "trial" | "blocked",
    role: "user" as "admin" | "user",
    expires_at: "",
  });

  const licensesQ = useQuery({
    queryKey: ["admin", "licenses"],
    queryFn: () => listUserLicenses(),
  });

  const createUserMut = useMutation({
    mutationFn: (data: typeof newUser) => createAdminUser({ data }),
    onSuccess: () => {
      toast.success("Usuário criado com sucesso!");
      setShowNewUser(false);
      licensesQ.refetch();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateLicenseMut = useMutation({
    mutationFn: (data: { licenseId: string; status: "active" | "expired" | "trial" | "blocked"; expires_at: string | null }) =>
      updateAdminLicense({ data }),
    onSuccess: () => {
      toast.success("Licença atualizada!");
      licensesQ.refetch();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (license?.role !== "admin") {
    return (
      <div className="flex h-full items-center justify-center bg-[#0b1416]">
        <div className="text-center text-slate-400">
          <Shield className="mx-auto mb-4 h-12 w-12 text-rose-500/50" />
          <h2 className="text-xl font-medium text-slate-100">Acesso Negado</h2>
          <p className="mt-2 text-sm">Esta página é restrita a administradores.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-[#0b1416] p-6 text-slate-100">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-emerald-400">Painel Admin (SaaS)</h1>
          <p className="text-sm text-slate-400">Gerencie clientes e licenças do ZapFlow.</p>
        </div>
        <Button
          onClick={() => setShowNewUser(true)}
          className="bg-emerald-500 text-[#0b1416] hover:bg-emerald-400"
        >
          <Plus className="mr-2 h-4 w-4" /> Novo Cliente
        </Button>
      </div>

      {showNewUser && (
        <div className="mb-8 rounded-xl border border-white/10 bg-[#0f1b1e] p-6 shadow-xl">
          <h3 className="mb-4 text-lg font-medium">Criar Nova Conta e Licença</h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1 lg:col-span-1">
              <label className="text-xs text-slate-400">E-mail</label>
              <Input
                placeholder="email@cliente.com"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="border-white/10 bg-[#0b1416]"
              />
            </div>
            <div className="space-y-1 lg:col-span-1">
              <label className="text-xs text-slate-400">Senha (mín 6)</label>
              <Input
                type="password"
                placeholder="123456"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="border-white/10 bg-[#0b1416]"
              />
            </div>
            <div className="space-y-1 lg:col-span-1">
              <label className="text-xs text-slate-400">Status</label>
              <Select
                value={newUser.status}
                onValueChange={(v: any) => setNewUser({ ...newUser, status: v })}
              >
                <SelectTrigger className="border-white/10 bg-[#0b1416]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="trial">Teste (Trial)</SelectItem>
                  <SelectItem value="blocked">Bloqueado</SelectItem>
                  <SelectItem value="expired">Expirado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 lg:col-span-1">
              <label className="text-xs text-slate-400">Vencimento (Opcional)</label>
              <Input
                type="date"
                value={newUser.expires_at}
                onChange={(e) => setNewUser({ ...newUser, expires_at: e.target.value })}
                className="border-white/10 bg-[#0b1416]"
              />
            </div>
            <div className="flex items-end space-y-1 lg:col-span-1">
              <Button
                onClick={() => createUserMut.mutate(newUser)}
                disabled={createUserMut.isPending || !newUser.email || newUser.password.length < 6}
                className="w-full bg-emerald-500 text-[#0b1416] hover:bg-emerald-400"
              >
                Criar
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-[#0f1b1e] overflow-hidden">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="border-b border-white/10 bg-black/20 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-6 py-4 font-medium">E-mail do Cliente</th>
              <th className="px-6 py-4 font-medium">Tipo</th>
              <th className="px-6 py-4 font-medium">Status da Licença</th>
              <th className="px-6 py-4 font-medium">Data de Vencimento</th>
              <th className="px-6 py-4 font-medium text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {licensesQ.data?.map((lic: any) => (
              <tr key={lic.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-200">
                  {lic.email || "Sem e-mail"}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex rounded px-2 py-0.5 text-[10px] font-medium ${
                      lic.role === "admin"
                        ? "bg-purple-500/10 text-purple-400"
                        : "bg-slate-500/10 text-slate-400"
                    }`}
                  >
                    {lic.role.toUpperCase()}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <Select
                    value={lic.status}
                    onValueChange={(v: any) => updateLicenseMut.mutate({ licenseId: lic.id, status: v, expires_at: lic.expires_at })}
                  >
                    <SelectTrigger className="h-8 w-32 border-white/10 bg-transparent">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Ativo</SelectItem>
                      <SelectItem value="trial">Teste</SelectItem>
                      <SelectItem value="blocked">Bloqueado</SelectItem>
                      <SelectItem value="expired">Expirado</SelectItem>
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-6 py-4">
                  <Input
                    type="date"
                    className="h-8 w-40 border-white/10 bg-transparent text-sm"
                    value={lic.expires_at ? lic.expires_at.split("T")[0] : ""}
                    onChange={(e) => {
                      const val = e.target.value ? new Date(e.target.value).toISOString() : null;
                      updateLicenseMut.mutate({ licenseId: lic.id, status: lic.status, expires_at: val });
                    }}
                  />
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    {/* Mais ações se necessário */}
                  </div>
                </td>
              </tr>
            ))}
            {licensesQ.data?.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                  Nenhum cliente cadastrado ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
