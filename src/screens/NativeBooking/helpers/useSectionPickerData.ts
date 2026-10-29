import { useState, useEffect, useCallback } from 'react';
import { Image } from 'react-native';
import Config from 'react-native-config';

import { useUserStore } from '@store';
import { getEventAvailability } from '../../../api/nativeTicketing';
import { getFloorplan, resolveEventGuid, getAllSeatsOverview } from '../../../api/teller';
import type { EventAvailability, Floorplan } from '../../../types/ticketing';
import type { SeatOverview } from '../../../utils/tellerParser';
import type { MappedEventDate } from '../../../api/getEventDetails';

export type SectionPickerData = {
  resolvedGuid: string;
  availability: EventAvailability | null;
  floorplan: Floorplan | null;
  seatOverview: SeatOverview | null;
  imageSize: { width: number; height: number } | null;
  selectedSeatIds: Set<number>;
  setSelectedSeatIds: React.Dispatch<React.SetStateAction<Set<number>>>;
  loading: boolean;
  error: string | null;
  retry: () => void;
};

export function useSectionPickerData(date: MappedEventDate): SectionPickerData {
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');

  const [resolvedGuid, setResolvedGuid] = useState(date.eventGuid);
  const [availability, setAvailability] = useState<EventAvailability | null>(null);
  const [floorplan, setFloorplan] = useState<Floorplan | null>(null);
  const [seatOverview, setSeatOverview] = useState<SeatOverview | null>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setRetryCount((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const resolveGuid = (): Promise<string> => {
      const looksLikeGuid = /^[0-9a-f]{8}-/i.test(date.eventGuid);
      if (looksLikeGuid) return Promise.resolve(date.eventGuid);
      return resolveEventGuid(date.eventGuid).then((g) => g ?? date.eventGuid);
    };

    resolveGuid()
      .then(async (guid) => {
        if (!cancelled) setResolvedGuid(guid);

        const avail = await getEventAvailability(guid, lang);
        if (cancelled) return;
        setAvailability(avail);

        if (avail.floorplanImagePath) {
          const base = (Config as any).BASE_URL_HOME_API ?? 'https://www.more.com';
          Image.getSize(
            `${base}${avail.floorplanImagePath}`,
            (w, h) => { if (!cancelled) setImageSize({ width: w, height: h }); },
            () => {},
          );
        } else if (avail.hasNumberedSeats) {
          try {
            const fp = await getFloorplan(guid);
            if (cancelled) return;
            setFloorplan(fp);
            Image.getSize(
              fp.imageUrl,
              (w, h) => { if (!cancelled) setImageSize({ width: w, height: h }); },
              () => {},
            );
          } catch {
            const overview = await getAllSeatsOverview(guid, avail.seatSize || 10).catch(() => null);
            if (!cancelled && overview) {
              setSeatOverview(overview);

            }
          }
        }
      })
      .catch((e) => { if (!cancelled) setError(e?.message ?? 'Something went wrong'); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [date.eventGuid, lang, retryCount]);

  return {
    resolvedGuid, availability, floorplan, seatOverview, imageSize,
    selectedSeatIds, setSelectedSeatIds,
    loading, error, retry,
  };
}
