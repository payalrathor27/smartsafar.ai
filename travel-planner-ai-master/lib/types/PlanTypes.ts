// Local types replacing Convex-generated Doc<"plan"> and Doc<"planSettings">

export interface ItineraryActivity {
  itineraryItem: string;
  briefDescription: string;
}

export interface ItineraryDay {
  title: string;
  activities: {
    morning: ItineraryActivity[];
    afternoon: ItineraryActivity[];
    evening: ItineraryActivity[];
  };
}

export interface TopPlace {
  name: string;
  coordinates: { lat: number; lng: number };
}

export interface ContentGenerationState {
  imagination: boolean;
  abouttheplace: boolean;
  adventuresactivitiestodo: boolean;
  topplacestovisit: boolean;
  itinerary: boolean;
  localcuisinerecommendations: boolean;
  packingchecklist: boolean;
  besttimetovisit: boolean;
}

export interface PlanDoc {
  _id: string;
  userId: string;
  isGeneratedUsingAI: boolean;
  nameoftheplace: string;
  userPrompt: string;
  abouttheplace: string;
  adventuresactivitiestodo: string[];
  topplacestovisit: TopPlace[];
  packingchecklist: string[];
  localcuisinerecommendations: string[];
  besttimetovisit: string;
  itinerary: ItineraryDay[];
  contentGenerationState: ContentGenerationState;
  imageUrl?: string;
  isSharedPlan?: boolean;
  // merged from PlanSettings
  activityPreferences?: string[];
  fromDate?: number;
  toDate?: number;
  companion?: string;
  isPublished?: boolean;
}

export interface PlanSettingsDoc {
  planId: string;
  userId: string;
  currencyCode?: string;
  activityPreferences?: string[];
  fromDate?: number;
  toDate?: number;
  companion?: string;
  isPublished?: boolean;
}

export type ExpenseCategory = "food" | "commute" | "shopping" | "gifts" | "accomodations" | "others";

export interface ExpenseDoc {
  _id: string;
  planId: string;
  userId: string;
  amount: number;
  purpose: string;
  category: ExpenseCategory;
  date: string;
  whoSpent?: string;
}

