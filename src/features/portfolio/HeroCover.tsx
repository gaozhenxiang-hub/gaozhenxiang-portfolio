import { useRef, useState, type CSSProperties } from "react";
import { projects } from "@/content/projects";
import "./handheld.css";

const coldBlue = projects.find((project) => project.id === "cold-blue");
if (!coldBlue?.video) throw new Error("Cold Blue is missing from the portfolio.");
const { image, video, title } = coldBlue;
const shellLayers = Array.from({ length: 18 }, (_, index) => (index + 1) / 18);

export function HeroCover({ onBrowseWorks }: { onBrowseWorks: () => void }) {
  const musicRef = useRef<HTMLAudioElement>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [cartridgeEjected, setCartridgeEjected] = useState(false);

  function toggleMusic() {
    const music = musicRef.current;
    if (!music) return;
    if (music.paused) {
      void music.play().catch(() => setMusicPlaying(false));
    } else {
      music.pause();
      music.currentTime = 0;
    }
  }

  return (
    <section className="hero-cover" data-testid="hero-cover" aria-labelledby="hero-title">
      <div className="hero-layout">
        <div className="hero-copy">
          <p className="hero-role">AIGC CREATOR</p>
          <h1 id="hero-title">高振翔</h1>
        </div>
        <div className="hero-handheld-scene">
          <div className="hero-handheld" data-cartridge-ejected={cartridgeEjected}>
            <div className="hero-handheld-shell" aria-hidden="true">
              {shellLayers.map((depth) => (
                <i key={depth} style={{ "--layer-depth": depth } as CSSProperties} />
              ))}
            </div>
            <div className="hero-handheld-dial" aria-hidden="true" />
            <div className="hero-cartridge" data-testid="hero-cartridge" aria-hidden="true">
              <span className="hero-cartridge-label" style={{ backgroundImage: `url(${image})` }}>
                <strong>{title}</strong>
              </span>
            </div>
            <div className="hero-handheld-body">
              <div className="hero-handheld-bezel">
                <div className="hero-screen">
                  {!cartridgeEjected && (
                    <>
                      <video
                        data-testid="hero-film"
                        aria-label={title}
                        src={video}
                        poster={image}
                        autoPlay
                        muted
                        loop
                        playsInline
                      />
                      <span className="hero-screen-caption">
                        <strong>{title}</strong>
                      </span>
                    </>
                  )}
                </div>
                <span className="hero-handheld-led" aria-hidden="true" />
              </div>
              <div className="hero-handheld-controls">
                <i className="hero-dpad" aria-hidden="true" />
                <span className="hero-handheld-switches" aria-hidden="true"><i /><i /></span>
                <span className="hero-action-buttons">
                  <button type="button" aria-label="A：音乐" aria-pressed={musicPlaying} onClick={toggleMusic}>A</button>
                  <button
                    type="button"
                    aria-label="B：卡带"
                    aria-pressed={cartridgeEjected}
                    onClick={() => setCartridgeEjected((ejected) => !ejected)}
                  >
                    B
                  </button>
                </span>
                <span className="hero-speaker" aria-hidden="true"><i /><i /><i /><i /></span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <audio
        ref={musicRef}
        data-testid="hero-music"
        src="/hero/blade-fast.mp3"
        preload="metadata"
        loop
        onPlay={() => setMusicPlaying(true)}
        onPause={() => setMusicPlaying(false)}
      />
      <button className="hero-scroll-cue" type="button" onClick={onBrowseWorks} aria-label="Scroll to explore">
        SCROLL TO EXPLORE <span aria-hidden="true">↓</span>
      </button>
    </section>
  );
}
