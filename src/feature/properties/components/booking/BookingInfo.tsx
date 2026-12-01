import { getProfileAvatarBackgroundColor } from "../../../profile/components/profileAvatarColor";
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UserRound } from "lucide-react";

interface BookingInfoProps {
  fullName?: string | null;
  userId?: string;
  description?: string;
}

function getInitials(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function BookingInfo({
  fullName,
  userId,
  description,
}: BookingInfoProps) {
  const cleanName = fullName?.trim() ?? "";
  const initials = getInitials(cleanName);
  const backgroundColor = cleanName
    ? getProfileAvatarBackgroundColor(userId?.trim() || cleanName)
    : "#EBEBEB";

  return (
    <Card className="w-full rounded-none bg-white ring-0">
      <CardHeader className="flex flex-row items-center gap-3">
        <Avatar className="size-12">
          <AvatarFallback
            style={{
              backgroundColor,
              color: cleanName ? "#FFFFFF" : "#000000",
            }}
            className="select-none font-medium"
          >
            {initials || <UserRound className="size-5" aria-hidden="true" />}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <CardTitle>
            Hosted by {cleanName || "Lokestays host"}
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
      </CardHeader>
    </Card>
  );
}