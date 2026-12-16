import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, X, Navigation, Landmark, DoorClosed, Home } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
//type Tabs = "where" | "when" | "who";

interface LocationProps {
  icon: typeof Navigation;
  title: string;
  subTitle: string;
}
interface UserProps {
  id: "adults" | "children" | "infants" | "pets";
  title: string;
  subTitle: string;
}
const locations: LocationProps[] = [
  { icon: Navigation, title: "Nearby", subTitle: "Find stays around you" },
  { icon: Landmark, title: "Addis Ababa, Ethiopia", subTitle: "The capital city" },
  { icon: DoorClosed, title: "Bahir Dar, Ethiopia", subTitle: "Explore Lake Tana" },
  { icon: Home, title: "Hawassa, Ethiopia", subTitle: "Relax by the lake" },
  { icon: Home, title: "Gondar, Ethiopia", subTitle: "Discover historic castles" },
  { icon: Home, title: "Arba Minch, Ethiopia", subTitle: "Explore beautiful lakes" },
  { icon: Home, title: "Dire Dawa, Ethiopia", subTitle: "Discover eastern Ethiopia" }
];
const userRanges: UserProps[] = [
  { id: "adults", title: "Adults", subTitle: "Ages 13 or above" },
  { id: "children", title: "Children", subTitle: "Ages 2-12" },
  { id: "infants", title: "Infants", subTitle: "Under 2" },
  { id: "pets", title: "Pets", subTitle: "Bringing a service animal" },
];
type Guests = {
  adults: number;
  children: number;
  infants: number;
  pets: number;
};

interface MobileSearchBarProps {
  collapsedContent?: ReactNode;
}

