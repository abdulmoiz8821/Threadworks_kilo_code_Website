import { guardArea } from "@/components/app/guards";
import { AppTopBar } from "@/components/app/AppTopBar";

export const metadata = { title: "Notifications" };

export default async function NotificationsLayout({ children }: { children: React.ReactNode }) {
  const user = await guardArea(); // any signed-in role
  return (
    <div className="min-h-screen bg-warm/50">
      <AppTopBar
        user={user}
        area={user.role === "ADMIN" ? "admin" : "customer"}
      />
      <main className="container-page py-8">{children}</main>
    </div>
  );
}
