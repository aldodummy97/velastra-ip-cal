/**
 * Maps database/API errors to user-friendly messages.
 * Never expose raw error details to users.
 */
export const getUserFriendlyError = (error: any, fallback = "Terjadi kesalahan, silakan coba lagi"): string => {
  if (!error) return fallback;
  
  const code = error.code;
  const message = error.message?.toLowerCase() || "";

  if (code === "23505") return "Data sudah ada";
  if (code === "23503") return "Data terkait tidak ditemukan";
  if (code === "42501" || message.includes("rls") || message.includes("policy")) return "Akses ditolak";
  if (code === "23502") return "Data tidak lengkap";
  if (message.includes("network") || message.includes("fetch")) return "Gagal terhubung ke server";

  return fallback;
};
