import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import "./App.css";

const WIDTH = 432;
const HEIGHT = 768;
const FLOOR_Y = 700;
const BIRD_X = 105;
const PIPE_GAP = 190;

class FlightScene extends Phaser.Scene {
    constructor() {
        super("FlightScene");
        this.mode = "ready";
        this.score = 0;
        this.pipePairs = [];
    }

    create() {
        this.drawBackdrop();
        this.createTextures();
        this.createWorld();

        this.physics.world.gravity.y = 920;
        this.bird = this.physics.add.image(BIRD_X, HEIGHT / 2, "bird");
        this.bird.setScale(0.65);
        this.bird.setCircle(17, 8, 7);
        this.bird.setCollideWorldBounds(false);
        this.bird.body.setGravityY(0);
        this.physics.add.collider(
            this.bird,
            this.ground,
            this.endGame,
            null,
            this,
        );

        this.pipes = this.physics.add.group({
            allowGravity: false,
            immovable: true,
        });
        this.physics.add.overlap(
            this.bird,
            this.pipes,
            this.endGame,
            null,
            this,
        );
        this.spawnTimer = this.time.addEvent({
            delay: 1480,
            callback: this.spawnPipePair,
            callbackScope: this,
            loop: true,
            paused: true,
        });

        this.input.on("pointerdown", this.flap, this);
        this.input.keyboard?.on("keydown-SPACE", this.flap, this);
        this.input.keyboard?.on("keydown-UP", this.flap, this);
        this.game.events.emit("gameState", "ready");
        this.game.events.emit("scoreChange", 0);
    }

    drawBackdrop() {
        const art = this.add.graphics();
        art.fillStyle(0x70c5ce, 1);
        art.fillRect(0, 0, WIDTH, HEIGHT);
        art.fillStyle(0xffe6a1, 1);
        art.fillCircle(340, 112, 30);

        art.fillStyle(0xf4f4ce, 0.9);
        [
            [52, 200, 0.8],
            [288, 290, 0.7],
        ].forEach(([x, y, scale]) => {
            art.fillCircle(x, y, 22 * scale);
            art.fillCircle(x + 24 * scale, y - 10 * scale, 29 * scale);
            art.fillCircle(x + 52 * scale, y, 20 * scale);
            art.fillRect(x, y, 52 * scale, 20 * scale);
        });

        art.fillStyle(0x93d94e, 1);
        art.fillPoints(
            [
                { x: 0, y: 430 },
                { x: 125, y: 344 },
                { x: 250, y: 422 },
                { x: 390, y: 328 },
                { x: 550, y: 430 },
                { x: 700, y: 350 },
                { x: 850, y: 424 },
                { x: 960, y: 360 },
                { x: 960, y: FLOOR_Y },
                { x: 0, y: FLOOR_Y },
            ],
            true,
        );
        art.fillStyle(0x75c53c, 1);
        art.fillPoints(
            [
                { x: 0, y: 482 },
                { x: 170, y: 400 },
                { x: 330, y: 482 },
                { x: 490, y: 390 },
                { x: 665, y: 482 },
                { x: 810, y: 402 },
                { x: 960, y: 480 },
                { x: 960, y: FLOOR_Y },
                { x: 0, y: FLOOR_Y },
            ],
            true,
        );
        this.backdrop = art;
    }

    createTextures() {
        const birdArt = this.make.graphics({ x: 0, y: 0, add: false });
        birdArt.fillStyle(0x263e46, 1);
        birdArt.fillEllipse(32, 34, 57, 48);
        birdArt.fillStyle(0xf3bd48, 1);
        birdArt.fillEllipse(29, 34, 49, 39);
        birdArt.fillStyle(0xe89536, 1);
        birdArt.fillEllipse(22, 38, 22, 17);
        birdArt.fillStyle(0xfff8de, 1);
        birdArt.fillCircle(43, 25, 9);
        birdArt.fillStyle(0x293a3e, 1);
        birdArt.fillCircle(46, 25, 3.5);
        birdArt.fillStyle(0xed7952, 1);
        birdArt.fillTriangle(53, 34, 73, 39, 53, 43);
        birdArt.lineStyle(2, 0xd8872f, 0.9);
        birdArt.strokeEllipse(32, 34, 57, 48);
        birdArt.generateTexture("bird", 78, 70);
        birdArt.destroy();

        const makePipe = (key, capAtBottom) => {
            const pipeArt = this.make.graphics({ x: 0, y: 0, add: false });
            const bodyY = capAtBottom ? 0 : 42;
            const bodyHeight = 578;
            pipeArt.fillStyle(0x4a8f20, 1);
            pipeArt.fillRect(8, bodyY, 72, bodyHeight);
            pipeArt.fillStyle(0x9bdc4b, 1);
            pipeArt.fillRect(17, bodyY, 13, bodyHeight);
            pipeArt.fillStyle(0x6bb52e, 1);
            pipeArt.fillRect(69, bodyY, 11, bodyHeight);
            pipeArt.lineStyle(3, 0x4a8f20, 1);
            pipeArt.strokeRect(8, bodyY, 72, bodyHeight);
            const capY = capAtBottom ? 578 : 0;
            pipeArt.fillStyle(0x76c936, 1);
            pipeArt.fillRect(0, capY, 88, 42);
            pipeArt.lineStyle(3, 0x4a8f20, 1);
            pipeArt.strokeRect(0, capY, 88, 42);
            pipeArt.fillStyle(0xa6e75b, 1);
            pipeArt.fillRect(8, capY + 5, 12, 30);
            pipeArt.generateTexture(key, 88, 620);
            pipeArt.destroy();
        };

        makePipe("pipe-top", true);
        makePipe("pipe-bottom", false);

        const groundArt = this.make.graphics({ x: 0, y: 0, add: false });
        groundArt.fillStyle(0xd8b873, 1);
        groundArt.fillRect(0, 0, 96, 70);
        groundArt.fillStyle(0x8dd34f, 1);
        groundArt.fillRect(0, 0, 96, 13);
        groundArt.fillStyle(0x75bd3b, 1);
        for (let x = 0; x < 96; x += 24) {
            groundArt.fillTriangle(x, 0, x + 12, 13, x + 24, 0);
        }
        groundArt.lineStyle(2, 0xb99c60, 0.7);
        groundArt.lineBetween(0, 32, 96, 32);
        groundArt.generateTexture("ground", 96, 70);
        groundArt.destroy();
    }

