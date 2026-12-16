import { useState, useEffect, useRef } from "react";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent
} from "@/components/ui/tabs";
import { useNavigate } from "@tanstack/react-router";
import {
  X,
  Search,
  Navigation,
  Landmark,
  DoorClosed,
  Home,
  type LucideIcon,
} from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
interface LocationProps {
  icon: LucideIcon;
  title: string;
  subTitle: string;
}

interface UserProps {
  id: "adults" | "children" | "infants" | "pets";
  title: string;
  subTitle: string;
}

const userRanges: UserProps[] = [
  { id: "adults", title: "Adults", subTitle: "Ages 13 or above" },
  { id: "children", title: "Children", subTitle: "Ages 2-12" },
  { id: "infants", title: "Infants", subTitle: "Under 2" },
  { id: "pets", title: "Pets", subTitle: "Bringing a service animal" },
];

const locations: LocationProps[] = [
  { icon: Navigation, title: "Nearby", subTitle: "Find stays around you" },
  { icon: Landmark, title: "Addis Ababa, Ethiopia", subTitle: "The capital city" },
  { icon: DoorClosed, title: "Bahir Dar, Ethiopia", subTitle: "Explore Lake Tana" },
  { icon: Home, title: "Hawassa, Ethiopia", subTitle: "Relax by the lake" },
  { icon: Home, title: "Gondar, Ethiopia", subTitle: "Discover historic castles" },
  { icon: Home, title: "Arba Minch, Ethiopia", subTitle: "Explore beautiful lakes" },
  { icon: Home, title: "Dire Dawa, Ethiopia", subTitle: "Discover eastern Ethiopia" },
  { icon: Home, title: "Harar, Ethiopia", subTitle: "Explore the historic city" },
  { icon: Home, title: "Mekelle, Ethiopia", subTitle: "Discover northern Ethiopia" },
  { icon: Home, title: "Adama, Ethiopia", subTitle: "A relaxing city getaway" },
  { icon: Home, title: "Bishoftu, Ethiopia", subTitle: "Enjoy beautiful crater lakes" },
  { icon: Home, title: "Jimma, Ethiopia", subTitle: "Discover coffee country" },
];

const RECENT_SEARCHES_KEY = "lokestays.recent-searches";

type Guests = {
  adults: number;
  children: number;
  infants: number;
  pets: number;
};

/* const destinations = [
  ...locations.map(({ title, subTitle }) => ({
    name: title,
    description: subTitle,
  })),
  { name: "Addis Ketema", description: "Search stays in Addis Ketema" },
  { name: "Sebeta", description: "Search stays in Sebeta" },
].filter(
  (destination, index, list) =>
    list.findIndex((item) => item.name === destination.name) === index,
); */

function readRecentSearches(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const stored = window.localStorage.getItem(RECENT_SEARCHES_KEY);

    if (!stored) {
      return [];
    }

    const parsed: unknown = JSON.parse(stored);

    return Array.isArray(parsed)
      ? parsed
          .filter(
            (destination): destination is string =>
              typeof destination === "string",
          )
          .map((destination) => destination.trim())
          .filter(Boolean)
          .slice(0, 3)
      : [];
  } catch (error) {
    console.error("Could not read recent searches.", error);
    return [];
  }
}

function saveRecentSearch(destination: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const recent = readRecentSearches();

    const updated = [
      destination,
      ...recent.filter(
        (recentDestination) =>
          recentDestination.toLowerCase() !== destination.toLowerCase(),
      ),
    ].slice(0, 3);

    window.localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(updated),
    );
  } catch (error) {
    console.error("Could not save recent search.", error);
  }
}

