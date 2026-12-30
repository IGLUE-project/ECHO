import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import ReactPlayer from "react-player";

const Player = typeof ReactPlayer === "function" ? ReactPlayer : ReactPlayer?.default;

const YOUTUBE_URL_RE =
  /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|watch\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))((\w|-){11})|youtube\.com\/playlist\?list=|youtube\.com\/user\//i;
const VIMEO_URL_RE = /vimeo\.com\/(?!progressive_redirect).+/i;
const DIRECT_MEDIA_EXT_RE = /\.(mp4|og[gv]|webm|mov|m4v|m3u8)(#t=[,\d+]+)?($|\?)/i;

/**
 * Returns true when url points to a YouTube or Vimeo page that needs react-player
 * rather than a plain HTML <video> element.
 */
export function isEmbedVideoUrl(url) {
  if (typeof url !== "string" || !url) return false;
  if (YOUTUBE_URL_RE.test(url)) return true;
  return VIMEO_URL_RE.test(url) && !DIRECT_MEDIA_EXT_RE.test(url);
}

// How long to wait for a YouTube or Vimeo video to start before letting the player tap it directly
const START_TIMEOUT_MS = 3000;

const EmbedVideo = forwardRef(function EmbedVideo(
  { src, className, style, width, controls, playsInline, onPlay, onEnded, onError, onContextMenu },
  ref
) {
  const playerRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  // Some phones only start an embedded video when the player taps the video itself.
  // Taps normally go to the room's own play/pause overlay, so they are let through
  // to the video only while it was asked to play and has not started.
  const [tapThrough, setTapThrough] = useState(false);
  const startTimerRef = useRef(null);

  const stopWaitingForStart = () => {
    clearTimeout(startTimerRef.current);
    startTimerRef.current = null;
    setTapThrough(false);
  };

  useEffect(() => {
    playingRef.current = false;
    setPlaying(false);
    setTapThrough(false);
    return () => clearTimeout(startTimerRef.current);
  }, [src]);

  useImperativeHandle(
    ref,
    () => ({
      get paused() {
        return !playingRef.current;
      },
      get currentTime() {
        try {
          return playerRef.current?.getCurrentTime?.() ?? 0;
        } catch {
          return 0;
        }
      },
      set currentTime(seconds) {
        if (typeof seconds === "number" && playerRef.current) {
          try {
            playerRef.current.seekTo(seconds, "seconds");
          } catch {
            // Ignore seek before player is ready
          }
        }
      },
      play() {
        playingRef.current = true;
        setPlaying(true);
        clearTimeout(startTimerRef.current);
        startTimerRef.current = setTimeout(() => setTapThrough(true), START_TIMEOUT_MS);
        return Promise.resolve();
      },
      pause() {
        playingRef.current = false;
        setPlaying(false);
        stopWaitingForStart();
      },
      load() {
        playingRef.current = false;
        setPlaying(false);
        stopWaitingForStart();
      },
    }),
    []
  );

  const wrapperStyle = {
    ...(className ? {} : { width: width || "100%", aspectRatio: "16 / 9", maxHeight: "100%" }),
    overflow: "hidden",
    ...style,
    pointerEvents: tapThrough ? "auto" : "none",
  };

  return (
    <div className={className} style={wrapperStyle} onContextMenu={onContextMenu}>
      <Player
        ref={playerRef}
        url={src}
        playing={playing}
        controls={Boolean(controls)}
        playsinline={Boolean(playsInline)}
        width="100%"
        height="100%"
        onPlay={() => {
          playingRef.current = true;
          stopWaitingForStart();
          onPlay?.();
        }}
        onPause={() => {
          playingRef.current = false;
        }}
        onEnded={() => {
          playingRef.current = false;
          setPlaying(false);
          stopWaitingForStart();
          onEnded?.();
        }}
        onError={(err) => {
          playingRef.current = false;
          setPlaying(false);
          stopWaitingForStart();
          onError?.(err);
        }}
        config={{
          youtube: {
            playerVars: {
              rel: 0,
              modestbranding: 1,
              playsinline: 1,
            },
          },
          vimeo: {
            playerOptions: {
              playsinline: true,
            },
          },
        }}
      />
    </div>
  );
});

/**
 * Shared room video player.
 * Uses react-player for YouTube and Vimeo links, and keeps a plain <video> element for all other links.
 */
export const RoomVideo = forwardRef(function RoomVideo(
  {
    src,
    className,
    style,
    width,
    controls,
    preload,
    playsInline,
    onLoadedData,
    onPlay,
    onEnded,
    onError,
    onContextMenu,
    ...rest
  },
  ref
) {
  if (isEmbedVideoUrl(src)) {
    return (
      <EmbedVideo
        ref={ref}
        src={src}
        className={className}
        style={style}
        width={width}
        controls={controls}
        playsInline={playsInline}
        onPlay={onPlay}
        onEnded={onEnded}
        onError={onError}
        onContextMenu={onContextMenu}
      />
    );
  }

  return (
    <video
      ref={ref}
      src={src}
      className={className}
      style={style}
      width={width}
      controls={controls}
      preload={preload}
      playsInline={playsInline}
      onLoadedData={onLoadedData}
      onPlay={onPlay}
      onEnded={onEnded}
      onError={onError}
      onContextMenu={onContextMenu}
      {...rest}
    />
  );
});
