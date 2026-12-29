
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../services/supabaseClient";
import { useAuth } from "../contexts/AuthContext";

const emptyChoices = ["", "", ""];

export default function SubjectSelection() {
  const {
    user,
    profile,
    refreshSubmissionStatus
  } = useAuth();

  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [academicSession, setAcademicSession] = useState(null);
  const [theorySubjects, setTheorySubjects] = useState([]);
  const [practicalSubjects, setPracticalSubjects] = useState([]);

  const [theoryChoices, setTheoryChoices] = useState([...emptyChoices]);
  const [practicalChoices, setPracticalChoices] = useState([...emptyChoices]);

  const [offDay, setOffDay] = useState("");
  const [comments, setComments] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // --------------------------------------------------
  // Load subjects from all visible semesters
  // --------------------------------------------------

  useEffect(() => {
    let mounted = true;

    async function loadSubjectData() {
      setLoading(true);
      setError("");

      try {
        if (
          !user?.id ||
          !profile ||
          profile.role !== "faculty" ||
          profile.account_status !== "active"
        ) {
          throw new Error(
            "Your active faculty account could not be verified."
          );
        }

        // 1. Active academic session
        const { data: sessions, error: sessionError } =
          await supabase
            .from("academic_sessions")
            .select("id, session_name")
            .eq("is_active", true);

        if (sessionError) throw sessionError;

        if (!sessions?.length) {
          throw new Error(
            "No active academic session is available."
          );
        }

        if (sessions.length !== 1) {
          throw new Error(
            "Multiple active academic sessions found. Contact the administrator."
          );
        }

        const activeSession = sessions[0];

        if (!mounted) return;

        setAcademicSession(activeSession);

        // 2. All visible semesters
        const { data: semesters, error: semesterError } =
          await supabase
            .from("semesters")
            .select("id, semester_number, semester_name")
            .eq("academic_session_id", activeSession.id)
            .eq("is_visible", true)
            .order("semester_number", { ascending: true });

        if (semesterError) throw semesterError;

        if (!semesters?.length) {
          throw new Error("No visible semesters are available.");
        }

        const semesterIds = semesters.map(
          (item) => item.id
        );

        // 3. All visible and open semester sessions
        const {
          data: semesterSessions,
          error: sessionError2
        } = await supabase
          .from("semester_sessions")
          .select(
            "id, semester_id, session_type, selection_starts_at, selection_ends_at"
          )
          .in("semester_id", semesterIds)
          .eq("is_visible", true)
          .eq("selection_open", true)
          .order("display_order");

        if (sessionError2) throw sessionError2;

        const now = Date.now();

        const openSessions = (semesterSessions || []).filter(
          (item) => {
            const startsAt = item.selection_starts_at
              ? new Date(item.selection_starts_at).getTime()
              : null;

            const endsAt = item.selection_ends_at
              ? new Date(item.selection_ends_at).getTime()
              : null;

            return (
              (startsAt === null || now >= startsAt) &&
              (endsAt === null || now <= endsAt)
            );
          }
        );

        if (!openSessions.length) {
          throw new Error(
            "Subject selection is currently unavailable."
          );
        }

        const sessionIds = openSessions.map(
          (item) => item.id
        );

        // 4. Fetch active and visible subjects
        const { data: subjects, error: subjectError } =
          await supabase
            .from("subjects")
            .select(
              "id, semester_session_id, subject_code, subject_name, subject_type, credits"
            )
            .in("semester_session_id", sessionIds)
            .eq("is_visible", true)
            .eq("is_active", true)
            .order("display_order");

        if (subjectError) throw subjectError;

        // 5. Map semester and session information
        const semesterById = new Map(
          semesters.map((semester) => [
            semester.id,
            semester
          ])
        );

        const sessionById = new Map(
          openSessions.map((session) => [
            session.id,
            session
          ])
        );

        const theory = [];
        const practical = [];

        (subjects || []).forEach((subject) => {
          const semesterSession = sessionById.get(
            subject.semester_session_id
          );

          if (!semesterSession) return;

          const sessionType = semesterSession.session_type
            ?.trim()
            .toLowerCase();

          const semester = semesterById.get(
            semesterSession.semester_id
          );

          if (!semester) return;

          const option = {
            ...subject,
            semesterName: semester.semester_name,
            semesterNumber: Number(semester.semester_number),
            label: `${subject.subject_code} - ${subject.subject_name} (${semester.semester_name})`
          };

          if (sessionType === "theory") {
            theory.push(option);
          } else if (
            sessionType === "practical" ||
            sessionType === "lab"
          ) {
            practical.push(option);
          }
        });

        // 6. Sort subjects semester-wise
        const sortBySemester = (a, b) =>
          a.semesterNumber - b.semesterNumber;

        const sortedTheory = [...theory].sort(sortBySemester);
        const sortedPractical = [...practical].sort(sortBySemester);

        if (!mounted) return;

        setTheorySubjects(sortedTheory);
        setPracticalSubjects(sortedPractical);

        if (
          sortedTheory.length < 3 ||
          sortedPractical.length < 3
        ) {
          setError(
            `Not enough subjects available. Found ${sortedTheory.length} theory and ${sortedPractical.length} practical subjects.`
          );
        }

      } catch (err) {
        console.error("Subject loading error:", err);

        if (mounted) {
          setError(
            err.message || "Unable to load subjects."
          );
        }

      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadSubjectData();

    return () => {
      mounted = false;
    };

  }, [
    user?.id,
    profile?.role,
    profile?.account_status
  ]);

  // --------------------------------------------------
  // Selected subjects
  // --------------------------------------------------

  const selectedTheory = useMemo(
    () => theoryChoices.filter(Boolean),
    [theoryChoices]
  );

  const selectedPractical = useMemo(
    () => practicalChoices.filter(Boolean),
    [practicalChoices]
  );

  // --------------------------------------------------
  // Update choices
  // --------------------------------------------------

  function updateChoice(type, index, value) {
    if (submitted || submitting) return;

    if (type === "theory") {
      setTheoryChoices((previous) =>
        previous.map((item, i) =>
          i === index ? value : item
        )
      );
    } else {
      setPracticalChoices((previous) =>
        previous.map((item, i) =>
          i === index ? value : item
        )
      );
    }

    setError("");
    setSuccess("");
  }

  // --------------------------------------------------
  // Prevent duplicate selections
  // --------------------------------------------------

  function getAvailableSubjects(
    subjects,
    choices,
    currentIndex
  ) {
    const selectedElsewhere = choices.filter(
      (value, index) =>
        value && index !== currentIndex
    );

    return subjects.filter(
      (subject) =>
        !selectedElsewhere.includes(subject.id)
    );
  }

  // --------------------------------------------------
  // Validate form
  // --------------------------------------------------

  function validateForm() {
    if (!user?.id || !profile) {
      return "Faculty authentication information is unavailable.";
    }

    if (
      profile.role !== "faculty" ||
      profile.account_status !== "active"
    ) {
      return "Your faculty account is not active.";
    }

    if (!academicSession?.id) {
      return "No active academic session is available.";
    }

    if (!offDay) {
      return "Please select your desired off day.";
    }

    if (selectedTheory.length !== 3) {
      return "Please select exactly three theory subjects.";
    }

    if (selectedPractical.length !== 3) {
      return "Please select exactly three practical/lab subjects.";
    }

    if (
      new Set(selectedTheory).size !== 3 ||
      new Set(selectedPractical).size !== 3
    ) {
      return "Duplicate subject selections are not allowed.";
    }

    const availableTheoryIds = new Set(
      theorySubjects.map((subject) => subject.id)
    );

    const availablePracticalIds = new Set(
      practicalSubjects.map((subject) => subject.id)
    );

    if (
      !selectedTheory.every((id) =>
        availableTheoryIds.has(id)
      )
    ) {
      return "A selected theory subject is no longer available.";
    }

    if (
      !selectedPractical.every((id) =>
        availablePracticalIds.has(id)
      )
    ) {
      return "A selected practical subject is no longer available.";
    }

    return "";
  }

  // --------------------------------------------------
  // Submit to Supabase
  // --------------------------------------------------

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting || submitted) return;

    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);

    try {
      const selectedSubjects = [
        ...theoryChoices.map((subjectId, index) => ({
          subject_id: subjectId,
          preference_order: index + 1
        })),

        ...practicalChoices.map((subjectId, index) => ({
          subject_id: subjectId,
          preference_order: index + 1
        }))
      ];

      const { data, error: submitError } =
        await supabase.rpc(
          "submit_faculty_subject_selection",
          {
            p_desired_off_day: offDay,
            p_comments: comments.trim() || null,
            p_subjects: selectedSubjects
          }
        );

      if (submitError) {
        throw submitError;
      }

      setSubmitted(true);

      setSuccess(
        data?.message ||
        "Your subject selection has been submitted successfully."
      );

      // Refresh submission status
      try {
        await refreshSubmissionStatus();

      } catch (refreshError) {
        console.error(
          "Submission status refresh failed:",
          refreshError
        );
      }

      // Redirect to My Selections
      navigate("/my-selections", {
        replace: true
      });

    } catch (err) {
      console.error(
        "Subject submission error:",
        err
      );

      setError(
        err.message ||
        "Unable to submit your selection. Please try again."
      );

    } finally {
      setSubmitting(false);
    }
  }

  // --------------------------------------------------
  // Clear form
  // --------------------------------------------------

  function handleClear() {
    if (submitting || submitted) return;

    setTheoryChoices([...emptyChoices]);
    setPracticalChoices([...emptyChoices]);
    setOffDay("");
    setComments("");
    setError("");
    setSuccess("");
  }

  // --------------------------------------------------
  // Loading screen
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="selection-loading">
        Loading available subjects...
      </div>
    );
  }

  // --------------------------------------------------
  // Main UI
  // --------------------------------------------------

  return (
    <div className="subject-selection-page">

      <div className="selection-header">
        <div>
          <h1>Subject Selection</h1>

          <p>
            Select your preferred teaching subjects for the active session.
          </p>
        </div>
      </div>

      {error && (
        <div
          className="selection-message error-message"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          className="selection-message success-message"
          role="status"
        >
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit}>

        {/* Faculty Information */}

        <section className="selection-card">
          <h2>Faculty Information</h2>

          <div className="faculty-info-grid">

            <div className="form-field">
              <label>Faculty Name</label>
              <input
                value={profile?.full_name || ""}
                readOnly
              />
            </div>

            <div className="form-field">
              <label>Department</label>
              <input
                value={profile?.department || ""}
                readOnly
              />
            </div>

            <div className="form-field">
              <label>Designation</label>
              <input
                value={profile?.designation || ""}
                readOnly
              />
            </div>

          </div>
        </section>

        {/* Desired Off Day */}

        <section className="selection-card">
          <h2>Desired Off Day</h2>

          <div className="off-day-options">

            {["Saturday", "Monday"].map((day) => (
              <label
                key={day}
                className="off-day-option"
              >
                <input
                  type="radio"
                  name="offDay"
                  value={day}
                  checked={offDay === day}
                  disabled={submitted || submitting}
                  onChange={(event) => {
                    setOffDay(event.target.value);
                    setError("");
                  }}
                />

                <span>{day}</span>
              </label>
            ))}

          </div>
        </section>

        {/* Theory Subjects */}

        <section className="selection-card">

          <div className="section-heading">
            <div>
              <h2>Theory Subjects</h2>

              <p>
                Select exactly three different theory subjects across Semester 2, 4, 6 and 8.
              </p>
            </div>

            <span className="selection-count">
              {selectedTheory.length}/3
            </span>
          </div>

          {theoryChoices.map((choice, index) => (
            <div
              className="form-field subject-field"
              key={`theory-${index}`}
            >
              <label>
                Theory Preference {index + 1}
              </label>

              <select
                value={choice}
                disabled={submitted || submitting}
                onChange={(event) =>
                  updateChoice(
                    "theory",
                    index,
                    event.target.value
                  )
                }
              >
                <option value="">
                  Select a theory subject
                </option>

                {getAvailableSubjects(
                  theorySubjects,
                  theoryChoices,
                  index
                ).map((subject) => (
                  <option
                    key={subject.id}
                    value={subject.id}
                  >
                    {subject.label}
                  </option>
                ))}

              </select>
            </div>
          ))}

          {theorySubjects.length === 0 && (
            <p className="selection-help">
              No theory subjects are currently available.
            </p>
          )}

        </section>

        {/* Practical Subjects */}

        <section className="selection-card">

          <div className="section-heading">
            <div>
              <h2>Practical / Lab Subjects</h2>

              <p>
                Select exactly three different practical/lab subjects across Semester 2, 4, 6 and 8.
              </p>
            </div>

            <span className="selection-count">
              {selectedPractical.length}/3
            </span>
          </div>

          {practicalChoices.map((choice, index) => (
            <div
              className="form-field subject-field"
              key={`practical-${index}`}
            >
              <label>
                Practical Preference {index + 1}
              </label>

              <select
                value={choice}
                disabled={submitted || submitting}
                onChange={(event) =>
                  updateChoice(
                    "practical",
                    index,
                    event.target.value
                  )
                }
              >
                <option value="">
                  Select a practical subject
                </option>

                {getAvailableSubjects(
                  practicalSubjects,
                  practicalChoices,
                  index
                ).map((subject) => (
                  <option
                    key={subject.id}
                    value={subject.id}
                  >
                    {subject.label}
                  </option>
                ))}

              </select>
            </div>
          ))}

          {practicalSubjects.length === 0 && (
            <p className="selection-help">
              No practical subjects are currently available.
            </p>
          )}

        </section>

        {/* Additional Comments */}

        <section className="selection-card">
          <h2>Additional Comments</h2>

          <div className="form-field">
            <label>Comments (Optional)</label>

            <textarea
              rows={4}
              value={comments}
              disabled={submitted || submitting}
              onChange={(event) =>
                setComments(event.target.value)
              }
              placeholder="Enter any additional comments..."
              maxLength={1000}
            />
          </div>
        </section>

        {/* Action Buttons */}

        <div className="selection-actions">

          <button
            type="button"
            className="secondary-button"
            disabled={submitting || submitted}
            onClick={handleClear}
          >
            Clear Form
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={
              submitting ||
              submitted ||
              theorySubjects.length < 3 ||
              practicalSubjects.length < 3
            }
          >
            {submitting
              ? "Submitting..."
              : submitted
                ? "Selection Submitted"
                : "Submit Selection"}
          </button>

        </div>

      </form>
    </div>
  );
}
