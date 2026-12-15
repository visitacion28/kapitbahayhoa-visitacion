// One place for all calls to your PHP API.
// ALWAYS use relative paths that start with /api/ so the same code works:
//   - locally   (Vite forwards /api to XAMPP, see vite.config.js)
//   - staging   (https://<you>-dev.aws-deployhost.online/api/...)
//   - production(https://<you>.aws-deployhost.online/api/...)
// Never hard-code http://localhost/... in your React code.


const API = "/api";

export async function apiRequest(endpoint, options = {}) {
  let response;

  try {
    response = await fetch(`${API}/${endpoint}`, {
      credentials: "include",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    throw new Error(
      "Cannot connect to the PHP API. Check Apache and your Vite proxy."
    );
  }

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("The PHP API returned an invalid response.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || `Request failed: ${response.status}`
    );
  }

  return result;
}
