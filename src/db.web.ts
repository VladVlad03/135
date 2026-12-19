import { Data, empty } from "./types";
export function read(): Data {
  const v = localStorage.getItem("planner135");
  return v ? JSON.parse(v) : empty();
}
export function save(d: Data) {
  localStorage.setItem("planner135", JSON.stringify(d));
}
