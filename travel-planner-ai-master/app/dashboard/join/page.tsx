"use client";

import { useToast } from "@/components/ui/use-toast";
import { accessApi } from "@/lib/api";
import { useAuthContext } from "@/contexts/AuthContext";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import joinNow from "@/public/join-now.svg";

const Join = () => {
  const { isAuthenticated, isLoading } = useAuthContext();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { toast } = useToast();

  useEffect(() => {
    if (isLoading || !token) return;

    if (!isAuthenticated) {
      router.push("/");
      return;
    }

    const callGrantAccess = async () => {
      try {
        const result = await accessApi.joinByToken(token);
        router.push(`/plans/${result.planId}/plan`);
      } catch (error: any) {
        toast({
          title: "Error",
          description: error?.message ?? "Invalid or expired token",
        });
      }
    };

    callGrantAccess();
  }, [isLoading, isAuthenticated, token]);

  return (
    <div className="w-full h-full flex flex-1 justify-center items-center">
      <div className="flex flex-col justify-center items-center gap-5 bg-muted rounded-full p-10 shadow-">
        <Image
          alt="Joining the plan image"
          src={joinNow}
          width={300}
          height={300}
          className="bg-contain"
        />
        <h2 className="text-foreground animate-pulse font-bold text-lg">
          Joining the Plan...
        </h2>
      </div>
    </div>
  );
};

export default Join;
