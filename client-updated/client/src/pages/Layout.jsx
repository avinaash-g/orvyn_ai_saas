import { Outlet } from "react-router-dom";
import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { SignIn, useUser, useAuth } from "@clerk/clerk-react";
import { setupAxiosInterceptors } from "../api/client";

export default function Layout() {
  const [sidebar, setSidebar] = useState(false);
  const { user, isLoaded } = useUser();
  const { getToken, isSignedIn } = useAuth();

  useEffect(() => {
    if (isSignedIn && getToken) {
      setupAxiosInterceptors(getToken);
    }
  }, [isSignedIn, getToken]);

  // The design system is light-only; make sure no stale dark class lingers.
  useEffect(() => {
    document.documentElement.classList.remove('dark', 'light');
    localStorage.removeItem('theme');
  }, []);

  if (!isLoaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return user ? (
    <div className="flex h-screen overflow-hidden bg-canvas text-heading">
      <Sidebar sidebar={sidebar} setSidebar={setSidebar} />

      <div className="flex min-w-0 flex-1 flex-col md:ml-64">
        <Navbar sidebar={sidebar} setSidebar={setSidebar} />

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  ) : (
    <div className="flex h-screen items-center justify-center bg-canvas">
      <SignIn />
    </div>
  );
}