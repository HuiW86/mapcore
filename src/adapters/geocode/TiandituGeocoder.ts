import type {
  ISearchService,
  SearchResult,
} from "@core/map/services/SearchService";

const BASE_URL = "https://api.tianditu.gov.cn/geocoder";

/**
 * Tianditu geocoding adapter.
 * Uses the Tianditu Geocoder REST API for forward and reverse geocoding.
 */
export class TiandituGeocoder implements ISearchService {
  private token: string;

  constructor(token?: string) {
    this.token = token ?? import.meta.env.VITE_TIANDITU_TOKEN ?? "";
  }

  async geocode(address: string): Promise<SearchResult[]> {
    try {
      const ds = JSON.stringify({ keyWord: address });
      const url = `${BASE_URL}?ds=${encodeURIComponent(ds)}&tk=${this.token}`;
      const resp = await fetch(url);

      if (!resp.ok) return [];

      const data: unknown = await resp.json();
      return this.parseGeocodeResponse(data);
    } catch {
      return [];
    }
  }

  async reverseGeocode(
    lng: number,
    lat: number,
  ): Promise<SearchResult | null> {
    try {
      const postStr = JSON.stringify({ lon: lng, lat, ver: "1" });
      const url = `${BASE_URL}?postStr=${encodeURIComponent(postStr)}&type=geocode&tk=${this.token}`;
      const resp = await fetch(url);

      if (!resp.ok) return null;

      const data: unknown = await resp.json();
      return this.parseReverseGeocodeResponse(data, lng, lat);
    } catch {
      return null;
    }
  }

  private parseGeocodeResponse(data: unknown): SearchResult[] {
    if (!isObject(data) || !isObject(data.location)) {
      return [];
    }

    const loc = data.location;
    if (typeof loc.lon !== "number" || typeof loc.lat !== "number") {
      return [];
    }

    const level = typeof loc.level === "string" ? loc.level : undefined;

    return [
      {
        name: level ?? "Result",
        lng: loc.lon,
        lat: loc.lat,
        address: typeof loc.keyWord === "string" ? loc.keyWord : undefined,
      },
    ];
  }

  private parseReverseGeocodeResponse(
    data: unknown,
    lng: number,
    lat: number,
  ): SearchResult | null {
    if (!isObject(data) || !isObject(data.result)) {
      return null;
    }

    const result = data.result;
    const formattedAddress =
      typeof result.formatted_address === "string"
        ? result.formatted_address
        : undefined;

    return {
      name: formattedAddress ?? "Unknown",
      lng,
      lat,
      address: formattedAddress,
    };
  }
}

/** Type guard for non-null objects */
function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null;
}
