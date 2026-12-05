import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Shell from './components/Shell';
import RequireAuth from './components/RequireAuth';
import Home from './pages/Home';
import Terms from './pages/Terms';
import Chat from './pages/Chat';
import Games from './pages/Games';
import Ai from './pages/Ai';
import Settings from './pages/Settings';
import Casino from './pages/Casino';
import Leaderboard from './pages/Leaderboard';
import Applications from './pages/Applications';
import ModPanel from './pages/ModPanel';

const auth = (el: React.ReactElement) => <RequireAuth>{el}</RequireAuth>;

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/games" element={<Games />} />
          <Route path="/ai" element={<Ai />} />
          <Route path="/chat" element={auth(<Chat />)} />
          <Route path="/settings" element={auth(<Settings />)} />
          <Route path="/casino" element={auth(<Casino />)} />
          <Route path="/leaderboard" element={auth(<Leaderboard />)} />
          <Route path="/applications" element={auth(<Applications />)} />
          <Route path="/staff" element={auth(<Applications />)} />
          <Route path="/mod" element={auth(<ModPanel />)} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
