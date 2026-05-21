import mongoose, { Schema, Document, Types } from "mongoose";

export interface IItineraryActivity {
  itineraryItem: string;
  briefDescription: string;
}

export interface IItineraryDay {
  title: string;
  activities: {
    morning: IItineraryActivity[];
    afternoon: IItineraryActivity[];
    evening: IItineraryActivity[];
  };
}

export interface ITopPlace {
  name: string;
  coordinates: { lat: number; lng: number };
}

export interface IContentGenerationState {
  imagination: boolean;
  abouttheplace: boolean;
  adventuresactivitiestodo: boolean;
  topplacestovisit: boolean;
  itinerary: boolean;
  localcuisinerecommendations: boolean;
  packingchecklist: boolean;
  besttimetovisit: boolean;
}

export interface IPlan extends Document {
  _id: Types.ObjectId;
  userId: string;
  isGeneratedUsingAI: boolean;
  nameoftheplace: string;
  userPrompt: string;
  abouttheplace: string;
  adventuresactivitiestodo: string[];
  topplacestovisit: ITopPlace[];
  packingchecklist: string[];
  localcuisinerecommendations: string[];
  besttimetovisit: string;
  itinerary: IItineraryDay[];
  contentGenerationState: IContentGenerationState;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ItineraryActivitySchema = new Schema<IItineraryActivity>(
  {
    itineraryItem: { type: String, required: true },
    briefDescription: { type: String, required: true },
  },
  { _id: false }
);

const ItineraryDaySchema = new Schema<IItineraryDay>(
  {
    title: { type: String, required: true },
    activities: {
      morning: [ItineraryActivitySchema],
      afternoon: [ItineraryActivitySchema],
      evening: [ItineraryActivitySchema],
    },
  },
  { _id: false }
);

const TopPlaceSchema = new Schema<ITopPlace>(
  {
    name: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
  },
  { _id: false }
);

const ContentGenerationStateSchema = new Schema<IContentGenerationState>(
  {
    imagination: { type: Boolean, default: false },
    abouttheplace: { type: Boolean, default: false },
    adventuresactivitiestodo: { type: Boolean, default: false },
    topplacestovisit: { type: Boolean, default: false },
    itinerary: { type: Boolean, default: false },
    localcuisinerecommendations: { type: Boolean, default: false },
    packingchecklist: { type: Boolean, default: false },
    besttimetovisit: { type: Boolean, default: false },
  },
  { _id: false }
);

const PlanSchema = new Schema<IPlan>(
  {
    userId: { type: String, required: true, index: true },
    isGeneratedUsingAI: { type: Boolean, required: true, default: false },
    nameoftheplace: { type: String, required: true },
    userPrompt: { type: String, required: true },
    abouttheplace: { type: String, default: "" },
    adventuresactivitiestodo: [{ type: String }],
    topplacestovisit: [TopPlaceSchema],
    packingchecklist: [{ type: String }],
    localcuisinerecommendations: [{ type: String }],
    besttimetovisit: { type: String, default: "" },
    itinerary: [ItineraryDaySchema],
    contentGenerationState: {
      type: ContentGenerationStateSchema,
      default: () => ({
        imagination: false,
        abouttheplace: false,
        adventuresactivitiestodo: false,
        topplacestovisit: false,
        itinerary: false,
        localcuisinerecommendations: false,
        packingchecklist: false,
        besttimetovisit: false,
      }),
    },
    imageUrl: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<IPlan>("Plan", PlanSchema);
