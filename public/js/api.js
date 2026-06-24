export async function api(path, method = "GET", body = null) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  // eslint-disable-next-line no-undef
  const res = await fetch(`/api${path}`, opts);
  if (!res.ok) throw new Error((await res.json()).error || "Request failed");
  return res.json();
}
