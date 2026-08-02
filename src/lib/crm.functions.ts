import { createServerFn } from "@tanstack/react-start";

export const getCrmContacts = createServerFn()
  .validator((d: { accountId: string; userId: string }) => d)
  .handler(async ({ data: { accountId, userId } }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let q = supabaseAdmin
      .from("crm_contacts")
      .select("*")
      .eq("user_id", userId)
      .order("last_message_at", { ascending: false });

    if (accountId && accountId !== "") {
      q = q.eq("account_id", accountId);
    }

    const { data, error } = await q;

    if (error) throw new Error(error.message);
    return data || [];
  });

export const updateCrmContactStage = createServerFn()
  .validator((d: { id: string; stage: string; userId: string }) => d)
  .handler(async ({ data: { id, stage, userId } }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("crm_contacts")
      .update({ stage })
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  });

export const syncCrmContact = createServerFn()
  .validator(
    (d: {
      accountId: string;
      userId: string;
      phone: string;
      name?: string;
      profilePictureUrl?: string;
      isIncoming: boolean;
      unreadIncrement: number;
    }) => d,
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // We can do an upsert
    const { data: existing } = await supabaseAdmin
      .from("crm_contacts")
      .select("*")
      .eq("account_id", data.accountId)
      .eq("user_id", data.userId)
      .eq("phone", data.phone)
      .maybeSingle();

    if (existing) {
      const { data: updated, error } = await supabaseAdmin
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
      const { data: firstCol } = await supabaseAdmin
        .from("crm_columns")
        .select("id")
        .eq("user_id", data.userId)
        .order("order_index", { ascending: true })
        .limit(1)
        .maybeSingle();
      let defaultStage = firstCol?.id;

      if (!defaultStage) {
        // Se o usuário não tem nenhuma coluna, vamos criar uma "Novos" automaticamente.
        const { data: newCol } = await supabaseAdmin
          .from("crm_columns")
          .insert({
            user_id: data.userId,
            title: "Novos",
            color: "blue",
            order_index: 0,
          })
          .select("id")
          .single();
        
        defaultStage = newCol ? newCol.id : "novos"; // fallback safety
      }

      const { data: inserted, error } = await supabaseAdmin
        .from("crm_contacts")
        .insert({
          account_id: data.accountId,
          user_id: data.userId,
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
  .validator((d: { id: string; userId: string }) => d)
  .handler(async ({ data: { id, userId } }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("crm_contacts")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const getCrmColumns = createServerFn()
  .validator((d: { userId: string }) => d)
  .handler(async ({ data: { userId } }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("crm_columns")
      .select("*")
      .eq("user_id", userId)
      .order("order_index", { ascending: true });

    if (error) throw new Error(error.message);
    return data || [];
  });

export const createCrmColumn = createServerFn()
  .validator((d: { title: string; color: string; orderIndex: number; userId: string }) => d)
  .handler(async ({ data: { title, color, orderIndex, userId } }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("crm_columns")
      .insert({ title, color, order_index: orderIndex, user_id: userId })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  });

export const updateCrmColumn = createServerFn()
  .validator((d: { id: string; title: string; color: string; userId: string }) => d)
  .handler(async ({ data: { id, title, color, userId } }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("crm_columns")
      .update({ title, color })
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  });

export const deleteCrmColumn = createServerFn()
  .validator((d: { id: string; userId: string }) => d)
  .handler(async ({ data: { id, userId } }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: columns } = await supabaseAdmin
      .from("crm_columns")
      .select("id")
      .eq("user_id", userId)
      .neq("id", id)
      .order("order_index", { ascending: true })
      .limit(1);

    const fallbackStage = columns && columns.length > 0 ? columns[0].id : "novos";

    // Re-assign any contacts in this column to the fallback column
    await supabaseAdmin
      .from("crm_contacts")
      .update({ stage: fallbackStage })
      .eq("user_id", userId)
      .eq("stage", id);

    const { error } = await supabaseAdmin
      .from("crm_columns")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
      
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const clearCrmColumnContacts = createServerFn()
  .validator((d: { stageId: string; userId: string }) => d)
  .handler(async ({ data: { stageId, userId } }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("crm_contacts")
      .delete()
      .eq("stage", stageId)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return { success: true };
  });

