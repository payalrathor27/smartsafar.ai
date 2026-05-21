"use client";

import { useState } from "react";
import { useAuthContext } from "@/contexts/AuthContext";
import AuthModal from "@/components/auth/AuthModal";
import { Loading } from "@/components/shared/Loading";
import { cn } from "@/lib/utils";
import { ThemeDropdown } from "@/components/ThemeDropdown";
import FeedbackSheet from "@/components/common/FeedbackSheet";
import Logo from "@/components/common/Logo";
import { CreditsDrawerWithDialog } from "@/components/shared/DrawerWithDialogGeneric";
import Link from "next/link";
import MobileMenu from "@/app/community-plans/MobileMenu";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User } from "lucide-react";

const Header = () => {
  const { isAuthenticated, isLoading, user, logout } = useAuthContext();
  const [showAuth, setShowAuth] = useState(false);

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
          <ul className="hidden md:flex gap-6 items-center text-sm">
            <li className="hover:underline hover:underline-offset-4 cursor-pointer">
              <Link href="/">Home</Link>
            </li>
            {isAuthenticated && (
              <li className="hover:underline hover:underline-offset-4 cursor-pointer">
                <Link href="/dashboard">Dashboard</Link>
              </li>
            )}
          </ul>
          <div className="flex gap-2 justify-end items-center flex-1">
            {isLoading ? (
              <Loading />
            ) : isAuthenticated ? (
              <div className="flex justify-center items-center gap-2">
                <CreditsDrawerWithDialog />
                <FeedbackSheet />
                <ThemeDropdown />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <User className="h-5 w-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem disabled className="text-sm text-muted-foreground">
                      {user?.email}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={logout}>Sign out</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <>
                <ThemeDropdown />
                <Button variant="outline" onClick={() => setShowAuth(true)}>
                  Sign In
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>
      <AuthModal open={showAuth} onClose={() => setShowAuth(false)} />
    </header>
  );
};

export default Header;
