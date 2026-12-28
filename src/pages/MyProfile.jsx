
import { useAuth } from "../contexts/AuthContext";

export default function MyProfile() {
  const { profile } = useAuth();

  return (
    <main className="dashboard-page">
      <h1>My Profile</h1>

      <p><strong>Name:</strong> {profile?.full_name || "Not provided"}</p>
      <p><strong>Email:</strong> {profile?.email || "Not provided"}</p>
      <p><strong>Department:</strong> {profile?.department || "Not provided"}</p>
      <p><strong>Designation:</strong> {profile?.designation || "Not provided"}</p>
    </main>
  );
}
