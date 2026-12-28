import { AppShell } from "@/components/app-shell";
import { MobileHeader } from "@/components/mobile-header";
import { Sidebar } from "@/components/sidebar";

type Props = {
    children: React.ReactNode;
}

const MainLayout = ({ children }: Props) => {
     return (
        <AppShell
          chrome={
            <>
              <MobileHeader />
              <Sidebar className="hidden lg:flex" />
            </>
          }
        >
          {children}
        </AppShell>
     )
}

export default MainLayout;
