import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useEffect } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { toast } from "sonner";
import { Loader2, MessageCircle, Send, Trash2 } from "lucide-react";
import { getCrmContacts, updateCrmContactStage, deleteCrmContact } from "@/lib/crm.functions";
import { useAccounts } from "@/lib/account";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { metaSendText } from "@/lib/meta.functions";
import { sendConversationMessage } from "@/lib/zernio.functions";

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
  const queryClient = useQueryClient();
  const getCrmFn = useServerFn(getCrmContacts);
  const updateStageFn = useServerFn(updateCrmContactStage);
  const deleteFn = useServerFn(deleteCrmContact);
  const sendMetaFn = useServerFn(metaSendText);
  const sendZernioFn = useServerFn(sendConversationMessage);

  const { accounts } = useAccounts();
  const activeAccount = accounts.find(a => a.active) || accounts[0];

  const { data: contacts, isLoading } = useQuery({
    queryKey: ["crm-contacts"],
    queryFn: () => getCrmFn({ data: { accountId: "" } }),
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

  
  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-contacts"] });
      toast.success("Contato apagado do CRM!");
    },
    onError: () => {
      toast.error("Erro ao apagar contato");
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

    setLocalData((prev) =>
      prev.map((c) => (c.id === draggableId ? { ...c, stage: destination.droppableId } : c))
    );

    updateMut.mutate({ id: draggableId, stage: destination.droppableId });
  };

  const [replyText, setReplyText] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleSend = async (contact: any) => {
    if (!replyText.trim() || !activeAccount) return;
    setSending(true);
    try {
      if (activeAccount.provider === "meta") {
        await sendMetaFn({
          data: {
            accessToken: activeAccount.accessToken!,
            phoneNumberId: activeAccount.phoneNumberId!,
            to: contact.phone,
            message: replyText
          }
        });
      } else {
        await sendZernioFn({
          data: {
            apiKey: activeAccount.apiKey!,
            accountId: contact.account_id,
            conversationId: contact.phone,
            message: replyText
          }
        });
      }
      toast.success("Mensagem enviada!");
      setReplyText("");
      setReplyingTo(null);
    } catch (e: any) {
      toast.error(e.message || "Erro ao enviar mensagem");
    } finally {
      setSending(false);
    }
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
                              className={`mb-3 rounded-lg border bg-slate-950 p-4 shadow-sm transition-all relative group ${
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
                              
                              <div className="absolute top-2 right-2 flex items-center gap-1">
                                
                                <Popover open={replyingTo === contact.id} onOpenChange={(o) => {
                                  if(o) { setReplyingTo(contact.id); setReplyText(""); }
                                  else { setReplyingTo(null); }
                                }}>
                                  <PopoverTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10">
                                      <MessageCircle className="h-4 w-4" />
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-80 p-3 bg-slate-900 border-slate-700 shadow-xl" align="end" sideOffset={8}>
                                    <div className="flex flex-col gap-2">
                                      <span className="text-xs font-semibold text-slate-300">Responder para {contact.name || contact.phone}</span>
                                      <Textarea
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        placeholder="Digite a mensagem..."
                                        className="resize-none h-20 text-sm bg-slate-950 border-slate-800 focus-visible:ring-emerald-500"
                                      />
                                      <Button 
                                        size="sm" 
                                        className="self-end bg-emerald-500 hover:bg-emerald-600 text-white"
                                        onClick={() => handleSend(contact)}
                                        disabled={sending || !replyText.trim()}
                                      >
                                        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                                        {sending ? "" : "Enviar"}
                                      </Button>
                                    </div>
                                  </PopoverContent>
                                </Popover>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-7 w-7 text-red-400 hover:text-red-300 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if(confirm("Deseja remover este contato do CRM?")) {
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
        </div>
      </DragDropContext>
    </div>
  );
}
