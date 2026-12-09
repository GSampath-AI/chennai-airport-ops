import { z } from 'zod';
import { IsoDateTimeSchema } from './common';

export const WeatherObsSchema = z.object({
  time: IsoDateTimeSchema,
  windDirDeg: z.number().min(0).max(360),
  windKt: z.number().nonnegative(),
  visibilityM: z.number().nonnegative(),
  tempC: z.number(),
  precipMm: z.number().nonnegative(),
  conditions: z.enum(['Clear', 'Clouds', 'Rain', 'Fog', 'Thunderstorm']),
  activeRunwayHint: z.enum(['07', '25', '12', '30']),
});
export type WeatherObs = z.infer<typeof WeatherObsSchema>;

export const WeatherFileSchema = z.array(WeatherObsSchema);
