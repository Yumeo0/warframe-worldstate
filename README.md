# @yumeo0/warframe-worldstate

Fetches and parses Warframe Worldstate JSON from official endpoints.

## Endpoints

- PC: `https://api.warframe.com/cdn/worldState.php`
- PlayStation: `https://api-ps4.warframe.com/cdn/worldState.php`
- Xbox: `https://api-xb1.warframe.com/cdn/worldState.php`
- Nintendo Switch: `https://api-swi.warframe.com/cdn/worldState.php`
- iOS: `https://api-mob.warframe.com/cdn/worldState.php`
- Android: `https://api-and.warframe.com/cdn/worldState.php`

## Usage

```ts
import { fetchAndParseWorldstate, WarframePlatform } from "@yumeo0/warframe-worldstate";

const ws = await fetchAndParseWorldstate({
  platform: WarframePlatform.PC,
});

console.log(ws.fissures.length);
```

## Mapping Helpers

The package exports mapping tables and resolver functions for common worldstate keys:

- Regions
- Mission types
- Node names
- Factions
- Sortie modifiers
- Sortie / Archon bosses
- Language codes
- PVP modes
- Exclusive weapon paths

Example:

```ts
import { resolveMissionType, resolveNode, resolveFaction } from "@yumeo0/warframe-worldstate";

resolveMissionType("MT_SURVIVAL"); // "Survival"
resolveNode("SolNode39"); // "Everest, Earth"
resolveFaction("FC_INFESTATION"); // "Infestation"
```

Additionally, parsed fissures include both raw keys and resolved labels:

- `tier` and `tierKey`
- `node` and `nodeKey`
- `missionType` and `missionTypeKey`
- `enemy` and `enemyKey`
- optional `region` and `regionName`
