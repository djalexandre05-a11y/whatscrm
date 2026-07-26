import { createServerFn } from "@tanstack/react-start";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

export const getElevenLabsVoices = createServerFn({ method: "POST" })
  .validator((apiKey: string) => {
    if (!apiKey) throw new Error("ElevenLabs API Key is required");
    return apiKey;
  })
  .handler(async ({ data: apiKey }) => {
    const client = new ElevenLabsClient({ apiKey });
    const voices = await client.voices.getAll();
    return voices.voices?.map((v: any) => ({
      id: v.voiceId,
      name: v.name,
      previewUrl: v.previewUrl,
    })) || [];
  });

export const generateElevenLabsAudio = createServerFn({ method: "POST" })
  .validator((input: { apiKey: string; text: string; voiceId: string }) => {
    if (!input.apiKey || !input.text || !input.voiceId) throw new Error("Missing ElevenLabs parameters");
    return input;
  })
  .handler(async ({ data: { apiKey, text, voiceId } }) => {
    const client = new ElevenLabsClient({ apiKey });
    
    // Text to speech returns a ReadableStream
    const audioStream = await client.textToSpeech.convert(voiceId, {
      outputFormat: "mp3_44100_128",
      text: text,
      modelId: "eleven_multilingual_v2",
    });

    // Read the stream
    const reader = audioStream.getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    
    // Convert to a single Buffer
    const totalLength = chunks.reduce((acc, val) => acc + val.length, 0);
    const resultBuffer = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      resultBuffer.set(chunk, offset);
      offset += chunk.length;
    }
    const buffer = Buffer.from(resultBuffer);
    
    return {
      base64: buffer.toString("base64"),
      mimeType: "audio/mpeg",
    };
  });
