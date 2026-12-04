const API_URL = import.meta.env.VITE_API_URL

// POST JSON and return the parsed response, or throw an Error with a readable message
export async function postJson(path, body) {
  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Could not reach the server. Is the API running?')
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    // response had no JSON body
  }

  if (!res.ok) {
    // Nest sends validation errors as an array of messages
    const message = Array.isArray(data?.message)
      ? data.message.join('. ')
      : data?.message
    throw new Error(message || `Request failed (${res.status})`)
  }
  return data
}