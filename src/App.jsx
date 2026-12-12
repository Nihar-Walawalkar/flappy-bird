import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import "./App.css";

const WIDTH = 960;
const HEIGHT = 640;
const FLOOR_Y = 570;
const BIRD_X = 260;
const PIPE_GAP = 184;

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
        this.bird = this.physics.add.image(BIRD_X, 300, "bird");
        this.bird.setCircle(19, 8, 7);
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
        art.fillGradientStyle(0xc9f0e9, 0xc9f0e9, 0xeff4cf, 0xeff4cf, 1);
        art.fillRect(0, 0, WIDTH, HEIGHT);
        art.fillStyle(0xffe6a1, 1);
        art.fillCircle(760, 128, 48);

        art.fillStyle(0xf4f4ce, 0.9);
        [
            [120, 132, 0.85],
            [500, 198, 0.65],
            [850, 300, 0.7],
        ].forEach(([x, y, scale]) => {
            art.fillCircle(x, y, 22 * scale);
            art.fillCircle(x + 24 * scale, y - 10 * scale, 29 * scale);
            art.fillCircle(x + 52 * scale, y, 20 * scale);
            art.fillRect(x, y, 52 * scale, 20 * scale);
        });

        art.fillStyle(0x9bcdb1, 1);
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
        art.fillStyle(0x80bb9b, 1);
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
            pipeArt.fillStyle(0x326c50, 1);
            pipeArt.fillRect(8, bodyY, 72, bodyHeight);
            pipeArt.fillStyle(0x73ad68, 1);
            pipeArt.fillRect(17, bodyY, 13, bodyHeight);
            pipeArt.fillStyle(0x4e8d5c, 1);
            pipeArt.fillRect(69, bodyY, 11, bodyHeight);
            pipeArt.lineStyle(3, 0x326c50, 1);
            pipeArt.strokeRect(8, bodyY, 72, bodyHeight);
            const capY = capAtBottom ? 578 : 0;
            pipeArt.fillStyle(0x579861, 1);
            pipeArt.fillRect(0, capY, 88, 42);
            pipeArt.lineStyle(3, 0x326c50, 1);
            pipeArt.strokeRect(0, capY, 88, 42);
            pipeArt.fillStyle(0x85bc70, 1);
            pipeArt.fillRect(8, capY + 5, 12, 30);
            pipeArt.generateTexture(key, 88, 620);
            pipeArt.destroy();
        };

        makePipe("pipe-top", true);
        makePipe("pipe-bottom", false);

        const groundArt = this.make.graphics({ x: 0, y: 0, add: false });
        groundArt.fillStyle(0xead8a0, 1);
        groundArt.fillRect(0, 0, 96, 70);
        groundArt.fillStyle(0x83a957, 1);
        groundArt.fillRect(0, 0, 96, 13);
        groundArt.fillStyle(0x9ab965, 1);
        for (let x = 0; x < 96; x += 24) {
            groundArt.fillTriangle(x, 0, x + 12, 13, x + 24, 0);
        }
        groundArt.lineStyle(2, 0xc8b87f, 0.7);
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
            this.bird.setPosition(BIRD_X, 300);
            this.bird.setAngle(0);
            this.bird.body.reset(BIRD_X, 300);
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
    }

    update(time) {
        if (this.mode === "ready") {
            this.bird.y = 300 + Math.sin(time / 190) * 9;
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
    const [gameState, setGameState] = useState("ready");
    const [score, setScore] = useState(0);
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
        instance.events.on("gameState", onState);
        instance.events.on("scoreChange", onScore);

        return () => {
            instance.events.off("gameState", onState);
            instance.events.off("scoreChange", onScore);
            instance.destroy(true);
            game.current = null;
        };
    }, []);

    const begin = () =>
        game.current?.scene.getScene("FlightScene")?.startGame();

    return (
        <main className="page-shell">
            <header className="topbar">
                <a
                    className="wordmark"
                    href="#home"
                    aria-label="Bird Club home"
                >
                    <span className="brand-mark" aria-hidden="true">
                        B
                    </span>
                    <span>
                        BIRD<span className="wordmark-light">CLUB</span>
                    </span>
                </a>
                <div className="topbar-note">
                    <span className="live-dot" /> ARCADE No. 01
                </div>
            </header>

            <section className="game-page" id="home">
                <div className="intro-row">
                    <div>
                        <p className="eyebrow">A LITTLE SKY-HIGH CHALLENGE</p>
                        <h1>
                            Keep on <span>flappin'.</span>
                        </h1>
                    </div>
                    <p className="intro-copy">
                        One bird. A lot of pipes.
                        <br />
                        How far can you fly?
                    </p>
                </div>

                <div className="game-frame">
                    <div className="game-topline">
                        <span>
                            <span className="status-dot" /> FLIGHT DECK
                        </span>
                        <span>
                            BEST <b>{String(best).padStart(2, "0")}</b>
                        </span>
                    </div>
                    <div className="game-stage">
                        <div
                            className="phaser-host"
                            ref={gameHost}
                            aria-label="Flappy Bird game area"
                        />
                        <div className="score-display" aria-live="polite">
                            <span className="score-label">SCORE</span>
                            <strong>{String(score).padStart(2, "0")}</strong>
                        </div>
                        {gameState !== "playing" && (
                            <div
                                className={`game-overlay ${gameState === "dead" ? "is-dead" : ""}`}
                            >
                                <div className="overlay-content">
                                    <span className="overlay-kicker">
                                        {gameState === "dead"
                                            ? "WIPEOUT!"
                                            : "READY, BIRD?"}
                                    </span>
                                    <h2>
                                        {gameState === "dead"
                                            ? "Nice try."
                                            : "Take the scenic route."}
                                    </h2>
                                    <p>
                                        {gameState === "dead"
                                            ? `You flew through ${score} ${score === 1 ? "pipe" : "pipes"}. Fancy another go?`
                                            : "Tap, click, or hit space to stay airborne."}
                                    </p>
                                    <button
                                        className="play-button"
                                        type="button"
                                        onClick={begin}
                                    >
                                        <span aria-hidden="true">
                                            {gameState === "dead" ? "↻" : "↑"}
                                        </span>
                                        {gameState === "dead"
                                            ? "FLY AGAIN"
                                            : "LET'S FLY"}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="game-footer">
                        <span>
                            SPACE <i>OR</i> CLICK <i>TO FLAP</i>
                        </span>
                        <span>BUILT FOR THE JOY OF THE NEAR MISS</span>
                    </div>
                </div>

                <footer className="page-footer">
                    <span>TAKE A BREATH. THEN TAKE OFF.</span>
                    <span>EST. ONE MORE TRY</span>
                </footer>
            </section>
        </main>
    );
}

export default App;
