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

const EmbedVideo = forwardRef(function EmbedVideo(
  { src, className, style, width, controls, playsInline, onPlay, onEnded, onError, onContextMenu },
  ref
) {
  const playerRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);

  useEffect(() => {
    playingRef.current = false;
    setPlaying(false);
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
        return Promise.resolve();
      },
      pause() {
        playingRef.current = false;
        setPlaying(false);
      },
      load() {
        playingRef.current = false;
        setPlaying(false);
      },
    }),
    []
  );

  const wrapperStyle = {
    ...(className ? {} : { width: width || "100%", aspectRatio: "16 / 9", maxHeight: "100%" }),
    overflow: "hidden",
    ...style,
    pointerEvents: "none",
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
          onPlay?.();
        }}
        onPause={() => {
          playingRef.current = false;
        }}
        onEnded={() => {
          playingRef.current = false;
          setPlaying(false);
          onEnded?.();
        }}
        onError={(err) => {
          playingRef.current = false;
          setPlaying(false);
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
