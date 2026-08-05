import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useAccounts } from "@/lib/account";
import {
  getFlows,
  createFlow,
  updateFlow,
  deleteFlow,
  toggleFlowActive,
  type Flow,
  type FlowStep,
} from "@/lib/flows.functions";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Plus,
  Trash2,
  Power,
  PowerOff,
  Settings2,
  GitBranch,
  MessageSquare,
  Clock,
  FileText,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_app/fluxos")({
  component: FluxosPage,
});

function FluxosPage() {
  const { user } = useAuth();
  const { accounts } = useAccounts();
  const activeAccount = accounts?.find((a) => a.active) || accounts?.[0];
  const queryClient = useQueryClient();

  const [isCreating, setIsCreating] = useState(false);
  const [editingFlow, setEditingFlow] = useState<Flow | null>(null);

  const phoneId = activeAccount?.phoneNumberId || activeAccount?.id || "default";

  const { data: flows, isLoading } = useQuery({
    queryKey: ["flows", user?.id, phoneId],
    queryFn: () => getFlows({ data: { userId: user!.id, phoneNumberId: phoneId } }),
    enabled: !!user,
  });

  const toggleMutation = useMutation({
    mutationFn: (vars: { id: string; active: boolean }) =>
      toggleFlowActive({ data: { ...vars, userId: user!.id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flows"] });
      toast.success("Status do fluxo alterado!");
    },
    onError: (err: any) => {
      console.error("Toggle flow error:", err);
      toast.error(err?.message || "Erro ao alterar status do fluxo");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFlow({ data: { id, userId: user!.id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flows"] });
      toast.success("Fluxo apagado!");
    },
    onError: (err: any) => {
      console.error("Delete flow error:", err);
      toast.error(err?.message || "Erro ao apagar fluxo");
    },
  });

  if (!activeAccount) {
    return <div className="p-6">Conecte um WhatsApp primeiro.</div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 h-full w-full overflow-y-auto pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <GitBranch className="h-8 w-8 text-indigo-500" />
            Fluxos de Automação
          </h1>
          <p className="text-muted-foreground mt-1">
            Crie robôs para responder seus clientes automaticamente.
          </p>
        </div>
        <Button onClick={() => setIsCreating(true)}>
          <Plus className="mr-2 h-4 w-4" /> Novo Fluxo
        </Button>
      </div>

      {(isCreating || editingFlow) && (
        <FlowEditor
          userId={user!.id}
          phoneNumberId={phoneId}
          flow={editingFlow || undefined}
          onClose={() => {
            setIsCreating(false);
            setEditingFlow(null);
          }}
        />
      )}

      {isLoading ? (
        <div>Carregando fluxos...</div>
      ) : flows?.length === 0 && !isCreating && !editingFlow ? (
        <div className="text-center p-12 border border-dashed rounded-lg bg-muted/20">
          <GitBranch className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-medium">Nenhum fluxo criado</h3>
          <p className="text-muted-foreground mb-4">
            Crie seu primeiro fluxo de automação para responder clientes.
          </p>
          <Button onClick={() => setIsCreating(true)} variant="outline">
            Criar Meu Primeiro Fluxo
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {flows?.map((flow: Flow) => (
            <Card
              key={flow.id}
              className={`overflow-hidden transition-all ${flow.active ? "border-green-500/50 shadow-sm" : "opacity-75"}`}
            >
              <CardHeader className="pb-3 border-b bg-muted/10">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{flow.name}</CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      {flow.trigger_type === "any_message" && (
                        <Badge variant="secondary">Qualquer Mensagem</Badge>
                      )}
                      {flow.trigger_type === "first_message" && (
                        <Badge variant="secondary">Primeira Mensagem</Badge>
                      )}
                      {flow.trigger_type === "keyword" && (
                        <Badge variant="secondary">Palavra-chave</Badge>
                      )}
                    </CardDescription>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className={
                        flow.active
                          ? "text-green-500 hover:text-green-600 hover:bg-green-50"
                          : "text-muted-foreground"
                      }
                      onClick={() => toggleMutation.mutate({ id: flow.id, active: !flow.active })}
                      disabled={toggleMutation.isPending}
                    >
                      {flow.active ? (
                        <Power className="h-5 w-5" />
                      ) : (
                        <PowerOff className="h-5 w-5" />
                      )}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Cooldown: {flow.cooldown_hours}h
                </div>

                {flow.trigger_type === "keyword" && flow.trigger_keywords?.length > 0 && (
                  <div className="text-sm flex flex-wrap gap-1">
                    {flow.trigger_keywords.map((kw: string, i: number) => (
                      <span
                        key={i}
                        className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-xs"
                      >
                        "{kw}"
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-2">
                  <div className="text-xs font-medium text-muted-foreground mb-2">
                    Ações: {flow.steps?.length || 0}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {flow.steps?.slice(0, 3).map((step: FlowStep, i: number) => (
                      <div
                        key={`step-${i}`}
                        className="text-xs bg-muted p-2 rounded flex items-center gap-2"
                      >
                        {step.type === "send_text" && (
                          <span className="flex items-center gap-1.5 min-w-0 truncate">
                            <MessageSquare className="h-3 w-3 shrink-0 text-blue-500" />
                            <span className="truncate">{step.message || "(sem mensagem)"}</span>
                          </span>
                        )}
                        {step.type === "wait" && (
                          <span className="flex items-center gap-1.5 shrink-0">
                            <Clock className="h-3 w-3 shrink-0 text-orange-500" />
                            <span>Aguardar {step.delay_seconds || 0}s</span>
                          </span>
                        )}
                        {step.type === "send_template" && (
                          <span className="flex items-center gap-1.5 truncate">
                            <FileText className="h-3 w-3 shrink-0 text-purple-500" />
                            <span className="truncate">Template: {step.templateName}</span>
                          </span>
                        )}
                      </div>
                    ))}
                    {flow.steps?.length > 3 && (
                      <div className="text-xs text-center text-muted-foreground">
                        +{flow.steps.length - 3} ações...
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-blue-500 hover:text-blue-600 hover:bg-blue-50"
                    onClick={() => setEditingFlow(flow)}
                  >
                    <Settings2 className="h-4 w-4 mr-1" /> Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => {
                      if (confirm("Tem certeza que deseja apagar este fluxo?")) {
                        deleteMutation.mutate(flow.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-1" /> Apagar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Simple Flow Editor Component
function FlowEditor({
  userId,
  phoneNumberId,
  onClose,
  flow,
}: {
  userId: string;
  phoneNumberId: string;
  onClose: () => void;
  flow?: Flow;
}) {
  const [name, setName] = useState(flow?.name || "Novo Fluxo");
  const [triggerType, setTriggerType] = useState<"any_message" | "keyword" | "first_message">(
    flow?.trigger_type || "first_message",
  );
  const [keywords, setKeywords] = useState(flow?.trigger_keywords?.join(", ") || "");
  const [cooldown, setCooldown] = useState(flow?.cooldown_hours?.toString() || "24");
  const [steps, setSteps] = useState<FlowStep[]>(
    flow?.steps || [{ type: "send_text", delay_seconds: 0, message: "Olá! Como posso ajudar?" }],
  );

  const queryClient = useQueryClient();

  const isEditing = !!flow?.id;

  const saveMutation = useMutation({
    mutationFn: () => {
      const data = {
        userId,
        phone_number_id: phoneNumberId || "default",
        name,
        active: flow?.active ?? true,
        trigger_type: triggerType,
        trigger_keywords: keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        cooldown_hours: Math.max(0, parseInt(cooldown) || 0),
        steps,
      };

      if (isEditing) {
        return updateFlow({ data: { ...data, id: flow!.id } });
      }
      return createFlow({ data });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flows"] });
      toast.success(
        isEditing ? "Fluxo atualizado com sucesso!" : "Fluxo salvo e ativado com sucesso!",
      );
      onClose();
    },
    onError: (err: any) => {
      console.error("Save flow error:", err);
      toast.error(err?.message || "Erro ao salvar fluxo");
    },
  });

  const addTextStep = () =>
    setSteps([...steps, { type: "send_text", delay_seconds: 0, message: "" }]);
  const addWaitStep = () => setSteps([...steps, { type: "wait", delay_seconds: 2 }]);

  const updateStep = (index: number, newStep: FlowStep) => {
    const newSteps = [...steps];
    newSteps[index] = newStep;
    setSteps(newSteps);
  };

  const removeStep = (index: number) => {
    setSteps(steps.filter((_, i) => i !== index));
  };

  return (
    <Card className="border-indigo-200 shadow-md">
      <CardHeader className="bg-indigo-50/50 border-b">
        <CardTitle>Criador de Fluxo</CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Nome do Fluxo</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Boas-vindas"
            />
          </div>
          <div className="space-y-2">
            <Label>Gatilho (Quando disparar?)</Label>
            <Select value={triggerType} onValueChange={(v: any) => setTriggerType(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="first_message">Primeira Mensagem (Novos contatos)</SelectItem>
                <SelectItem value="keyword">Palavra-chave específica</SelectItem>
                <SelectItem value="any_message">Qualquer mensagem</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {triggerType === "keyword" && (
          <div className="space-y-2 p-4 bg-muted/50 rounded-lg border">
            <Label>Palavras-chave (separadas por vírgula)</Label>
            <Input
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="Ex: orçamento, preco, valor"
            />
          </div>
        )}

        <div className="space-y-2">
          <Label>Cooldown (Não responder a mesma pessoa por X horas)</Label>
          <Input type="number" value={cooldown} onChange={(e) => setCooldown(e.target.value)} />
        </div>

        <div className="space-y-4">
          <Label className="text-base font-semibold border-b pb-2 flex">
            Ações do Fluxo (Executadas em ordem)
          </Label>

          <div className="space-y-3">
            {steps.map((step, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-muted/40 rounded-lg border">
                <div className="bg-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-2">
                  {i + 1}
                </div>
                <div className="flex-1 space-y-3">
                  {step.type === "send_text" && (
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1">
                        <MessageSquare className="h-4 w-4 text-blue-500" /> Enviar Mensagem
                      </Label>
                      <Input
                        value={step.message}
                        onChange={(e) => updateStep(i, { ...step, message: e.target.value })}
                        placeholder="Digite a mensagem do robô..."
                      />
                    </div>
                  )}
                  {step.type === "wait" && (
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1">
                        <Clock className="h-4 w-4 text-orange-500" /> Aguardar (Segundos)
                      </Label>
                      <Input
                        type="number"
                        value={step.delay_seconds}
                        onChange={(e) =>
                          updateStep(i, { ...step, delay_seconds: parseInt(e.target.value) || 0 })
                        }
                      />
                    </div>
                  )}

                  {step.type === "send_text" && (
                    <div className="flex items-center gap-2">
                      <Label className="text-xs text-muted-foreground">
                        Atraso antes de enviar (segundos):
                      </Label>
                      <Input
                        type="number"
                        className="w-20 h-7 text-xs"
                        value={step.delay_seconds}
                        onChange={(e) =>
                          updateStep(i, { ...step, delay_seconds: parseInt(e.target.value) || 0 })
                        }
                      />
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-500 shrink-0"
                  onClick={() => removeStep(i)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={addTextStep} type="button">
              <MessageSquare className="h-4 w-4 mr-2" /> Adicionar Mensagem
            </Button>
            <Button variant="outline" size="sm" onClick={addWaitStep} type="button">
              <Clock className="h-4 w-4 mr-2" /> Adicionar Pausa
            </Button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose} disabled={saveMutation.isPending}>
            Cancelar
          </Button>
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending
              ? "Salvando..."
              : isEditing
                ? "Salvar Alterações"
                : "Salvar e Ativar Fluxo"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
