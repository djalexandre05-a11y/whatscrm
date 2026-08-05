import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { toast } from "sonner";
import { Loader2, Plus, Edit2, Trash2, MoreVertical } from "lucide-react";
import {
  getCrmContacts,
  updateCrmContactStage,
  deleteCrmContact,
  getCrmColumns,
  createCrmColumn,
  updateCrmColumn,
  deleteCrmColumn,
  clearCrmColumnContacts,
} from "@/lib/crm.functions";
import { CrmQuickReply } from "@/components/crm-quick-reply";
import { useAccounts } from "@/lib/account";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/components/auth-provider";

export const Route = createFileRoute("/_app/crm")({
  component: CrmPage,
});

const COLORS = [
  { value: "bg-blue-500/10 text-blue-500 border-blue-500/20", label: "Azul" },
  { value: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20", label: "Amarelo" },
  { value: "bg-purple-500/10 text-purple-500 border-purple-500/20", label: "Roxo" },
  { value: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20", label: "Verde" },
  { value: "bg-red-500/10 text-red-500 border-red-500/20", label: "Vermelho" },
  { value: "bg-slate-500/10 text-slate-500 border-slate-500/20", label: "Cinza" },
];

type ColumnDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: any;
  onSubmit: (data: { title: string; color: string }) => void;
};

function ColumnDialog({ open, onOpenChange, initialData, onSubmit }: ColumnDialogProps) {
  const [title, setTitle] = useState(initialData?.title || "");
  const [color, setColor] = useState(initialData?.color || COLORS[0].value);

  useEffect(() => {
    if (open) {
      setTitle(initialData?.title || "");
      setColor(initialData?.color || COLORS[0].value);
    }
  }, [open, initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({ title, color });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-slate-950 border-slate-800 text-slate-200">
        <DialogHeader>
          <DialogTitle>{initialData ? "Editar Coluna" : "Nova Coluna"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="title">Nome da Coluna</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Novos Leads"
              className="bg-slate-900 border-slate-800 text-slate-200"
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label>Cor</Label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  className={`h-8 w-8 rounded-full border-2 ${c.value.split(" ")[0]} ${color === c.value ? "border-white" : "border-transparent"}`}
                  title={c.label}
                />
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CrmPage() {
  const queryClient = useQueryClient();
  const getCrmFn = useServerFn(getCrmContacts);
  const updateStageFn = useServerFn(updateCrmContactStage);
  const deleteFn = useServerFn(deleteCrmContact);
  const getColsFn = useServerFn(getCrmColumns);
  const createColFn = useServerFn(createCrmColumn);
  const updateColFn = useServerFn(updateCrmColumn);
  const deleteColFn = useServerFn(deleteCrmColumn);
  const clearColContactsFn = useServerFn(clearCrmColumnContacts);

  const { accounts } = useAccounts();
  const activeAccount = accounts.find((a) => a.active) || accounts[0];
  const { user } = useAuth();
  const userId = user?.id || "";

  const { data: contacts, isLoading: contactsLoading } = useQuery({
    queryKey: ["crm-contacts", userId, activeAccount?.phoneNumberId],
    queryFn: () => getCrmFn({ data: { accountId: activeAccount?.phoneNumberId || "", userId } }),
    enabled: !!userId,
    refetchInterval: 15000,
  });

  const { data: columns = [], isLoading: colsLoading } = useQuery({
    queryKey: ["crm-columns", userId],
    queryFn: () => getColsFn({ data: { userId } }),
    enabled: !!userId,
  });

  const updateMut = useMutation({
    mutationFn: (vars: { id: string; stage: string }) =>
      updateStageFn({ data: { ...vars, userId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["crm-contacts", userId, activeAccount?.phoneNumberId],
      });
    },
    onError: () => {
      toast.error("Erro ao mover cliente");
      queryClient.invalidateQueries({
        queryKey: ["crm-contacts", userId, activeAccount?.phoneNumberId],
      });
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id, userId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-contacts", userId] });
      toast.success("Contato apagado do CRM!");
    },
    onError: () => {
      toast.error("Erro ao apagar contato");
    },
  });

  const createColMut = useMutation({
    mutationFn: (vars: { title: string; color: string; orderIndex: number }) =>
      createColFn({ data: { ...vars, userId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-columns"] });
      toast.success("Coluna criada!");
    },
  });

  const updateColMut = useMutation({
    mutationFn: (vars: { id: string; title: string; color: string }) =>
      updateColFn({ data: { ...vars, userId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-columns"] });
      toast.success("Coluna atualizada!");
    },
  });

  const deleteColMut = useMutation({
    mutationFn: (id: string) => deleteColFn({ data: { id, userId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-columns"] });
      queryClient.invalidateQueries({ queryKey: ["crm-contacts", userId] });
      toast.success("Coluna apagada!");
    },
  });

  const clearColContactsMut = useMutation({
    mutationFn: (stageId: string) => clearColContactsFn({ data: { stageId, userId } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-contacts", userId] });
      toast.success("Contatos apagados com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao apagar contatos");
    },
  });

  const [localData, setLocalData] = useState<any[]>([]);
  const [colDialogOpen, setColDialogOpen] = useState(false);
  const [editingCol, setEditingCol] = useState<any>(null);

  useEffect(() => {
    if (contacts) setLocalData(contacts);
  }, [contacts]);

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const { source, destination, draggableId } = result;
    if (source.droppableId === destination.droppableId) return;

    setLocalData((prev) =>
      prev.map((c) => (c.id === draggableId ? { ...c, stage: destination.droppableId } : c)),
    );

    updateMut.mutate({ id: draggableId, stage: destination.droppableId });
  };

  const openCreateCol = () => {
    setEditingCol(null);
    setColDialogOpen(true);
  };

  const openEditCol = (col: any) => {
    setEditingCol(col);
    setColDialogOpen(true);
  };

  const handleColSubmit = (data: { title: string; color: string }) => {
    if (editingCol) {
      updateColMut.mutate({ id: editingCol.id, ...data });
    } else {
      createColMut.mutate({ ...data, orderIndex: columns.length });
    }
  };

  if (contactsLoading || colsLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-slate-950 p-6 overflow-hidden">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-100">CRM (Kanban)</h1>
        <p className="text-slate-400">
          Organize seus contatos e clientes arrastando entre as colunas.
        </p>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex flex-1 gap-6 overflow-x-auto pb-4">
          {columns.map((col: any) => {
            // First column as default if stage is undefined or "novos" (legacy) and "novos" col doesn't exist
            // Let's just strictly match col.id, except if the contact has stage="novos" and col is the first one
            const isLegacyNovos = col.id === columns[0]?.id;
            const columnContacts = localData.filter((c) => {
              const stage = c.stage || "novos";
              return stage === col.id || (isLegacyNovos && stage === "novos");
            });

            return (
              <div
                key={col.id}
                className="flex h-full w-[320px] shrink-0 flex-col rounded-xl bg-slate-900/50 border border-slate-800"
              >
                <div
                  className={`p-4 border-b flex items-center justify-between group transition-colors ${col.color}`}
                >
                  <h3 className="font-medium flex items-center gap-2">
                    {col.title}
                    <span className="text-xs bg-black/20 px-2 py-1 rounded-full text-current">
                      {columnContacts.length}
                    </span>
                  </h3>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => openEditCol(col)}>
                        <Edit2 className="h-4 w-4 mr-2" /> Editar Coluna
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          if (
                            confirm(
                              "Deseja mesmo apagar TODOS os leads desta coluna? Esta ação não pode ser desfeita.",
                            )
                          ) {
                            clearColContactsMut.mutate(col.id);
                          }
                        }}
                        className="text-orange-500 focus:text-orange-500"
                      >
                        <Trash2 className="h-4 w-4 mr-2" /> Limpar Leads
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          if (
                            confirm(
                              "Deseja mesmo apagar esta coluna? Os contatos serão movidos para a primeira coluna.",
                            )
                          ) {
                            deleteColMut.mutate(col.id);
                          }
                        }}
                        className="text-red-500 focus:text-red-500"
                      >
                        <Trash2 className="h-4 w-4 mr-2" /> Apagar Coluna
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      {...provided.droppableProps}
                      ref={provided.innerRef}
                      className={`flex-1 overflow-y-auto p-4 transition-colors ${snapshot.isDraggingOver ? "bg-slate-800/30" : ""}`}
                    >
                      {columnContacts.map((contact, index) => (
                        <Draggable key={contact.id} draggableId={contact.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`mb-3 rounded-lg border bg-slate-950 p-4 shadow-sm transition-all relative group ${
                                snapshot.isDragging
                                  ? "border-emerald-500/50 shadow-emerald-500/10 rotate-2 scale-105"
                                  : "border-slate-800 hover:border-slate-700"
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-800 flex items-center justify-center">
                                  {contact.profile_picture_url ? (
                                    <img
                                      src={contact.profile_picture_url}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <span className="text-lg font-medium text-slate-400">
                                      {(contact.name || contact.phone)[0].toUpperCase()}
                                    </span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0 pr-16">
                                  <h4 className="truncate font-medium text-slate-200">
                                    {contact.name || contact.phone}
                                  </h4>
                                  <p className="truncate text-sm text-slate-500">{contact.phone}</p>
                                  <div className="mt-2 flex items-center justify-between">
                                    <span className="text-xs text-slate-600">
                                      {new Date(contact.last_message_at).toLocaleDateString()}
                                    </span>
                                    {contact.unread_count > 0 && (
                                      <span className="flex h-5 items-center justify-center rounded-full bg-emerald-500 px-2 text-[10px] font-bold text-white">
                                        {contact.unread_count}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="absolute top-2 right-2 flex items-center gap-1">
                                <CrmQuickReply contact={contact} activeAccount={activeAccount} />
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-red-400 hover:text-red-300 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (confirm("Deseja remover este contato do CRM?")) {
                                      deleteMut.mutate(contact.id);
                                    }
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}

          {/* Add Column Button */}
          <div className="flex h-full w-[320px] shrink-0 flex-col pb-4">
            <Button
              variant="outline"
              className="h-full border-dashed bg-transparent border-slate-800 text-slate-400 hover:text-slate-300 hover:border-slate-700 flex-col gap-2 rounded-xl"
              onClick={openCreateCol}
            >
              <Plus className="h-8 w-8 text-slate-500" />
              <span className="font-medium">Nova Coluna</span>
            </Button>
          </div>
        </div>
      </DragDropContext>

      <ColumnDialog
        open={colDialogOpen}
        onOpenChange={setColDialogOpen}
        initialData={editingCol}
        onSubmit={handleColSubmit}
      />
    </div>
  );
}
