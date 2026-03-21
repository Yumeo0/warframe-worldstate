import type {
  ParsedCetusCycle,
  ParsedCycle,
  ParsedDuviriChoice,
  ParsedDuviriCycle,
  ParsedFissure,
  ParsedTraderItem,
  ParsedVaultTrader,
  ParsedVoidTrader,
  ParsedWorldstate,
} from "./types";
import {
  asArray,
  asBoolean,
  asNumber,
  asRecord,
  asString,
  parseTier,
  pick,
  resolveFaction,
  resolveMissionType,
  resolveNode,
  resolveRegion,
  toDate,
} from "./utils";

function deriveEarthCycle(): ParsedCycle {
  const now = Date.now();
  const cycleSeconds = Math.floor(now / 1000) % 28_800;
  const isDay = cycleSeconds < 14_400;
  const secondsLeft = 14_400 - (cycleSeconds % 14_400);
  return {
    state: isDay ? "day" : "night",
    expiry: new Date(now + secondsLeft * 1000),
  };
}

function getBountyEndFromSyndicates(root: Record<string, unknown>): Date | null {
  const syndicates = asArray(pick(root, ["SyndicateMissions", "syndicateMissions"]));
  const cetus = syndicates.find((entry) => {
    const record = asRecord(entry);
    const tag = asString(pick(record, ["Tag", "tag"]));
    return tag === "CetusSyndicate";
  });

  if (!cetus) {
    return null;
  }

  const record = asRecord(cetus);
  return toDate(pick(record, ["Expiry", "expiry"]));
}

function deriveCetusCycle(root: Record<string, unknown>): ParsedCetusCycle {
  const bountyEnd = getBountyEndFromSyndicates(root);
  if (!bountyEnd) {
    return { isDay: false, expiry: null };
  }

  const secondsToNightEnd = Math.max(0, Math.round((bountyEnd.getTime() - Date.now()) / 1000));
  const isDay = secondsToNightEnd > 3_000;
  const millisLeft = (isDay ? secondsToNightEnd - 3_000 : secondsToNightEnd) * 1000;
  const expiry = new Date(Date.now() + millisLeft);

  return { isDay, expiry };
}

function deriveVallisCycle(): ParsedCycle {
  const cycleStart = new Date("2026-02-04T19:46:48Z").getTime();
  const loopTime = 1_600_000;
  const coldTime = loopTime - 400_000;
  const toNextFull = loopTime - ((Date.now() - cycleStart) % loopTime);
  const state = toNextFull > coldTime ? "warm" : "cold";
  const toNextMinor = toNextFull < coldTime ? toNextFull : toNextFull - coldTime;

  return {
    state,
    expiry: new Date(Date.now() + toNextMinor),
  };
}

function deriveCambionCycle(cetusCycle: ParsedCetusCycle): ParsedCycle {
  return {
    state: cetusCycle.isDay ? "fass" : "vome",
    expiry: cetusCycle.expiry,
  };
}

function deriveZarimanCycle(root: Record<string, unknown>): ParsedCycle {
  const bountyEnd = getBountyEndFromSyndicates(root);
  if (!bountyEnd) {
    return { state: "Unknown", expiry: null };
  }

  const corpusTimeMillis = 1_655_182_800_000;
  const fullCycle = 18_000_000;
  const stateMaximum = 9_000_000;
  const bountiesMillis = bountyEnd.getTime() - 5_000;
  const isCorpus =
    fullCycle - (((bountiesMillis - corpusTimeMillis) % fullCycle) + fullCycle) % fullCycle > stateMaximum;

  return {
    state: isCorpus ? "corpus" : "grineer",
    expiry: bountyEnd,
  };
}

function deriveDuviriCycle(choices: ParsedDuviriChoice[]): ParsedDuviriCycle {
  const cycleTime = 36_000;
  const stateTime = 7_200;
  const states = ["sorrow", "fear", "joy", "anger", "envy"];
  const cycleDelta = (Math.floor(Date.now() / 1000) - 52) % cycleTime;
  const stateInd = Math.floor(cycleDelta / stateTime);
  const untilNext = stateTime - (cycleDelta % stateTime);
  const expiry = new Date(Date.now() + untilNext * 1000);

  return {
    state: states[stateInd] ?? "Unknown",
    expiry,
    choices,
  };
}

