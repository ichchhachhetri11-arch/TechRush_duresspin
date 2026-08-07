export interface SupabaseConfig {
  url: string;
  serviceKey: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    !url ||
    !serviceKey ||
    url.includes("your-project") ||
    serviceKey.includes("your-service-role-key")
  ) {
    return null;
  }

  return {
    url: url.replace(/\/$/, ""),
    serviceKey,
  };
}

/**
 * Perform fetch-based Supabase REST API calls using service role key
 */
export async function supabaseRestCall<T>(
  endpoint: string,
  options: {
    method?: string;
    body?: any;
    headers?: Record<string, string>;
  } = {}
): Promise<{ data: T | null; error: Error | null }> {
  const config = getSupabaseConfig();
  if (!config) {
    return { data: null, error: new Error("Supabase is not configured") };
  }

  try {
    const res = await fetch(`${config.url}/rest/v1/${endpoint}`, {
      method: options.method || "GET",
      headers: {
        apikey: config.serviceKey,
        Authorization: `Bearer ${config.serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    if (!res.ok) {
      const errorText = await res.text();
      return { data: null, error: new Error(`Supabase error ${res.status}: ${errorText}`) };
    }

    const data = await res.json();
    return { data, error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}
