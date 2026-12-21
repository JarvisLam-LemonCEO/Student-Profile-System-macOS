import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSchool } from "../context/SchoolContext";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isReady } = useAuth();
  const { isLoaded } = useSchool();

  if (!isReady || (window.studentProfileDesktop && isAuthenticated && !isLoaded)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="text-slate-600">Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}