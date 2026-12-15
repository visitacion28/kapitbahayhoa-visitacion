// Connect the React frontend to the hosted PHP backend.
const API = "https://kapitbahayhoa-visitacion.ethiodeploy.app";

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
      "Cannot connect to the KapitbahayHOA backend. Please check your internet connection."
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
