import { createServerFn } from "@tanstack/react-start";
import { supabase } from "./supabase";

export const getCrmContacts = createServerFn()
  .validator((d: { accountId: string }) => d)
  .handler(async () => {
    const { data, error } = await supabase
      .from("crm_contacts")
      .select("*")
      .order("last_message_at", { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  });

export const updateCrmContactStage = createServerFn()
  .validator((d: { id: string; stage: string }) => d)
  .handler(async ({ data: { id, stage } }) => {
    const { data, error } = await supabase
      .from("crm_contacts")
      .update({ stage })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  });

export const syncCrmContact = createServerFn()
  .validator(
    (d: {
      accountId: string;
      phone: string;
      name?: string;
      profilePictureUrl?: string;
      isIncoming: boolean;
      unreadIncrement: number;
    }) => d,
  )
  .handler(async ({ data }) => {
    // We can do an upsert
    const { data: existing } = await supabase
      .from("crm_contacts")
      .select("*")
      .eq("account_id", data.accountId)
      .eq("phone", data.phone)
      .single();

    if (existing) {
      const { data: updated, error } = await supabase
        .from("crm_contacts")
        .update({
          last_message_at: new Date().toISOString(),
          unread_count: Math.max(0, (existing.unread_count || 0) + data.unreadIncrement),
          name: data.name && data.name !== data.phone ? data.name : existing.name,
        })
        .eq("id", existing.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return updated;
    } else {
      // fetch first column to set as default stage
      const { data: firstCol } = await supabase
        .from("crm_columns")
        .select("id")
        .order("order_index", { ascending: true })
        .limit(1)
        .single();
      
      const defaultStage = firstCol ? firstCol.id : "novos";

      const { data: inserted, error } = await supabase
        .from("crm_contacts")
        .insert({
          account_id: data.accountId,
          phone: data.phone,
          name: data.name,
          profile_picture_url: data.profilePictureUrl,
          stage: defaultStage,
          unread_count: Math.max(0, data.unreadIncrement),
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return inserted;
    }
  });
export const deleteCrmContact = createServerFn()
  .validator((d: { id: string }) => d)
  .handler(async ({ data: { id } }) => {
    const { error } = await supabase
      .from("crm_contacts")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const getCrmColumns = createServerFn()
  .handler(async () => {
    const { data, error } = await supabase
      .from("crm_columns")
      .select("*")
      .order("order_index", { ascending: true });

    if (error) throw new Error(error.message);
    return data || [];
  });

export const createCrmColumn = createServerFn()
  .validator((d: { title: string; color: string; orderIndex: number }) => d)
  .handler(async ({ data: { title, color, orderIndex } }) => {
    const { data, error } = await supabase
      .from("crm_columns")
      .insert({ title, color, order_index: orderIndex })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  });

export const updateCrmColumn = createServerFn()
  .validator((d: { id: string; title: string; color: string }) => d)
  .handler(async ({ data: { id, title, color } }) => {
    const { data, error } = await supabase
      .from("crm_columns")
      .update({ title, color })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  });

export const deleteCrmColumn = createServerFn()
  .validator((d: { id: string }) => d)
  .handler(async ({ data: { id } }) => {
    const { data: columns } = await supabase
      .from("crm_columns")
      .select("id")
      .neq("id", id)
      .order("order_index", { ascending: true })
      .limit(1);

    const fallbackStage = columns && columns.length > 0 ? columns[0].id : "novos";

    // Re-assign any contacts in this column to the fallback column
    await supabase
      .from("crm_contacts")
      .update({ stage: fallbackStage })
      .eq("stage", id);

    const { error } = await supabase
      .from("crm_columns")
      .delete()
      .eq("id", id);
      
    if (error) throw new Error(error.message);
    return { success: true };
  });
