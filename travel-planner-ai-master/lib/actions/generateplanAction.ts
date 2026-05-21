"use server";
import { formSchemaType } from "@/components/NewPlanForm";
import { redirect } from "next/navigation";
import { differenceInDays } from "date-fns";
import { planApi } from "@/lib/api";

export async function generatePlanAction(formData: formSchemaType) {
  const { placeName, activityPreferences, datesOfTravel, companion } = formData;

  const noOfDays = (differenceInDays(datesOfTravel.to, datesOfTravel.from) + 1).toString();

  const result = await planApi.create({
    placeName,
    noOfDays,
    activityPreferences,
    fromDate: datesOfTravel.from.getTime(),
    toDate: datesOfTravel.to.getTime(),
    companion,
    isGeneratedUsingAI: true,
  });

  const planId: string | null = result?.planId ?? null;

  if (planId === null) return null;

  redirect(`/plans/${planId}/plan?isNewPlan=true`);
}
