

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useMarkVideoWatchedMutation } from "@/redux/featured/homeApi.jsx/homeApi";

const UniversalVideoPlayer = ({
  video,
  autoplay = false,
  muted = false,
  aspectRatio = "16:9",
  completionThreshold = 95,
  nearCompletionOffset = 1,
  markWatchedVideoId,
  onReady = () => {},
  onPlay = () => {},
  onPause = () => {},
  onEnded = () => {},
  onError = () => {},
  onProgress = () => {},
  onNearCompletion = () => {},
}) => {
  const iframeRef = useRef(null);
  const playerRef = useRef(null);

  const durationRef = useRef(0);
  const completionTriggeredRef = useRef(false);
  const nearCompletionTriggeredRef = useRef(false);
  const markWatchedSentRef = useRef(false);
  const markWatchedIdRef = useRef(markWatchedVideoId);
  const [markVideoWatched] = useMarkVideoWatchedMutation();
  const markVideoWatchedRef = useRef(markVideoWatched);

  useEffect(() => {
    markWatchedIdRef.current = markWatchedVideoId;
  }, [markWatchedVideoId]);

  useEffect(() => {
    markVideoWatchedRef.current = markVideoWatched;
  }, [markVideoWatched]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const paddingBottom =
    aspectRatio === "4:3"
      ? "75%"
      : aspectRatio === "1:1"
      ? "100%"
      : "56.25%";

  /* Load Bunny Player.js */
  useEffect(() => {
    if (window.playerjs) return;

    const script = document.createElement("script");
    script.src =
      "https://assets.mediadelivery.net/playerjs/playerjs-latest.min.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  /* Init Player */
  useEffect(() => {
    if (!iframeRef.current) return;
    if (!video?.videoId || !video?.libraryId) return;

    let retries = 0;

    const init = () => {
      if (!window.playerjs || !iframeRef.current?.contentWindow) {
        if (retries < 30) {
          retries++;
          setTimeout(init, 300);
        }
        return;
      }

      if (playerRef.current) return;

      const player = new window.playerjs.Player(iframeRef.current);
      playerRef.current = player;

      const fireEnded = () => {
        const mongoId = markWatchedIdRef.current;
        if (mongoId && !markWatchedSentRef.current) {
          markWatchedSentRef.current = true;
          markVideoWatchedRef.current(mongoId).catch(() => {});
        }
        onEnded();
      };

      /* READY */
      player.on("ready", () => {
        setLoading(false);
        onReady();

        let durationTries = 0;

        const fetchDuration = () => {
          player.getDuration((d) => {
            if (!d || isNaN(d)) {
              if (durationTries < 20) {
                durationTries++;
                setTimeout(fetchDuration, 500);
              }
            } else {
              durationRef.current = d;
            }
          });
        };

        fetchDuration();
      });

      player.on("play", onPlay);
      player.on("pause", onPause);

      /* TIME UPDATE */
      player.on("timeupdate", (data) => {
        const currentTime = data?.seconds ?? 0;
        const duration = durationRef.current;

        if (!duration) return;

        const remaining = duration - currentTime;
        const percent = (currentTime / duration) * 100;

        onProgress({
          currentTime,
          duration,
          remainingTime: remaining,
          percentage: percent,
        });

        if (
          remaining <= nearCompletionOffset &&
          remaining > 0 &&
          !nearCompletionTriggeredRef.current
        ) {
          nearCompletionTriggeredRef.current = true;
          onNearCompletion({
            currentTime,
            duration,
            remainingTime: remaining,
            percentage: percent,
          });
        }

        if (
          percent >= completionThreshold &&
          !completionTriggeredRef.current
        ) {
          completionTriggeredRef.current = true;
          fireEnded();
        }
      });

      /* BACKUP EVENTS */
      player.on("ended", () => {
        if (!completionTriggeredRef.current) {
          completionTriggeredRef.current = true;
          fireEnded();
        }
      });

      player.on("error", (e) => {
        setError("Video failed");
        setLoading(false);
        onError(e);
      });
    };

    init();

    return () => {
      try {
        playerRef.current?.off();
        playerRef.current?.destroy?.();
      } catch {}
      playerRef.current = null;
      durationRef.current = 0;
      completionTriggeredRef.current = false;
      nearCompletionTriggeredRef.current = false;
      markWatchedSentRef.current = false;
    };
  }, [
    video?.videoId,
    video?.libraryId,
    completionThreshold,
    nearCompletionOffset,
    markWatchedVideoId,
  ]);

  if (!video?.videoId || !video?.libraryId) {
    return (
      <div style={{ background: "#000", color: "#fff", padding: 40 }}>
        No video
      </div>
    );
  }

  const src = `https://iframe.mediadelivery.net/embed/${video.libraryId}/${video.videoId}?autoplay=${autoplay}&muted=${muted}`;

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        paddingBottom,
        background: "#000",
      }}
    >
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <Loader2 className="w-10 h-10 animate-spin text-white" />
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center text-white">
          {error}
        </div>
      )}

      <iframe
        ref={iframeRef}
        src={src}
        allow="autoplay; fullscreen"
        className="absolute inset-0 w-full h-full border-0"
      />
    </div>
  );
};

export default UniversalVideoPlayer;

