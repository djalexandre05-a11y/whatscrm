import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import imageCompression from "browser-image-compression";
import {
  RefreshCw,
  Loader2,
  Send,
  CheckCheck,
  Search,
  MessageCircle,
  Paperclip,
  Wand2,
  Mic,
  Trash2,
  Bell,
  BellOff,
  Umbrella,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";

import {
  listAccounts,
  listProfiles,
  listConversations,
  listConversationMessages,
  sendConversationMessage,
  sendConversationTemplate,
  markConversationRead,
  listWhatsAppTemplates,
  uploadMediaDirect,
} from "@/lib/zernio.functions";
import { generateDraft } from "@/lib/ai.functions";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/app-ui";
import { ApiGate } from "@/components/api-gate";
import { ChatMeta } from "@/components/chat-meta";
import { useActiveAccount, useAccounts } from "@/lib/account";
import { syncCrmContact } from "@/lib/crm.functions";

export const Route = createFileRoute("/_app/chat")({
  component: ChatRoute,
});

import { ZapAccount } from "@/lib/account";

function ChatRoute() {
  const { accounts } = useAccounts();
  const [activeId, setActiveId] = useState<string | null>(null);

  const account = activeId
    ? accounts.find((a) => a.id === activeId)
    : accounts.find((a) => a.active) || accounts[0] || null;
  const metaAccounts = accounts.filter((a) => a.provider === "meta");
  const zernioAccounts = accounts.filter((a) => a.provider !== "meta");

  if (account?.provider === "meta") {
    return <ChatMeta account={account} allAccounts={metaAccounts} onSwitchAccount={setActiveId} />;
  }

  const apiKey = account?.apiKey?.startsWith("sk_") ? account.apiKey : "";
  if (!apiKey) {
    return <ApiGate>{(key) => <ChatPage apiKey={key} />}</ApiGate>;
  }

  return (
    <ChatPage
      apiKey={apiKey}
      account={account}
      allAccounts={zernioAccounts}
      onSwitchAccount={setActiveId}
    />
  );
}

type Profile = { _id: string; name: string };
type Account = {
  _id: string;
  profileId: string;
  platform: string;
  username?: string;
  displayName?: string;
};
type Conversation = {
  id: string;
  platform?: string;
  accountId: string;
  accountUsername?: string;
  participantId?: string;
  participantName?: string;
  participantPicture?: string | null;
  lastMessage?: string;
  updatedTime?: string;
  unreadCount?: number | null;
};
type ConvMessage = {
  id: string;
  message?: string;
  createdAt?: string;
  direction?: "incoming" | "outgoing";
  attachments?: Array<{ id: string; type: string; url: string }>;
};
type WATemplate = {
  id?: string;
  name: string;
  language: string;
  status?: string;
  category?: string;
  components?: any[];
  body?: string;
  defaultMediaUrl?: string;
  headerHandle?: string;
};

function ChatPage({
  apiKey,
  account,
  allAccounts,
  onSwitchAccount,
}: {
  apiKey: string;
  account?: ZapAccount;
  allAccounts?: ZapAccount[];
  onSwitchAccount?: (id: string) => void;
}) {
  const profilesFn = useServerFn(listProfiles);
  const accountsFn = useServerFn(listAccounts);
  const listConvsFn = useServerFn(listConversations);
  const listMsgsFn = useServerFn(listConversationMessages);
  const sendMsgFn = useServerFn(sendConversationMessage);
  const sendTplFn = useServerFn(sendConversationTemplate);
  const readFn = useServerFn(markConversationRead);
  const templatesFn = useServerFn(listWhatsAppTemplates);
  const aiDraftFn = useServerFn(generateDraft);
  const uploadFn = useServerFn(uploadMediaDirect);
  const syncCrmFn = useServerFn(syncCrmContact);

  const { user } = useAuth();

  const profilesQ = useQuery({
    queryKey: ["z", "profiles", apiKey],
    queryFn: () => profilesFn({ data: { apiKey } }),
  });
  const accountsQ = useQuery({
    queryKey: ["z", "accounts", apiKey],
    queryFn: () => accountsFn({ data: { apiKey } }),
  });
  const _profilesData = profilesQ.data as any;
  const profiles: Profile[] = Array.isArray(_profilesData)
    ? _profilesData
    : _profilesData?.data || _profilesData?.profiles || [];

  const _accountsData = accountsQ.data as any;
  const accounts: Account[] = Array.isArray(_accountsData)
    ? _accountsData
    : _accountsData?.data || _accountsData?.accounts || [];

  const [profileId, setProfileId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [selected, setSelected] = useState<{ id: string; accountId: string } | null>(null);
  const [reply, setReply] = useState("");
  const [search, setSearch] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "unread">("newest");

  const [uploading, setUploading] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    return localStorage.getItem("zapflow.soundEnabled") !== "false";
  });

  const [awayMode, setAwayMode] = useState(() => {
    return localStorage.getItem("zapflow.awayMode") === "true";
  });
  const [awayMessage, setAwayMessage] = useState(() => {
    return (
      localStorage.getItem("zapflow.awayMessage") ||
      "Olá! Não estamos disponíveis no momento, mas responderemos em breve."
    );
  });

  useEffect(() => {
    localStorage.setItem("zapflow.soundEnabled", String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    localStorage.setItem("zapflow.awayMode", String(awayMode));
    localStorage.setItem("zapflow.awayMessage", awayMessage);
  }, [awayMode, awayMessage]);

  // Audio & File state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [attachment, setAttachment] = useState<File | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // auto-select first profile
  useMemo(() => {
    if (!profileId && profiles.length > 0) setProfileId(profiles[0]._id);
  }, [profiles, profileId]);

  const profileAccounts = useMemo(
    () => accounts.filter((a) => !profileId || a.profileId === profileId),
    [accounts, profileId],
  );

  const queryClient = useQueryClient();

  const convsQ = useQuery({
    queryKey: ["z", "convs", profileId],
    queryFn: () =>
      listConvsFn({
        data: {
          apiKey,
          profileId: profileId || undefined,
          sortOrder: "desc",
          limit: 100,
        },
      }),
    enabled: !!profileId,
    refetchInterval: 15000,
  });
  const conversations: Conversation[] =
    (convsQ.data as { data?: Conversation[] } | undefined)?.data ?? [];

  const getUnreadCount = (accId: string) => {
    return conversations
      .filter((c) => c.accountId === accId)
      .reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  };

  const { mutateAsync: sendRawMsg } = useMutation({
    mutationFn: (data: any) => sendMsgFn({ data }),
  });

  const previousUnread = useRef<Record<string, number>>({});

  useEffect(() => {
    if (!conversations || conversations.length === 0) return;

    conversations.forEach((c) => {
      const prev = previousUnread.current[c.id] || 0;
      const current = c.unreadCount || 0;

      if (current > prev && awayMode && awayMessage.trim()) {
        sendRawMsg({
          apiKey,
          conversationId: c.id,
          accountId: c.accountId,
          message: awayMessage,
        }).catch(console.error);
      }

      previousUnread.current[c.id] = current;
    });
  }, [conversations, awayMode, awayMessage, apiKey, sendRawMsg]);

  const playNotificationSound = () => {
    if (!soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.05);

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch (err) {
      console.error("Audio error", err);
    }
  };

  const prevUnreadRef = useRef<number>(0);
  const prevUpdateTimesRef = useRef<Record<string, string>>({});
  const initializedRef = useRef(false);

  useEffect(() => {
    let currentUnread = 0;

    conversations.forEach((c) => {
      currentUnread += c.unreadCount || 0;

      const prevTime = prevUpdateTimesRef.current[c.id];
      if (initializedRef.current && c.updatedTime && prevTime && c.updatedTime !== prevTime) {
        // Sync CRM
        syncCrmFn({
          data: {
            accountId: c.accountId,
            userId: user?.id || "",
            phone: c.participantId || c.id,
            name: c.participantName || undefined,
            profilePictureUrl: c.participantPicture || undefined,
            isIncoming: true, // we assume it's incoming or outgoing, sync updates the last_message_at
            unreadIncrement: c.unreadCount || 0,
          },
        }).catch(console.error);
      }

      prevUpdateTimesRef.current[c.id] = c.updatedTime || "";
    });

    if (currentUnread > prevUnreadRef.current) {
      playNotificationSound();
    }
    prevUnreadRef.current = currentUnread;
    initializedRef.current = true;
  }, [conversations, syncCrmFn]);

  const msgsQ = useQuery({
    queryKey: ["z", "msgs", selected?.id, selected?.accountId],
    queryFn: () =>
      listMsgsFn({
        data: { apiKey, conversationId: selected!.id, accountId: selected!.accountId },
      }),
    enabled: !!selected,
    refetchInterval: 8000,
  });
  const _msgsData = msgsQ.data as any;
  const messages: ConvMessage[] = useMemo(() => {
    const arr = Array.isArray(_msgsData) ? _msgsData : _msgsData?.data || _msgsData?.messages || [];
    return [...arr].reverse();
  }, [_msgsData]);

  // Mark as read when selected
  useEffect(() => {
    if (!selected) return;
    const conv = conversations.find((c) => c.id === selected.id);
    if (conv && conv.unreadCount && conv.unreadCount > 0) {
      // Optimistic update
      queryClient.setQueryData(["z", "convs", profileId, accountId], (oldData: any) => {
        if (!oldData) return oldData;
        const list = Array.isArray(oldData) ? oldData : oldData.data || [];
        const newList = list.map((c: any) => (c.id === selected.id ? { ...c, unreadCount: 0 } : c));
        return Array.isArray(oldData) ? newList : { ...oldData, data: newList };
      });
      // API call
      readFn({
        data: { apiKey, conversationId: selected.id, accountId: selected.accountId },
      }).catch(console.error);
    }
  }, [selected, conversations, readFn, apiKey, queryClient, profileId, accountId]);
  useEffect(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
    }, 100);
  }, [messages]);

  const [isDragging, setIsDragging] = useState(false);

  const sendMut = useMutation({
    mutationFn: async () => {
      if (!selected) throw new Error("Selecione uma conversa");

      let attachmentUrl = undefined;
      let attachmentType: "image" | "video" | "audio" | "file" | undefined = undefined;

      if (attachment) {
        let file = attachment;
        if (file.type.startsWith("image/")) {
          if (file.size > 4 * 1024 * 1024) {
            toast.info("Comprimindo imagem pesada...");
            try {
              const options = { maxSizeMB: 3.5, maxWidthOrHeight: 1920, useWebWorker: true };
              const compressedBlob = await imageCompression(file, options);
              file = new File([compressedBlob], file.name, { type: compressedBlob.type });
            } catch (error) {
              console.error("Erro ao comprimir imagem", error);
            }
          }
        }
        if (file.size > 4.2 * 1024 * 1024) {
          throw new Error(
            "O arquivo é maior que o limite suportado (4MB). Envie um arquivo menor.",
          );
        }

        const form = new FormData();
        form.append("apiKey", apiKey);
        form.append("file", file);
        form.append("filename", file.name);
        form.append("contentType", file.type);
        const res = await uploadFn({ data: form });
        attachmentUrl = res.url;
        attachmentType = file.type.includes("image")
          ? "image"
          : file.type.includes("video")
            ? "video"
            : file.type.includes("audio")
              ? "audio"
              : "file";
      }

      if (!reply.trim() && !attachmentUrl) {
        throw new Error("Digite uma mensagem ou anexe um arquivo");
      }

      return sendMsgFn({
        data: {
          apiKey,
          conversationId: selected.id,
          accountId: selected.accountId,
          message: reply,
          attachmentUrl,
          attachmentType,
        },
      });
    },
    onSuccess: () => {
      setReply("");
      setAttachment(null);
      msgsQ.refetch();
      convsQ.refetch();
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 300);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const draftMut = useMutation({
    mutationFn: async () => {
      if (!selected) throw new Error("Selecione uma conversa");
      let aiSettings;
      try {
        aiSettings = JSON.parse(localStorage.getItem("zapflow.ai_settings") || "{}");
      } catch (e) {
        /* ignore */
      }

      if (!aiSettings?.openaiKey) {
        throw new Error("Chave da OpenAI não configurada. Acesse Configurações.");
      }

      const history = messages.slice(-10).map((m) => ({
        role: m.direction || "incoming",
        content: m.message || "",
      }));

      return aiDraftFn({
        data: { apiKey: aiSettings.openaiKey, systemPrompt: aiSettings.prompt || "", history },
      });
    },
    onSuccess: (res: any) => {
      setReply(res?.text || "");
      toast.success("Rascunho gerado!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const mediaMut = useMutation({
    mutationFn: async (fileToUpload: File) => {
      if (!selected) throw new Error("Selecione uma conversa");

      let file = fileToUpload;
      const isVoice = file.type.includes("audio");

      if (file.type.startsWith("image/")) {
        if (file.size > 4 * 1024 * 1024) {
          toast.info("Comprimindo imagem pesada...");
          try {
            const options = {
              maxSizeMB: 3.5, // Ficar abaixo do limite da Vercel (4.5MB)
              maxWidthOrHeight: 1920,
              useWebWorker: true,
            };
            const compressedBlob = await imageCompression(file, options);
            file = new File([compressedBlob], file.name, {
              type: compressedBlob.type,
            });
          } catch (error) {
            console.error("Erro ao comprimir imagem", error);
          }
        }
      }

      // Limite do Vercel Payload
      if (file.size > 4.2 * 1024 * 1024) {
        throw new Error(
          "O arquivo é maior que o limite suportado (4MB) e não pode ser enviado. Envie um arquivo menor.",
        );
      }

      // 1. Faz o upload pro Zernio
      const form = new FormData();
      form.append("apiKey", apiKey);
      form.append("file", file);
      form.append("filename", file.name);
      form.append("contentType", file.type);

      const res = await uploadFn({
        data: form,
      });
      const data = res;

      const attachType = file.type.includes("image")
        ? "image"
        : file.type.includes("video")
          ? "video"
          : file.type.includes("audio")
            ? "audio"
            : "file";

      // 2. Envia a mensagem referenciando o anexo
      await sendMsgFn({
        data: {
          apiKey,
          conversationId: selected.id,
          accountId: selected.accountId,
          attachmentUrl: data.url,
          attachmentType: attachType,
          voiceNote: isVoice,
        },
      });
    },
    onSuccess: () => {
      msgsQ.refetch();
      convsQ.refetch();
      toast.success("Mídia enviada!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const readMut = useMutation({
    mutationFn: () =>
      readFn({ data: { apiKey, conversationId: selected!.id, accountId: selected!.accountId } }),
    onSuccess: () => convsQ.refetch(),
    onError: (e: Error) => toast.error(e.message),
  });

  const handleWaClick = (phone: string) => {
    const actId = selected?.accountId || accountId || accounts[0]?._id;
    if (!actId) return;
    setSelected({ id: phone, accountId: actId });
  };

  const createConv = () => {
    if (!newPhone.trim()) return;
    const cleanPhone = newPhone.replace(/\D/g, "");
    if (!cleanPhone) return;
    const actId =
      accountId || (profileAccounts.length > 0 ? profileAccounts[0]._id : accounts[0]?._id);
    if (!actId) {
      toast.error("Selecione uma conta WhatsApp primeiro");
      return;
    }
    setSelected({ id: cleanPhone, accountId: actId });
    setNewPhone("");
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      let options = {};
      if (MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")) {
        options = { mimeType: "audio/ogg;codecs=opus" };
      } else if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        options = { mimeType: "audio/webm;codecs=opus" };
      } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
        options = { mimeType: "audio/mp4" };
      }

      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        if (audioChunksRef.current.length > 0) {
          // Meta/WhatsApp expects .ogg or .m4a/.mp4 for voice notes.
          // By default, webm blobs with Opus can be sent as .ogg
          const isMp4 = mediaRecorder.mimeType.includes("mp4");
          const ext = isMp4 ? "mp4" : "ogg";
          const finalMime = isMp4 ? "audio/mp4" : "audio/ogg";
          const audioBlob = new Blob(audioChunksRef.current, { type: finalMime });
          const file = new File([audioBlob], `audio.${ext}`, { type: finalMime });
          mediaMut.mutate(file);
        }
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      toast.error("Erro ao acessar o microfone. Verifique as permissões.");
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) window.clearInterval(timerRef.current);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      audioChunksRef.current = [];
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setRecordingTime(0);
      if (timerRef.current) window.clearInterval(timerRef.current);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      mediaMut.mutate(file);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  // ===== template send (fora janela 24h) =====
  const activeConv = conversations.find((c) => c.id === selected?.id);
  const isWhatsApp = (activeConv?.platform || "").toLowerCase() === "whatsapp";

  const tplQ = useQuery({
    queryKey: ["z", "wa-tpl", selected?.accountId],
    queryFn: () => templatesFn({ data: { apiKey, accountId: selected!.accountId } }),
    enabled: !!selected && isWhatsApp,
  });
  const templates: WATemplate[] = useMemo(() => {
    const raw: any = tplQ.data;
    const list: any[] =
      raw?.data ?? raw?.templates ?? raw?.items ?? (Array.isArray(raw) ? raw : []);
    return list
      .map((t) => {
        const bodyComp = (t.components || []).find(
          (c: any) => c.type === "BODY" || c.type === "body",
        );
        return {
          id: t.id ?? t._id,
          name: t.name,
          language: t.language ?? t.languageCode ?? "pt_BR",
          status: t.status,
          category: t.category,
          components: t.components,
          body: bodyComp?.text || "",
          defaultMediaUrl: t.defaultMediaUrl || null,
          headerHandle: t.headerHandle || null,
        };
      })
      .filter((t) => t.name && (!t.status || String(t.status).toUpperCase() === "APPROVED"));
  }, [tplQ.data]);

  const lastIncoming = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].direction === "incoming" && messages[i].createdAt) return messages[i];
    }
    return null;
  }, [messages]);
  const outOfWindow =
    isWhatsApp &&
    (!lastIncoming || Date.now() - new Date(lastIncoming.createdAt!).getTime() > 24 * 3600 * 1000);

  const [tplPick, setTplPick] = useState("");
  const [templateMappings, setTemplateMappings] = useState<
    Record<string, { type: "field" | "custom"; value: string }>
  >({});

  useEffect(() => {
    if (!tplPick || !selected) {
      setTemplateMappings({});
      return;
    }
    try {
      const saved = localStorage.getItem(`zapflow.tplMap.${selected.accountId}.${tplPick}`);
      if (saved) setTemplateMappings(JSON.parse(saved));
      else setTemplateMappings({});
    } catch {
      setTemplateMappings({});
    }
  }, [tplPick, selected?.accountId]);

  useEffect(() => {
    if (!tplPick || !selected) return;
    localStorage.setItem(
      `zapflow.tplMap.${selected.accountId}.${tplPick}`,
      JSON.stringify(templateMappings),
    );
  }, [templateMappings, tplPick, selected?.accountId]);

  const tplMut = useMutation({
    mutationFn: async () => {
      const t = templates.find((x) => x.name === tplPick);
      if (!t || !selected) throw new Error("Template ou conversa inválida");

      let templateComponents: any[] | undefined = undefined;
      let headerMedia: { type: string; link?: string; id?: string } | undefined = undefined;
      let attachmentUrl: string | undefined = undefined;
      let attachmentType: string | undefined = undefined;

      const headerComp = t.components?.find((c: any) => c.type === "HEADER" || c.type === "header");
      if (headerComp && ["IMAGE", "VIDEO", "DOCUMENT"].includes(headerComp.format?.toUpperCase())) {
        const mediaUrl =
          t.defaultMediaUrl ||
          t.headerHandle ||
          headerComp.example?.header_handle?.[0] ||
          headerComp.example?.header_url?.[0];
        if (mediaUrl) {
          let zernioUrl = mediaUrl;
          if (
            mediaUrl.startsWith("http") &&
            !mediaUrl.includes("zernio.com") &&
            !mediaUrl.includes("z-api")
          ) {
            try {
              const proxiedUrl = `${window.location.origin}/api/media/proxy?url=${encodeURIComponent(mediaUrl)}`;
              const response = await fetch(proxiedUrl);
              if (response.ok) {
                const blob = await response.blob();
                const form = new FormData();
                form.append("apiKey", apiKey);
                form.append("file", blob, "template-media");
                form.append("contentType", blob.type || "application/octet-stream");
                const res = await uploadFn({ data: form });
                if (res && res.url) zernioUrl = res.url;
              }
            } catch (err) {
              console.error("Erro ao fazer upload da mídia do template para o Zernio:", err);
            }
          }

          attachmentUrl = zernioUrl;
          attachmentType = headerComp.format.toLowerCase();

          headerMedia = { type: headerComp.format.toLowerCase() };
          if (mediaUrl.startsWith("http")) headerMedia.link = zernioUrl;
          else headerMedia.id = mediaUrl;

          templateComponents = [
            {
              type: "header",
              parameters: [
                {
                  type: headerComp.format.toLowerCase(),
                  [headerComp.format.toLowerCase()]: zernioUrl.startsWith("http")
                    ? { link: zernioUrl }
                    : { id: zernioUrl },
                },
              ],
            },
          ];
        }
      }

      const bodyComp = t.components?.find((c: any) => c.type === "BODY" || c.type === "body") || {
        text: t.body,
      };
      const templateParamsData: string[] = [];
      if (bodyComp && bodyComp.text) {
        const variablesMatch = bodyComp.text.match(/\{\{(\d+)\}\}/g) || [];
        const variables = Array.from(
          new Set(variablesMatch.map((v: string) => v.replace(/\D/g, ""))),
        ).sort((a: any, b: any) => Number(a) - Number(b)) as string[];

        if (variables.length > 0) {
          const parameters = variables.map((v) => {
            const mapping = templateMappings[v];
            let value = `{{${v}}}`;
            if (mapping) {
              if (mapping.type === "field") {
                if (mapping.value === "name") value = activeConv?.participantName || value;
                else if (mapping.value === "phone") value = activeConv?.participantId || value;
                else value = `{{${mapping.value}}}`;
              } else {
                value = mapping.value || value;
              }
            }
            templateParamsData.push(value);
            return { type: "text", text: value };
          });

          templateComponents = templateComponents || [];
          templateComponents.push({
            type: "body",
            parameters,
          });
        }
      }

      return sendConversationTemplate({
        data: {
          apiKey,
          accountId: selected.accountId,
          participantId: activeConv?.participantId || "",
          templateName: tplPick,
          language: t.language || "pt_BR",
          templateParams: templateParamsData,
          template: templateComponents
            ? {
                name: tplPick,
                language: t.language || "pt_BR",
                components: templateComponents,
              }
            : undefined,
          headerMedia,
          attachmentUrl,
          attachmentType,
        },
      });
    },
    onSuccess: () => {
      setTplPick("");
      convsQ.refetch();
      setTimeout(() => msgsQ.refetch(), 2000);
      toast.success("Template enviado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader
        title="Chat"
        subtitle="Fale com os clientes de todas as suas contas em um só lugar."
        right={
          <div className="flex items-center gap-4">
            <Popover>
              <PopoverTrigger asChild>
                <button
                  className={`flex h-9 w-9 items-center justify-center rounded-md border border-white/10 ${
                    awayMode ? "bg-indigo-500/20 text-indigo-400" : "bg-[#0b1416] text-slate-400"
                  } hover:bg-white/5 hover:text-white transition-colors`}
                  title="Modo Ausente (Auto-reply)"
                >
                  <Umbrella className="h-4 w-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                className="w-80 border-white/10 bg-[#0b1416] p-4 text-white"
                align="end"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="away-mode" className="text-sm font-medium">
                      Modo Ausente
                    </Label>
                    <Switch id="away-mode" checked={awayMode} onCheckedChange={setAwayMode} />
                  </div>
                  <p className="text-xs text-slate-400">
                    Responde automaticamente a novas mensagens quando ativado.
                  </p>
                  {awayMode && (
                    <div className="space-y-2">
                      <Label htmlFor="away-msg" className="text-xs text-slate-300">
                        Mensagem de Resposta
                      </Label>
                      <Textarea
                        id="away-msg"
                        value={awayMessage}
                        onChange={(e) => setAwayMessage(e.target.value)}
                        className="h-24 resize-none border-white/10 bg-black/50 text-sm"
                        placeholder="Ex: Olá! Estamos fora do horário..."
                      />
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#0b1416] text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
              title={soundEnabled ? "Desativar som do sistema" : "Ativar som do sistema"}
            >
              {soundEnabled ? (
                <Bell className="h-4 w-4 text-emerald-400" />
              ) : (
                <BellOff className="h-4 w-4" />
              )}
            </button>

            {allAccounts && allAccounts.length > 1 && onSwitchAccount && (
              <Select
                value={account?.id}
                onValueChange={(v) => {
                  onSwitchAccount(v);
                  setProfileId("");
                  setAccountId("");
                  setSelected(null);
                }}
              >
                <SelectTrigger className="h-9 w-44 border-white/10 bg-[#0b1416]">
                  <SelectValue placeholder="Conexão ZapFlow" />
                </SelectTrigger>
                <SelectContent>
                  {allAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {profiles.length > 1 && (
              <Select
                value={profileId}
                onValueChange={(v) => {
                  setProfileId(v);
                  setAccountId("");
                  setSelected(null);
                }}
              >
                <SelectTrigger className="h-9 w-44 border-white/10 bg-[#0b1416]">
                  <SelectValue placeholder="Perfil" />
                </SelectTrigger>
                <SelectContent>
                  {profiles.map((p) => (
                    <SelectItem key={p._id} value={p._id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <div className="w-52">
              <Select
                value={accountId || "all"}
                onValueChange={(v) => {
                  setAccountId(v === "all" ? "" : v);
                  setSelected(null);
                }}
                disabled={!profileId}
              >
                <SelectTrigger className="h-9 border-white/10 bg-[#0b1416]">
                  <SelectValue placeholder="Todas as contas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as contas</SelectItem>
                  {profileAccounts.map((a) => {
                    const unread = getUnreadCount(a._id);
                    return (
                      <SelectItem key={a._id} value={a._id}>
                        <div className="flex w-full items-center justify-between gap-2">
                          <span>
                            {a.platform} · {a.displayName || a.username || a._id}
                          </span>
                          {unread > 0 && (
                            <Badge
                              variant="destructive"
                              className="ml-2 h-4 min-w-4 items-center justify-center rounded-full p-0 px-1 text-[10px]"
                            >
                              {unread}
                            </Badge>
                          )}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>
        }
      />

      <div className="grid min-h-0 flex-1 grid-cols-[340px_1fr]">
        {/* Conversation list */}
        <div className="flex min-h-0 flex-col border-r border-white/5 bg-[#0f1b1e]">
          <div className="space-y-2 border-b border-white/5 p-3">
            <div className="flex gap-2">
              <Input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Digite o número"
                className="h-9 flex-1 border-white/10 bg-[#0b1416] text-sm"
                onKeyDown={(e) => {
                  if (e.key === "Enter") createConv();
                }}
              />
              <Button
                onClick={() => createConv()}
                className="h-9 bg-emerald-500 px-4 font-semibold text-[#0b1416] hover:bg-emerald-400"
              >
                Abrir
              </Button>
            </div>

            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar conversa…"
                className="h-9 border-white/10 bg-[#0b1416] pl-8 text-sm"
              />
            </div>

            <div className="flex items-center justify-between text-xs mt-2">
              <span className="text-slate-400">
                {convsQ.data ? `${conversations.length} conversas` : ""}
              </span>
              <div className="flex items-center gap-1.5">
                <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
                  <SelectTrigger className="h-7 border-white/10 bg-[#0b1416] px-2 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Recentes</SelectItem>
                    <SelectItem value="oldest">Antigas</SelectItem>
                    <SelectItem value="unread">Não lidas</SelectItem>
                  </SelectContent>
                </Select>
                <button
                  onClick={() => convsQ.refetch()}
                  className="rounded p-1 text-slate-400 hover:bg-white/5"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${convsQ.isFetching ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {convsQ.isLoading ? (
              <div className="p-4 text-sm text-slate-500">Carregando…</div>
            ) : (
              (() => {
                const filtered = conversations
                  .filter((c) => {
                    if (accountId && c.accountId !== accountId) return false;
                    if (!search.trim()) return true;
                    const q = search.toLowerCase();
                    return (
                      (c.participantName || "").toLowerCase().includes(q) ||
                      (c.participantId || "").toLowerCase().includes(q) ||
                      (c.lastMessage || "").toLowerCase().includes(q)
                    );
                  })
                  .sort((a, b) => {
                    if (sort === "unread") return (b.unreadCount || 0) - (a.unreadCount || 0);
                    const ta = new Date(a.updatedTime || 0).getTime();
                    const tb = new Date(b.updatedTime || 0).getTime();
                    return sort === "newest" ? tb - ta : ta - tb;
                  });
                if (filtered.length === 0)
                  return <div className="p-4 text-sm text-slate-500">Nenhuma conversa.</div>;
                return filtered.map((c) => {
                  const label = c.participantName || c.participantId || "(sem nome)";
                  const active = selected?.id === c.id;
                  const initial = label.trim().charAt(0).toUpperCase() || "?";
                  const via =
                    c.accountUsername || accounts.find((a) => a._id === c.accountId)?.username;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelected({ id: c.id, accountId: c.accountId })}
                      className={`flex w-full items-start gap-3 border-b border-white/5 px-3 py-3 text-left transition ${
                        active ? "bg-emerald-500/10" : "hover:bg-white/5"
                      }`}
                    >
                      <div className="relative shrink-0">
                        {c.participantPicture ? (
                          <img
                            src={c.participantPicture}
                            alt=""
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="grid h-10 w-10 place-items-center rounded-full bg-emerald-500 text-sm font-bold text-[#0b1416]">
                            {initial}
                          </div>
                        )}
                        {c.platform && (
                          <span className="absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full border border-[#0f1b1e] bg-emerald-400 text-[8px] font-bold uppercase text-[#0b1416]">
                            {c.platform.charAt(0)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <div className="truncate text-sm font-semibold text-slate-100">
                            {label}
                          </div>
                          {via && (
                            <span className="shrink-0 truncate text-[11px] text-slate-500">
                              · via {via}
                            </span>
                          )}
                          <span className="ml-auto shrink-0 text-[10px] text-slate-500">
                            {c.updatedTime ? relTime(c.updatedTime) : ""}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2">
                          <div className="truncate text-xs text-slate-400">
                            {c.lastMessage || "—"}
                          </div>
                          {c.unreadCount ? (
                            <Badge className="ml-auto shrink-0 bg-emerald-500 px-1.5 py-0 text-[10px] text-[#0b1416] hover:bg-emerald-500">
                              {c.unreadCount}
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                    </button>
                  );
                });
              })()
            )}
          </div>
        </div>

        {/* Thread */}
        <div className="flex min-h-0 flex-col bg-[#0b1416]">
          {!selected ? (
            <div className="grid flex-1 place-items-center text-center">
              <div>
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-400">
                  <MessageCircle className="h-8 w-8" />
                </div>
                <p className="mt-4 text-sm text-slate-500">Selecione uma conversa para abrir.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-white/5 bg-[#0f1b1e] px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-500 text-sm font-bold text-[#0b1416]">
                    {(activeConv?.participantName || "?").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-100">
                      {activeConv?.participantName || "Conversa"}
                    </div>
                    <div className="text-xs text-slate-500">{activeConv?.participantId || ""}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {outOfWindow && (
                    <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20">
                      Fora da janela 24h — use template
                    </Badge>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1 text-xs text-slate-400 hover:text-slate-100"
                    onClick={() => readMut.mutate()}
                    disabled={readMut.isPending}
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Marcar lida
                  </Button>
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
                {msgsQ.isLoading ? (
                  <div className="text-sm text-slate-500">Carregando mensagens…</div>
                ) : messages.length === 0 ? (
                  <div className="text-sm text-slate-500">Sem mensagens ainda.</div>
                ) : (
                  messages.map((m) => {
                    const mine = m.direction === "outgoing";
                    const safeId = m.id || (m as any)._id || Math.random().toString();
                    return (
                      <div
                        key={safeId}
                        className={`flex ${mine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl px-3 py-2 text-sm relative group/msg ${mine ? "bg-emerald-600/90 text-white" : "bg-[#1a2b2e] text-slate-100"}`}
                        >
                          {m.message ? (
                            <div className="whitespace-pre-wrap break-words">
                              <FormatMessage text={m.message} onWaClick={handleWaClick} />
                            </div>
                          ) : m.attachments?.length ? null : (
                            <div className="whitespace-pre-wrap break-words italic opacity-80 text-xs">
                              [Template/Other: {JSON.stringify(m)}]
                            </div>
                          )}
                          {m.attachments?.map((a) => (
                            <AuthMedia key={a.id} attachment={a} apiKey={apiKey} />
                          ))}
                          {m.createdAt && (
                            <div
                              className={`mt-1 text-right text-[10px] ${mine ? "text-emerald-50/70" : "text-slate-500"}`}
                            >
                              {new Date(m.createdAt).toLocaleTimeString("pt-BR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="border-t border-white/5 bg-[#0f1b1e] p-3">
                {outOfWindow ? (
                  <div className="flex flex-col gap-3">
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <Select value={tplPick} onValueChange={setTplPick}>
                          <SelectTrigger className="h-11 border-white/10 bg-[#0b1416]">
                            <SelectValue
                              placeholder={
                                tplQ.isLoading
                                  ? "Carregando templates…"
                                  : templates.length
                                    ? "-- template --"
                                    : "Nenhum template aprovado"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {templates.map((t) => (
                              <SelectItem key={`${t.name}-${t.language}`} value={t.name}>
                                {t.name} ({t.language})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        onClick={() => tplMut.mutate()}
                        disabled={tplMut.isPending || !tplPick}
                        className="h-11 bg-emerald-500 px-5 text-[#0b1416] hover:bg-emerald-400"
                      >
                        {tplMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enviar"}
                      </Button>
                    </div>

                    {/* Template Variables Mapping UI */}
                    {(() => {
                      const selectedTpl = templates.find((x) => x.name === tplPick);
                      if (!selectedTpl) return null;
                      const bodyText =
                        selectedTpl.body ||
                        selectedTpl.components?.find(
                          (c: any) => c.type === "BODY" || c.type === "body",
                        )?.text;
                      if (!bodyText) return null;

                      const variablesMatch = bodyText.match(/\{\{(\d+)\}\}/g) || [];
                      const variables = Array.from(
                        new Set(variablesMatch.map((v: string) => v.replace(/\D/g, ""))),
                      ).sort((a: any, b: any) => Number(a) - Number(b)) as string[];

                      if (variables.length === 0) return null;

                      return (
                        <div className="space-y-4">
                          <div className="rounded-xl bg-black/30 p-3 text-xs text-slate-300 whitespace-pre-wrap border border-white/5">
                            {bodyText}
                          </div>

                          <div className="space-y-3">
                            {variables.map((v) => (
                              <div key={v} className="flex flex-col gap-2">
                                <div className="text-xs text-slate-400 font-mono">{`{{${v}}}`}</div>
                                <div className="flex w-full gap-2">
                                  <Select
                                    value={
                                      templateMappings[v]?.type === "field"
                                        ? templateMappings[v].value
                                        : templateMappings[v]?.type === "custom"
                                          ? "custom"
                                          : ""
                                    }
                                    onValueChange={(val) => {
                                      if (val === "custom") {
                                        setTemplateMappings((prev) => ({
                                          ...prev,
                                          [v]: { type: "custom", value: "" },
                                        }));
                                      } else {
                                        setTemplateMappings((prev) => ({
                                          ...prev,
                                          [v]: { type: "field", value: val },
                                        }));
                                      }
                                    }}
                                  >
                                    <SelectTrigger className="border-white/10 bg-black/20 text-slate-200 w-[140px]">
                                      <SelectValue placeholder="Campo..." />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#0f1b1e] border-white/10 text-slate-200">
                                      <SelectItem value="name">Nome (Contato)</SelectItem>
                                      <SelectItem value="phone">Telefone (Contato)</SelectItem>
                                      <SelectItem value="custom">Texto Livre...</SelectItem>
                                    </SelectContent>
                                  </Select>

                                  {templateMappings[v]?.type === "custom" && (
                                    <Input
                                      placeholder="Digite o valor..."
                                      value={templateMappings[v].value}
                                      onChange={(e) =>
                                        setTemplateMappings((prev) => ({
                                          ...prev,
                                          [v]: { type: "custom", value: e.target.value },
                                        }))
                                      }
                                      className="border-white/10 bg-black/20 text-slate-200 flex-1"
                                    />
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div
                    className={`flex flex-col gap-2 rounded-xl p-4 transition-colors ${
                      isDragging
                        ? "bg-emerald-500/10 border-2 border-dashed border-emerald-500/50"
                        : "bg-[#0b1416]/50"
                    }`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) setAttachment(file);
                    }}
                  >
                    {attachment && (
                      <div className="relative mb-2 w-fit">
                        {attachment.type.startsWith("image/") ? (
                          <img
                            src={URL.createObjectURL(attachment)}
                            alt="preview"
                            className="h-24 w-24 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-24 w-24 items-center justify-center rounded bg-white/10 text-xs text-white p-2 text-center break-all">
                            {attachment.name}
                          </div>
                        )}
                        <button
                          onClick={() => setAttachment(null)}
                          className="absolute -right-2 -top-2 rounded-full bg-red-500 p-1 text-white hover:bg-red-600 shadow-md"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                    {isRecording ? (
                      <div className="flex w-full items-center gap-2">
                        <Button
                          onClick={cancelRecording}
                          variant="ghost"
                          className="h-[52px] border border-white/10 px-4 text-rose-500 hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 className="h-5 w-5" />
                        </Button>
                        <div className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-md border border-white/10 bg-[#0b1416] text-emerald-500">
                          <span className="relative flex h-3 w-3">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500"></span>
                          </span>
                          <span className="font-mono text-sm">{formatTime(recordingTime)}</span>
                        </div>
                        <Button
                          onClick={stopRecording}
                          className="h-[52px] bg-emerald-500 px-5 text-[#0b1416] hover:bg-emerald-400"
                        >
                          <Send className="h-5 w-5" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          onClick={() => draftMut.mutate()}
                          disabled={draftMut.isPending || !selected}
                          className="border border-indigo-500/30 bg-indigo-500/10 px-3 text-indigo-400 hover:bg-indigo-500/20 hover:text-indigo-300"
                          title="Rascunho Mágico com IA"
                        >
                          {draftMut.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Wand2 className="h-4 w-4" />
                          )}
                        </Button>
                        <input
                          type="file"
                          ref={fileRef}
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setAttachment(file);
                          }}
                          accept=".jpg,.jpeg,.png,.gif,.webp,.mp4,.mp3,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                        />
                        <Button
                          onClick={() => fileRef.current?.click()}
                          disabled={sendMut.isPending}
                          className="border border-white/10 bg-[#0b1416] px-3 text-slate-400 hover:bg-white/5 hover:text-white"
                          title="Anexar arquivo"
                        >
                          <Paperclip className="h-4 w-4" />
                        </Button>
                        <Textarea
                          rows={2}
                          value={reply}
                          onChange={(e) => setReply(e.target.value)}
                          placeholder="Escreva uma resposta… (Ou arraste uma imagem aqui)"
                          className="min-h-[52px] border-white/10 bg-[#0b1416]"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              if (reply.trim() || attachment) sendMut.mutate();
                            }
                          }}
                        />
                        {reply.trim() || attachment ? (
                          <Button
                            onClick={() => sendMut.mutate()}
                            disabled={sendMut.isPending}
                            className="bg-emerald-500 px-4 text-[#0b1416] hover:bg-emerald-400"
                          >
                            {sendMut.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Send className="h-4 w-4" />
                            )}
                          </Button>
                        ) : (
                          <Button
                            onClick={startRecording}
                            className="bg-emerald-500 px-4 text-[#0b1416] hover:bg-emerald-400"
                          >
                            <Mic className="h-5 w-5" />
                          </Button>
                        )}
                      </div>
                    )}
                    {!isRecording && (
                      <div className="mt-1 text-[10px] text-slate-500">
                        Enter para enviar, Shift + Enter para quebrar linha
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function relTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "agora";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString("pt-BR");
}

function FormatMessage({ text, onWaClick }: { text: string; onWaClick?: (phone: string) => void }) {
  if (!text) return <span className="opacity-60">(sem texto)</span>;
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex).filter(Boolean);
  return (
    <>
      {parts.map((part, i) => {
        if (/^https?:\/\//.test(part)) {
          if (part.includes("wa.me/") && onWaClick) {
            const phone = part.split("wa.me/")[1].replace(/\D/g, "");
            if (phone) {
              return (
                <span
                  key={i}
                  onClick={() => onWaClick(phone)}
                  className="cursor-pointer underline text-blue-400 hover:text-blue-300"
                  title="Abrir conversa"
                >
                  {part}
                </span>
              );
            }
          }
          return (
            <a
              key={i}
              href={part}
              target="_blank"
              rel="noreferrer"
              className="underline hover:opacity-80"
            >
              {part}
            </a>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function AuthMedia({ attachment: a, apiKey }: { attachment: any; apiKey: string }) {
  const [error, setError] = useState(false);

  // Zernio sometimes sends relative URLs like /api/v1/whatsapp/media/...
  let targetUrl = a.url;
  if (targetUrl?.startsWith("/")) {
    targetUrl = "https://zernio.com" + targetUrl;
  }

  // Use our backend proxy to avoid CORS and auth header issues in the browser
  const proxyUrl = `/api/media/proxy?url=${encodeURIComponent(targetUrl)}&apiKey=${encodeURIComponent(apiKey)}`;
  const src = proxyUrl;

  if (!src && !error) return <div className="text-xs text-slate-500 mt-2">Carregando anexo...</div>;

  if (a.type === "image") {
    if (error) {
      return (
        <div className="mt-2 text-[10px] text-red-400 break-all border border-red-500/20 p-2 rounded max-w-full">
          Erro ao carregar:{" "}
          <a href={a.url} target="_blank" rel="noreferrer" className="underline">
            {a.url}
          </a>
        </div>
      );
    }
    return (
      <img
        src={src}
        alt="anexo"
        className="mt-2 max-h-64 rounded-lg object-contain"
        onError={() => setError(true)}
      />
    );
  }
  if (a.type === "audio") {
    return <audio src={src} controls className="mt-2 h-10 w-full max-w-[240px]" />;
  }
  if (a.type === "video") {
    return (
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        className="mt-2 max-h-64 rounded-lg object-contain"
      />
    );
  }
  return (
    <a
      href={src}
      target="_blank"
      rel="noreferrer"
      className="mt-2 flex items-center gap-1 text-sm underline opacity-80 hover:opacity-100"
    >
      <Paperclip className="h-3.5 w-3.5" />
      Baixar anexo ({a.type})
    </a>
  );
}
