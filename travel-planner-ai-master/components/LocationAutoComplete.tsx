"use client";
import { Input } from "@/components/ui/input";
import { ChangeEvent, MouseEvent, useRef, useState } from "react";
import { Loading } from "@/components/shared/Loading";
import { planApi } from "@/lib/api";
import { Search } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

type LocationAutoCompletePropType = {
  planId: string;
  addNewPlaceToTopPlaces: (lat: number, lng: number, placeName: string) => void;
};

type NominatimResult = {
  place_id: string;
  display_name: string;
  lat: string;
  lon: string;
};

const LocationAutoComplete = ({ planId, addNewPlaceToTopPlaces }: LocationAutoCompletePropType) => {
  const [showResults, setShowResults] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { toast } = useToast();

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (!value) { setShowResults(false); setResults([]); return; }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(value)}&format=json&limit=6`,
          { headers: { "Accept-Language": "en" } }
        );
        const data: NominatimResult[] = await res.json();
        setResults(data);
        setShowResults(true);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 400);
  };

  const handleSelect = async (e: MouseEvent<HTMLLIElement>, item: NominatimResult) => {
    e.stopPropagation();
    setShowResults(false);
    setIsSaving(true);
    const { dismiss } = toast({ description: "Adding the selected place!" });

    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    const name = item.display_name.split(",")[0].trim();

    await planApi.addPlace(planId, name, lat, lng);
    setSearchQuery("");
    setIsSaving(false);
    dismiss();
    addNewPlaceToTopPlaces(lat, lng, name);
  };

  return (
    <div className="relative">
      <div className="relative">
        <Input
          disabled={isSaving}
          type="text"
          className="font-light h-12"
          placeholder="Search new location"
          onChange={handleSearch}
          value={searchQuery}
          onBlur={() => setShowResults(false)}
        />
        {isSearching || isSaving ? (
          <div className="absolute right-3 top-0 h-full flex items-center">
            <Loading className="w-6 h-6" />
          </div>
        ) : (
          <div className="absolute right-3 top-0 h-full flex items-center">
            <Search className="w-4 h-4" />
          </div>
        )}
      </div>
      {showResults && results.length > 0 && (
        <div
          className="absolute w-full mt-2 shadow-md rounded-xl p-1 bg-background max-h-80 overflow-auto z-50"
          onMouseDown={(e) => e.preventDefault()}
        >
          <ul className="w-full flex flex-col gap-2" onMouseDown={(e) => e.preventDefault()}>
            {results.map((item) => (
              <li
                className="cursor-pointer border-b flex justify-between items-center hover:bg-muted hover:rounded-lg px-1 py-2 text-sm"
                onClick={(e) => handleSelect(e, item)}
                key={item.place_id}
              >
                {item.display_name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default LocationAutoComplete;