export default function MobileSearchBar({
  collapsedContent,
}: MobileSearchBarProps = {}){
    const navigate = useNavigate();
  
    const [activeTab, setActiveTab] = useState("where");
    const [isOpen, setIsOpen] = useState(false);
    const [location, setLocation] = useState("");
    const [dates, setDates] = useState<DateRange | undefined>();
     const [guests, setGuests] = useState<Guests>({
      adults: 0,
      children: 0,
      infants: 0,
      pets: 0,
    });
    const updateGuest = (
    type: keyof Guests,
    amount: number
  ) => {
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
      pets: 0
    });
  };

  const totalGuests = guests.adults + guests.children;

  const dateLabel = dates?.from
    ? `${dates.from.toLocaleDateString()}${
        dates.to
          ? ` - ${dates.to.toLocaleDateString()}`
          : ""
      }`
    : "Add dates";

  const guestLabel =
    totalGuests > 0
      ? `${totalGuests} ${
          totalGuests === 1 ? "guest" : "guests"
        }`
      : "Add guests";

   const handleSearch = () => {
  const destination = location
    .trim()
    .replace(/,\s*Ethiopia$/i, "");

  if (!destination || destination.toLowerCase() === "nearby") {
    return;
  }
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


  const clearLocation = () => {
    setLocation("");
    setActiveTab("where");
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="md:hidden flex items-center shadow-md border border-border justify-center w-full bg-white rounded-full p-4">
        {collapsedContent ?? (
          <>
            <Search size={15} />
            <span className="pl-4 text-[14px] leading-[18px] font-medium text-[#030303]">
              Start your search
            </span>
          </>
        )}
      </button>
    );
  }

  return (
    <div className="md:hidden block relative w-full h-screen">
     <button
        className="cursor-pointer flex items-center justify-center rounded-full h-10 w-10 bg-white/10 rounded-full absolute right-3"
        onClick={() => setIsOpen(false)}>
        <X size={16} />
      </button>

      <div className="mt-14 flex flex-col gap-3">
       <div
          onClick={() => setActiveTab("where")}
          className={`bg-white rounded-2xl flex p-4 flex-col gap-3
          ${
            activeTab === "where"
              ? "min-h-[300px]"
              : "min-h-auto"
          }`}
        >
          {activeTab === "where" ? (
            <div className="flex flex-col gap-5">
              <span className="text-[20px] leading-[24px] font-semibold text-[#222]">
                Where
              </span>

              {/* LOCATION INPUT */}
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2"
                />

                <input
                  value={location}
                  onChange={(e) =>
                    setLocation(e.target.value)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSearch();
                    }
                  }}
                  onClick={(e) => e.stopPropagation()}
                  placeholder="Search destinations"
                  className="w-full rounded-xl border p-4 pl-11 outline-none"
                />

                {location && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearLocation();
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              {/* LOCATIONS */}
              <div className="flex flex-col gap-2">
                {locations.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();

                        setLocation(item.title);
                        setActiveTab("when");
                      }}
                      className="flex items-center gap-3 rounded-xl p-3 text-left hover:bg-gray-100"
                    >
                      <Icon size={20} />

                      <div>
                        <p className="font-medium">
                          {item.title}
                        </p>

                        <p className="text-sm text-muted-foreground">
                          {item.subTitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <p className="text-[14px] leading-[18px] text-[#c1c1c1] font-medium">
                Where
              </p>

              <div className="flex items-center gap-2">
                <span className="text-[14px] leading-[18px] text-[#222] font-medium">
                  {location || "I'm flexible"}
                </span>

                {location && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearLocation();
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ================= WHEN ================= */}
        <div
          onClick={() => setActiveTab("when")}
          className={`bg-white rounded-2xl flex p-4 flex-col gap-3
          ${
            activeTab === "when"
              ? "min-h-[300px]"
              : "min-h-auto"
          }`}
        >
          {activeTab === "when" ? (
            <div className="flex flex-col gap-3">
              <span className="text-[20px] leading-[24px] font-semibold text-[#222]">
                When
              </span>

              {/* CALENDAR */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="overflow-hidden"
              >
                <Calendar
                  mode="range"
                  selected={dates}
                  onSelect={(range) => {
                    setDates(range);

                    if (range?.from && range?.to) {
                      setActiveTab("who");
                    }
                  }}
                  numberOfMonths={1}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <p className="text-[14px] leading-[18px] text-[#C1C1C1] font-medium">
                When
              </p>

              <span className="text-[14px] leading-[18px] text-[#222] font-medium">
                {dates?.from ? dateLabel : "I'm flexible"}
              </span>
            </div>
          )}
        </div>

        {/* ================= WHO ================= */}
        <div
          onClick={() => setActiveTab("who")}
          className={`bg-white rounded-2xl flex flex-col p-4 gap-3
          ${
            activeTab === "who"
              ? "min-h-[300px]"
              : "min-h-auto"
          }`}
        >
          {activeTab === "who" ? (
            <div className="flex flex-col gap-5">

              <span className="text-[20px] leading-[24px] font-semibold text-[#222]">
                Who
              </span>

              {/* GUEST TYPES */}
              <div className="flex flex-col gap-5">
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

                    <div
                      className="flex items-center gap-3"
                      onClick={(e) =>
                        e.stopPropagation()
                      }
                    >
                      <button
                        type="button"
                        onClick={() =>
                          updateGuest(user.id, -1)
                        }
                        disabled={
                          guests[user.id] === 0
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full border disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        −
                      </button>

                      <span className="min-w-4 text-center">
                        {guests[user.id]}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          updateGuest(user.id, 1)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full border"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* CLEAR GUESTS */}
              {totalGuests > 0 ||
              guests.infants > 0 ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearGuests();
                  }}
                  className="self-end text-sm underline"
                >
                  Clear guests
                </button>
              ) : null}

              {/* SEARCH */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSearch();
                }}
                className="mt-auto flex w-full items-center justify-center gap-3 rounded-xl bg-[#E41D59] p-4 text-white"
              >
                <Search size={20} />

                <span className="text-[16px] leading-[20px] font-medium">
                  Search
                </span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <p className="text-[14px] leading-[18px] text-[#c1c1c1] font-medium">
                Who
              </p>

              <span className="text-[14px] leading-[18px] text-[#222] font-medium">
                {totalGuests > 0 ||
                guests.infants > 0
                  ? guestLabel
                  : "I'm flexible"}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}





/*
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  Search,
  X,
  Landmark,
  DoorClosed,
  Home,
  type LucideIcon,
} from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Calendar } from "@/components/ui/calendar";
import type { SearchValues } from "../utils/search.utils";

type Tabs = "where" | "when" | "who";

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

const locations: LocationProps[] = [
  {
    icon: Landmark,
    title: "Addis Ababa",
    subTitle: "Near you",
  },
  {
    icon: Landmark,
    title: "Addis Ketema",
    subTitle: "Search stays in Addis Ketema",
  },
  {
    icon: DoorClosed,
    title: "Hawassa",
    subTitle: "Explore stays by the lake",
  },
  {
    icon: Home,
    title: "Arba Minch",
    subTitle: "Discover lakes and natural beauty",
  },
  {
    icon: Home,
    title: "Sebeta",
    subTitle: "Search stays in Sebeta",
  },
  {
    icon: Home,
    title: "Bahir Dar",
    subTitle: "Discover stays by Lake Tana",
  },
];

const userRanges: UserProps[] = [
  {
    id: "adults",
    title: "Adults",
    subTitle: "Ages 13 or above",
  },
  {
    id: "children",
    title: "Children",
    subTitle: "Ages 2-12",
  },
  {
    id: "infants",
    title: "Infants",
    subTitle: "Under 2",
  },
  {
    id: "pets",
    title: "Pets",
    subTitle: "Bringing a service animal?",
  },
];

interface MobileSearchBarProps {
  onSearch: (values: SearchValues) => string | null;
  collapsedContent?: ReactNode;
}

export default function MobileSearchBar({
  onSearch,
  collapsedContent,
}: MobileSearchBarProps) {
  const [activeTab, setActiveTab] = useState<Tabs>("where");
  const [isOpen, setIsOpen] = useState(false);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const destinationInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  const [location, setLocation] = useState("");
  const [dates, setDates] = useState<DateRange | undefined>();
  const [searchError, setSearchError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        searchButtonRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    destinationInputRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  const updateGuest = (type: keyof SearchValues["guests"], amount: number) => {
    setSearchError(null);
    setGuests((prev) => ({
      ...prev,
      [type]: Math.max(0, prev[type] + amount),
    }));
  };

  const clearGuests = () => {
    setSearchError(null);
    setGuests({
      adults: 0,
      children: 0,
      infants: 0,
      pets: 0,
    });
  };

  const totalGuests = guests.adults + guests.children;
  const guestLabel = [
    totalGuests > 0
      ? `${totalGuests} ${totalGuests === 1 ? "guest" : "guests"}`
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

  const dateLabel = dates?.from
    ? `${dates.from.toLocaleDateString()}${
        dates.to ? ` - ${dates.to.toLocaleDateString()}` : ""
      }`
    : "Add dates";

  const handleSearch = () => {
    const error = onSearch({ location, dates, guests });

    if (error) {
      setSearchError(error);
      return;
    }

    setSearchError(null);
    setIsOpen(false);
  };

  const clearLocation = () => {
    setLocation("");
    setSearchError(null);
    setActiveTab("where");
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        ref={searchButtonRef}
        aria-label="Open stay search"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => {
          setActiveTab("where");
          setIsOpen(true);
        }}
        className={`mx-auto flex h-[70px] min-w-0 w-full max-w-[460px] items-center justify-center rounded-full border border-gray-200 shadow-[0_6px_24px_rgba(0,0,0,0.10)] sm:hidden ${
          collapsedContent
            ? "bg-white px-3"
            : "bg-white px-5"
        }`}
      >
        {collapsedContent ?? (
          <>
            <Search size={18} />
            <span className="pl-3 text-[16px] leading-[20px] font-semibold text-[#222]">
              Start your search
            </span>
          </>
        )}
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search for a stay"
      className="md:hidden fixed inset-0 z-[60] block h-[100dvh] w-full overflow-y-auto bg-gray-50 px-4 pb-8 pt-4"
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        const first = focusable.item(0);
        const last = focusable.item(focusable.length - 1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
    >
      
      <button
        type="button"
        aria-label="Close search"
        className="cursor-pointer flex items-center justify-center h-10 w-10 bg-white rounded-full absolute right-3"
        onClick={() => setIsOpen(false)}
      >
        <X size={16} />
      </button>

      <div className="mt-14 flex flex-col gap-3">
    
        <div
          onClick={() => setActiveTab("where")}
          className={`bg-white rounded-2xl flex p-4 flex-col gap-3 ${
            activeTab === "where" ? "min-h-[300px]" : "min-h-auto"
          }`}
        >
          {activeTab === "where" ? (
            <div className="flex flex-col gap-5">
              <span className="text-[20px] leading-[24px] font-semibold text-[#222]">
                Where
              </span>

             
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2"
                />

                <input
                  ref={destinationInputRef}
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    setSearchError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSearch();
                    }
                  }}
                  onClick={(e) => e.stopPropagation()}
                  placeholder="Search destinations"
                  className="w-full rounded-xl border p-4 pl-11 outline-none"
                />

                {location && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearLocation();
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2"
                    aria-label="Clear location"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

          
              <div className="flex flex-col gap-2">
                {locations.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLocation(item.title);
                        setSearchError(null);
                        setActiveTab("when");
                      }}
                      className="flex items-center gap-3 rounded-xl p-3 text-left hover:bg-gray-100"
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
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <p className="text-[14px] leading-[18px] text-[#c1c1c1] font-medium">
                Where
              </p>

              <div className="flex items-center gap-2">
                <span className="text-[14px] leading-[18px] text-[#222] font-medium">
                  {location || "I'm flexible"}
                </span>

                {location && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearLocation();
                    }}
                    aria-label="Clear location"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

       
        <div
          onClick={() => setActiveTab("when")}
          className={`bg-white rounded-2xl flex p-4 flex-col gap-3 ${
            activeTab === "when" ? "min-h-[300px]" : "min-h-auto"
          }`}
        >
          {activeTab === "when" ? (
            <div className="flex flex-col gap-3">
              <span className="text-[20px] leading-[24px] font-semibold text-[#222]">
                When
              </span>

              <div
                onClick={(e) => e.stopPropagation()}
                className="overflow-hidden"
              >
                <Calendar
                  mode="range"
                  selected={dates}
                  onSelect={(range) => {
                    setDates(range);
                    setSearchError(null);

                    if (range?.from && range?.to) {
                      setActiveTab("who");
                    }
                  }}
                  disabled={{ before: today }}
                  numberOfMonths={1}
                  className="[&_[data-range-end=true]]:!bg-[#222] [&_[data-range-end=true]]:!text-white [&_[data-range-middle=true]]:!bg-[#f1f1f1] [&_[data-range-middle=true]]:!text-[#222] [&_[data-range-start=true]]:!bg-[#222] [&_[data-range-start=true]]:!text-white [&_[data-selected-single=true]]:!bg-[#222] [&_[data-selected-single=true]]:!text-white"
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <p className="text-[14px] leading-[18px] text-[#C1C1C1] font-medium">
                When
              </p>

              <span className="text-[14px] leading-[18px] text-[#222] font-medium">
                {dates?.from ? dateLabel : "I'm flexible"}
              </span>
            </div>
          )}
        </div>

        <div
          onClick={() => setActiveTab("who")}
          className={`bg-white rounded-2xl flex flex-col p-4 gap-3 ${
            activeTab === "who" ? "min-h-[300px]" : "min-h-auto"
          }`}
        >
          {activeTab === "who" ? (
            <div className="flex flex-col gap-5">
              <span className="text-[20px] leading-[24px] font-semibold text-[#222]">
                Who
              </span>

            
              <div className="flex flex-col gap-5">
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

                    <div
                      className="flex items-center gap-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => updateGuest(user.id, -1)}
                        disabled={guests[user.id] <= 0}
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
                        disabled={
                          user.id === "adults"
                            ? guests.adults + guests.children >= 15 || guests.adults >= 13
                            : user.id === "children"
                              ? guests.adults + guests.children >= 15
                              : guests[user.id] >= 5
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full border disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

           
              {totalGuests > 0 || guests.infants > 0 ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearGuests();
                  }}
                  className="self-end text-sm underline"
                >
                  Clear guests
                </button>
              ) : null}

            
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSearch();
                }}
                className="mt-auto flex w-full items-center justify-center gap-3 rounded-xl bg-[#E41D59] p-4 text-white"
              >
                <Search size={20} />

                <span className="text-[16px] leading-[20px] font-medium">
                  Search
                </span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <p className="text-[14px] leading-[18px] text-[#c1c1c1] font-medium">
                Who
              </p>

              <span className="text-[14px] leading-[18px] text-[#222] font-medium">
                {totalGuests > 0 || guests.infants > 0
                  ? guestLabel
                  : "I'm flexible"}
              </span>
            </div>
          )}
        </div>
      </div>

      {searchError && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {searchError}
        </p>
      )}

    </div>
  );
}       */