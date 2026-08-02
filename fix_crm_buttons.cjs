
const fs = require("fs");
let content = fs.readFileSync("src/routes/_app.crm.tsx", "utf-8");

content = content.replace(
  `import { Loader2, MessageCircle, Send } from "lucide-react";`,
  `import { Loader2, MessageCircle, Send, Trash2 } from "lucide-react";`
);

content = content.replace(
  `import { getCrmContacts, updateCrmContactStage } from "@/lib/crm.functions";`,
  `import { getCrmContacts, updateCrmContactStage, deleteCrmContact } from "@/lib/crm.functions";`
);

content = content.replace(
  `const updateStageFn = useServerFn(updateCrmContactStage);`,
  `const updateStageFn = useServerFn(updateCrmContactStage);\n  const deleteFn = useServerFn(deleteCrmContact);`
);

const deleteMutCode = `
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
`;

content = content.replace(
  `const [localData, setLocalData] = useState<any[]>([]);`,
  deleteMutCode + `\n  const [localData, setLocalData] = useState<any[]>([]);`
);

content = content.replace(
  `<div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">`,
  `<div className="absolute top-2 right-2 flex items-center gap-1">`
);

const newButtons = `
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
`;

content = content.replace(
  /<Popover open={replyingTo === contact\.id}.*?<\/Popover>/s,
  newButtons
);

fs.writeFileSync("src/routes/_app.crm.tsx", content);
console.log("Success");
