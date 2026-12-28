import { usePropertyCollectionsQuery } from "../queries/propertyQuery";
import PropertyCollectionSection from "./PropertyCollectionSection";
interface PropertyCollectionsProps {
  onSelectProperty: (propertyId: string) => void;
}
export default function PropertyCollections({
  onSelectProperty,
}: PropertyCollectionsProps) {
  const {
    data: collections = [],
    isPending,
    error,
    isError,
  } = usePropertyCollectionsQuery();
  if (isPending) {
    return null;
  }
  if (isError) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error instanceof Error
          ? error.message
          : "Unable to load city property collections."}
      </p>
    );
  }
  return (
    <div className="space-y-4">
      {collections.map((collection) => (
        <PropertyCollectionSection
          key={collection.id}
          title={collection.title}
          city={collection.city}
          neighborhood={collection.neighborhood}
          properties={collection.properties}
          onSelectProperty={onSelectProperty}
        />
      ))}
    </div>
  );
}