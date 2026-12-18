import { useState, useEffect, useCallback, useRef } from 'react';
import { Image } from 'react-native';
import Config from 'react-native-config';

import { useUserStore, useEventDetailsStore } from '@store';
import { getEventAvailability } from '../../../api/nativeTicketing';
import { getFloorplan, resolveEventGuid, getAllSeatsOverview } from '../../../api/teller';
import type { EventAvailability, Floorplan } from '../../../types/ticketing';
import type { SeatOverview } from '../../../utils/tellerParser';
import type { MappedEventDate } from '../../../types/eventDetails';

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

export function useSectionPickerData(date: MappedEventDate, coupon?: string): SectionPickerData {
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');
  const setCampaigns = useEventDetailsStore((s) => s.setCampaigns);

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

  // Track whether we have ever finished the initial load so coupon re-fetches
  // can run silently (no skeleton) and avoid unmounting/remounting SectionPicker.
  const hasDataRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    // Only show the full loading skeleton on the first load or an explicit retry.
    // Coupon changes re-fetch silently so the floorplan stays mounted.
    if (!hasDataRef.current) {
      setLoading(true);
    }
    setError(null);

    const resolveGuid = (): Promise<string> => {
      const looksLikeGuid = /^[0-9a-f]{8}-/i.test(date.eventGuid);
      if (looksLikeGuid) return Promise.resolve(date.eventGuid);
      return resolveEventGuid(date.eventGuid).then((g) => g ?? date.eventGuid);
    };

    resolveGuid()
      .then(async (guid) => {
        if (!cancelled) setResolvedGuid(guid);

        const avail = await getEventAvailability(guid, lang, coupon);
        if (cancelled) return;
        setAvailability(avail);
        setCampaigns(avail.campaigns);
        hasDataRef.current = true;

        // Numbered seats are always picked on the section floorplan or the seat grid, like the
        // web (ScheduleDisplayV3 routes them to SeatSelector). floorplanImagePath is only a
        // preview image: it's shown when there's nothing interactive to pick seats on.
        let hasSeatMap = false;
        if (avail.hasNumberedSeats) {
          try {
            const fp = await getFloorplan(guid);
            if (cancelled) return;
            setFloorplan(fp);
            hasSeatMap = true;
            Image.getSize(
              fp.imageUrl,
              (w, h) => { if (!cancelled) setImageSize({ width: w, height: h }); },
              () => {},
            );
          } catch {
            const overview = await getAllSeatsOverview(guid, avail.seatSize || 10).catch(() => null);
            if (cancelled) return;
            if (overview) {
              setSeatOverview(overview);
              hasSeatMap = true;
            }
          }
        }

        if (!hasSeatMap && avail.floorplanImagePath) {
          const base = (Config as any).BASE_URL_HOME_API ?? 'https://www.more.com';
          Image.getSize(
            `${base}${avail.floorplanImagePath}`,
            (w, h) => { if (!cancelled) setImageSize({ width: w, height: h }); },
            () => {},
          );
        }
      })
      .catch((e) => { if (!cancelled) setError(e?.message ?? 'Something went wrong'); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [date.eventGuid, lang, coupon, retryCount]);

  return {
    resolvedGuid, availability, floorplan, seatOverview, imageSize,
    selectedSeatIds, setSelectedSeatIds,
    loading, error, retry,
  };
}
