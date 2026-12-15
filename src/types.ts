export interface Stock {
  symbol: string;
  name: string;
  price: number;
  previousClose: number; // yesterday's close, used for the daily change
}

export const PERIODS = ["1D", "1W", "1M", "1Y", "5Y"] as const;
export type Period = (typeof PERIODS)[number];

export interface HistoryPoint {
  time: number; // unix ms
  price: number;
}
