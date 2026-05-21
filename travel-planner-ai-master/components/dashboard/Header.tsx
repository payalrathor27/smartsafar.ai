"use client";

import { useAuthContext } from "@/contexts/AuthContext";
import { AuthModal } from "@/components/auth/AuthModal";
import { useState } from "react";
import { Button } from "@/components/ui/button";

import { Loading } from "@/components/shared/Loading";
import { cn } from "@/lib/utils";
import { ThemeDropdown } from "@/components/ThemeDropdown";
import FeedbackSheet from "@/components/common/FeedbackSheet";
import Logo from "@/components/common/Logo";
import MobileMenu from "@/components/dashboard/MobileMenu";
import { CreditsDrawerWithDialog } from "@/components/shared/DrawerWithDialogGeneric";
import Link from "next/link";
import { LogOut } from "lucide-react";

const Header = () => {
  const { isAuthenticated, isLoading, logout } = useAuthContext();
  const [showAuthModal, setShowAuthModal] = useState(false);

  return (
    <header
      className={cn(
        "w-full border-b bottom-2 border-border/40 z-50 sticky top-0",
        "bg-background backdrop-blur supports-[backdrop-filter]:bg-background/60"
      )}
    >
      <nav className="lg:px-20 px-5 py-3 mx-auto">
        <div className="flex justify-evenly w-full">
          <Logo />
          <div className="md:hidden flex gap-6 flex-1">
            <MobileMenu />
          </div>
          <div className="flex gap-4 justify-end items-center flex-1">
            {isLoading && <Loading />}
            {!isLoading && !isAuthenticated && (
              <>
                <ThemeDropdown />
                <Button variant="outline" size="sm" onClick={() => setShowAuthModal(true)}>Sign In</Button>
                <AuthModal open={showAuthModal} onClose={() => setShowAuthModal(false)} />
              </>
            )}
            {!isLoading && isAuthenticated && (
              <div className="flex justify-center items-center gap-2">
                <Link href="community-plans" className="whitespace-nowrap hidden md:block hover:underline cursor-pointer hover:underline-offset-4 text-foreground text-sm" scroll>
                  Community Plans
                </Link>
                <CreditsDrawerWithDialog />
                <FeedbackSheet />
                <ThemeDropdown />
                <Button variant="ghost" size="icon" onClick={logout}><LogOut className="h-4 w-4" /></Button>
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Header;
