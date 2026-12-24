import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import {
  createApplication,
  type CreateRestaurantResult,
  type NewRestaurant,
} from "../src/application";
import { connect } from "../src/db/client";
import { loadEnvFile, requireSetting } from "../src/db/settings";

/*
 * Creates a Restaurant and its first Owner: npm run restaurant:create
 *
 * It asks for each value rather than taking them on the command line, so the
 * password is not kept in the shell's history.
 */

type Refusal = Extract<CreateRestaurantResult, { ok: false }>;
type Problem = keyof NewRestaurant | Exclude<Refusal["reason"], "invalid-details">;

const problems: Record<Problem, string> = {
  slug: "The short name may only use a to z, 0 to 9 and single hyphens between them.",
  nameLo: "The Lao name can't be empty, or longer than 100 characters.",
  nameEn: "The English name can't be longer than 100 characters.",
  ownerUsername: "The username needs 3 to 64 characters: a to z, 0 to 9, dot, hyphen, underscore.",
  ownerPassword: "The password needs 8 to 200 characters.",
  "slug-taken": "That short name is already used, or is kept for the sample Restaurant.",
  "username-taken": "That username is already taken, or is kept for the sample Restaurant.",
};

function explain(result: Refusal) {
  const found = result.reason === "invalid-details" ? result.fields : [result.reason];
  return found.map((problem) => problems[problem]).join("\n");
}

// What is typed passes through here, so that a password can be kept off the screen.
let hidden = false;
const screen = new Writable({
  write(chunk, encoding, done) {
    if (!hidden) process.stdout.write(chunk, encoding);
    done();
  },
});

const terminal = Boolean(process.stdin.isTTY);
const input = createInterface({ input: process.stdin, output: screen, terminal });
// Collects lines from the start, so none are lost when the answers are piped in.
const lines = input[Symbol.asyncIterator]();
input.on("SIGINT", () => process.exit(130));

async function ask(question: string, { secret = false } = {}) {
  if (terminal) {
    input.setPrompt(question);
    input.prompt();
  } else {
    process.stdout.write(question);
  }
  hidden = secret;
  const { value, done } = await lines.next();
  hidden = false;
  if (secret || !terminal) process.stdout.write("\n");
  if (done) throw new Error("Stopped before every question was answered.");
  return value as string;
}

loadEnvFile();
const databaseUrl = requireSetting("DATABASE_URL");
const details = {
  nameLo: await ask("Restaurant name in Lao: "),
  nameEn: await ask("Restaurant name in English (may be empty): "),
  slug: await ask("Short name for links, such as mekong-kitchen: "),
  ownerUsername: await ask("Owner's username: "),
  ownerPassword: await ask("Owner's password (not shown): ", { secret: true }),
};
input.close();

const db = connect(databaseUrl);
try {
  const app = createApplication({ db, clock: { now: () => new Date() } });
  const result = await app.createRestaurant(details);
  if (result.ok) {
    console.log("Restaurant created. The Owner can now log in.");
  } else {
    console.error(explain(result));
    process.exitCode = 1;
  }
} finally {
  await db.$client.end();
}
