export const isAdminId = (userId?: string | null): boolean => {
  if (!userId) return false;

  const ids = (process.env.ADMIN_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  return ids.includes(userId);
};
