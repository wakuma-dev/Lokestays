import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDestinationFiltersStore } from "../store/destinationFiltersStore";
import {
  ArrowLeft,
  SlidersHorizontal,
  Search,
  X,
  Wifi,
  Tv,
  CarFront,
  Wind,
  KeyRound,
  WashingMachine,
  CookingPot,
} from "lucide-react";
import type { ReactNode } from "react";

interface DestinationFiltersProps {
  mobileSearchBar: ReactNode;
  onBack: () => void;
}

const QUICK_FILTERS = [
  { label: "Wifi", value: "Wifi" },
  { label: "TV", value: "TV" },
  { label: "Free parking", value: "Free parking" },
  { label: "Air conditioning", value: "Air conditioning" },
  { label: "Self check-in", value: "Self check-in" },
  { label: "Washer", value: "Washer" },
  { label: "Guest favorite", value: "Guest favorite" },
  { label: "Kitchen", value: "Kitchen" },
  { label: "1+ bedrooms", value: "1+ bedrooms" },
];

const RECOMMENDED_FILTERS = [
  { label: "TV", icon: Tv },
  { label: "Self check-in", icon: KeyRound },
  { label: "Washer", icon: WashingMachine },
  { label: "Wifi", icon: Wifi },
  { label: "Free parking", icon: CarFront },
  { label: "Air conditioning", icon: Wind },
  { label: "Kitchen", icon: CookingPot },
];

