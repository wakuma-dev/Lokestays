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
          {}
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
          {}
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
                    key={user.id}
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