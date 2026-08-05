import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Flow, FlowStep } from "./flows.functions";

// Function to send text message via Meta API
async function sendTextMessage(
  phoneNumberId: string,
  to: string,
  text: string,
  accessToken: string,
) {
  const url = `https://graph.facebook.com/v19.0/${phoneNumberId}/messages`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { body: text },
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error(`Failed to send flow text message:`, errorText);
  }
}

// Function to send template message via Meta API
async function sendTemplateMessage(
  phoneNumberId: string,
  to: string,
  templateName: string,
  language: string,
  accessToken: string,
) {
  const url = `https://graph.facebook.com/v19.0/${phoneNumberId}/messages`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "template",
      template: {
        name: templateName,
        language: { code: language || "pt_BR" },
      },
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error(`Failed to send flow template message:`, errorText);
  }
}

// Delay helper
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function runFlowEngine(
  phoneNumberId: string,
  fromNumber: string,
  messageText: string | null,
  userId: string,
  accessToken: string,
) {
  console.log(
    `[Flow Engine] Checando fluxos para ${fromNumber} (user: ${userId}, phone: ${phoneNumberId})`,
  );

  // 1. Fetch all flows for this user
  const { data: allFlows, error: fetchError } = await (supabaseAdmin as any)
    .from("flows")
    .select("*")
    .eq("user_id", userId);

  if (fetchError || !allFlows || allFlows.length === 0) {
    console.log(`[Flow Engine] Nenhum fluxo cadastrado para o usuário ${userId}`);
    return;
  }

  // Filter active flows matching this phone_number_id OR "default"
  const flows = (allFlows as any[]).filter((f) => {
    const isActive = f.active === true || f.status === "active";
    const matchesPhone =
      !f.phone_number_id || f.phone_number_id === "default" || f.phone_number_id === phoneNumberId;
    return isActive && matchesPhone;
  }) as Flow[];

  if (flows.length === 0) {
    console.log(`[Flow Engine] Nenhum fluxo ativo encontrado para ${phoneNumberId}`);
    return;
  }

  let matchedFlow: Flow | null = null;
  const lowerMessage = (messageText || "").toLowerCase().trim();

  // 2. Priority 1: Keyword matches
  for (const flow of flows) {
    if (flow.trigger_type === "keyword" && Array.isArray(flow.trigger_keywords)) {
      const match = flow.trigger_keywords.some(
        (kw) => kw && lowerMessage.includes(kw.toLowerCase().trim()),
      );
      if (match) {
        matchedFlow = flow;
        break;
      }
    }
  }

  // Priority 2: First message
  if (!matchedFlow) {
    for (const flow of flows) {
      if (flow.trigger_type === "first_message") {
        const { data: execs } = await (supabaseAdmin as any)
          .from("flow_executions")
          .select("id")
          .eq("flow_id", flow.id)
          .eq("phone_number", fromNumber)
          .limit(1);

        if (!execs || execs.length === 0) {
          matchedFlow = flow;
          break;
        }
      }
    }
  }

  // Priority 3: Any message
  if (!matchedFlow) {
    matchedFlow = flows.find((f) => f.trigger_type === "any_message") || null;
  }

  if (!matchedFlow) {
    console.log(`[Flow Engine] Mensagem "${messageText}" não combinou com nenhum gatilho`);
    return;
  }

  // 3. Check Cooldown
  if (matchedFlow.cooldown_hours > 0) {
    const cutoffDate = new Date(
      Date.now() - matchedFlow.cooldown_hours * 60 * 60 * 1000,
    ).toISOString();

    const { data: recentExecs } = await (supabaseAdmin as any)
      .from("flow_executions")
      .select("id")
      .eq("flow_id", matchedFlow.id)
      .eq("phone_number", fromNumber)
      .gt("executed_at", cutoffDate)
      .limit(1);

    if (recentExecs && recentExecs.length > 0) {
      console.log(
        `[Flow Engine] Ignorando fluxo '${matchedFlow.name}' para ${fromNumber} (Cooldown de ${matchedFlow.cooldown_hours}h ativo)`,
      );
      return;
    }
  }

  console.log(`[Flow Engine] Executando fluxo '${matchedFlow.name}' para ${fromNumber}`);

  // 4. Record execution for cooldown
  await (supabaseAdmin as any).from("flow_executions").insert({
    flow_id: matchedFlow.id,
    phone_number: fromNumber,
  });

  // 5. Execute steps
  for (const step of matchedFlow.steps || []) {
    const delaySec = Number(step.delay_seconds) || 0;
    if (delaySec > 0) {
      await delay(delaySec * 1000);
    }

    try {
      if (step.type === "send_text" && step.message) {
        await sendTextMessage(phoneNumberId, fromNumber, step.message, accessToken);

        // Log outgoing message to wa_incoming table for chat UI
        await (supabaseAdmin as any).from("wa_incoming").insert({
          phone_number_id: phoneNumberId,
          from_number: fromNumber,
          from_name: "Bot Automático",
          message_text: step.message,
          wa_message_id: `OUT_flow-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        });
      } else if (step.type === "send_template" && step.templateName) {
        await sendTemplateMessage(
          phoneNumberId,
          fromNumber,
          step.templateName,
          (step as any).language || "pt_BR",
          accessToken,
        );

        // Log outgoing template message for chat UI
        await (supabaseAdmin as any).from("wa_incoming").insert({
          phone_number_id: phoneNumberId,
          from_number: fromNumber,
          from_name: "Bot Automático",
          message_text: `[Template] ${step.templateName}`,
          wa_message_id: `OUT_flow-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        });
      }
    } catch (e) {
      console.error(`[Flow Engine] Erro ao executar step do fluxo:`, e);
    }
  }
}
