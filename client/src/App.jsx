import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import AuthModal from "./components/AuthModal";
import Navbar from "./components/Navbar";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AdminPage from "./pages/AdminPage";
import AuthLandingPage from "./pages/AuthLandingPage";
import EventDetailPage from "./pages/EventDetailPage";
import HomePage from "./pages/HomePage";

function AppShell() {
  const { user, loading } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [showNoticesOnly, setShowNoticesOnly] = useState(false);
  const navigate = useNavigate();

  const handleOpenNotices = () => {
    setShowNoticesOnly(true);
    navigate("/");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#FF385C] border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<AuthLandingPage />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#222222]">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenNotices={handleOpenNotices}
      />
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              searchQuery={searchQuery}
              showNoticesOnly={showNoticesOnly}
              setShowNoticesOnly={setShowNoticesOnly}
            />
          }
        />
        <Route path="/events/:id" element={<EventDetailPage />} />
        <Route
          path="/admin"
          element={user.role === "admin" ? <AdminPage /> : <Navigate to="/" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
