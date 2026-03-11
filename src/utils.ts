import {
  EXCLUSIVE_WEAPON_LABELS,
  FACTION_LABELS,
  LANGUAGE_CODE_LABELS,
  MISSION_TYPE_LABELS,
  MODIFIER_TYPE_LABELS,
  NODE_LABELS,
  PVP_MODE_LABELS,
  REGION_LABELS,
  SORTIE_BOSS_LABELS,
} from "./constants";

export type UnknownRecord = Record<string, unknown>;

export function asRecord(value: unknown): UnknownRecord {
  return typeof value === "object" && value !== null
    ? (value as UnknownRecord)
    : {};
}

export function asArray<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function humanizeToken(value: string): string {
  return value
    .replace(/^MT_/, "")
    .replace(/^FC_/, "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function normalizeLookupKey(value: unknown): string {
  return asString(value).trim();
}

export function normalizeEnumKey(value: unknown): string {
  return normalizeLookupKey(value).toUpperCase();
}

export function normalizeNodeKey(value: unknown): string {
  const key = normalizeLookupKey(value);
  if (!key) {
    return "";
  }

  const compact = key.replace(/\s+/g, "");
  const solNodeMatch = /^solnode(\d+)$/i.exec(compact);
  if (solNodeMatch?.[1]) {
    return `SolNode${solNodeMatch[1]}`;
  }

  const hubMatch = /^([a-z]+)hub$/i.exec(compact);
  if (hubMatch?.[1]) {
    const prefix = hubMatch[1];
    return `${prefix.charAt(0).toUpperCase()}${prefix.slice(1).toLowerCase()}HUB`;
  }

  return compact;
}

export function resolveRegion(region: number | string | null | undefined): string {
  if (typeof region === "number") {
    return REGION_LABELS[region] ?? `Region ${region}`;
  }

  if (typeof region === "string") {
    const numeric = Number(region);
    if (!Number.isNaN(numeric)) {
      return REGION_LABELS[numeric] ?? `Region ${numeric}`;
    }
  }

  return "Unknown";
}

export function resolveMissionType(value: unknown): string {
  const key = normalizeEnumKey(value);
  return MISSION_TYPE_LABELS[key] ?? (key ? humanizeToken(key) : "Unknown");
}

export function resolveNode(value: unknown): string {
  const key = normalizeNodeKey(value);
  return NODE_LABELS[key] ?? (key || "Unknown");
}

export function resolveModifierType(value: unknown): string {
  const key = normalizeEnumKey(value);
  return MODIFIER_TYPE_LABELS[key] ?? (key ? humanizeToken(key) : "Unknown");
}

export function resolveLanguageCode(value: unknown): string {
  const key = normalizeLookupKey(value).toLowerCase();
  return LANGUAGE_CODE_LABELS[key] ?? (key || "Unknown");
}

export function resolvePvpMode(value: unknown): string {
  const key = normalizeEnumKey(value);
  return PVP_MODE_LABELS[key] ?? (key ? humanizeToken(key) : "Unknown");
}

export function resolveFaction(value: unknown): string {
  const key = normalizeEnumKey(value);
  return FACTION_LABELS[key] ?? (key ? humanizeToken(key) : "Unknown");
}

export function resolveSortieBoss(value: unknown): string {
  const key = normalizeEnumKey(value);
  return SORTIE_BOSS_LABELS[key] ?? (key ? humanizeToken(key) : "Unknown");
}

export function resolveExclusiveWeapon(value: unknown): string {
  const key = normalizeLookupKey(value);
  return EXCLUSIVE_WEAPON_LABELS[key] ?? (key || "Unknown");
}

export function extractDateCandidate(value: unknown): unknown {
  if (value instanceof Date) {
    return value;
  }

  const record = asRecord(value);
  if ("$date" in record) {
    const dateValue = record.$date;
    if (typeof dateValue === "object" && dateValue !== null) {
      const nested = asRecord(dateValue);
      if ("$numberLong" in nested) {
        return nested.$numberLong;
      }
    }
    return dateValue;
  }

  if ("_seconds" in record) {
    return record._seconds;
  }

  return value;
}

export function toDate(value: unknown): Date | null {
  const candidate = extractDateCandidate(value);

  if (candidate instanceof Date) {
    return Number.isNaN(candidate.getTime()) ? null : candidate;
  }

  if (typeof candidate === "number") {
    const ms = candidate < 1_000_000_000_000 ? candidate * 1000 : candidate;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof candidate === "string") {
    const asNumber = Number(candidate);
    if (!Number.isNaN(asNumber)) {
      const ms = asNumber < 1_000_000_000_000 ? asNumber * 1000 : asNumber;
      const numericDate = new Date(ms);
      if (!Number.isNaN(numericDate.getTime())) {
        return numericDate;
      }
    }

    const parsed = new Date(candidate);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

export function pick(record: UnknownRecord, keys: string[]): unknown {
  for (const key of keys) {
    if (key in record) {
      return record[key];
    }
  }
  return undefined;
}

export function parseTier(input: string): string {
  const map: Record<string, string> = {
    VoidT1: "Lith",
    VoidT2: "Meso",
    VoidT3: "Neo",
    VoidT4: "Axi",
    VoidT5: "Requiem",
    VoidT6: "Omnia",
  };
  return map[input] ?? input;
}