function parseCycle(source: unknown): ParsedCycle {
  const record = asRecord(source);
  return {
    state: asString(pick(record, ["state", "State"]), "Unknown"),
    expiry: toDate(pick(record, ["expiry", "Expiry"])),
  };
}

function parseCetusCycle(source: unknown): ParsedCetusCycle {
  const record = asRecord(source);
  const state = asString(pick(record, ["state", "State"]), "").toLowerCase();
  const isDayValue = pick(record, ["isDay", "IsDay"]);

  return {
    isDay:
      typeof isDayValue === "boolean"
        ? isDayValue
        : state.includes("day") || state.includes("sun"),
    expiry: toDate(pick(record, ["expiry", "Expiry"])),
  };
}

function parseDuviriChoices(source: unknown): ParsedDuviriChoice[] {
  const parsedChoices: ParsedDuviriChoice[] = [];

  for (const entry of asArray(source)) {
    const record = asRecord(entry);
    const category = asString(pick(record, ["category", "Category"]), "").trim();
    if (!category) {
      continue;
    }

    const choices = asArray<string>(pick(record, ["choices", "Choices"]))
      .map((choice) => asString(choice, "").trim())
      .filter((choice) => choice.length > 0);

    parsedChoices.push({ category, choices });
  }

  return parsedChoices;
}

function parseFissures(source: unknown): ParsedFissure[] {
  return asArray(source).map((entry, index) => {
    const record = asRecord(entry);
    const idRecord = asRecord(pick(record, ["_id", "id"]));
    const rawTier = asString(pick(record, ["tier", "Modifier", "modifier"]), "Unknown");
    const rawNode = asString(pick(record, ["node", "Node"]), "Unknown");
    const rawMissionType = asString(pick(record, ["missionType", "MissionType"]), "Unknown");
    const rawEnemy = asString(pick(record, ["enemy", "Enemy", "faction", "Faction"]), "Unknown");
    const regionRaw = pick(record, ["region", "Region"]);
    const regionNumber =
      typeof regionRaw === "number"
        ? regionRaw
        : typeof regionRaw === "string" && regionRaw.length > 0
          ? Number(regionRaw)
          : undefined;

    return {
      id:
        asString(pick(record, ["id"])) ||
        asString(pick(idRecord, ["$oid"])) ||
        `fissure-${index}`,
      tier: parseTier(rawTier),
      tierKey: rawTier,
      node: resolveNode(rawNode),
      nodeKey: rawNode,
      missionType: resolveMissionType(rawMissionType),
      missionTypeKey: rawMissionType,
      enemy: resolveFaction(rawEnemy),
      enemyKey: rawEnemy,
      expiry: toDate(pick(record, ["expiry", "Expiry"])),
      region: typeof regionNumber === "number" && Number.isFinite(regionNumber) ? regionNumber : undefined,
      regionName:
        typeof regionNumber === "number" && Number.isFinite(regionNumber)
          ? resolveRegion(regionNumber)
          : undefined,
      isStorm: asBoolean(pick(record, ["isStorm", "Storm"]), false),
      isHard: asBoolean(pick(record, ["isHard", "Hard"]), false),
    };
  });
}

function parseTraderItem(source: unknown, index: number): ParsedTraderItem {
  const record = asRecord(source);
  const uniqueName = asString(
    pick(record, ["uniqueName", "UniqueName", "item", "Item", "ItemType"]),
    `item-${index}`,
  );

  return {
    uniqueName,
    item: asString(pick(record, ["item", "Item", "ItemType"]), uniqueName),
    ducats: asNumber(pick(record, ["ducats", "Ducats", "PrimePrice"]), 0),
    credits: asNumber(pick(record, ["credits", "Credits", "RegularPrice"]), 0),
  };
}

function parseVoidTrader(source: unknown): ParsedVoidTrader {
  const record = asRecord(source);
  const activation = toDate(pick(record, ["activation", "Activation"]));
  const expiry = toDate(pick(record, ["expiry", "Expiry"]));
  const inventoryRaw = pick(record, ["inventory", "Inventory", "Manifest"]);
  const inventory = asArray(inventoryRaw).map((item, index) => parseTraderItem(item, index));

  const now = Date.now();
  const activeFromState = asBoolean(pick(record, ["active", "Active"]), false);
  const inferredActive =
    activeFromState ||
    (activation !== null && expiry !== null && activation.getTime() <= now && now < expiry.getTime());

  return {
    character: asString(pick(record, ["character", "Character"]), "Unknown"),
    location: resolveNode(pick(record, ["location", "Node"])),
    locationKey: asString(pick(record, ["location", "Node"]), "Unknown"),
    active: inferredActive,
    activation,
    expiry,
    inventory,
  };
}

