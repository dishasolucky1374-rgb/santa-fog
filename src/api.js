const URL = import.meta.env.VITE_API_URL;

export async function api(body) {
  try {
    const res = await fetch(URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { error: "Server error, try again" };
    return await res.json();
  } catch {
    return { error: "Network problem, try again" };
  }
}