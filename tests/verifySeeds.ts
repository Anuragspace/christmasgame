import { generateRoute, validateRoute } from '../src/world/routeGenerator';

const TOTAL_SEEDS = 1000;
let failures = 0;

for (let seed = 0; seed < TOTAL_SEEDS; seed++) {
  const route = generateRoute(seed);
  const errors = validateRoute(route);
  if (errors.length > 0) {
    failures += errors.length;
    console.error(errors.join('\n'));
    if (failures > 20) break;
  }
}

if (failures > 0) {
  console.error(`FAILED: ${failures} route errors found.`);
  process.exit(1);
}

console.log(`PASS: All ${TOTAL_SEEDS} deterministic seeds generated solvable, unique, collider-clear 6-clue routes (0 errors).`);
