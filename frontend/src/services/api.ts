export const API_BASE_URL = "https://apidriftwatch.onrender.com";

export async function runImpactAnalysis(
  oldSpec: File,
  newSpec: File,
  dependencies?: File
) {
  const form = new FormData();
  form.append("old_spec", oldSpec);
  form.append("new_spec", newSpec);
  if (dependencies) {
    form.append("dependencies", dependencies);
  }

  const response = await fetch(`${API_BASE_URL}/api/impact`, {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail ?? `Request failed with status ${response.status}`);
  }

  return response.json();
}