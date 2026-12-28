import type { GeocodingFeature } from "../types/location.types";
import type { PhotonFeature } from "../schema/photonSchema";
export function mapPhotonFeature(feature: PhotonFeature): GeocodingFeature {
    const properties = feature.properties;
    const [ longitude, latitude ] = feature.geometry.coordinates;
    const osmType = properties.osm_type ?? null;
    const osmId = properties.osm_id ?? null;
    return {
        id: osmType !== null && osmId !== null ? `osm:${osmType}:${osmId}` : `${latitude}:${longitude}`,
        name: properties.name?.trim() || properties.locality?.trim() || properties.city?.trim() || properties.district?.trim() || "Unknown location",
        city: properties.city?.trim() || null,
        district: properties.district?.trim() || null,
        neighborhood: properties.neighbourhood?.trim() || properties.suburb?.trim() || null,
        region: properties.state?.trim() || null,
        country: properties.country?.trim() || null,
        countryCode: properties.countrycode?.trim().toUpperCase() || null,
        coordinates: { latitude, longitude },
        osmType,
        osmId,
    }
}