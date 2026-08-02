$content = Get-Content "src/lib/crm.functions.ts" -Raw
$new_funcs = @"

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
    const { error } = await supabase
      .from("crm_columns")
      .delete()
      .eq("id", id);
      
    if (error) throw new Error(error.message);
    return { success: true };
  });
"@
$content = $content + $new_funcs
Set-Content "src/lib/crm.functions.ts" -Value $content -Encoding UTF8