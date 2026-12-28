
import { supabase } from "./supabaseClient";

const UNIVERSITY_DOMAIN = "@technoindiaeducation.com";

export function validateUniversityEmail(email) {
  const normalizedEmail = email.trim().toLowerCase();

  return (
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) &&
    normalizedEmail.endsWith(UNIVERSITY_DOMAIN)
  );
}

export async function loginFaculty(email, password) {
  const normalizedEmail = email.trim().toLowerCase();

  if (!validateUniversityEmail(normalizedEmail)) {
    throw new Error(
      "Please use your official university email address."
    );
  }

  if (!password) {
    throw new Error("Please enter your password.");
  }

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password
    });

  if (authError) {
    throw new Error("Invalid email or password.");
  }

  const user = authData.user;

  if (!user) {
    await supabase.auth.signOut();
    throw new Error("Authentication failed. Please try again.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "id, full_name, email, employee_id, department, designation, role, account_status"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    throw new Error(
      "Your faculty profile could not be verified. Contact the administrator."
    );
  }

  if (profile.role !== "faculty") {
    await supabase.auth.signOut();
    throw new Error(
      "This account is not authorized for the Faculty Portal."
    );
  }

  if (profile.account_status !== "active") {
    await supabase.auth.signOut();
    throw new Error(
      "Your faculty account is inactive. Contact the administrator."
    );
  }

  if (
    profile.email?.trim().toLowerCase() !== normalizedEmail
  ) {
    await supabase.auth.signOut();
    throw new Error(
      "Your account email does not match your faculty profile."
    );
  }

  return {
    user,
    profile
  };
}

export async function logoutFaculty() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}