    createWorld() {
        this.groundVisual = this.add.tileSprite(
            WIDTH / 2,
            FLOOR_Y + 35,
            WIDTH,
            70,
            "ground",
        );
        this.ground = this.add.rectangle(
            WIDTH / 2,
            FLOOR_Y + 41,
            WIDTH,
            52,
            0x000000,
            0,
        );
        this.physics.add.existing(this.ground, true);
    }

    startGame() {
        if (this.mode === "dead") {
            this.pipes.clear(true, true);
            this.pipePairs = [];
            this.bird.setPosition(BIRD_X, HEIGHT / 2);
            this.bird.setAngle(0);
            this.bird.body.reset(BIRD_X, HEIGHT / 2);
            this.score = 0;
            this.game.events.emit("scoreChange", 0);
        }
        this.mode = "playing";
        this.spawnTimer.paused = false;
        this.game.events.emit("gameState", "playing");
        this.flap();
    }

    flap() {
        if (this.mode === "ready" || this.mode === "dead") {
            this.startGame();
            return;
        }
        this.bird.setVelocityY(-350);
        this.bird.setAngularVelocity(-100);
        this.game.events.emit("flapSound");
    }

    spawnPipePair() {
        if (this.mode !== "playing") return;
        const gapTop = Phaser.Math.Between(116, 330);
        const x = WIDTH + 70;
        const top = this.pipes.create(x, gapTop, "pipe-top");
        top.setOrigin(0.5, 1).setSize(72, 620).setOffset(8, 0);
        const bottom = this.pipes.create(x, gapTop + PIPE_GAP, "pipe-bottom");
        bottom.setOrigin(0.5, 0).setSize(72, 620).setOffset(8, 0);
        top.setVelocityX(-250);
        bottom.setVelocityX(-250);
        this.pipePairs.push({ x, top, bottom, scored: false });
    }

    endGame() {
        if (this.mode !== "playing") return;
        this.mode = "dead";
        this.spawnTimer.paused = true;
        this.bird.setVelocity(0, 0);
        this.bird.setAngularVelocity(0);
        this.pipes.setVelocityX(0);
        this.game.events.emit("gameState", "dead");
        this.game.events.emit("hitSound");
    }

    update(time) {
        if (this.mode === "ready") {
            this.bird.y = HEIGHT / 2 + Math.sin(time / 190) * 9;
            this.bird.angle = Math.sin(time / 250) * 4;
        }
        if (this.mode !== "playing") return;

        this.bird.angle = Phaser.Math.Clamp(
            this.bird.body.velocity.y * 0.055,
            -24,
            78,
        );
        if (this.bird.y < -30) this.endGame();

        this.pipePairs = this.pipePairs.filter((pair) => {
            if (!pair.scored && pair.x + 44 < this.bird.x) {
                pair.scored = true;
                this.score += 1;
                this.game.events.emit("scoreChange", this.score);
                this.game.events.emit("scoreSound");
            }
            if (pair.x < -100) {
                pair.top.destroy();
                pair.bottom.destroy();
                return false;
            }
            pair.x = pair.top.x;
            return true;
        });
        this.groundVisual.tilePositionX += 2.5;
    }
}

