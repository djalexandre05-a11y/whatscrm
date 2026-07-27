import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, Plus } from "lucide-react";

export const Route = createFileRoute("/_app/admin" as any)({
  component: AdminPage,
});

function AdminPage() {
  const [showNewUser, setShowNewUser] = useState(false);
  const [newUser, setNewUser] = useState({
    email: "",
    password: "",
    status: "active" as "active" | "expired" | "trial" | "blocked",
    role: "user" as "admin" | "user",
    expires_at: "",
  });

  // Mock data to show the interface without database connections yet
  const mockLicenses = [
    {
      id: "1",
      email: "cliente.exemplo@gmail.com",
      role: "user",
      status: "active",
      expires_at: "2026-12-31T00:00:00.000Z",
    },
    {
      id: "2",
      email: "admin.zapflow@gmail.com",
      role: "admin",
      status: "active",
      expires_at: null,
    }
  ];

  return (
    <div className="flex h-full flex-col bg-[#0b1416] p-6 text-slate-100">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-emerald-400">Painel Admin (SaaS)</h1>
          <p className="text-sm text-slate-400">Gerencie clientes e licenças do ZapFlow. (Modo Interface - Sem Banco de Dados)</p>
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
                onClick={() => toast.success("Isto é apenas um teste de interface.")}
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
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {mockLicenses.map((lic) => (
              <tr key={lic.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-200">
                  {lic.email}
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
                    onValueChange={() => toast.success("Apenas interface!")}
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
                    onChange={() => toast.success("Apenas interface!")}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
