import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { toast } from "sonner";
import { Loader2, MessageCircle } from "lucide-react";
import { getCrmContacts, updateCrmContactStage } from "@/lib/crm.functions";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_app/crm")({
  component: CrmPage,
});

const COLUMNS = [
  { id: "novos", title: "Novos", color: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  { id: "atendimento", title: "Em Atendimento", color: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" },
  { id: "proposta", title: "Proposta Enviada", color: "bg-purple-500/10 text-purple-500 border-purple-500/20" },
  { id: "fechado", title: "Fechado/Ganho", color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
];

function CrmPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const getCrmFn = useServerFn(getCrmContacts);
  const updateStageFn = useServerFn(updateCrmContactStage);

  const [accountId, setAccountId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const fetchAcc = async () => {
      const { data } = await supabase.from("user_meta_accounts").select("phone_number_id").eq("user_id", user.id).single();
      if (data?.phone_number_id) setAccountId(data.phone_number_id);
    };
    fetchAcc();
  }, [user]);

  const { data: contacts, isLoading } = useQuery({
    queryKey: ["crm-contacts", accountId],
    queryFn: () => getCrmFn({ data: { accountId: accountId! } }),
    enabled: !!accountId,
  });

  const updateMut = useMutation({
    mutationFn: (vars: { id: string; stage: string }) => updateStageFn({ data: vars }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-contacts"] });
    },
    onError: () => {
      toast.error("Erro ao mover cliente");
      queryClient.invalidateQueries({ queryKey: ["crm-contacts"] });
    },
  });

  const [localData, setLocalData] = useState<any[]>([]);

  useEffect(() => {
    if (contacts) setLocalData(contacts);
  }, [contacts]);

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const { source, destination, draggableId } = result;
    if (source.droppableId === destination.droppableId) return;

    // Optimistic UI update
    setLocalData((prev) =>
      prev.map((c) => (c.id === draggableId ? { ...c, stage: destination.droppableId } : c))
    );

    updateMut.mutate({ id: draggableId, stage: destination.droppableId });
  };

  if (isLoading) {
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
        <p className="text-slate-400">Organize seus contatos e clientes arrastando entre as colunas.</p>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex flex-1 gap-6 overflow-x-auto pb-4">
          {COLUMNS.map((col) => {
            const columnContacts = localData.filter((c) => (c.stage || "novos") === col.id);
            return (
              <div key={col.id} className="flex h-full w-[320px] shrink-0 flex-col rounded-xl bg-slate-900/50 border border-slate-800">
                <div className={`p-4 border-b ${col.color}`}>
                  <h3 className="font-medium flex items-center justify-between">
                    {col.title}
                    <span className="text-xs bg-black/20 px-2 py-1 rounded-full">{columnContacts.length}</span>
                  </h3>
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
                              className={`mb-3 rounded-lg border bg-slate-950 p-4 shadow-sm transition-all ${
                                snapshot.isDragging ? "border-emerald-500/50 shadow-emerald-500/10 rotate-2 scale-105" : "border-slate-800 hover:border-slate-700"
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-800 flex items-center justify-center">
                                  {contact.profile_picture_url ? (
                                    <img src={contact.profile_picture_url} className="h-full w-full object-cover" />
                                  ) : (
                                    <span className="text-lg font-medium text-slate-400">
                                      {(contact.name || contact.phone)[0].toUpperCase()}
                                    </span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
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
        </div>
      </DragDropContext>
    </div>
  );
}
