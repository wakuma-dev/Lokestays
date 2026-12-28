import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
import { useLocationSearch } from "@/feature/property/queries/photonQueries";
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
    const locationSearch = useLocationSearch(location);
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
              {}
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
              {}
              <div className="flex flex-col gap-2">
                {locationSearch.isError && (
                  <p className="px-3 py-2 text-sm text-destructive" role="alert">
                    {locationSearch.error.message}
                  </p>
                )}
                {locationSearch.isPending && location.trim().length >= 2 && (
                  <p className="px-3 py-2 text-sm text-muted-foreground" aria-live="polite">
                    Searching locations...
                  </p>
                )}
                {locationSearch.data?.locations.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLocation(item.name);
                        setActiveTab("when");
                      }}
                      className="flex items-center gap-3 rounded-xl p-3 text-left hover:bg-gray-100"
                    >
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {[item.district, item.city, item.country]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                    </button>
                ))}
                {location.trim().length >= 2 &&
                  !locationSearch.isPending &&
                  !locationSearch.isError &&
                  (locationSearch.data?.locations.length ?? 0) === 0 && (
                    <p className="px-3 py-2 text-sm text-muted-foreground">
                      No Ethiopian locations found.
                    </p>
                  )}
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
        {}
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
              {}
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
        {}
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
              {}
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
              {}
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
              {}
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