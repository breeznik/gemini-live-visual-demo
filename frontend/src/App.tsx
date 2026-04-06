import { useAppStore } from "./store";
import { useVoiceSession } from "./hooks/useVoiceSession";
import { KeySetup } from "./components/KeySetup";
import { CallScreen } from "./components/CallScreen";

function App() {
  const keysReady = useAppStore((s) => s.keysReady);

  if (!keysReady) return <KeySetup />;
  return <VoiceApp />;
}

function VoiceApp() {
  const geminiKey = useAppStore((s) => s.geminiKey);
  const openrouterKey = useAppStore((s) => s.openrouterKey);

  const session = useVoiceSession({ geminiKey, openrouterKey });

  return <CallScreen session={session} />;
}

export default App;
