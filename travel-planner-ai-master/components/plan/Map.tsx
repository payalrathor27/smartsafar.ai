"use client";
import { TopPlace } from "@/lib/types/PlanTypes";
import { colors } from "@/lib/constants";
import { MapPin } from "lucide-react";
import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";

type MapProps = {
  topPlacesToVisit: (TopPlace & { id: string })[] | undefined;
  selectedPlace: { lat: number; lng: number } | undefined;
};

// Leaflet must be loaded client-side only
function LeafletMap({ topPlacesToVisit, selectedPlace }: MapProps) {
  const mapRef = useRef<any>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!mapRef.current) return;

    // Dynamically import leaflet
    import("leaflet").then((L) => {
      // Fix default marker icon path for Next.js
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      if (!mapInstanceRef.current) {
        const center = selectedPlace ?? (topPlacesToVisit?.[0]?.coordinates ?? { lat: 20, lng: 0 });
        mapInstanceRef.current = L.map(mapRef.current!).setView([center.lat, center.lng], 13);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "© OpenStreetMap contributors",
        }).addTo(mapInstanceRef.current);
      }

      // Clear existing markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      // Add markers for all places
      topPlacesToVisit?.forEach((place, index) => {
        const color = colors[index % colors.length];
        const icon = L.divIcon({
          className: "",
          html: `<div style="background:${color};width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:2px 2px 4px rgba(0,0,0,0.4)"><span style="transform:rotate(45deg);color:white;font-weight:bold;font-size:11px;display:block;text-align:center;line-height:22px">${index + 1}</span></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 28],
        });
        const marker = L.marker([place.coordinates.lat, place.coordinates.lng], { icon })
          .addTo(mapInstanceRef.current)
          .bindPopup(place.name);
        markersRef.current.push(marker);
      });
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pan to selected place when it changes
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedPlace) return;
    import("leaflet").then(() => {
      mapInstanceRef.current.setView([selectedPlace.lat, selectedPlace.lng], 16);
    });
  }, [selectedPlace]);

  return <div ref={mapRef} style={{ height: "100%", width: "100%" }} />;
}

export default function Map({ topPlacesToVisit, selectedPlace }: MapProps) {
  if (!topPlacesToVisit || topPlacesToVisit.length === 0) {
    return (
      <div className="w-full h-full flex flex-col gap-2 justify-center items-center bg-background text-balance px-2 text-center">
        <MapPin className="h-20 w-20" />
        <span>Search and select a location to add to places to visit</span>
      </div>
    );
  }

  return (
    <>
      {/* Leaflet CSS */}
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        crossOrigin=""
      />
      <LeafletMap topPlacesToVisit={topPlacesToVisit} selectedPlace={selectedPlace} />
    </>
  );
}
