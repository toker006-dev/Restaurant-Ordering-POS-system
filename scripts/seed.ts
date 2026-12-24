import { connect } from "../src/db/client";
import { loadEnvFile, requireSetting } from "../src/db/settings";
import { loadSampleRestaurant } from "../src/sample/load-sample-restaurant";
import {
  SAMPLE_PASSWORD,
  SAMPLE_RESTAURANT_SLUG as slug,
} from "../src/sample/sample-menu";

loadEnvFile();
const db = connect(requireSetting("DATABASE_URL"));
try {
  const { added } = await loadSampleRestaurant(db);
  console.log(added ? "Sample Restaurant added" : "Sample Restaurant is already there");
  console.log(`Log in as ${slug}-owner or ${slug}-cashier, password ${SAMPLE_PASSWORD}`);
} finally {
  await db.$client.end();
}
