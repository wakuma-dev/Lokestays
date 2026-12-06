import DestinationCard from "./DestinationCard";
import type { Properties } from "@/feature/properties/types/properties.types";
interface DestinationGridProps {
  properties: Properties[];
}
export default function DestinationGrid({properties}: DestinationGridProps){
    return(
     <div className="grid grid-cols-1 md:grid-cols-2 gap-x-2 gap-y-6 md:gap-x-3">
        {properties.map((property) => (
              <DestinationCard
                key={property.id}
                property={property}
                isGuestFavorite={property.isGuestFavorite === true}
              />
        ))}
    </div>
    )
}