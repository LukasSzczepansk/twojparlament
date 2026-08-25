import "dotenv/config";
import { syncSejm } from "../src/server/sejm/sync";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required. Dodaj go do pliku .env.");
  }

  const { db, pool } = await import("../src/db");
  const term = Number(process.env.SEJM_TERM ?? 10);
  const skipStats = process.argv.includes("--skip-stats");
  const keepDemo = process.argv.includes("--keep-demo");
  const skipActivity = process.argv.includes("--skip-activity");
  const skipInterpellations = process.argv.includes("--skip-interpellations");
  const fullVotingHistory = process.argv.includes("--full-history");

  try {
    await syncSejm(db, {
      term,
      cleanupDemo: !keepDemo,
      syncVotingStats: !skipStats,
      syncActivity: !skipActivity,
      syncInterpellations: !skipInterpellations,
      fullVotingHistory,
    });
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("\nSynchronizacja nie powiodła się:");
  console.error(error);
  process.exitCode = 1;
});
