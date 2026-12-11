import { useEffect, useState } from "react";
import { configApi } from "../api/services";
import type { PasswordPolicy } from "../types";

/** Inatumika kama server haipatikani; server ndiyo inayoamua mwisho. */
const FALLBACK_POLICY: PasswordPolicy = { min_length: 8, require_complexity: false };

let cachedPolicy: PasswordPolicy | null = null;

/** Sheria za nenosiri kutoka GET /config/ (huhifadhiwa kwa muda wa app ikiwa wazi). */
export function usePasswordPolicy(): PasswordPolicy {
  const [policy, setPolicy] = useState<PasswordPolicy>(cachedPolicy || FALLBACK_POLICY);

  useEffect(() => {
    if (cachedPolicy) return;
    let active = true;
    configApi
      .get()
      .then(({ data }) => {
        if (!data?.password_policy) return;
        cachedPolicy = data.password_policy;
        if (active) setPolicy(data.password_policy);
      })
      .catch(() => {
        // Tumia FALLBACK_POLICY; server itakataa nenosiri dhaifu yenyewe
      });
    return () => {
      active = false;
    };
  }, []);

  return policy;
}
