// src/App.tsx
import { AppContextProvider } from '@/context/AppContext';
import { AppShell } from '@/components/shell/AppShell';

function App() {
  return (
    <AppContextProvider>
      <AppShell />
    </AppContextProvider>
  );
}

export default App;
