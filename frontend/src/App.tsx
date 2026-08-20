import { useState } from "react";
import { SpideyFX } from "@/components/SpideyFX";
import Landing from "@/screens/Landing";
import Quiz from "@/screens/Quiz";

/** No router needed — two screens, one piece of state. */
export default function App() {
  const [screen, setScreen] = useState<"home" | "quiz">("home");

  return (
    <>
      <SpideyFX />
      {screen === "home" ? (
        <Landing onStart={() => setScreen("quiz")} />
      ) : (
        <Quiz onExit={() => setScreen("home")} />
      )}
    </>
  );
}
