"use client";

import { usePathname } from "next/navigation";

type Props = {
  chrome: React.ReactNode; // cabeçalho mobile + sidebar
  children: React.ReactNode;
};

// Durante a prova (rota /take) escondemos sidebar e cabeçalho: modo foco.
export function AppShell({ chrome, children }: Props) {
  const pathname = usePathname();
  const focus = /^\/exam\/\d+\/attempt\/\d+\/take/.test(pathname);

  if (focus) return <main className="min-h-screen">{children}</main>;

  return (
    <>
      {chrome}
      <main className="lg:pl-64 h-full pt-12.5 lg:pt-0">
        <div className="max-w-264 mx-auto pt-6 h-full">{children}</div>
      </main>
    </>
  );
}
