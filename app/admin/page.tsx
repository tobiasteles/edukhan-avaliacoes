

import { getSessionUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { AdminClient } from "./admin-client";

const AdminPage = async () => {
  const user = await getSessionUser();

  if (!user) redirect("/entrar/professor");
  if (user.role === "student") redirect("/dashboard");

  return <AdminClient role={user.role} />
};

export default AdminPage;
