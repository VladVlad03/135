import { Data, empty } from "./types";
import { openDatabaseSync } from "expo-sqlite";
let connection: ReturnType<typeof openDatabaseSync>;
function db() {
  if (!connection) {
    connection = openDatabaseSync("planner135.db");
    connection.execSync(
      `PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY,doc TEXT NOT NULL CHECK(json_valid(doc)));
 CREATE VIEW IF NOT EXISTS Users AS SELECT json_extract(doc,'$.prefs.name') name,json_extract(doc,'$.created') created FROM state;
 CREATE VIEW IF NOT EXISTS Settings AS SELECT json_extract(doc,'$.prefs') value FROM state;
 CREATE VIEW IF NOT EXISTS Tasks AS SELECT j.value value FROM state,json_each(doc,'$.tasks') j;
 CREATE VIEW IF NOT EXISTS WeeklyGoals AS SELECT value FROM Tasks WHERE json_extract(value,'$.kind')=0;
 CREATE VIEW IF NOT EXISTS Subtasks AS SELECT json_extract(t.value,'$.id') task,j.value FROM Tasks t,json_each(t.value,'$.subs') j;
 CREATE VIEW IF NOT EXISTS Notes AS SELECT j.value value FROM state,json_each(doc,'$.notes') j;
 CREATE VIEW IF NOT EXISTS Categories AS SELECT json_extract(value,'$.category') name FROM Tasks UNION SELECT json_extract(value,'$.category') FROM Notes;
 CREATE VIEW IF NOT EXISTS Tags AS SELECT json_extract(value,'$.tags') tags FROM Tasks UNION SELECT json_extract(value,'$.tags') FROM Notes;
 ` +
        Object.entries({
          DailyReports: "daily",
          WeeklyReports: "weekly",
          Achievements: "awards",
          ActivityHistory: "history",
        })
          .map(
            ([v, k]) =>
              "CREATE VIEW IF NOT EXISTS " +
              v +
              " AS SELECT j.key,j.value FROM state,json_each(doc,'$." +
              k +
              "') j;",
          )
          .join(""),
    );
  }
  return connection;
}
export function read(): Data {
  const r = db().getFirstSync<{ doc: string }>(
    "SELECT doc FROM state WHERE id=1",
  );
  return r ? JSON.parse(r.doc) : empty();
}
export function save(d: Data) {
  db().runSync(
    "INSERT OR REPLACE INTO state(id,doc) VALUES(1,?)",
    JSON.stringify(d),
  );
}
