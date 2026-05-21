"use client";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { accessApi } from "@/lib/api";
import { getDisplayName } from "@/lib/utils";
import { useEffect, useState, useTransition } from "react";

const PendingInvites = ({ planId }: { planId: string }) => {
  const [invites, setInvites] = useState<any[]>([]);
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    accessApi.getInvites(planId).then(setInvites).catch(() => {});
  }, [planId]);

  if (!invites || invites.length == 0) return null;

  const revokeEmailInvite = async (id: string, email: string) => {
    try {
      startTransition(async () => {
        await accessApi.revokeInvite(id);
        setInvites((inv) => inv.filter((i) => i._id !== id));
      });
      toast({
        variant: "default",
        description: `Invite to ${email} has been revoked.`,
      });
    } catch (error) {
      toast({ title: "Error", description: "Something went wrong" });
    }
  };

  return (
    <div className="mt-5">
      <div className="mb-2 font-bold text-sm">Pending Invites</div>
      <div className="flex flex-col gap-3 max-w-lg">
        {invites.map((invite) => (
          <div
            key={invite._id}
            className="px-5 py-2 
                        border border-solid border-border 
                        shadow-sm rounded-md
                        flex gap-5 justify-between items-center"
          >
            <span className="text-sm text-muted-foreground">
              {getDisplayName(
                invite.firstName,
                invite?.lastName,
                invite?.email
              )}
            </span>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => revokeEmailInvite(invite._id, invite.email)}
              disabled={isPending}
            >
              Revoke
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PendingInvites;
