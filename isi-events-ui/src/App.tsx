import { useState } from "react";
import "./App.css";
import LoginPage from "./components/LoginPage";
import ParticipantDashboard  from "./components/participant/participantDashboard";
import OrganizerWorkspace from "./components/organizer/organizerWorkspace";
import  AdminDashboard from "./components/admin/adminDashboard";
import type { User } from "./models/user";

export type ActiveRole = "PARTICIPANT" | "ORGANIZER" | "ADMIN";

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeRole, setActiveRole] = useState<ActiveRole | null>(null);

  const handleLogin = (user: User, role: ActiveRole) => {
    setCurrentUser(user);
    setActiveRole(role);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveRole(null);
  };

  if (!currentUser || !activeRole) {
    return <LoginPage onLogin={handleLogin} />;
  }

  switch (activeRole) {
    case "PARTICIPANT":
      return <ParticipantDashboard user={currentUser} onLogout={handleLogout} />;
    case "ORGANIZER":
      return <OrganizerWorkspace user={currentUser} onLogout={handleLogout} />;
    case "ADMIN":
      return <AdminDashboard user={currentUser} onLogout={handleLogout} />;
  }
}

export default App;