import type { WarframePlatform } from "./constants";

export interface ParsedFissure {
  id?: string;
  tier: string;
  tierKey: string;
  node: string;
  nodeKey: string;
  missionType: string;
  missionTypeKey: string;
  enemy: string;
  enemyKey: string;
  expiry: Date | null;
  region?: number;
  regionName?: string;
  isStorm: boolean;
  isHard: boolean;
}

export interface ParsedCycle {
  state: string;
  expiry: Date | null;
}

export interface ParsedCetusCycle {
  isDay: boolean;
  expiry: Date | null;
}

export interface ParsedDuviriChoice {
  category: string;
  choices: string[];
}

export interface ParsedDuviriCycle extends ParsedCycle {
  choices: ParsedDuviriChoice[];
}

export interface ParsedTraderItem {
  uniqueName: string;
  item: string;
  ducats: number;
  credits: number;
}

export interface ParsedVoidTrader {
  character: string | null;
  location: string | null;
  locationKey: string | null;
  active: boolean;
  activation: Date | null;
  expiry: Date | null;
  inventory: ParsedTraderItem[];
}

export interface ParsedVaultTrader {
  expiry: Date | null;
  inventory: ParsedTraderItem[];
}

export interface ParsedWorldstate {
  raw: unknown;
  fetchedAt: Date;
  earthCycle: ParsedCycle;
  cetusCycle: ParsedCetusCycle;
  vallisCycle: ParsedCycle;
  cambionCycle: ParsedCycle;
  zarimanCycle: ParsedCycle;
  duviriCycle: ParsedDuviriCycle;
  fissures: ParsedFissure[];
  voidTraders: ParsedVoidTrader[];
  voidTrader: ParsedVoidTrader | null;
  archonHunt: { expiry: Date | null };
  sortie: { expiry: Date | null };
  steelPath: { incursions: { expiry: Date | null } };
  vaultTrader: ParsedVaultTrader;
}

export interface MinimalResponse {
  ok: boolean;
  status: number;
  text(): Promise<string>;
}

export interface FetchWorldstateOptions {
  platform?: WarframePlatform;
  endpoint?: string;
  fetchImpl?: (input: string, init?: RequestInit) => Promise<MinimalResponse>;
  requestInit?: RequestInit;
}
