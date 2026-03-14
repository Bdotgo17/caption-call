import { Router } from "express";
import { speechToText } from "@workspace/integrations-openai-ai-server/audio";

const router = Router();

router.post("/transcribe", async (req, res) => {
  try {
    const { audio, format } = req.body as { audio: string; format?: string };

    if (!audio) {
      res.status(400).json({ error: "audio field is required" });
      return;
    }

    const audioBuffer = Buffer.from(audio, "base64");
    const text = await speechToText(audioBuffer, (format as "m4a" | "mp4" | "webm" | "wav") || "m4a");

    res.json({ text: text.trim() });
  } catch (err) {
    console.error("Transcription error:", err);
    res.status(500).json({ error: "Transcription failed" });
  }
});

export default router;
