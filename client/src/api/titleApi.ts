export async function generateTitle(message: string, response: string): Promise<string> {
  try {
    const res = await fetch("/api/title", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, response }),
    });
    if (!res.ok) return "";
    const data = (await res.json()) as { title?: string };
    return data.title?.trim() || "";
  } catch {
    return "";
  }
}
