import React from "react";
import { Toaster } from "sonner";
import { ThemeProvider } from "./components/theme-provider";
import SinglePageApp from "./SinglePageApp";

const App: React.FC = () => {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <div className="flex min-h-screen flex-col">
        <main className="flex-1">
          <SinglePageApp />
        </main>
      </div>
      <Toaster position="top-center" richColors closeButton />
    </ThemeProvider>
  );
};

export default App;
