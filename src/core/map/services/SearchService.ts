export interface SearchResult {
  name: string;
  lng: number;
  lat: number;
  address?: string;
}

export interface ISearchService {
  geocode(address: string): Promise<SearchResult[]>;
  reverseGeocode(lng: number, lat: number): Promise<SearchResult | null>;
}