export default function DestinationFilters({
  mobileSearchBar,
  onBack,
}: DestinationFiltersProps) {
  const setFilters = useDestinationFiltersStore((state) => state.setFilters);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [minBedrooms, setMinBedrooms] = useState<number | null>(null);
  const [guestFavorite, setGuestFavorite] = useState(false);

  const selectedCount =
    selectedAmenities.length +
    (minBedrooms !== null ? 1 : 0) +
    (guestFavorite ? 1 : 0);

  const selectedValues = useMemo(() => {
    return [
      ...selectedAmenities,
      ...(guestFavorite ? ["Guest favorite"] : []),
      ...(minBedrooms !== null ? [`${minBedrooms}+ bedrooms`] : []),
    ];
  }, [selectedAmenities, guestFavorite, minBedrooms]);

  const emitFilters = (
    amenities: string[],
    bedrooms: number | null,
    favorite: boolean,
  ) => {
    setFilters({
      amenities,
      minBedrooms: bedrooms,
      guestFavorite: favorite,
    });
  };

  const toggleFilter = (value: string) => {
    let nextAmenities = selectedAmenities;
    let nextBedrooms = minBedrooms;
    let nextFavorite = guestFavorite;

    if (value === "Guest favorite") {
      nextFavorite = !guestFavorite;
      setGuestFavorite(nextFavorite);
    } else if (value === "1+ bedrooms") {
      nextBedrooms = minBedrooms === 1 ? null : 1;
      setMinBedrooms(nextBedrooms);
    } else {
      nextAmenities = selectedAmenities.includes(value)
        ? selectedAmenities.filter((item) => item !== value)
        : [...selectedAmenities, value];

      setSelectedAmenities(nextAmenities);
    }

    emitFilters(nextAmenities, nextBedrooms, nextFavorite);
  };

  const clearFilters = () => {
    setSelectedAmenities([]);
    setMinBedrooms(null);
    setGuestFavorite(false);

    emitFilters([], null, false);
  };

  const removeSelectedFilter = (value: string) => {
    if (/^\d+\+ bedrooms$/.test(value)) {
      setMinBedrooms(null);
      emitFilters(selectedAmenities, null, guestFavorite);
      return;
    }

    toggleFilter(value);
  };

  const filteredRecommendations = RECOMMENDED_FILTERS.filter((filter) =>
    filter.label.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="w-full min-w-0">
      {/* Filters button */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <div className="flex items-center gap-3 sm:hidden">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-[#222222]"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div className="min-w-0 flex-1">{mobileSearchBar}</div>
          <DialogTrigger
            render={
              <button
                type="button"
                aria-label="Open destination filters"
                className={`relative flex size-[52px] shrink-0 items-center justify-center rounded-full border-2 bg-white text-[#222222] ${
                  selectedCount > 0 ? "border-[#222222]" : "border-border"
                }`}
              />
            }
          >
            <SlidersHorizontal className="size-5" />
            {selectedCount > 0 && (
              <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-[#222222] text-[11px] text-white">
                {selectedCount}
              </span>
            )}
          </DialogTrigger>
        </div>

        <DialogContent className="flex max-h-[85vh] max-w-[700px] flex-col gap-0 overflow-hidden rounded-[24px] p-0">
          {/* Header */}
          <DialogHeader className="relative flex h-16 shrink-0 items-center justify-center border-b border-border">
            <DialogTitle className="text-lg font-semibold">
              Filters
            </DialogTitle>

            <DialogDescription className="sr-only">
              Search and select property filters.
            </DialogDescription>
          </DialogHeader>

          {/* Scrollable content */}
          <div className="min-h-0 flex-1 overflow-y-auto px-7 py-5">
            {/* Search */}
            <div className="relative mb-10">
              <Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#222222]" />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search all filters"
                className="h-[60px] w-full rounded-full border border-border bg-white pl-12 pr-5 text-sm outline-none transition focus:border-[#222222]"
              />
            </div>

            {/* Selected filters */}
            {selectedCount > 0 && (
              <section className="mb-8 border-b border-border pb-8">
                <h3 className="mb-5 text-xl font-semibold">
                  Selected
                </h3>

                <div className="flex flex-wrap gap-2">
                  {selectedValues.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => removeSelectedFilter(value)}
                      className="flex h-12 items-center gap-2 rounded-full border-2 border-[#222222] px-4 text-sm font-medium transition hover:bg-muted"
                    >
                      {value}
                      <X className="size-4" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Recommended filters */}
            <section className="border-b border-border pb-8">
              <h3 className="mb-5 text-xl font-semibold">
                Recommended for you
              </h3>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {filteredRecommendations.map((filter) => {
                  const Icon = filter.icon;
                  const isSelected = selectedAmenities.includes(
                    filter.label,
                  );

                  return (
                    <button
                      key={filter.label}
                      type="button"
                      onClick={() => toggleFilter(filter.label)}
                      aria-pressed={isSelected}
                      className="group flex flex-col gap-3 text-center"
                    >
                      <div
                        className={`flex aspect-square items-center justify-center rounded-xl border transition ${
                          isSelected
                            ? "border-2 border-[#222222] bg-muted"
                            : "border-border hover:border-[#222222]"
                        }`}
                      >
                        <Icon className="size-12 text-[#222222] transition-transform group-hover:scale-110" />
                      </div>

                      <span className="text-sm font-medium">
                        {filter.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {filteredRecommendations.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No matching filters found.
                </p>
              )}
            </section>

            {/* Bedrooms */}
            <section className="py-8">
              <h3 className="mb-5 text-xl font-semibold">
                Bedrooms
              </h3>

              <div className="flex flex-wrap gap-3">
                {[1, 2, 3, 4, 5].map((count) => (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={minBedrooms === count}
                    onClick={() => {
                      const next = minBedrooms === count ? null : count;
                      setMinBedrooms(next);
                      emitFilters(
                        selectedAmenities,
                        next,
                        guestFavorite,
                      );
                    }}
                    className={`flex h-11 min-w-14 items-center justify-center rounded-full border px-5 text-sm transition ${
                      minBedrooms === count
                        ? "border-[#222222] bg-[#222222] text-white"
                        : "border-border hover:border-[#222222]"
                    }`}
                  >
                    {count === 5 ? "5+" : count}
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-between border-t border-border bg-white px-7 py-5">
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-semibold underline underline-offset-4 hover:text-muted-foreground"
            >
              Clear all
            </button>

            <Button
              type="button"
              onClick={() => setIsOpen(false)}
              className="h-12 rounded-xl bg-[#222222] px-6 text-white hover:bg-[#444444]"
            >
              Show properties
            </Button>
          </div>
        </DialogContent>

        <div className="mt-6 flex min-w-0 items-center gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:hidden">
          {QUICK_FILTERS.map((filter) => {
            const isSelected =
              filter.value === "Guest favorite"
                ? guestFavorite
                : filter.value === "1+ bedrooms"
                  ? minBedrooms === 1
                  : selectedAmenities.includes(filter.value);

            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleFilter(filter.value)}
                className={`h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition ${
                  isSelected
                    ? "border-[#222222] bg-[#222222] text-white"
                    : "border-border bg-white text-[#222222] hover:border-[#222222]"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <div className="hidden items-center justify-center gap-3 sm:flex">
          <DialogTrigger
            render={
              <Button
                type="button"
                variant="outline"
                aria-label="Open destination filters"
                className={`h-10 shrink-0 gap-2 rounded-full px-4 ${
                  selectedCount > 0 ? "border-[#222222]" : "border-border"
                }`}
              />
            }
          >
            <SlidersHorizontal className="size-4" />
            <span>Filters</span>
            {selectedCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-[#222222] text-[11px] text-white">
                {selectedCount}
              </span>
            )}
          </DialogTrigger>
          <div className="flex min-w-0 items-center justify-center gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {QUICK_FILTERS.map((filter) => {
              const isSelected =
                filter.value === "Guest favorite"
                  ? guestFavorite
                  : filter.value === "1+ bedrooms"
                    ? minBedrooms === 1
                    : selectedAmenities.includes(filter.value);

              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleFilter(filter.value)}
                  className={`h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition ${
                    isSelected
                      ? "border-[#222222] bg-[#222222] text-white"
                      : "border-border bg-white text-[#222222] hover:border-[#222222]"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
