import { useEffect, useMemo, useState } from "react";
import { supabase } from "../services/supabaseClient";
import { useAuth } from "../contexts/AuthContext";

function SubjectList({ title, subjects }) {
  return (
    <section className="selection-card">
      <h2>{title}</h2>

      {subjects.length === 0 ? (
        <p>No subjects found.</p>
      ) : (
        <div className="selection-subject-list">
          {subjects.map((item, index) => (
            <div className="selection-subject-item" key={item.id}>
              <span>{index + 1}.</span>

              <strong>
                {item.subjects?.subject_code || "N/A"} -{" "}
                {item.subjects?.subject_name || "Unknown Subject"}
              </strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function MySelections() {
  const { profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selections, setSelections] = useState([]);
  const [preference, setPreference] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function loadSelections() {
      if (!profile?.id) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const [selectionResult, preferenceResult] = await Promise.all([
          // Fetch submitted selections and their subjects
          supabase
            .from("faculty_selections")
            .select(
              `
              id,
              submission_status,
              submitted_at,
              semester_sessions (
                session_type
              ),
              faculty_selection_items (
                id,
                preference_order,
                subjects (
                  subject_code,
                  subject_name
                )
              )
            `,
            )
            .eq("faculty_id", profile.id)
            .eq("submission_status", "submitted")
            .order("submitted_at", { ascending: false }),

          // Fetch the faculty member's preferences
          supabase
            .from("faculty_selection_preferences")
            .select(
              `
              desired_off_day,
              comments,
              created_at
            `,
            )
            .eq("faculty_id", profile.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);

        if (selectionResult.error) {
          throw selectionResult.error;
        }

        if (preferenceResult.error) {
          throw preferenceResult.error;
        }

        if (!mounted) return;

        setSelections(selectionResult.data || []);
        setPreference(preferenceResult.data || null);
      } catch (err) {
        console.error("Unable to load faculty selections:", err);

        if (mounted) {
          setError(err.message || "Unable to load your submitted selections.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadSelections();

    return () => {
      mounted = false;
    };
  }, [profile?.id]);

  // Combine and sort subjects by preference order
  const { theorySubjects, practicalSubjects } = useMemo(() => {
    const theory = [];
    const practical = [];

    selections.forEach((selection) => {
      const sessionType =
        selection.semester_sessions?.session_type?.toLowerCase();

      const items = selection.faculty_selection_items || [];

      if (sessionType === "theory") {
        theory.push(...items);
      }

      if (["practical", "lab"].includes(sessionType)) {
        practical.push(...items);
      }
    });

    const sortSubjects = (items) =>
      [...items].sort(
        (a, b) => (a.preference_order ?? 0) - (b.preference_order ?? 0),
      );

    return {
      theorySubjects: sortSubjects(theory),
      practicalSubjects: sortSubjects(practical),
    };
  }, [selections]);

  // Find the latest submission date
  const submittedAt = useMemo(() => {
    const dates = selections
      .map((selection) => selection.submitted_at)
      .filter(Boolean)
      .map((date) => new Date(date).getTime());

    if (dates.length === 0) return null;

    return new Date(Math.max(...dates));
  }, [selections]);

  // Loading state
  if (loading) {
    return (
      <main className="dashboard-page">
        <h1>My Selections</h1>
        <p>Loading your submitted selections...</p>
      </main>
    );
  }

  // Error state
  if (error) {
    return (
      <main className="dashboard-page">
        <h1>My Selections</h1>

        <section className="selection-card">
          <h2>Unable to Load Selections</h2>
          <p style={{ color: "#dc2626" }}>{error}</p>
          <button onClick={() => window.location.reload()}>Try Again</button>
        </section>
      </main>
    );
  }

  // No submission state
  if (selections.length === 0) {
    return (
      <main className="dashboard-page">
        <h1>My Selections</h1>
        <p>View your submitted subject selections here.</p>

        <section className="selection-card">
          <h2>No Submission Found</h2>
          <p>You have not submitted your subject selection yet.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard-page">
      <h1>My Selections</h1>
      <p>View your submitted subject selections here.</p>

      {/* Submission Details */}
      <section className="selection-card">
        <h2>Submission Details</h2>

        <p>
          <strong>Status:</strong>{" "}
          <span style={{ color: "#16a34a", fontWeight: 600 }}>Submitted</span>
        </p>

        {submittedAt && (
          <p>
            <strong>Submitted On:</strong>{" "}
            {submittedAt.toLocaleString("en-IN", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            })}
          </p>
        )}

        <p>
          <strong>Desired Off Day:</strong>{" "}
          {preference?.desired_off_day || "Not available"}
        </p>

        <p>
          <strong>Additional Comments:</strong>{" "}
          {preference?.comments?.trim() || "No additional comments"}
        </p>
      </section>

      {/* Theory Subjects */}
      <SubjectList title="Theory Subjects" subjects={theorySubjects} />

      {/* Practical Subjects */}
      <SubjectList
        title="Practical / Lab Subjects"
        subjects={practicalSubjects}
      />
    </main>
  );
}
