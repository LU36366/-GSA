import { useEffect, useRef, useState } from "react";

type Props = {
  noteKey: string;
  initialNote: string;
  onSaveNote: (noteKey: string, text: string) => void;
};

export function OralTimerWidget({ noteKey, initialNote, onSaveNote }: Props) {
  const [note, setNote] = useState(initialNote);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState("");
  const timerRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setNote(initialNote);
  }, [noteKey, initialNote]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  function startClock() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    const started = Date.now();
    setElapsed(0);
    timerRef.current = window.setInterval(() => {
      const sec = Math.floor((Date.now() - started) / 1000);
      setElapsed(sec);
      if (sec >= 240 && timerRef.current) {
        window.clearInterval(timerRef.current);
      }
    }, 300);
  }

  function stopClock() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setElapsed(null);
  }

  async function startRecording() {
    if (typeof MediaRecorder !== "function" || !navigator.mediaDevices?.getUserMedia) {
      setStatusMsg("当前浏览器环境不支持麦克风录音，可继续使用倒计时与提纲草稿。");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorderRef.current = recorder;
      recorder.addEventListener("dataavailable", (e) => {
        if (e.data.size) chunks.push(e.data);
      });
      recorder.addEventListener("stop", () => {
        stream.getTracks().forEach((t) => t.stop());
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        if (chunks.length) {
          const url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
          setAudioUrl(url);
          setStatusMsg("录音已就绪，点击播放器回听语速与逻辑停顿。");
        } else {
          setStatusMsg("未采集到音频片段。");
        }
        setRecording(false);
      });
      recorder.start();
      setRecording(true);
      setStatusMsg("正在录音（模拟真实视频面试口述）……");
    } catch {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      setRecording(false);
      setStatusMsg("未获麦克风授权，可直接使用文字与计时器练习。");
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
  }

  function clearAudio() {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl("");
    setStatusMsg("");
  }

  const phaseLabel =
    elapsed === null
      ? "未启动计时"
      : elapsed < 60
        ? `提纲构思 0:${String(60 - elapsed).padStart(2, "0")}`
        : elapsed < 240
          ? `正式口述 ${Math.floor((240 - elapsed) / 60)}:${String((240 - elapsed) % 60).padStart(2, "0")}`
          : "3分钟到时（可收尾总结）";

  return (
    <details className="sr-oral-box">
      <summary>
        <span>🎙️ 限时口述训练（60秒列提纲 + 3分钟结构化口述）</span>
        <em className={elapsed !== null ? "active" : ""}>{phaseLabel}</em>
      </summary>
      <div className="sr-oral-body">
        <label>
          口述关键词提纲（先写 3 个锚点词再开口，避免背稿感）
          <textarea
            rows={2}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              onSaveNote(noteKey, e.target.value);
            }}
            placeholder="例如：① 先锁粒度核对差异 → ② 拆数量/单价/空值三类 → ③ 沉淀SOP防复发"
          />
        </label>
        <div className="sr-oral-controls">
          <button type="button" className="sr-ghost-btn" onClick={startClock}>
            ⏱ 开始 60s+3m 计时
          </button>
          {elapsed !== null && (
            <button type="button" className="sr-ghost-btn" onClick={stopClock}>
              停止计时
            </button>
          )}
          {!recording ? (
            <button type="button" className="sr-ghost-btn" onClick={startRecording}>
              ● 开启录音自检
            </button>
          ) : (
            <button type="button" className="sr-primary-btn" onClick={stopRecording}>
              ■ 停止并回放
            </button>
          )}
          {audioUrl && (
            <button type="button" className="sr-ghost-btn" onClick={clearAudio}>
              清除录音
            </button>
          )}
        </div>
        {audioUrl && <audio controls src={audioUrl} className="sr-audio-player" />}
        {statusMsg && <p className="sr-oral-status">{statusMsg}</p>}
      </div>
    </details>
  );
}
