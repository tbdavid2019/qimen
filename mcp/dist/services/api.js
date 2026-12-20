/**
 * Wrapper for remote API calls to qi.david888.com.
 */
/**
 * Perform a POST request to qi.david888.com
 */
export async function makeApiRequest(endpoint, data) {
    const baseUrl = (process.env.QIMEN_API_BASE_URL || "https://qi.david888.com").replace(/\/+$/, "");
    const cleanEndpoint = endpoint.replace(/^\/+/, "");
    const url = `${baseUrl}/api/${cleanEndpoint}`;
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
            signal: AbortSignal.timeout(30000),
        });
        const json = await response.json().catch(() => null);
        if (!response.ok) {
            const serverMsg = json?.error || json?.message || response.statusText;
            throw new Error(`API request failed with status ${response.status}: ${serverMsg}`);
        }
        return json;
    }
    catch (error) {
        if (error instanceof Error) {
            throw new Error(`Network/API Error: ${error.message}`);
        }
        throw new Error("Unknown error occurred during API request");
    }
}
//# sourceMappingURL=api.js.map