function App() {
    const gameHost = useRef(null);
    const game = useRef(null);
    const audioContext = useRef(null);
    const [gameState, setGameState] = useState("ready");
    const [score, setScore] = useState(0);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const soundEnabledRef = useRef(soundEnabled);

    useEffect(() => {
        soundEnabledRef.current = soundEnabled;
    }, [soundEnabled]);
    const [best, setBest] = useState(() => {
        try {
            return Number(window.localStorage.getItem("flappy-best") || 0);
        } catch {
            return 0;
        }
    });

    useEffect(() => {
        const instance = new Phaser.Game({
            type: Phaser.AUTO,
            parent: gameHost.current,
            width: WIDTH,
            height: HEIGHT,
            backgroundColor: "#c9f0e9",
            render: { antialias: true, pixelArt: false },
            physics: { default: "arcade", arcade: { debug: false } },
            scale: {
                mode: Phaser.Scale.FIT,
                autoCenter: Phaser.Scale.CENTER_BOTH,
            },
            scene: [FlightScene],
        });
        game.current = instance;

        const onState = (nextState) => setGameState(nextState);
        const onScore = (nextScore) => {
            setScore(nextScore);
            setBest((currentBest) => {
                if (nextScore <= currentBest) return currentBest;
                try {
                    window.localStorage.setItem(
                        "flappy-best",
                        String(nextScore),
                    );
                } catch {
                    return nextScore;
                }
                return nextScore;
            });
        };
        const playTone = (kind) => {
            if (!soundEnabledRef.current) return;
            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return;

            try {
                audioContext.current ??= new AudioContextClass();
                const context = audioContext.current;
                void context.resume();
                const now = context.currentTime;
                const settings = {
                    flap: [520, 360, 0.08, "square"],
                    score: [740, 1040, 0.14, "sine"],
                    hit: [190, 75, 0.24, "sawtooth"],
                }[kind];
                const oscillator = context.createOscillator();
                const gain = context.createGain();
                oscillator.type = settings[3];
                oscillator.frequency.setValueAtTime(settings[0], now);
                oscillator.frequency.exponentialRampToValueAtTime(
                    settings[1],
                    now + settings[2],
                );
                gain.gain.setValueAtTime(0.0001, now);
                gain.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
                gain.gain.exponentialRampToValueAtTime(
                    0.0001,
                    now + settings[2],
                );
                oscillator.connect(gain);
                gain.connect(context.destination);
                oscillator.start(now);
                oscillator.stop(now + settings[2]);
            } catch {
                audioContext.current = null;
            }
        };
        const onFlapSound = () => playTone("flap");
        const onScoreSound = () => playTone("score");
        const onHitSound = () => playTone("hit");
        instance.events.on("gameState", onState);
        instance.events.on("scoreChange", onScore);
        instance.events.on("flapSound", onFlapSound);
        instance.events.on("scoreSound", onScoreSound);
        instance.events.on("hitSound", onHitSound);

        return () => {
            instance.events.off("gameState", onState);
            instance.events.off("scoreChange", onScore);
            instance.events.off("flapSound", onFlapSound);
            instance.events.off("scoreSound", onScoreSound);
            instance.events.off("hitSound", onHitSound);
            instance.destroy(true);
            void audioContext.current?.close();
            audioContext.current = null;
            game.current = null;
        };
    }, []);

    const begin = () =>
        game.current?.scene.getScene("FlightScene")?.startGame();

    return (
        <main className="classic-shell">
            <header className="classic-header">
                <h1 className="classic-title">Flappy Bird</h1>
                <button
                    className="sound-toggle"
                    type="button"
                    aria-label={soundEnabled ? "Mute sound" : "Enable sound"}
                    aria-pressed={soundEnabled}
                    onClick={() => setSoundEnabled((enabled) => !enabled)}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 9v6h4l5 4V5L8 9H4Z" />
                        {soundEnabled ? (
                            <path d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12" />
                        ) : (
                            <path d="m16 9 5 6m0-6-5 6" />
                        )}
                    </svg>
                    <span>{soundEnabled ? "Sound on" : "Sound off"}</span>
                </button>
            </header>

            <section className="classic-game" aria-label="Flappy Bird game">
                <div className="classic-best">
                    BEST <strong>{String(best).padStart(2, "0")}</strong>
                </div>
                <div className="classic-stage">
                    <div
                        className="phaser-host"
                        ref={gameHost}
                        role="img"
                        aria-label="Flappy Bird game area"
                    />
                    <div className="classic-score" aria-live="polite">
                        {String(score).padStart(2, "0")}
                    </div>
                    {gameState !== "playing" && (
                        <div className="classic-overlay">
                            <h2>{gameState === "dead" ? "Game over" : "Get ready!"}</h2>
                            <p>
                                {gameState === "dead"
                                    ? `Score: ${score}`
                                    : "Tap to fly"}
                            </p>
                            <button
                                className="classic-play"
                                type="button"
                                onClick={begin}
                            >
                                {gameState === "dead" ? "Play again" : "Start"}
                            </button>
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}

export default App;
