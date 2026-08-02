import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Types for our flows
export type FlowStep = {
  type: "send_text" | "wait" | "send_template";
  message?: string;
  delay_seconds?: number;
  templateName?: string;
};

export type Flow = {
  id: string;
  user_id: string;
  phone_number_id: string;
  name: string;
  active: boolean;
  trigger_type: "any_message" | "keyword" | "first_message";
  trigger_keywords: string[];
  cooldown_hours: number;
  steps: FlowStep[];
  created_at: string;
};

// CRUD Server Functions
export const getFlows = createServerFn({ method: "GET" })
  .validator((d: { userId: string; phoneNumberId?: string }) => d)
  .handler(async ({ data }) => {
    const { userId, phoneNumberId } = data;
    let query = (supabaseAdmin as any)
      .from("flows")
      .select("*")
      .eq("user_id", userId);

    if (phoneNumberId && phoneNumberId !== "default") {
      query = query.eq("phone_number_id", phoneNumberId);
    }

    const { data: dbData, error } = await query.order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching flows:", error);
      throw new Error(error.message);
    }

    const mapped = (dbData || []).map((f: any) => ({
      id: f.id,
      user_id: f.user_id,
      phone_number_id: f.phone_number_id || "default",
      name: f.name,
      active: f.active ?? (f.status === "active"),
      trigger_type: f.trigger_type || "first_message",
      trigger_keywords: f.trigger_keywords || [],
      cooldown_hours: f.cooldown_hours ?? 24,
      steps: f.steps || [],
      created_at: f.created_at,
    }));

    return mapped as Flow[];
  });

export const createFlow = createServerFn({ method: "POST" })
  .validator((d: Omit<Flow, "id" | "user_id" | "created_at"> & { userId: string }) => d)
  .handler(async ({ data }) => {
    const { userId, ...flowData } = data;
    
    const payload: any = {
      user_id: userId,
      phone_number_id: flowData.phone_number_id || "default",
      name: flowData.name,
      active: flowData.active ?? true,
      trigger_type: flowData.trigger_type,
      trigger_keywords: flowData.trigger_keywords || [],
      cooldown_hours: flowData.cooldown_hours ?? 24,
      steps: flowData.steps || [],
      status: (flowData.active ?? true) ? "active" : "draft"
    };

    const { data: newFlow, error } = await (supabaseAdmin as any)
      .from("flows")
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error("Error creating flow:", error);
      throw new Error(error.message);
    }
    return newFlow as Flow;
  });

export const updateFlow = createServerFn({ method: "POST" })
  .validator((d: Partial<Flow> & { id: string; userId: string }) => d)
  .handler(async ({ data }) => {
    const { id, userId, ...updates } = data;
    
    const { data: updatedFlow, error } = await (supabaseAdmin as any)
      .from("flows")
      .update(updates)
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      console.error("Error updating flow:", error);
      throw new Error(error.message);
    }
    return updatedFlow as Flow;
  });

export const deleteFlow = createServerFn({ method: "POST" })
  .validator((d: { id: string; userId: string }) => d)
  .handler(async ({ data }) => {
    const { id, userId } = data;
    const { error } = await (supabaseAdmin as any)
      .from("flows")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      console.error("Error deleting flow:", error);
      throw new Error(error.message);
    }
    return { success: true };
  });

export const toggleFlowActive = createServerFn({ method: "POST" })
  .validator((d: { id: string; userId: string; active: boolean }) => d)
  .handler(async ({ data }) => {
    const { id, userId, active } = data;
    const { data: updated, error } = await (supabaseAdmin as any)
      .from("flows")
      .update({ 
        active,
        status: active ? "active" : "draft"
      })
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      console.error("Error toggling flow:", error);
      throw new Error(error.message);
    }
    return updated as Flow;
  });
