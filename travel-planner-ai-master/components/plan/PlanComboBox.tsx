"use client";

import * as React from "react";
import { ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useEffect, useState } from "react";
import { planApi } from "@/lib/api";
import { useParams, usePathname, useRouter } from "next/navigation";

export default function PlanComboBox() {
  const [open, setOpen] = React.useState(false);
  const [plans, setPlans] = useState<any[]>([]);

  const pathname = usePathname();
  const router = useRouter();
  const { planId } = useParams<{ planId: string }>();

  useEffect(() => {
    planApi.getAll().then(setPlans).catch(() => {});
  }, []);

  if (!plans || plans.length === 0) return null;

  const getDisplayTitle = () => {
    const label =
      plans?.find((plan) => plan._id === planId)?.nameoftheplace ??
      "Select Plan";
    return label;
  };

  return (
    <div className="sm:flex hidden">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-[300px] justify-between"
            size="sm"
          >
            <span className="max-w-[90%] text-ellipsis overflow-hidden">
              {getDisplayTitle()}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0">
          <Command>
            <CommandInput placeholder="Select Travel Plan..." />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup>
                {plans.map((plan) => (
                  <CommandItem
                    key={plan._id}
                    value={plan._id}
                    onSelect={(currentValue) => {
                      setOpen(false);
                      let updatedUrl = pathname.replace(
                        /\/plans\/[^\/]+/,
                        "/plans/" + plan._id
                      );
                      if (
                        pathname.includes("join") ||
                        pathname.includes("community-plan")
                      ) {
                        updatedUrl = `/plans/${plan._id}/plan`;
                      }
                      router.push(updatedUrl);
                    }}
                    className="cursor-pointer"
                  >
                    {plan.nameoftheplace}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
