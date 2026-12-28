
import { useAuth } from "../contexts/AuthContext";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ClipboardList,
  UserRound,
  CalendarDays,
  ArrowRight,
  GraduationCap,
  CheckCircle2
} from "lucide-react";

export default function Dashboard() {
  const {
    profile,
    hasSubmittedSelection,
    submissionCheckLoading,
    submissionCheckError
  } = useAuth();

  const quickLinks = [
    ...(!hasSubmittedSelection &&
      !submissionCheckLoading &&
      !submissionCheckError
      ? [
          {
            title: "Subject Selection",
            description: "Choose your preferred theory and practical subjects.",
            icon: BookOpen,
            link: "/subject-selection",
            action: "Select Subjects"
          }
        ]
      : []),

    {
      title: "My Selections",
      description: "View your submitted subject preferences.",
      icon: ClipboardList,
      link: "/my-selections",
      action: "View Selections"
    },
    {
      title: "My Profile",
      description: "View your faculty account information.",
      icon: UserRound,
      link: "/profile",
      action: "View Profile"
    }
  ];

  const canSelectSubjects =
    !hasSubmittedSelection &&
    !submissionCheckLoading &&
    !submissionCheckError;

  return (
    <main className="dashboard-page">

      {/* Welcome Section */}
      <section className="dashboard-welcome">
        <div className="welcome-content">
          <span className="welcome-label">FACULTY PORTAL</span>

          <h1>
            Welcome back, {profile?.full_name || "Faculty"}!
          </h1>

          <p>
            Manage your academic subject preferences and faculty information
            from your dashboard.
          </p>
        </div>

        <div className="welcome-icon">
          <GraduationCap size={66} strokeWidth={1.4} />
        </div>
      </section>

      {/* Faculty Information */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Faculty Information</h2>
            <p>Your registered faculty details</p>
          </div>
          <UserRound size={22} />
        </div>

        <div className="faculty-details-grid">
          <div className="faculty-detail-card">
            <span>Faculty Name</span>
            <h3>{profile?.full_name || "Not provided"}</h3>
          </div>

          <div className="faculty-detail-card">
            <span>Email Address</span>
            <h3>{profile?.email || "Not provided"}</h3>
          </div>

          <div className="faculty-detail-card">
            <span>Department</span>
            <h3>{profile?.department || "Not provided"}</h3>
          </div>

          <div className="faculty-detail-card">
            <span>Designation</span>
            <h3>{profile?.designation || "Not provided"}</h3>
          </div>
        </div>
      </section>

      {/* Quick Access */}
      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>Quick Access</h2>
            <p>Access your faculty portal services</p>
          </div>
        </div>

        <div className="dashboard-quick-grid">
          {quickLinks.map((item) => {
            const Icon = item.icon;

            return (
              <div className="dashboard-action-card" key={item.title}>
                <div className="action-icon">
                  <Icon size={25} />
                </div>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

                <Link to={item.link} className="dashboard-action-link">
                  {item.action}
                  <ArrowRight size={17} />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Subject Selection Reminder */}
      {canSelectSubjects && (
        <section className="dashboard-reminder">
          <div className="reminder-icon">
            <CalendarDays size={25} />
          </div>

          <div className="reminder-content">
            <h3>Subject Selection</h3>
            <p>
              Complete your subject preferences by selecting three theory
              and three practical/lab subjects.
            </p>
          </div>

          <Link to="/subject-selection" className="reminder-button">
            Get Started
            <ArrowRight size={17} />
          </Link>
        </section>
      )}

    </main>
  );
}
