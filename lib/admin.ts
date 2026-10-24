import { auth } from "@clerk/nextjs/server";
import { isAdminId } from "@/lib/admin-ids";

export const getIsAdmin = async () => {
  const { userId } = await auth();
  return isAdminId(userId);
};
