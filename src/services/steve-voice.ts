import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { RTCPeerConnection, mediaDevices, MediaStream } from "react-native-webrtc";
import InCallManager from "react-native-incall-manager";
import { API_URL } from "../config";
import { auth } from "../firebaseConfig";
import { steveContext } from "./steve-api";
import { track } from "./analytics";

/**
 * Talking to Steve out loud, both ways at once (owner, 23 Nov 2026: "full
 * duplex"). The backend makes a one-minute key for one OpenAI Realtime
 * session (POST /steve/voice: Steve's character, the user's context, his
 * actions as tools); the phone then calls OpenAI directly over WebRTC with
 * it. WebRTC does the echo cancelling, so the user can talk over Steve and
 * he stops to listen. Audio never passes through our server.
 */

export type VoiceAction = "make_plan" | "take_break" | "past_pledges";
export type VoiceState = "idle" | "connecting" | "live" | "ending" | "error";

const CALLS_URL = "https://api.openai.com/v1/realtime/calls";
/** A conversation ends by itself after this long (cost, and it's a coach, not a call centre). */
const MAX_MS = 5 * 60 * 1000;

async function voiceKey(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in to talk to Steve.");
  const { data } = await axios.post(
    `${API_URL}/steve/voice`,
    { context: await steveContext() },
    { headers: { Authorization: `Bearer ${await user.getIdToken()}` }, timeout: 20000 }
  );
  return data.key;
}

export function useSteveVoice(onAction: (a: VoiceAction) => void) {
  const [state, setState] = useState<VoiceState>("idle");
  const [steveText, setSteveText] = useState("");
  const [userText, setUserText] = useState("");
  /** Steve's voice is playing. */
  const [speaking, setSpeaking] = useState(false);
  /** The user is talking (Steve is listening). */
  const [hearing, setHearing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pc = useRef<RTCPeerConnection | null>(null);
  const mic = useRef<MediaStream | null>(null);
  const channel = useRef<any>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // An action Steve called: done once he has finished saying so.
  const pending = useRef<VoiceAction | "end" | null>(null);
  const speakingRef = useRef(false);
  const startedAt = useRef(0);

  const teardown = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    try {
      channel.current?.close();
    } catch {}
    try {
      pc.current?.close();
    } catch {}
    mic.current?.getTracks().forEach((t) => t.stop());
    mic.current = null;
    pc.current = null;
    channel.current = null;
    try {
      InCallManager.stop();
    } catch {}
    speakingRef.current = false;
    setSpeaking(false);
    setHearing(false);
  }, []);

  const stop = useCallback(() => {
    if (startedAt.current) {
      track("steve_voice_ended", { seconds: Math.round((Date.now() - startedAt.current) / 1000) });
      startedAt.current = 0;
    }
    teardown();
    setState("idle");
  }, [teardown]);

  // Runs what Steve asked for, after he has finished his sentence.
  const settle = useCallback(() => {
    const a = pending.current;
    if (!a) return;
    pending.current = null;
    stop();
    if (a !== "end") onAction(a);
  }, [onAction, stop]);

  const send = (event: object) => {
    try {
      channel.current?.send(JSON.stringify(event));
    } catch {}
  };

  const onEvent = useCallback(
    (e: any) => {
      switch (e.type) {
        case "response.created":
          setSteveText("");
          break;
        case "response.output_audio_transcript.delta":
          setSteveText((t) => t + (e.delta ?? ""));
          break;
        case "output_audio_buffer.started":
          speakingRef.current = true;
          setSpeaking(true);
          break;
        case "output_audio_buffer.stopped":
        case "output_audio_buffer.cleared":
          speakingRef.current = false;
          setSpeaking(false);
          if (pending.current) setTimeout(settle, 300);
          break;
        case "input_audio_buffer.speech_started":
          setHearing(true);
          setUserText("");
          break;
        case "input_audio_buffer.speech_stopped":
          setHearing(false);
          break;
        case "conversation.item.input_audio_transcription.completed":
          if (typeof e.transcript === "string") setUserText(e.transcript.trim());
          break;
        case "response.done": {
          const calls = (e.response?.output ?? []).filter((o: any) => o.type === "function_call");
          for (const c of calls) {
            const name = c.name as string;
            if (name === "make_plan" || name === "take_break" || name === "past_pledges" || name === "end_conversation") {
              pending.current = name === "end_conversation" ? "end" : name;
              track("steve_voice_action", { action: name });
              // Tell the model it happened, so the conversation stays well formed.
              send({
                type: "conversation.item.create",
                item: { type: "function_call_output", call_id: c.call_id, output: JSON.stringify({ ok: true }) },
              });
            }
          }
          // Already quiet (he called it without speaking): go now.
          if (pending.current && !speakingRef.current) setTimeout(settle, 600);
          break;
        }
        case "error":
          console.warn("steve voice:", e.error?.message ?? e);
          break;
      }
    },
    [settle]
  );

  const start = useCallback(async () => {
    if (pc.current) return;
    setError(null);
    setSteveText("");
    setUserText("");
    setState("connecting");
    try {
      const key = await voiceKey();
      // The loudspeaker, not the earpiece; WebRTC's voice processing cancels the echo.
      InCallManager.start({ media: "audio" });
      InCallManager.setForceSpeakerphoneOn(true);

      const conn = new RTCPeerConnection({});
      pc.current = conn;
      const stream = (await mediaDevices.getUserMedia({ audio: true, video: false })) as MediaStream;
      mic.current = stream;
      stream.getTracks().forEach((t) => conn.addTrack(t, stream));
      // Steve's voice arrives as a remote audio track and plays by itself.
      const dc = conn.createDataChannel("oai-events");
      channel.current = dc;
      (dc as any).addEventListener("message", (m: any) => {
        try {
          onEvent(JSON.parse(m.data));
        } catch {}
      });
      (dc as any).addEventListener("open", () => {
        // Steve speaks first: a casual hello (his instructions say how).
        send({ type: "response.create" });
      });

      const offer = await conn.createOffer({});
      await conn.setLocalDescription(offer);
      const res = await fetch(CALLS_URL, {
        method: "POST",
        body: offer.sdp,
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/sdp" },
      });
      if (!res.ok) throw new Error(`OpenAI ${res.status}`);
      await conn.setRemoteDescription({ type: "answer", sdp: await res.text() });

      startedAt.current = Date.now();
      track("steve_voice_started");
      setState("live");
      timer.current = setTimeout(() => {
        pending.current = "end";
        send({
          type: "response.create",
          response: { instructions: "Time's up for now. Say a warm, very short goodbye, then call end_conversation." },
        });
      }, MAX_MS);
    } catch (e: any) {
      teardown();
      const fromServer = e?.response?.data?.error;
      setError(typeof fromServer === "string" ? fromServer : "Hmm, I can't talk right now. Try me again in a bit?");
      setState("error");
    }
  }, [onEvent, teardown]);

  // Hang up when leaving the screen.
  useEffect(() => () => teardown(), [teardown]);

  return { state, steveText, userText, speaking, hearing, error, start, stop };
}
