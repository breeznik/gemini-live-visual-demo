import { useAppStore } from "./store";
import { useVoiceSession } from "./hooks/useVoiceSession";
import { CallScreen } from "./components/CallScreen";

function App() {
  const geminiKey = useAppStore((s) => s.geminiKey);
  const openrouterKey = useAppStore((s) => s.openrouterKey);
  const session = useVoiceSession({ geminiKey, openrouterKey });
  return <CallScreen session={session} />;
}

export default App;
