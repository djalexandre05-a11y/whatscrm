import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Types for our flows
export type FlowTriggerType = "any_message" | "keyword" | "first_message";

export type FlowStep = 
  | { type: "send_text"; delay_seconds: number; message: string }
  | { type: "wait"; delay_seconds: number }
  | { type: "send_template"; delay_seconds: number; templateName: string; language: string };

export type Flow = {
  id: string;
  user_id: string;
  phone_number_id: string;
  name: string;
  active: boolean;
  trigger_type: FlowTriggerType;
  trigger_keywords: string[];
  cooldown_hours: number;
  steps: FlowStep[];
  created_at: string;
};

// CRUD Server Functions
export const getFlows = createServerFn({ method: "GET" })
  .validator((d: { userId: string; phoneNumberId: string }) => d)
  .handler(async ({ data }) => {
    const { userId, phoneNumberId } = data;
    const { data: dbData, error } = await (supabaseAdmin as any)
      .from("flows")
      .select("*")
      .eq("user_id", userId)
      .eq("phone_number_id", phoneNumberId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching flows:", error);
      throw new Error(error.message);
    }
    return (dbData || []) as Flow[];
  });

export const createFlow = createServerFn({ method: "POST" })
  .validator((d: Omit<Flow, "id" | "user_id" | "created_at"> & { userId: string }) => d)
  .handler(async ({ data }) => {
    const { userId, ...flowData } = data;
    
    const { data: newFlow, error } = await (supabaseAdmin as any)
      .from("flows")
      .insert({
        ...flowData,
        phone_number_id: flowData.phone_number_id || "default",
        user_id: userId,
      })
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
      .update({ active })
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
