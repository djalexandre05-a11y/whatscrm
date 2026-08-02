$content = Get-Content "src/lib/crm.functions.ts" -Raw
$new_func = @"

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
"@
$content = $content + $new_func
Set-Content "src/lib/crm.functions.ts" -Value $content -Encoding UTF8