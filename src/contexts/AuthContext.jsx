import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { supabase } from "../services/supabaseClient";

import { loginFaculty, logoutFaculty } from "../services/authService";

import useSessionSecurity from "../hooks/useSessionSecurity";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Subject Selection Submission Status
  const [hasSubmittedSelection, setHasSubmittedSelection] = useState(false);

  const [submissionCheckLoading, setSubmissionCheckLoading] = useState(false);

  const [submissionCheckError, setSubmissionCheckError] = useState(null);

  // Clear Authentication
  const clearAuth = useCallback(() => {
    setUser(null);
    setProfile(null);
    setHasSubmittedSelection(false);
    setSubmissionCheckError(null);
    setSubmissionCheckLoading(false);
  }, []);

  // Check Faculty Submission Status
  // const checkSubmissionStatus = useCallback(async (facultyId) => {
  //   if (!facultyId) {
  //     setHasSubmittedSelection(false);
  //     return false;
  //   }

  //   setSubmissionCheckLoading(true);
  //   setSubmissionCheckError(null);

  //   try {
  //     const { data, error } = await supabase
  //       .from("faculty_selections")
  //       .select("id")
  //       .eq("faculty_id", facultyId)
  //       .eq("submission_status", "submitted")
  //       .limit(1);

  //     if (error) {
  //       throw error;
  //     }

  //     const submitted = Boolean(data?.length);

  //     setHasSubmittedSelection(submitted);

  //     return submitted;
  //   } catch (error) {
  //     console.error("Submission status check failed:", error.message);

  //     setSubmissionCheckError(
  //       "Unable to verify your submission status. Please try again.",
  //     );

  //     throw error;
  //   } finally {
  //     setSubmissionCheckLoading(false);
  //   }
  // }, []);

  const checkSubmissionStatus = useCallback(async (facultyId) => {
    if (!facultyId) {
      setHasSubmittedSelection(false);
      return false;
    }

    setSubmissionCheckLoading(true);
    setSubmissionCheckError(null);

    try {
      const { data, error } = await supabase
        .from("faculty_selections")
        .select(
          `
        id,
        semester_sessions!inner (
          semesters!inner (
            academic_sessions!inner (
              is_active
            )
          )
        )
      `,
        )
        .eq("faculty_id", facultyId)
        .eq("submission_status", "submitted")
        .eq("semester_sessions.semesters.academic_sessions.is_active", true)
        .limit(1);

      if (error) {
        throw error;
      }

      const submitted = Boolean(data?.length);

      setHasSubmittedSelection(submitted);

      return submitted;
    } catch (error) {
      console.error("Submission status check failed:", error.message);

      setSubmissionCheckError(
        "Unable to verify your submission status. Please try again.",
      );

      throw error;
    } finally {
      setSubmissionCheckLoading(false);
    }
  }, []);

  // Load Faculty Profile
  const loadProfile = useCallback(
    async (authUser) => {
      if (!authUser) {
        clearAuth();
        return null;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, employee_id, department, designation, role, account_status",
        )
        .eq("id", authUser.id)
        .maybeSingle();

      if (error || !data) {
        clearAuth();
        await supabase.auth.signOut();
        return null;
      }

      if (
        data.role !== "faculty" ||
        data.account_status !== "active" ||
        data.email?.trim().toLowerCase() !==
          authUser.email?.trim().toLowerCase()
      ) {
        clearAuth();
        await supabase.auth.signOut();
        return null;
      }

      setUser(authUser);
      setProfile(data);

      // Check whether faculty already submitted
      await checkSubmissionStatus(data.id);

      return data;
    },
    [clearAuth, checkSubmissionStatus],
  );

  // Initialize Authentication
  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          throw error;
        }

        if (mounted) {
          await loadProfile(data.session?.user ?? null);
        }
      } catch (error) {
        console.error("Session initialization failed:", error.message);

        if (mounted) {
          clearAuth();
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === "SIGNED_OUT" || !session?.user) {
        clearAuth();
        return;
      }

      if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        setTimeout(() => {
          if (mounted) {
            loadProfile(session.user).catch((error) => {
              console.error("Profile loading failed:", error.message);
            });
          }
        }, 0);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [clearAuth, loadProfile]);

  // Faculty Login
  const login = useCallback(
    async (email, password) => {
      const result = await loginFaculty(email, password);

      setUser(result.user);
      setProfile(result.profile);

      await checkSubmissionStatus(result.profile.id);

      return result;
    },
    [checkSubmissionStatus],
  );

  // Refresh Submission Status
  const refreshSubmissionStatus = useCallback(async () => {
    if (!profile?.id) {
      return false;
    }

    return await checkSubmissionStatus(profile.id);
  }, [profile?.id, checkSubmissionStatus]);

  // Faculty Logout
  const logout = useCallback(async () => {
    try {
      await logoutFaculty();
    } catch (error) {
      console.error("Logout error:", error);
      throw error;
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  // Existing Session Security
  useSessionSecurity(Boolean(user && profile), logout);

  // Context Values
  const value = {
    user,
    profile,
    loading,
    isAuthenticated: Boolean(user && profile),

    // Subject Selection Status
    hasSubmittedSelection,
    submissionCheckLoading,
    submissionCheckError,
    refreshSubmissionStatus,

    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom Auth Hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
