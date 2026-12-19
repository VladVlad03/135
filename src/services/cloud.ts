import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import { Data } from "../types";
import { validate } from "./backup";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL,
  key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const enabled = !!(url && key);
export async function sync(email: string, password: string, d?: Data) {
  if (!url || !key) throw Error("Supabase не настроен");
  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const login = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (login.error || !login.data.user)
    throw Error("Проверьте учётную запись Supabase");
  const uid = login.data.user.id;
  try {
    if (d) {
      const { error } = await client
        .from("planner135")
        .upsert({ id: uid, doc: d });
      if (error) throw Error("Не удалось записать копию");
      return;
    }
    const { data, error } = await client
      .from("planner135")
      .select("doc")
      .eq("id", uid)
      .single();
    if (error) throw Error("Нет доступной копии");
    return validate(data.doc);
  } finally {
    await client.auth.signOut({ scope: "local" });
  }
}
