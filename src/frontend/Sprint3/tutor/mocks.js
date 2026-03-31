const MOCKS = {
  "/CSE442/2026-Spring/cse-442k/backend/tutor_search.php": (url) => {
    const query = new URL(url, "http://localhost").searchParams.get("query") || "";
    const tutors = [
      { id: 1, name: "Sarah Chen", subject: "math", rating: 4.9 },
      { id: 2, name: "David Lee", subject: "math", rating: 4.7 },
      { id: 3, name: "Priya Nair", subject: "physics", rating: 4.8 },
      { id: 4, name: "James Wu", subject: "chemistry", rating: 4.5 },
    ].filter(t => !query || t.subject.includes(query) || t.name.toLowerCase().includes(query));
    return { success: true, tutors };
  },

  "/CSE442/2026-Spring/cse-442k/backend/tutor_chat_get.php": (url) => {
    const tutorId = new URL(url, "http://localhost").searchParams.get("tutor_id");
    return {
      success: true,
      tutor: { id: Number(tutorId), name: "Sarah Chen" },
      messages: [
        { id: 1, sender: "Sarah Chen", text: "Hi! What do you need help with?" },
        { id: 2, sender: "paul123",    text: "I need help with algebra." },
      ],
    };
  },

  "/CSE442/2026-Spring/cse-442k/backend/tutor_chat_send.php": (url, options) => {
    const body = Object.fromEntries(new URLSearchParams(options?.body));
    const text = (body.message || "").trim();
    if (!text) return { status: 400, json: { success: false, error: "Message required" } };
    return {
      success: true,
      message: { id: Date.now(), sender: "paul123", text },
    };
  },

  "/CSE442/2026-Spring/cse-442k/backend/get_user_info.php": () => ({
    success: true,
    data: { username: "paul123", pfp_path: "" },
  }),

  "/CSE442/2026-Spring/cse-442k/backend/balance.php": () => ({
    success: true, coins: 150,
  }),
};

export function mockFetch(url, options) {
  const path = url.split("?")[0];
  const handler = Object.entries(MOCKS).find(([k]) => url.includes(k));
  if (!handler) return fetch(url, options); // pass through anything not mocked

  const result = handler[1](url, options);
  const { status = 200, json: jsonOverride, ...rest } = result?.status
    ? result
    : { json: result };

  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(jsonOverride ?? rest),
  });
}