function parseVaultTrader(source: unknown): ParsedVaultTrader {
  const record = asRecord(source);
  const manifest = asArray(pick(record, ["inventory", "Inventory", "Manifest"]));
  const evergreen = asArray(pick(record, ["EvergreenManifest"]));
  const combined = manifest.length > 0 ? manifest : evergreen;

  return {
    expiry: toDate(pick(record, ["expiry", "Expiry"])),
    inventory: combined.map((item, index) => parseTraderItem(item, index)),
  };
}

function parseWorldstateObject(input: unknown): ParsedWorldstate {
  const root = asRecord(input);

  const rawEarthCycle = pick(root, ["earthCycle", "EarthCycle"]);
  const rawCetusCycle = pick(root, ["cetusCycle", "CetusCycle"]);
  const rawVallisCycle = pick(root, ["vallisCycle", "VallisCycle"]);
  const rawCambionCycle = pick(root, ["cambionCycle", "CambionCycle"]);
  const rawZarimanCycle = pick(root, ["zarimanCycle", "ZarimanCycle"]);

  const earthCycle = rawEarthCycle ? parseCycle(rawEarthCycle) : deriveEarthCycle();
  const cetusCycle = rawCetusCycle ? parseCetusCycle(rawCetusCycle) : deriveCetusCycle(root);
  const vallisCycle = rawVallisCycle ? parseCycle(rawVallisCycle) : deriveVallisCycle();
  const cambionCycle = rawCambionCycle ? parseCycle(rawCambionCycle) : deriveCambionCycle(cetusCycle);
  const zarimanCycle = rawZarimanCycle ? parseCycle(rawZarimanCycle) : deriveZarimanCycle(root);

  const duviriRoot = asRecord(pick(root, ["duviriCycle", "DuviriCycle"]));
  const duviriChoices = parseDuviriChoices(pick(duviriRoot, ["choices", "Choices"]) ?? pick(root, ["EndlessXpChoices"]));
  const duviriCycle: ParsedDuviriCycle =
    Object.keys(duviriRoot).length > 0
      ? {
          ...parseCycle(duviriRoot),
          choices: duviriChoices,
        }
      : deriveDuviriCycle(duviriChoices);

  const fissures = parseFissures(pick(root, ["fissures", "ActiveMissions"]));

  const voidTraders = asArray(pick(root, ["voidTraders", "VoidTraders"]))
    .map((entry) => parseVoidTrader(entry))
    .sort((a, b) => {
      const aTime = a.activation?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const bTime = b.activation?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });

  const voidTrader =
    voidTraders.find((trader) => trader.character?.toLowerCase().includes("baro")) ??
    voidTraders[0] ??
    null;

  const archonRaw = asArray(pick(root, ["archonHunts", "LiteSorties"]))[0] ?? pick(root, ["archonHunt"]);
  const sortieRaw = asArray(pick(root, ["sorties", "Sorties"]))[0] ?? pick(root, ["sortie"]);
  const steelPathRoot = asRecord(pick(root, ["steelPath", "SteelPath"]));
  const incursionsRoot = asRecord(pick(steelPathRoot, ["incursions", "Incursions"]));

  const vaultTraderRaw = asArray(pick(root, ["vaultTraders", "PrimeVaultTraders"]))[0] ?? pick(root, ["vaultTrader"]);

  return {
    raw: input,
    fetchedAt: new Date(),
    earthCycle,
    cetusCycle,
    vallisCycle,
    cambionCycle,
    zarimanCycle,
    duviriCycle,
    fissures,
    voidTraders,
    voidTrader,
    archonHunt: { expiry: toDate(pick(asRecord(archonRaw), ["expiry", "Expiry"])) },
    sortie: { expiry: toDate(pick(asRecord(sortieRaw), ["expiry", "Expiry"])) },
    steelPath: {
      incursions: {
        expiry: toDate(pick(incursionsRoot, ["expiry", "Expiry"])),
      },
    },
    vaultTrader: parseVaultTrader(vaultTraderRaw),
  };
}

export function parseWorldstate(raw: string | unknown): ParsedWorldstate {
  const parsed = typeof raw === "string" ? (JSON.parse(raw) as unknown) : raw;
  return parseWorldstateObject(parsed);
}
