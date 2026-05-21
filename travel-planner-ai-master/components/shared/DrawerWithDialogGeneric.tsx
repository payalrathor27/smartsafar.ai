"use client";

import { useAuthContext } from "@/contexts/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import Image from "next/image";
import empty_cart from "@/public/empty_cart.svg";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dispatch, ReactNode, SetStateAction, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import NewPlanForm from "@/components/NewPlanForm";
import { Backpack, LockIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const CreditsDrawerWithDialog = () => {
  const { user } = useAuthContext();
  const boughtCredits = user?.credits ?? 0;
  const freeCredits = user?.freeCredits ?? 0;
  const totalCredits = freeCredits + boughtCredits;

  const dialogTriggerBtn = (
    <Button
      aria-label={`open dialog button for Credits ${totalCredits ?? 0}`}
      variant="link"
      className="text-foreground"
    >
      Credits {totalCredits}
    </Button>
  );

  return (
    <DrawerWithDialog dialogTriggerBtn={dialogTriggerBtn}>
      <CreditContent
        boughtCredits={boughtCredits}
        freeCredits={freeCredits}
        email={user?.email}
      />
    </DrawerWithDialog>
  );
};

export const GeneratePlanDrawerWithDialog = () => {
  const { user } = useAuthContext();
  const boughtCredits = user?.credits ?? 0;
  const freeCredits = user?.freeCredits ?? 0;
  const totalCredits = freeCredits + boughtCredits;
  const dialogTriggerBtn = (
    <Button
      aria-label={`open dialog button for Create Travel Plan`}
      className="bg-blue-500  hover:bg-blue-600 text-white flex gap-1 justify-center items-center"
    >
      <Backpack className="h-4 w-4" />
      <span>Create Travel Plan</span>
    </Button>
  );
  return (
    <DrawerWithDialog dialogTriggerBtn={dialogTriggerBtn}>
      {({ setOpen }) => (
        <>
          {totalCredits > 0 ? (
            <>
              <DialogHeader>
                <DialogTitle>Create Travel Plan</DialogTitle>
              </DialogHeader>
              <NewPlanForm closeModal={setOpen} />
            </>
          ) : (
            <CreditContent
              boughtCredits={boughtCredits}
              freeCredits={freeCredits}
              email={user?.email}
            />
          )}
        </>
      )}
    </DrawerWithDialog>
  );
};

const DrawerWithDialog = ({
  dialogTriggerBtn,
  children,
}: {
  dialogTriggerBtn: ReactNode;
  children:
    | React.ReactNode
    | ((props: {
        setOpen: Dispatch<SetStateAction<boolean>>;
      }) => React.ReactNode);
}) => {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const renderContent = () => {
    if (typeof children === "function") {
      return children({ setOpen });
    }
    return children;
  };

  if (isDesktop) {
    return (
      <>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>{dialogTriggerBtn}</DialogTrigger>
          <DialogContent className="max-w-xl">{renderContent()}</DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{dialogTriggerBtn}</DrawerTrigger>
      <DrawerContent className="flex flex-col gap-10 p-5">
        {renderContent()}
      </DrawerContent>
    </Drawer>
  );
};

const CreditContent = ({
  boughtCredits,
  freeCredits,
  email,
}: {
  boughtCredits: number;
  freeCredits: number;
  email: string | undefined;
}) => {
  const { refreshUser } = useAuthContext();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handlePurchase = async () => {
    setLoading(true);
    setMessage(null);
    const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
    try {
      // 1. Create Razorpay order on backend (₹80 = 5 credits)
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payments/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: 80, currency: "INR" }),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.message || "Failed to create order");

      // 2. Load Razorpay checkout.js if not already loaded
      if (!(window as any).Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement("script");
          s.src = "https://checkout.razorpay.com/v1/checkout.js";
          s.onload = () => resolve();
          s.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
          document.head.appendChild(s);
        });
      }

      // 3. Open Razorpay checkout modal
      const rzp = new (window as any).Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "SmartSafar",
        description: "5 SmartSafar Credits",
        prefill: { email: email ?? "" },
        notes: { email: email ?? "" },
        handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          try {
            const t = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
            const vRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payments/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${t}`,
              },
              body: JSON.stringify(response),
            });
            const vData = await vRes.json();
            if (!vRes.ok) throw new Error(vData.message || "Verification failed");
            await refreshUser();
            setMessage("✅ Payment verified! 5 credits added to your account.");
          } catch (err: any) {
            setMessage(`❌ Payment received but verification failed: ${err.message}`);
          }
        },
        modal: { ondismiss: () => setLoading(false) },
      });
      rzp.open();
    } catch (err: any) {
      setMessage(`❌ ${err.message ?? "Payment failed"}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {boughtCredits > 0 || freeCredits > 0 ? (
        <div className="flex gap-2 justify-between items-center p-2">
          <div className="flex flex-col gap-1 justify-center items-center p-10 rounded-lg border-2 flex-1">
            <span>Free Credits</span>
            <span className="font-bold text-7xl">{freeCredits}</span>
          </div>
          <div className="flex flex-col gap-1 justify-center items-center p-10 rounded-lg border-2 flex-1">
            <span>Bought Credits</span>
            <span className="font-bold text-7xl">{boughtCredits}</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-10 justify-center items-center">
          <h1 className="font-bold text-xl">You are out of credits!</h1>
          <Image
            alt="Empty Cart"
            src={empty_cart}
            width={300}
            height={300}
            className="bg-contain"
          />
        </div>
      )}

      {message && (
        <p className="text-sm text-center my-2 font-medium">{message}</p>
      )}

      <Button
        className={cn(
          "bg-blue-500 text-white hover:bg-blue-700 w-full",
          "flex gap-1 justify-center items-center mt-2 mb-1"
        )}
        onClick={handlePurchase}
        disabled={loading}
      >
        <LockIcon className="w-4 h-4" />
        <span>{loading ? "Processing…" : "Purchase Credits (₹80 = 5 credits)"}</span>
      </Button>
      <div className="flex gap-1 justify-end">
        <svg
          width="12"
          height="12"
          viewBox="0 0 18 20"
          fill="#3b82f6"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M7.077 6.476l-.988 3.569 5.65-3.589-3.695 13.54 3.752.004 5.457-20L7.077 6.476z"
            fill="#3b82f6"
          ></path>
          <path
            d="M1.455 14.308L0 20h7.202L10.149 8.42l-8.694 5.887z"
            fill="#072654"
          ></path>
        </svg>
        <span className="text-[10px]">Secured by Razorpay</span>
      </div>
    </div>
  );
};

export default DrawerWithDialog;
