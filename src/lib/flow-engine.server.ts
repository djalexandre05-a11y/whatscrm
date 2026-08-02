import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Flow, FlowStep } from "./flows.functions";

// Function to send text message via Meta API
async function sendTextMessage(phoneNumberId: string, to: string, text: string, accessToken: string) {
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
async function sendTemplateMessage(phoneNumberId: string, to: string, templateName: string, language: string, accessToken: string) {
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
        language: { code: language || "pt_BR" }
      },
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error(`Failed to send flow template message:`, errorText);
  }
}

// Delay helper
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function runFlowEngine(
  phoneNumberId: string,
  fromNumber: string,
  messageText: string | null,
  userId: string,
  accessToken: string
) {
  // 1. Fetch all active flows for this user & phone
  const { data: activeFlows, error: fetchError } = await (supabaseAdmin as any)
    .from("flows")
    .select("*")
    .eq("user_id", userId)
    .eq("phone_number_id", phoneNumberId)
    .eq("active", true);

  if (fetchError || !activeFlows || activeFlows.length === 0) {
    return; // No active flows
  }

  const flows = activeFlows as Flow[];
  let matchedFlow: Flow | null = null;
  const lowerMessage = (messageText || "").toLowerCase().trim();

  // 2. Find matching flow. Priority:
  // - keyword matches
  // - first_message (we'd have to check if it's the very first message ever or today? For now, we'll check if they are in the CRM or not)
  // - any_message
  
  for (const flow of flows) {
    if (flow.trigger_type === "keyword") {
      const match = flow.trigger_keywords.some(kw => lowerMessage.includes(kw.toLowerCase()));
      if (match) {
        matchedFlow = flow;
        break; // Keywords take highest priority
      }
    }
  }

  if (!matchedFlow) {
    for (const flow of flows) {
      if (flow.trigger_type === "first_message") {
        // Simple heuristic: if we have no CRM record or messages in last 24h, it's a first message
        // For efficiency, we can check if there's any flow_execution for this flow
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

  if (!matchedFlow) {
    matchedFlow = flows.find(f => f.trigger_type === "any_message") || null;
  }

  if (!matchedFlow) return;

  // 3. Check Cooldown
  if (matchedFlow.cooldown_hours > 0) {
    const cutoffDate = new Date(Date.now() - matchedFlow.cooldown_hours * 60 * 60 * 1000).toISOString();
    
    const { data: recentExecs } = await (supabaseAdmin as any)
      .from("flow_executions")
      .select("id")
      .eq("flow_id", matchedFlow.id)
      .eq("phone_number", fromNumber)
      .gt("executed_at", cutoffDate)
      .limit(1);

    if (recentExecs && recentExecs.length > 0) {
      console.log(`[Flow Engine] Ignorando fluxo '${matchedFlow.name}' para ${fromNumber} (Cooldown ativo)`);
      return;
    }
  }

  console.log(`[Flow Engine] Executando fluxo '${matchedFlow.name}' para ${fromNumber}`);

  // 4. Record execution to trigger cooldown immediately
  await (supabaseAdmin as any).from("flow_executions").insert({
    flow_id: matchedFlow.id,
    phone_number: fromNumber,
  });

  // 5. Execute steps in background without awaiting the whole chain if it's long?
  // We can just await them here since this runs async relative to the webhook handler returning 200.
  
  for (const step of matchedFlow.steps) {
    if (step.delay_seconds > 0) {
      await delay(step.delay_seconds * 1000);
    }

    try {
      if (step.type === "send_text") {
        await sendTextMessage(phoneNumberId, fromNumber, step.message, accessToken);
        
        // Log outgoing message to db for chat UI
        await (supabaseAdmin as any).from("wa_incoming").insert({
          phone_number_id: phoneNumberId,
          from_number: fromNumber,
          from_name: "Bot Automático", // Ideally we fetch contact name here
          message_text: step.message,
          wa_message_id: `flow-${Date.now()}-${Math.random().toString(36).substring(7)}`,
          direction: "outgoing"
        });
        
      } else if (step.type === "send_template") {
        await sendTemplateMessage(phoneNumberId, fromNumber, step.templateName, step.language, accessToken);
      }
    } catch (e) {
      console.error(`[Flow Engine] Erro ao executar step do fluxo:`, e);
    }
  }
}
