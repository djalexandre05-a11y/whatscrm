import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  status: z.enum(["active", "expired", "trial", "blocked"]),
  role: z.enum(["admin", "user"]).default("user"),
  expires_at: z.string().optional(),
});

const updateLicenseSchema = z.object({
  licenseId: z.string(),
  status: z.enum(["active", "expired", "trial", "blocked"]),
  expires_at: z.string().optional().nullable(),
});

export const listUserLicenses = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  
  const { data, error } = await (supabaseAdmin as any)
    .from("user_licenses")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data;
});

export const createAdminUser = createServerFn({ method: "POST" })
  .inputValidator((data) => createUserSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Create the user in Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
    });

    if (authError) {
      throw new Error(`Auth Error: ${authError.message}`);
    }

    if (!authData.user) {
      throw new Error("Failed to create user");
    }

    // 2. Create the license
    const { error: dbError } = await (supabaseAdmin as any).from("user_licenses").insert({
      user_id: authData.user.id,
      email: data.email,
      status: data.status,
      role: data.role,
      expires_at: data.expires_at || null,
    });

    if (dbError) {
      // Rollback user creation if license fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      throw new Error(`Database Error: ${dbError.message}`);
    }

    return { success: true, user: authData.user };
  });

export const updateAdminLicense = createServerFn({ method: "POST" })
  .inputValidator((data) => updateLicenseSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await (supabaseAdmin as any)
      .from("user_licenses")
      .update({
        status: data.status,
        expires_at: data.expires_at,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.licenseId);

    if (error) {
      throw new Error(`Database Error: ${error.message}`);
    }

    return { success: true };
  });
