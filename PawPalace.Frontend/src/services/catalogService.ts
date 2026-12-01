import { HOTEL_ROOMS, SPA_SERVICES } from '@/data/seedData';
import type {
  ApiResponse,
  HotelRoomTier,
  SpaServicePackage,
} from '@/types';
import { buildApiResponse, fetchApi, MOCK_MODE } from './apiClient';

export const catalogService = {
  async getSpaPackages(
    species?: 'dog' | 'cat'
  ): Promise<ApiResponse<SpaServicePackage[]>> {
    if (MOCK_MODE) {
      const list = species
        ? SPA_SERVICES.filter((s) => s.petSpecies === species)
        : SPA_SERVICES;
      return buildApiResponse(list, 'Lấy danh sách gói Spa thành công');
    }

    const query = species ? `?species=${species}` : '';
    const res = await fetchApi<SpaServicePackage[]>(`/spa-packages${query}`);
    if (res.success && Array.isArray(res.data) && res.data.length > 0) {
      return res;
    }

    const fallback = species
      ? SPA_SERVICES.filter((s) => s.petSpecies === species)
      : SPA_SERVICES;
    return buildApiResponse(fallback, res.message || 'Lấy dữ liệu gói Spa');
  },

  async getHotelRooms(): Promise<ApiResponse<HotelRoomTier[]>> {
    if (MOCK_MODE) {
      return buildApiResponse(HOTEL_ROOMS, 'Lấy danh sách hạng phòng thành công');
    }

    const res = await fetchApi<HotelRoomTier[]>('/hotel-rooms');
    if (res.success && Array.isArray(res.data) && res.data.length > 0) {
      return res;
    }

    return buildApiResponse(HOTEL_ROOMS, res.message || 'Lấy dữ liệu hạng phòng');
  },
};
