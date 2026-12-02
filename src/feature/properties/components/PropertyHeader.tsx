import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "@tanstack/react-router";

interface PropertyHeaderParams {
  title: string;
  city: string;
  neighborhood?: string;
}

export default function PropertyHeader({
  title,
  city,
  neighborhood,
}: PropertyHeaderParams) {
  const navigate = useNavigate();
  const handleShowAll = () => {
    navigate({
      to: "/properties/properties",
      search: {
        city,
        neighborhood,
      },
    });
  };

  return (
    <div className="flex w-full min-w-0 items-center justify-between gap-2 px-4 sm:justify-start sm:px-0">
      <h2 className="min-w-0 truncate text-[16px] leading-[20px] sm:text-[18px] sm:leading-[24px]
       font-semibold tracking-tight text-[#222222]">
        {title}
      </h2>
      <Button
        type="button"
        variant="outline"
        onClick={handleShowAll}
        aria-label={`See all stays in ${neighborhood ? `${neighborhood}, ` : ""}${city}`}
        className="size-8 shrink-0 bg-[#EBEBEB] cursor-pointer rounded-full border-0 p-0 shadow-none hover:bg-muted"
      >
        <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}