export default function DesktopSearchBar() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("where");
  const [isOpen, setIsOpen] = useState(false);
  const [location, setLocation] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const [dates, setDates] = useState<DateRange | undefined>();
  const [today] = useState(() => {
    const date = new Date();
    date.setHours(0,0,0,0);
    return date; 
  })
  const [guests, setGuests] = useState<Guests>({
    adults: 0,
    children: 0,
    infants: 0,
    pets: 0,
  });

  const handleTabClick = (tabValue: string) => {
    if (activeTab === tabValue) {
      setIsOpen((prev) => !prev);
    } else {
      setActiveTab(tabValue);
      setIsOpen(true);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const clearLocation = () => {
    setLocation("");
    setActiveTab("where");
    setIsOpen(true);
  };

  const updateGuest = (type: keyof Guests, amount: number) => {
    setGuests((prev) => ({
      ...prev,
      [type]: Math.max(0, prev[type] + amount),
    }));
  };

  const clearGuests = () => {
    setGuests({
      adults: 0,
      children: 0,
      infants: 0,
      pets: 0,
    });
  };

  const totalGuests = guests.adults + guests.children;

  const dateLabel = dates?.from
    ? `${dates.from.toLocaleDateString()}${
        dates.to ? ` - ${dates.to.toLocaleDateString()}` : ""
      }`
    : "Add dates";

  const guestLabel =
    totalGuests > 0
      ? `${totalGuests} ${totalGuests === 1 ? "guest" : "guests"}`
      : "Add guests";

  const handleSearch = () => {
  const destination = location
    .trim()
    .replace(/,\s*Ethiopia$/i, "");

  if (!destination || destination.toLowerCase() === "nearby") {
    return;
  }

  saveRecentSearch(destination);

  const slug = destination
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  setIsOpen(false);

  navigate({
    to: "/destinations/$slug",
    params: { slug },
  });
};

  return (
    <div ref={containerRef} className="relative inline-block">
      <Tabs
        value={isOpen ? activeTab : ""}
        className="hidden min-w-[900px] mx-auto md:block">
        <TabsList className="relative flex w-full items-center justify-between">
          <TabsTrigger
            value="where"
            onClick={() => handleTabClick("where")}
            className="flex flex-1 flex-col items-start gap-0.5 pl-6">
            <span className="text-[12px] leading-[16px] font-medium tracking-tight text-[#222222]">
              Where
            </span>

            <div className="relative">
              <input
                value={location}
                placeholder="Nearby"
                onChange={(e) => setLocation(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
                className="w-[150px] pr-7 outline-none bg-transparent"
                onClick={(e) => e.stopPropagation()}
              />

              {location && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearLocation();
                  }}
                  className="absolute right-0 top-1/2 -translate-y-1/2"
                  aria-label="Clear location"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </TabsTrigger>

          {/* WHEN */}
          <TabsTrigger
            value="when"
            onClick={() => handleTabClick("when")}
            className="flex flex-1 flex-col items-start gap-0.5 pl-6"
          >
            <span className="text-[12px] leading-[16px] font-medium tracking-tight text-[#222222]">
              When
            </span>

            <p className="text-[14px] leading-[18px] font-medium tracking-normal text-[#222222]">
              {dateLabel}
            </p>
          </TabsTrigger>

          {/* WHO */}
          <TabsTrigger
            value="who"
            onClick={() => handleTabClick("who")}
            className="flex flex-1 items-center justify-between pl-6"
          >
            <div className="flex flex-col items-start gap-0.5">
              <span className="text-[12px] leading-[16px] font-medium tracking-tight text-[#222222]">
                Who
              </span>

              <p className="text-[14px] leading-[18px] font-medium tracking-normal text-[#222222]">
                {guestLabel}
              </p>
            </div>
              <div
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                handleSearch();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleSearch();
                }
              }}
              className="flex items-center justify-center gap-3 cursor-pointer p-3 rounded-full bg-[#195B68] text-white"
            >
              <Search />
            </div>
          </TabsTrigger>

        </TabsList>
        {isOpen && (
          <>
          <TabsContent value="where" className="left-0 w-[400px]">
            <div className="location-scrollbar flex flex-col gap-1.5 h-[450px] overflow-y-auto rounded-4xl border bg-white p-4 shadow-lg">
                {locations.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => {
                        setLocation(item.title);
                        setActiveTab("when");
                      }}
                      className="flex w-full items-center gap-3 rounded-md p-3 text-left hover:bg-gray-100"
                    >
                      <Icon size={20} />
                      <div>
                        <p className="font-medium">{item.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.subTitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
             
          </TabsContent>
            <TabsContent value="when" className="inset-x-0 w-full">
              <div className="flex rounded-4xl border bg-white p-4 shadow-lg">
                <Calendar
                  mode="range"
                  selected={dates}
                  onSelect={(range) => {
                    setDates(range);
                    if (range?.from && range?.to) {
                      setActiveTab("who");
                    }
                  }}
                  numberOfMonths={2}
                  disabled={{before: today}}
                  startMonth={today}
                  className="w-full bg-white"
                 
                />
              </div>
            </TabsContent>
           <TabsContent value="who" className="right-0 w-[400px]">
              <div className="flex flex-col gap-3 rounded-4xl border bg-white p-4 shadow-lg">
                {userRanges.map((user) => (
                  <div
                    key={user.id} // ✅ has key
                    className="flex w-full items-center justify-between"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[14px] font-medium leading-[18px]">
                        {user.title}
                      </span>
                      <p className="text-[14px] font-normal leading-[18px] text-muted-foreground">
                        {user.subTitle}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateGuest(user.id, -1)}
                        disabled={guests[user.id] === 0}
                        className="flex h-8 w-8 items-center justify-center rounded-full border disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        −
                      </button>

                      <span className="min-w-4 text-center">
                        {guests[user.id]}
                      </span>

                      <button
                        type="button"
                        onClick={() => updateGuest(user.id, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}

                {(guests.adults > 0 ||
                  guests.children > 0 ||
                  guests.infants > 0) && (
                  <button
                    type="button"
                    onClick={clearGuests}
                    className="mt-2 self-end text-sm underline"
                  >
                    Clear guests
                  </button>
                )}
              </div>
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}

/* import { useState } from "react";
import { format } from "date-fns";
import { Clock3, MapPin, Search, X } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Calendar } from "@/components/ui/calendar";
import { destinations as destinationData } from "@/feature/destinations/data/destinations";
import { canonicalizeDestination } from "../utils/destination.utils";
import type { SearchValues } from "../utils/search.utils";

interface DesktopSearchBarProps {
  onSearch: (values: SearchValues) => string | null;
}

type SearchPanel = "where" | "when" | "who" | null;
type GuestType = keyof SearchValues["guests"];

const RECENT_SEARCHES_KEY = "lokestays.recent-searches";

const destinations = [
  ...destinationData.map(({ name, description }) => ({ name, description })),
  { name: "Addis Ketema", description: "Search stays in Addis Ketema" },
  { name: "Sebeta", description: "Search stays in Sebeta" },
].filter(
  (destination, index, list) =>
    list.findIndex((item) => item.name === destination.name) === index,
);

const flexibleDates = ["Exact dates", "± 1 day", "± 2 days", "± 3 days", "± 7 days", "± 14 days"];

function readRecentSearches(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const stored = window.localStorage.getItem(RECENT_SEARCHES_KEY);

    if (!stored) {
      return [];
    }

    const parsed: unknown = JSON.parse(stored);

    return Array.isArray(parsed)
      ? parsed
          .filter((destination): destination is string => typeof destination === "string")
          .map((destination) => destination.trim())
          .filter(Boolean)
          .slice(0, 3)
      : [];
  } catch (error) {
    console.error("Could not read recent searches.", error);
    return [];
  }
}

function saveRecentSearch(destination: string): void {
  try {
    const recent = readRecentSearches();
    const updated = [
      destination,
      ...recent.filter(
        (recentDestination) =>
          recentDestination.toLowerCase() !== destination.toLowerCase(),
      ),
    ].slice(0, 3);

    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error("Could not save recent search.", error);
  }
}

export default function DesktopSearchBar({
  onSearch,
}: DesktopSearchBarProps) {
  const [panel, setPanel] = useState<SearchPanel>(null);
  const [location, setLocation] = useState("");
  const [dates, setDates] = useState<DateRange | undefined>();
  const [searchError, setSearchError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>(
    readRecentSearches,
  );
  const [dateMode, setDateMode] = useState<"dates" | "flexible">("dates");
  const [dateFlexibility, setDateFlexibility] = useState("Exact dates");
  const [guests, setGuests] = useState<SearchValues["guests"]>({
    adults: 0,
    children: 0,
    infants: 0,
    pets: 0,
  });
  const [today] = useState(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  });

  const updateGuest = (guest: GuestType, amount: number) => {
    setSearchError(null);
    setGuests((current) => {
      const maximum =
        guest === "adults"
          ? 13
          : guest === "infants" || guest === "pets"
            ? 5
            : 15 - current.adults;

      return {
        ...current,
        [guest]: Math.min(maximum, Math.max(0, current[guest] + amount)),
      };
    });
  };

  const submitSearch = () => {
    const error = onSearch({ location, dates, guests });

    if (error) {
      setSearchError(error);
      setPanel((current) => current ?? "when");
      return;
    }

    const destination = canonicalizeDestination(location);

    if (destination) {
      saveRecentSearch(destination);
      setRecentSearches(readRecentSearches);
    }

    setSearchError(null);
    setPanel(null);
  };

  const selectDestination = (destination: string) => {
    setLocation(destination);
    setSearchError(null);
    setPanel("when");
  };

  const dateLabel = dates?.from
    ? `${format(dates.from, "MMM d")}${dates.to ? ` – ${format(dates.to, "MMM d")}` : ""}`
    : "Add dates";
  const guestCount = guests.adults + guests.children;
  const guestLabel = [
    guestCount > 0
      ? `${guestCount} ${guestCount === 1 ? "guest" : "guests"}`
      : undefined,
    guests.infants > 0
      ? `${guests.infants} ${guests.infants === 1 ? "infant" : "infants"}`
      : undefined,
    guests.pets > 0
      ? `${guests.pets} ${guests.pets === 1 ? "pet" : "pets"}`
      : undefined,
  ]
    .filter(Boolean)
    .join(" · ") || "Add guests";
  const matchingDestinations = destinations.filter(({ name }) =>
    name.toLowerCase().includes(location.trim().toLowerCase()),
  );
  const panelPosition =
    panel === "where"
      ? "left-0 w-full sm:max-w-[530px]"
      : panel === "who"
        ? "right-0 w-full sm:max-w-[530px]"
        : "left-1/2 w-[min(calc(100vw-2rem),1060px)] -translate-x-1/2";

  return (
      <div className="relative mx-auto hidden w-full max-w-5xl px-4 sm:block">
      <div className="flex items-center rounded-full bg-[#ebebeb] shadow-none">
        <button
          type="button"
          aria-expanded={panel === "where"}
          onClick={() => setPanel(panel === "where" ? null : "where")}
          className={`min-w-0 flex-1 rounded-full px-5 py-2 text-left transition-shadow ${
            panel === "where" ? "bg-white shadow-md" : "hover:bg-white/70"
          }`}
        >
          <span className="block text-sm font-semibold text-[#222]">Where</span>
          <span className="block truncate text-base text-[#717171]">
            {location || "Search destinations"}
          </span>
        </button>

        <button
          type="button"
          aria-expanded={panel === "when"}
          onClick={() => setPanel(panel === "when" ? null : "when")}
          className={`min-w-0 flex-1 rounded-full border-l border-[#dddddd] px-5 py-2 text-left transition-shadow ${
            panel === "when" ? "border-transparent bg-white shadow-md" : "hover:bg-white/70"
          }`}
        >
          <span className="block text-sm font-semibold text-[#222]">When</span>
          <span className="block truncate text-base text-[#717171]">{dateLabel}</span>
        </button>

        <button
          type="button"
          aria-expanded={panel === "who"}
          onClick={() => setPanel(panel === "who" ? null : "who")}
          className={`min-w-0 flex-1 rounded-full border-l border-[#dddddd] px-5 py-2 text-left transition-shadow ${
            panel === "who" ? "border-transparent bg-white shadow-md" : "hover:bg-white/70"
          }`}
        >
          <span className="block text-sm font-semibold text-[#222]">Who</span>
          <span className="block truncate text-base text-[#717171]">{guestLabel}</span>
        </button>

        <button
          type="button"
          aria-label="Search stays"
          onClick={submitSearch}
          className="ml-1 inline-flex h-[60px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#e50958] px-5 text-white transition-colors hover:bg-[#c8194d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e41d59] focus-visible:ring-offset-2"
        >
          <Search size={20} aria-hidden="true" />
          <span className="font-semibold">Search</span>
        </button>
      </div>

      {panel && (
        <section
          aria-label={`${panel} search options`}
          className={`absolute top-full z-[60] mt-3 max-h-[min(calc(100dvh-150px),720px)] overflow-y-auto rounded-[32px] border border-gray-100 bg-white p-6 sm:px-8 sm:pb-5 sm:pt-8 shadow-[0_8px_28px_rgba(0,0,0,0.16)] ${panelPosition}`}
        >
          {panel === "where" && (
            <div>
              <label className="sr-only" htmlFor="desktop-destination">
                Destination
              </label>
              <div className="relative">
                <MapPin
                  aria-hidden="true"
                  className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#717171]"
                />
                <input
                  id="desktop-destination"
                  value={location}
                  onChange={(event) => {
                    setLocation(event.target.value);
                    setSearchError(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") submitSearch();
                  }}
                  placeholder="Search by city or destination"
                  autoComplete="off"
                  autoFocus
                  className="w-full rounded-2xl border border-[#b0b0b0] py-4 pl-12 pr-12 text-base text-[#222] outline-none transition focus:border-[#222]"
                />
                {location && (
                  <button
                    type="button"
                    aria-label="Clear destination"
                    onClick={() => {
                      setLocation("");
                      setSearchError(null);
                    }}
                    className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-[#717171] hover:bg-gray-100"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              {recentSearches.length > 0 && !location && (
                <div className="mt-6">
                  <h2 className="mb-3 text-sm font-medium text-[#555]">
                    Recent searches
                  </h2>
                  <div className="space-y-1">
                    {recentSearches.map((destination) => (
                      <button
                        key={destination}
                        type="button"
                        onClick={() => selectDestination(destination)}
                        className="flex w-full items-center gap-4 rounded-2xl p-3 text-left hover:bg-[#f7f7f7]"
                      >
                        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[#f5f5f5] text-[#555]">
                          <Clock3 size={22} />
                        </span>
                        <span>
                          <span className="block font-semibold text-[#222]">{destination}</span>
                          <span className="block text-sm text-[#717171]">Recent search</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <h2 className="mb-3 text-sm font-medium text-[#555]">
                  {location ? "Matching destinations" : "Suggested destinations"}
                </h2>
                <div className="grid gap-1">
                  {matchingDestinations.slice(0, 8).map((destination) => (
                    <button
                      key={destination.name}
                      type="button"
                      onClick={() => selectDestination(destination.name)}
                      className="flex items-center gap-4 rounded-2xl p-3 text-left hover:bg-[#f7f7f7]"
                    >
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[#f2f7fa] text-[#566b7a]">
                        <MapPin size={22} />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold text-[#222]">{destination.name}</span>
                        <span className="block truncate text-sm text-[#717171]">
                          {destination.description}
                        </span>
                      </span>
                    </button>
                  ))}
                  {matchingDestinations.length === 0 && (
                    <p className="px-3 py-5 text-sm text-[#717171]">
                      No destinations match “{location}”.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {panel === "when" && (
            <div>
              <div className="mx-auto mb-6 flex w-fit rounded-full bg-[#f2f2f2] p-1">
                {(["dates", "flexible"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDateMode(mode)}
                    className={`min-w-40 rounded-full px-6 py-2.5 text-sm font-semibold capitalize transition ${
                      dateMode === mode
                        ? "bg-white shadow-sm"
                        : "text-[#717171] hover:text-[#222]"
                    }`}
                  >
                    {mode === "dates" ? "Dates" : "Flexible"}
                  </button>
                ))}
              </div>

              {dateMode === "dates" ? (
                <div className="w-full overflow-x-auto">
                  <Calendar
                    mode="range"
                    selected={dates}
                    classNames={{
                      month_caption:
                        "flex h-7 w-full items-center justify-center px-(--cell-size) rdp-month_caption",
                      caption_label:
                        "font-semibold select-none text-lg rdp-caption_label",
                    }}
                    onSelect={(range) => {
                      setDates(range);
                      setSearchError(null);
                    }}
                    disabled={{ before: today }}
                    numberOfMonths={2}
                    autoFocus
                    className="w-full [--cell-size:clamp(2.25rem,4.3vw,3.5rem)] [&_.rdp-months]:w-full [&_.rdp-month]:min-w-0 [&_.rdp-month]:flex-1 [&_.rdp-month]:gap-2 [&_.rdp-month_grid]:w-full [&_.rdp-month_caption]:h-7 [&_.rdp-month_caption]:text-lg [&_.rdp-caption_label]:text-base [&_.rdp-weekday]:text-sm [&_.rdp-week]:mt-0 [&_[data-range-end=true]]:!rounded-full [&_[data-range-end=true]]:!bg-[#222] [&_[data-range-end=true]]:!text-white [&_[data-range-middle=true]]:!bg-[#f7f7f7] [&_[data-range-middle=true]]:!text-[#222] [&_[data-range-start=true]]:!rounded-full [&_[data-range-start=true]]:!bg-[#222] [&_[data-range-start=true]]:!text-white [&_[data-selected-single=true]]:!rounded-full [&_[data-selected-single=true]]:!bg-[#222] [&_[data-selected-single=true]]:!text-white"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3 py-10">
                  {["Weekend", "Week", "Month"].map((period) => (
                    <button
                      key={period}
                      type="button"
                      onClick={() => setDateFlexibility(period)}
                      className={`rounded-2xl border px-4 py-6 text-center font-medium ${
                        dateFlexibility === period
                          ? "border-[#222] bg-[#f7f7f7]"
                          : "border-[#dddddd] hover:border-[#222]"
                      }`}
                    >
                      {period}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-4 flex gap-2 overflow-x-auto border-t border-[#eeeeee] pt-4">
                {flexibleDates.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDateFlexibility(option)}
                    className={`shrink-0 rounded-full border px-4 py-2 text-sm ${
                      dateFlexibility === option
                        ? "border-[#222] text-[#222]"
                        : "border-[#dddddd] text-[#555] hover:border-[#222]"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          {panel === "who" && (
            <div className="divide-y divide-[#eeeeee]">
              {([
                ["adults", "Adults", "Ages 13 or above", 13],
                ["children", "Children", "Ages 2–12", 15],
                ["infants", "Infants", "Under 2", 5],
                ["pets", "Pets", "Bringing a service animal?", 5],
              ] as const).map(([guest, label, description, maximum]) => (
                <div key={guest} className="flex items-center justify-between gap-6 py-5 first:pt-1 last:pb-1">
                  <div>
                    <p className="font-semibold text-[#222]">{label}</p>
                    <p className="mt-1 text-sm text-[#717171]">{description}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      aria-label={`Remove one ${label.toLowerCase()}`}
                      disabled={guests[guest] === 0}
                      onClick={() => updateGuest(guest, -1)}
                      className="flex size-9 items-center justify-center rounded-full border border-[#b0b0b0] text-lg disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      −
                    </button>
                    <span aria-live="polite" className="min-w-5 text-center text-[#222]">
                      {guests[guest]}
                    </span>
                    <button
                      type="button"
                      aria-label={`Add one ${label.toLowerCase()}`}
                      disabled={
                        guests[guest] >= maximum ||
                        ((guest === "adults" || guest === "children") &&
                          guestCount >= 15)
                      }
                      onClick={() => updateGuest(guest, 1)}
                      className="flex size-9 items-center justify-center rounded-full border border-[#b0b0b0] text-lg disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {searchError && (
            <p role="alert" className="mt-4 text-sm text-red-700">
              {searchError}
            </p>
          )}
        </section>
      )}
    </div>
  );
}  */