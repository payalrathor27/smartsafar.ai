import { usePathname, useRouter } from "next/navigation";
import { useAuthContext } from "@/contexts/AuthContext";
import { useState } from "react";
import AuthModal from "@/components/auth/AuthModal";

const DASHBOARD_URL = "/dashboard";

const useAuth = () => {
  const { isAuthenticated, isLoading } = useAuthContext();
  const pathname = usePathname();
  const router = useRouter();

  const isCurrentPathDashboard = pathname === DASHBOARD_URL;
  const isCurrentPathHome = pathname === "/";

  const [showAuthModal, setShowAuthModal] = useState(false);

  const openSignInPopupOrDirect = () => {
    if (isLoading) return;
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    router.push("/dashboard");
  };

  return {
    isCurrentPathDashboard,
    isCurrentPathHome,
    openSignInPopupOrDirect,
    isAuthenticated,
    showAuthModal,
    setShowAuthModal,
  };
};

export default useAuth;
