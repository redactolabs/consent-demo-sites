import { Navigate, Route, Routes } from "react-router-dom";

import { RequireSession } from "./components/RequireSession";
import { Dashboard } from "./pages/Dashboard";
import { Home } from "./pages/Home";
import { SignUp } from "./pages/SignUp";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/signup" element={<SignUp />} />
      <Route
        path="/dashboard"
        element={<RequireSession>{(session) => <Dashboard session={session} />}</RequireSession>}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
