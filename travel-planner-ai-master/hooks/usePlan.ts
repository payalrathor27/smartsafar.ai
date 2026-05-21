import { useEffect, useState } from "react";
import { planApi } from "@/lib/api";

type PlanData = {
  _id: string;
  userId: string;
  isGeneratedUsingAI: boolean;
  nameoftheplace: string;
  userPrompt: string;
  abouttheplace: string;
  adventuresactivitiestodo: string[];
  topplacestovisit: Array<{ name: string; coordinates: { lat: number; lng: number } }>;
  packingchecklist: string[];
  localcuisinerecommendations: string[];
  besttimetovisit: string;
  itinerary: unknown[];
  contentGenerationState: {
    imagination: boolean;
    abouttheplace: boolean;
    adventuresactivitiestodo: boolean;
    topplacestovisit: boolean;
    itinerary: boolean;
    localcuisinerecommendations: boolean;
    packingchecklist: boolean;
    besttimetovisit: boolean;
  };
  imageUrl?: string;
  isSharedPlan: boolean;
  activityPreferences?: string[];
  companion?: string;
  fromDate?: number;
  toDate?: number;
  isPublished?: boolean;
};

const usePlan = (planId: string, isNewPlan: boolean, isPublic: boolean) => {
  const [plan, setPlan] = useState<PlanData | null | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!planId) return;

    let polling: ReturnType<typeof setInterval> | null = null;

    const fetchPlan = async () => {
      try {
        const data = isPublic
          ? await planApi.getPublic(planId)
          : await planApi.getOne(planId);
        setPlan(data);

        // If AI plan is still generating, poll until complete
        if (
          data.isGeneratedUsingAI &&
          isNewPlan &&
          Object.values(data.contentGenerationState).some((v) => v === false)
        ) {
          if (!polling) {
            polling = setInterval(fetchPlan, 3000);
          }
        } else if (polling) {
          clearInterval(polling);
          polling = null;
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Something went wrong";
        setError(message);
        setPlan(null);
        if (polling) clearInterval(polling);
      }
    };

    fetchPlan();

    return () => {
      if (polling) clearInterval(polling);
    };
  }, [planId, isPublic]);

  const shouldShowAlert =
    !!plan?.isGeneratedUsingAI &&
    isNewPlan &&
    plan != null &&
    Object.values(plan.contentGenerationState).some((v) => v === false);

  return {
    shouldShowAlert,
    plan,
    isLoading: plan === undefined,
    error,
    refetch: async () => {
      const data = isPublic ? await planApi.getPublic(planId) : await planApi.getOne(planId);
      setPlan(data);
    },
  };
};

export default usePlan;
