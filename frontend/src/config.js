const rawBase = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const API_ROOT = rawBase.replace(/\/+$/, "");
export const API_BASE = `${API_ROOT}/api`;
