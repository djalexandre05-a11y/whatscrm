import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import { Readable, PassThrough } from "stream";
import { Buffer } from "buffer";

if (ffmpegPath) {
  ffmpeg.setFfmpegPath(ffmpegPath);
}

export async function transcodeWebMToOgg(inputBuffer: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const inputStream = new Readable();
    inputStream.push(inputBuffer);
    inputStream.push(null);

    const chunks: Buffer[] = [];
    const outputStream = new PassThrough();

    outputStream.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    outputStream.on("end", () => resolve(Buffer.concat(chunks)));
    outputStream.on("error", (err: Error) => reject(err));

    ffmpeg(inputStream)
      .inputFormat("webm")
      .audioCodec("libopus")
      .format("ogg")
      .on("error", (err: Error) => {
        console.error("FFmpeg Error:", err);
        reject(err);
      })
      .pipe(outputStream, { end: true });
  });
}
