
import { supabase } from "./supabaseClient";

export async function testSupabaseConnection() {
  try {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      throw error;
    }

    console.log("Supabase connection initialized successfully.");
    console.log(
      "Existing authenticated session:",
      Boolean(data.session)
    );

    return {
      success: true,
      authenticated: Boolean(data.session)
    };
  } catch (error) {
    console.error("Supabase connection error:", error.message);

    return {
      success: false,
      message: error.message
    };
  }
}
