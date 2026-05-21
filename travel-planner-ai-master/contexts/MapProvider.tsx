"use client";
import { ReactNode } from "react";

// MapProvider: Google Maps removed, now using Leaflet + OpenStreetMap (no API key needed)
export function MapProvider({ children }: { children: ReactNode; isLoading?: boolean }) {
  return <>{children}</>;
}

