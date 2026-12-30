import { NewProjectClient } from "@/components/workspace/NewProjectClient";
import { WorkspaceNavbar } from "@/components/workspace/WorkspaceNavbar";

export default function NewProjectPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground print:hidden"
      >
        Skip to main content
      </a>
      <WorkspaceNavbar currentRoute="new" />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-6 sm:py-6"
      >
        <NewProjectClient />
      </main>
    </div>
  );
}
