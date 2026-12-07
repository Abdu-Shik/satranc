export interface PlayerSide {
  username: string;
  rating: number;
  /** Chess.com result code: "win", "checkmated", "resigned", "agreed", ... */
  result: string;
}

export interface GameSummary {
  id: string;
  url: string;
  pgn: string;
  timeClass: string;
  timeControl: string;
  /** ms since epoch */
  endTime: number;
  white: PlayerSide;
  black: PlayerSide;
  /** "YYYY-MM" */
  month: string;
}

/** Raw game object from the Chess.com published-data API. */
export interface ApiGame {
  url: string;
  pgn?: string;
  time_control: string;
  time_class: string;
  end_time: number;
  rules: string;
  white: PlayerSide;
  black: PlayerSide;
}
