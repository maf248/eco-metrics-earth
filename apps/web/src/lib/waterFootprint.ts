import { fetchEnvelopeFromBff } from '@/lib/bffFetch';
import type { ApiResponseMeta, WaterFootprintProduct } from '@eco-metrics/shared';

export interface WaterFootprintPayload {
  products: WaterFootprintProduct[];
  /** Absent in a response of an API older than the attribution, which may still be cached. */
  meta?: ApiResponseMeta;
}

/** Fetches the full water-footprint dataset from the BFF; throws when every attempt fails. */
export async function getWaterFootprint(): Promise<WaterFootprintPayload> {
  const { data, meta } = await fetchEnvelopeFromBff({
    path: '/water-footprint/products',
    label: 'Water footprint data',
    isData: (data): data is WaterFootprintProduct[] => Array.isArray(data),
  });
  return { products: data, meta };
}
