// src/App.tsx
import { AppContextProvider } from '@/context/AppContext';

function App() {
  return (
    <AppContextProvider>
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 flex items-center justify-center">
        <h1 className="text-white text-3xl font-bold">RS1 Taxiteller Guide</h1>
      </div>
    </AppContextProvider>
  );
}

export default App;
