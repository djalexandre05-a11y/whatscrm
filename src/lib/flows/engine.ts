import { supabase } from "@/lib/supabase";
import { metaFetch, logOutgoing } from "@/lib/meta.functions";

export async function advanceFlowRun(
  runId: string,
  incomingMessageText: string,
  apiToken: string,
  accountId: string,
  provider: "meta" | "zernio" = "meta"
) {
  // Busca o run atual
  const { data: run, error: runErr } = await supabase
    .from("flow_runs")
    .select("*")
    .eq("id", runId)
    .single();
  if (runErr || !run) return;

  // Busca o fluxo
  const { data: flow } = await supabase.from("flows").select("*").eq("id", run.flow_id).single();
  if (!flow) return;

  // Busca o nó atual
  const { data: currentNode } = await supabase
    .from("flow_nodes")
    .select("*")
    .eq("flow_id", flow.id)
    .eq("node_key", run.current_node_key)
    .single();
  if (!currentNode) return;

  // Encontra o proximo no
  let nextNodeKey = null;

  if (currentNode.node_type === "start") {
    nextNodeKey = currentNode.config.next_node_key;
  } else if (currentNode.node_type === "send_message" || currentNode.node_type === "send_media") {
    nextNodeKey = currentNode.config.next_node_key;
  } else if (currentNode.node_type === "condition") {
    const match = currentNode.config.conditions?.find((c: any) => c.value === incomingMessageText);
    nextNodeKey = match ? match.next_node_key : currentNode.config.fallback_node_key;
  } else if (currentNode.node_type === "send_buttons") {
    const match = currentNode.config.buttons?.find((b: any) => b.label === incomingMessageText);
    nextNodeKey = match ? match.next_node_key : null;
  }

  if (!nextNodeKey) {
    await supabase.from("flow_runs").update({ status: "completed" }).eq("id", runId);
    return;
  }

  // Pega o proximo no
  const { data: nextNode } = await supabase
    .from("flow_nodes")
    .select("*")
    .eq("flow_id", flow.id)
    .eq("node_key", nextNodeKey)
    .single();
  if (!nextNode) return;

  // Atualiza
  await supabase
    .from("flow_runs")
    .update({ current_node_key: nextNodeKey, last_advanced_at: new Date().toISOString() })
    .eq("id", runId);

  // Executa
  if (nextNode.node_type === "send_message") {
    if (provider === "zernio") {
      const { sendConversationMessage } = await import("@/lib/zernio.functions");
      await sendConversationMessage({
        data: {
          apiKey: apiToken,
          accountId: accountId,
          conversationId: run.contact_id,
          message: nextNode.config.text,
        },
      });
    } else {
      const res = await metaFetch(apiToken, `/${accountId}/messages`, {
        method: "POST",
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: run.contact_id,
          type: "text",
          text: { body: nextNode.config.text },
        }),
      });
      await logOutgoing(accountId, run.contact_id, nextNode.config.text, res);
    }
  } else if (nextNode.node_type === "send_media") {
    const mediaType = nextNode.config.media_type || "image";
    if (provider === "zernio") {
      const { sendConversationMessage } = await import("@/lib/zernio.functions");
      await sendConversationMessage({
        data: {
          apiKey: apiToken,
          accountId: accountId,
          conversationId: run.contact_id,
          attachmentUrl: nextNode.config.media_url,
          attachmentType: mediaType as any,
          message: nextNode.config.caption || undefined,
        },
      });
    } else {
      const payload: any = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: run.contact_id,
        type: mediaType,
      };
      payload[mediaType] = { link: nextNode.config.media_url };
      if (nextNode.config.caption) {
        payload[mediaType].caption = nextNode.config.caption;
      }
      const res = await metaFetch(apiToken, `/${accountId}/messages`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await logOutgoing(
        accountId,
        run.contact_id,
        `[${mediaType}] ${nextNode.config.caption || ""}`,
        res,
      );
    }
  } else if (nextNode.node_type === "end") {
    await supabase.from("flow_runs").update({ status: "completed" }).eq("id", runId);
  }
}

export async function dispatchInboundToFlows(
  contactPhone: string,
  messageText: string,
  apiToken: string,
  accountId: string,
  userId: string,
  provider: "meta" | "zernio" = "meta"
) {
  const { data: activeRun } = await supabase
    .from("flow_runs")
    .select("*")
    .eq("contact_id", contactPhone)
    .eq("status", "active")
    .eq("user_id", userId)
    .maybeSingle();

  if (activeRun) {
    await advanceFlowRun(activeRun.id, messageText, apiToken, accountId, provider);
    return true;
  }

  const { data: flows } = await supabase
    .from("flows")
    .select("*")
    .eq("status", "active")
    .eq("trigger_type", "keyword")
    .eq("user_id", userId);

  if (flows && flows.length > 0) {
    for (const flow of flows) {
      if (flow.trigger_config?.keywords?.includes(messageText)) {
        const { data: newRun } = await supabase
          .from("flow_runs")
          .insert({
            flow_id: flow.id,
            user_id: flow.user_id,
            contact_id: contactPhone,
            current_node_key: flow.entry_node_id,
            status: "active",
          })
          .select()
          .single();

        if (newRun) {
          await advanceFlowRun(newRun.id, "", apiToken, accountId, provider);
          return true;
        }
      }
    }
  }

  return false;
}
