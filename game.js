// Game Configuration
const CONFIG = {
    canvas: {
        width: 800,
        height: 600
    },
    player: {
        width: 40,
        height: 30,
        speed: 5,
        fireRate: 200, // milliseconds between shots
        maxLives: 3
    },
    enemies: {
        basic: { width: 30, height: 25, speed: 2, health: 1, score: 100 },
        fast: { width: 25, height: 20, speed: 4, health: 1, score: 150 },
        heavy: { width: 45, height: 35, speed: 1, health: 3, score: 300 },
        boss: { width: 80, height: 60, speed: 0.5, health: 20, score: 2000 }
    },
    bullets: {
        player: { width: 4, height: 10, speed: 8 },
        enemy: { width: 3, height: 8, speed: 3 }
    },
    levels: [
        { 
            name: "Neon Space", 
            enemyCount: 15, 
            bossExists: false, 
            spawnRate: 1500,
            theme: { primary: '#00ffff', secondary: '#0080ff', bg: '#000428' }
        },
        { 
            name: "Mars Invasion", 
            enemyCount: 25, 
            bossExists: false, 
            spawnRate: 1200,
            theme: { primary: '#ff6600', secondary: '#ff3300', bg: '#2c1810' }
        },
        { 
            name: "Alien Nebula", 
            enemyCount: 20, 
            bossExists: true, 
            spawnRate: 1000,
            theme: { primary: '#00ff00', secondary: '#66ff00', bg: '#1a4d1a' }
        }
    ],
    audio: {
        masterVolume: 0.3,
        sfxVolume: 0.5,
        musicVolume: 0.4
    }
};

// Audio Manager Class
class AudioManager {
    constructor() {
        this.audioContext = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;
        this.currentMusic = null;
        this.musicTracks = {};
        this.lastIntensityCheck = 0;
        this.currentIntensity = 0; // 0 = calm, 1 = intense
        this.targetIntensity = 0;
        this.init();
    }
    
    async init() {
        try {
            // Initialize Web Audio Context
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Create gain nodes for volume control
            this.masterGain = this.audioContext.createGain();
            this.musicGain = this.audioContext.createGain();
            this.sfxGain = this.audioContext.createGain();
            
            // Connect gain nodes
            this.masterGain.connect(this.audioContext.destination);
            this.musicGain.connect(this.masterGain);
            this.sfxGain.connect(this.masterGain);
            
            // Set initial volumes
            this.masterGain.gain.value = CONFIG.audio.masterVolume;
            this.musicGain.gain.value = CONFIG.audio.musicVolume;
            this.sfxGain.gain.value = CONFIG.audio.sfxVolume;
            
            // Generate music tracks
            this.generateMusicTracks();
            
        } catch (error) {
            console.warn('Audio initialization failed:', error);
        }
    }
    
    // Generate procedural music tracks using Web Audio API
    generateMusicTracks() {
        // Level 1: Neon Space - Electronic/Synthwave
        this.musicTracks.level1 = {
            baseFreq: 220,
            scale: [0, 2, 4, 7, 9], // Pentatonic scale
            tempo: 120,
            intensity: { low: 0.3, high: 0.7 }
        };
        
        // Level 2: Mars Invasion - Industrial/Aggressive
        this.musicTracks.level2 = {
            baseFreq: 185,
            scale: [0, 3, 5, 7, 10], // Minor scale
            tempo: 140,
            intensity: { low: 0.4, high: 0.8 }
        };
        
        // Level 3: Alien Nebula - Mysterious/Epic
        this.musicTracks.level3 = {
            baseFreq: 165,
            scale: [0, 2, 4, 6, 9, 11], // Whole tone scale
            tempo: 160,
            intensity: { low: 0.5, high: 0.9 }
        };
    }
    
    // Play background music for a level
    playLevelMusic(levelIndex) {
        if (!this.audioContext) return;
        
        this.stopMusic();
        const trackName = `level${levelIndex + 1}`;
        const track = this.musicTracks[trackName];
        
        if (track) {
            this.currentMusic = this.createDynamicMusic(track);
        }
    }
    
    // Create dynamic music that responds to battle intensity
    createDynamicMusic(track) {
        if (!this.audioContext) return null;
        
        const oscillators = [];
        const gains = [];
        
        // Create multiple oscillators for harmony
        for (let i = 0; i < 3; i++) {
            const osc = this.audioContext.createOscillator();
            const gain = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();
            
            // Set up the audio chain
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.musicGain);
            
            // Configure oscillator
            osc.type = i === 0 ? 'sawtooth' : i === 1 ? 'square' : 'triangle';
            osc.frequency.value = track.baseFreq * (i === 0 ? 1 : i === 1 ? 0.5 : 2);
            
            // Configure filter
            filter.type = 'lowpass';
            filter.frequency.value = 800 + (this.currentIntensity * 1200);
            filter.Q.value = 5;
            
            // Configure gain
            gain.gain.value = 0.1 * (i === 0 ? 1 : 0.6);
            
            oscillators.push(osc);
            gains.push(gain);
        }
        
        // Start all oscillators
        oscillators.forEach(osc => osc.start());
        
        // Create melody and rhythm
        this.createMelodySequence(oscillators[0], track);
        this.createRhythmPattern(gains, track);
        
        return { oscillators, gains };
    }
    
    // Create melody sequence
    createMelodySequence(osc, track) {
        if (!osc) return;
        
        const playNote = () => {
            const noteIndex = Math.floor(Math.random() * track.scale.length);
            const semitone = track.scale[noteIndex];
            const frequency = track.baseFreq * Math.pow(2, semitone / 12);
            
            // Adjust frequency based on intensity
            const intensityMultiplier = 1 + (this.currentIntensity * 0.2);
            osc.frequency.setValueAtTime(frequency * intensityMultiplier, this.audioContext.currentTime);
            
            // Schedule next note
            const nextNoteTime = (60 / track.tempo) * (0.5 + Math.random() * 0.5) * 1000;
            setTimeout(playNote, nextNoteTime);
        };
        
        playNote();
    }
    
    // Create rhythm pattern
    createRhythmPattern(gains, track) {
        if (!gains.length) return;
        
        const createPulse = () => {
            gains.forEach((gain, index) => {
                const baseVolume = 0.1 * (index === 0 ? 1 : 0.6);
                const intensityBoost = this.currentIntensity * 0.3;
                const targetVolume = (baseVolume + intensityBoost) * (1 + Math.random() * 0.2);
                
                gain.gain.setValueAtTime(targetVolume, this.audioContext.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
            });
            
            const nextPulseTime = (60 / track.tempo) * 0.25 * 1000; // 16th notes
            setTimeout(createPulse, nextPulseTime);
        };
        
        createPulse();
    }
    
    // Update music intensity based on game state
    updateMusicIntensity(enemyCount, playerHealth, isBoss) {
        if (!this.audioContext) return;
        
        const now = Date.now();
        if (now - this.lastIntensityCheck < 1000) return; // Update every second
        this.lastIntensityCheck = now;
        
        // Calculate target intensity
        let newTargetIntensity = 0;
        
        // Base intensity from enemy count
        newTargetIntensity += Math.min(enemyCount / 10, 0.4);
        
        // Intensity from low player health
        if (playerHealth <= 1) newTargetIntensity += 0.4;
        else if (playerHealth <= 2) newTargetIntensity += 0.2;
        
        // Boss battle intensity
        if (isBoss) newTargetIntensity += 0.5;
        
        this.targetIntensity = Math.min(newTargetIntensity, 1);
        
        // Smoothly transition intensity
        const intensityDiff = this.targetIntensity - this.currentIntensity;
        this.currentIntensity += intensityDiff * 0.1;
    }
    
    // Stop current music
    stopMusic() {
        if (this.currentMusic) {
            this.currentMusic.oscillators.forEach(osc => {
                try {
                    osc.stop();
                } catch (e) {
                    // Oscillator might already be stopped
                }
            });
            this.currentMusic = null;
        }
    }
    
    // Sound Effects using Web Audio API
    playSound(type, frequency = 440, duration = 0.1, volume = 0.5) {
        if (!this.audioContext) return;
        
        const osc = this.audioContext.createOscillator();
        const gain = this.audioContext.createGain();
        const filter = this.audioContext.createBiquadFilter();
        
        // Connect audio nodes
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        
        const now = this.audioContext.currentTime;
        
        switch (type) {
            case 'playerShoot':
                // Iron Man repulsor blast
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(800, now);
                osc.frequency.exponentialRampToValueAtTime(400, now + duration);
                filter.type = 'highpass';
                filter.frequency.value = 200;
                gain.gain.setValueAtTime(volume * 0.6, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
                break;
                
            case 'enemyShoot':
                // Alien plasma shot
                osc.type = 'square';
                osc.frequency.setValueAtTime(200, now);
                osc.frequency.linearRampToValueAtTime(150, now + duration);
                filter.type = 'lowpass';
                filter.frequency.value = 800;
                gain.gain.setValueAtTime(volume * 0.4, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
                break;
                
            case 'playerHit':
                // Iron Man takes damage
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(150, now);
                osc.frequency.exponentialRampToValueAtTime(50, now + duration * 3);
                filter.type = 'bandpass';
                filter.frequency.value = 300;
                gain.gain.setValueAtTime(volume * 0.8, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + duration * 3);
                duration *= 3;
                break;
                
            case 'enemyDestroyed':
                // UFO explosion
                osc.type = 'square';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.exponentialRampToValueAtTime(100, now + duration * 2);
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(2000, now);
                filter.frequency.exponentialRampToValueAtTime(200, now + duration * 2);
                gain.gain.setValueAtTime(volume * 0.7, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + duration * 2);
                duration *= 2;
                break;
                
            case 'bossDestroyed':
                // Mothership explosion
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(60, now + duration * 4);
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(3000, now);
                filter.frequency.exponentialRampToValueAtTime(100, now + duration * 4);
                gain.gain.setValueAtTime(volume, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + duration * 4);
                duration *= 4;
                break;
                
            case 'levelComplete':
                // Victory fanfare
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(523, now); // C5
                osc.frequency.setValueAtTime(659, now + 0.15); // E5
                osc.frequency.setValueAtTime(784, now + 0.3); // G5
                gain.gain.setValueAtTime(volume * 0.8, now);
                gain.gain.setValueAtTime(volume * 0.8, now + 0.45);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
                duration = 0.6;
                break;
                
            case 'gameOver':
                // Defeat sound
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(220, now);
                osc.frequency.exponentialRampToValueAtTime(110, now + duration * 3);
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(500, now);
                filter.frequency.exponentialRampToValueAtTime(100, now + duration * 3);
                gain.gain.setValueAtTime(volume * 0.6, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + duration * 3);
                duration *= 3;
                break;
        }
        
        osc.start(now);
        osc.stop(now + duration);
    }
    
    // Resume audio context (required for user interaction)
    resumeAudioContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }
}

// Game State
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = 'start'; // start, playing, paused, gameOver, levelComplete
        this.currentLevel = 0;
        this.score = 0;
        this.lives = CONFIG.player.maxLives;
        this.keys = {};
        this.lastShot = 0;
        this.enemiesKilled = 0;
        
        // Game objects
        this.player = null;
        this.bullets = [];
        this.enemies = [];
        this.particles = [];
        this.powerUps = [];
        
        // Timers
        this.lastEnemySpawn = 0;
        this.levelStartTime = 0;
        
        // Audio Manager
        this.audioManager = new AudioManager();
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.player = new Player(CONFIG.canvas.width / 2, CONFIG.canvas.height - 50);
        this.gameLoop();
    }
    
    setupEventListeners() {
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            
            if (e.code === 'KeyP' && this.gameState === 'playing') {
                this.pauseGame();
            } else if (e.code === 'KeyP' && this.gameState === 'paused') {
                this.resumeGame();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        // Button events
        document.getElementById('startBtn').addEventListener('click', () => {
            this.audioManager.resumeAudioContext();
            this.startGame();
        });
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.audioManager.resumeAudioContext();
            this.restartGame();
        });
        document.getElementById('nextLevelBtn').addEventListener('click', () => this.nextLevel());
    }
    
    startGame() {
        this.gameState = 'playing';
        this.hideAllOverlays();
        this.applyLevelTheme();
        this.levelStartTime = Date.now();
        this.audioManager.playLevelMusic(this.currentLevel);
    }
    
    pauseGame() {
        this.gameState = 'paused';
        document.getElementById('pauseScreen').style.display = 'flex';
        this.audioManager.stopMusic();
    }
    
    resumeGame() {
        this.gameState = 'playing';
        document.getElementById('pauseScreen').style.display = 'none';
        this.audioManager.playLevelMusic(this.currentLevel);
    }
    
    restartGame() {
        this.gameState = 'playing';
        this.currentLevel = 0;
        this.score = 0;
        this.lives = CONFIG.player.maxLives;
        this.enemiesKilled = 0;
        this.bullets = [];
        this.enemies = [];
        this.particles = [];
        this.player = new Player(CONFIG.canvas.width / 2, CONFIG.canvas.height - 50);
        this.hideAllOverlays();
        this.applyLevelTheme();
        this.levelStartTime = Date.now();
        this.audioManager.playLevelMusic(this.currentLevel);
    }
    
    nextLevel() {
        this.currentLevel++;
        if (this.currentLevel >= CONFIG.levels.length) {
            this.gameWin();
            return;
        }
        
        this.gameState = 'playing';
        this.enemiesKilled = 0;
        this.enemies = [];
        this.bullets = [];
        this.hideAllOverlays();
        this.applyLevelTheme();
        this.levelStartTime = Date.now();
        this.audioManager.playLevelMusic(this.currentLevel);
    }
    
    gameWin() {
        this.gameState = 'gameOver';
        document.getElementById('finalScore').textContent = `Final Score: ${this.score}`;
        document.getElementById('gameOverScreen').querySelector('h1').textContent = 'EARTH SAVED!';
        document.getElementById('gameOverScreen').style.display = 'flex';
        this.audioManager.stopMusic();
        this.audioManager.playSound('levelComplete');
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        document.getElementById('finalScore').textContent = `Final Score: ${this.score}`;
        document.getElementById('gameOverScreen').querySelector('h1').textContent = 'MISSION FAILED';
        document.getElementById('gameOverScreen').style.display = 'flex';
        this.audioManager.stopMusic();
        this.audioManager.playSound('gameOver');
    }
    
    levelComplete() {
        this.gameState = 'levelComplete';
        const bonus = 1000 * (this.currentLevel + 1);
        this.score += bonus;
        document.getElementById('levelCompleteTitle').textContent = `AREA SECURED!`;
        document.getElementById('levelCompleteScore').textContent = `Bonus: +${bonus}`;
        document.getElementById('levelComplete').style.display = 'flex';
        this.audioManager.stopMusic();
        this.audioManager.playSound('levelComplete');
    }
    
    hideAllOverlays() {
        document.getElementById('startScreen').style.display = 'none';
        document.getElementById('gameOverScreen').style.display = 'none';
        document.getElementById('pauseScreen').style.display = 'none';
        document.getElementById('levelComplete').style.display = 'none';
    }
    
    applyLevelTheme() {
        const level = CONFIG.levels[this.currentLevel];
        const container = document.querySelector('.game-container');
        container.className = `game-container level-${this.currentLevel + 1}`;
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        const now = Date.now();
        
        // Update player
        this.player.update(this.keys);
        
        // Handle shooting
        if (this.keys['Space'] && now - this.lastShot > CONFIG.player.fireRate) {
            this.bullets.push(new Bullet(
                this.player.x + this.player.width / 2 + 10, // Right hand position (repulsor)
                this.player.y + 26, // Hand height
                'player'
            ));
            this.lastShot = now;
            this.audioManager.playSound('playerShoot');
        }
        
        // Spawn enemies
        const level = CONFIG.levels[this.currentLevel];
        if (now - this.lastEnemySpawn > level.spawnRate && this.enemies.length < 8) {
            this.spawnEnemy();
            this.lastEnemySpawn = now;
        }
        
        // Update bullets
        this.bullets = this.bullets.filter(bullet => {
            bullet.update();
            return bullet.y > -bullet.height && bullet.y < CONFIG.canvas.height + bullet.height;
        });
        
        // Update enemies
        this.enemies.forEach(enemy => enemy.update());
        this.enemies = this.enemies.filter(enemy => enemy.active);
        
        // Update particles
        this.particles.forEach(particle => particle.update());
        this.particles = this.particles.filter(particle => particle.active);
        
        // Check collisions
        this.checkCollisions();
        
        // Check level completion
        this.checkLevelCompletion();
        
        // Update UI
        this.updateUI();
        
        // Update music intensity
        const hasBoss = this.enemies.some(enemy => enemy.type === 'boss');
        this.audioManager.updateMusicIntensity(this.enemies.length, this.lives, hasBoss);
    }
    
    spawnEnemy() {
        const level = CONFIG.levels[this.currentLevel];
        const x = Math.random() * (CONFIG.canvas.width - 50);
        let type = 'basic';
        
        // Determine enemy type based on level
        const rand = Math.random();
        if (this.currentLevel >= 1) {
            if (rand < 0.3) type = 'fast';
            else if (rand < 0.6) type = 'heavy';
        }
        
        // Spawn boss if needed
        if (level.bossExists && this.enemiesKilled >= level.enemyCount * 0.8 && 
            !this.enemies.some(e => e.type === 'boss')) {
            type = 'boss';
        }
        
        this.enemies.push(new Enemy(x, -50, type));
    }
    
    checkCollisions() {
        // Player bullets vs enemies
        this.bullets.forEach((bullet, bulletIndex) => {
            if (bullet.owner !== 'player') return;
            
            this.enemies.forEach((enemy, enemyIndex) => {
                if (this.collision(bullet, enemy)) {
                    // Damage enemy
                    enemy.health--;
                    this.bullets.splice(bulletIndex, 1);
                    
                    if (enemy.health <= 0) {
                        this.score += CONFIG.enemies[enemy.type].score;
                        this.enemiesKilled++;
                        this.createExplosion(enemy.x + enemy.width/2, enemy.y + enemy.height/2);
                        
                        // Play appropriate destruction sound and effects
                        if (enemy.type === 'boss') {
                            this.audioManager.playSound('bossDestroyed');
                            // Trigger special boss destruction screen flash
                            this.createScreenFlash('boss');
                            // Enhanced shake for boss destruction
                            this.canvas.classList.remove('screen-shake', 'intense-shake');
                            this.canvas.classList.add('intense-shake');
                            setTimeout(() => this.canvas.classList.remove('intense-shake'), 800);
                        } else {
                            this.audioManager.playSound('enemyDestroyed');
                        }
                        
                        enemy.active = false;
                    }
                }
            });
        });
        
        // Enemy bullets vs player
        this.bullets.forEach((bullet, bulletIndex) => {
            if (bullet.owner !== 'enemy') return;
            
            if (this.collision(bullet, this.player)) {
                this.bullets.splice(bulletIndex, 1);
                this.playerHit();
            }
        });
        
        // Enemies vs player
        this.enemies.forEach(enemy => {
            if (this.collision(enemy, this.player)) {
                this.playerHit();
                enemy.active = false;
            }
        });
    }
    
    collision(obj1, obj2) {
        return obj1.x < obj2.x + obj2.width &&
               obj1.x + obj1.width > obj2.x &&
               obj1.y < obj2.y + obj2.height &&
               obj1.y + obj1.height > obj2.y;
    }
    
    playerHit() {
        this.lives--;
        this.createExplosion(this.player.x + this.player.width/2, this.player.y + this.player.height/2);
        
        // Trigger red screen flash
        this.createScreenFlash('player');
        
        this.audioManager.playSound('playerHit');
        
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            // Enhanced screen shake for player hit
            this.canvas.classList.remove('screen-shake', 'player-hit-shake');
            this.canvas.classList.add('player-hit-shake');
            setTimeout(() => this.canvas.classList.remove('player-hit-shake'), 600);
        }
    }
    
    createExplosion(x, y) {
        const level = CONFIG.levels[this.currentLevel];
        for (let i = 0; i < 8; i++) {
            this.particles.push(new Particle(x, y, level.theme.primary));
        }
    }
    
    createScreenFlash(type = 'player') {
        // Remove any existing flash to prevent overlapping
        const existingFlash = document.querySelector('.screen-flash');
        if (existingFlash) {
            existingFlash.remove();
        }
        
        // Create new flash element
        const flash = document.createElement('div');
        flash.className = 'screen-flash';
        
        // Add specific flash type class
        switch(type) {
            case 'boss':
                flash.classList.add('boss-hit');
                break;
            case 'critical':
                flash.classList.add('critical-hit');
                break;
            default:
                // Standard player hit flash (red) - no additional class needed
                break;
        }
        
        // Add to document body (not canvas container)
        document.body.appendChild(flash);
        
        // Remove flash element after animation completes
        const duration = type === 'boss' ? 800 : type === 'critical' ? 600 : 500;
        setTimeout(() => {
            if (flash && flash.parentNode) {
                flash.remove();
            }
        }, duration);
    }
    
    checkLevelCompletion() {
        const level = CONFIG.levels[this.currentLevel];
        
        if (level.bossExists) {
            // Level complete when boss is defeated
            if (this.enemies.length === 0 && this.enemiesKilled > 0) {
                this.levelComplete();
            }
        } else {
            // Level complete when enough enemies are killed
            if (this.enemiesKilled >= level.enemyCount) {
                this.levelComplete();
            }
        }
    }
    
    updateUI() {
        document.getElementById('score').textContent = `Score: ${this.score}`;
        document.getElementById('lives').textContent = `Lives: ${this.lives}`;
        document.getElementById('level').textContent = `Level: ${this.currentLevel + 1}`;
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
        
        // Draw stars background
        this.drawStars();
        
        if (this.gameState !== 'playing') return;
        
        // Draw game objects
        this.player.draw(this.ctx);
        this.bullets.forEach(bullet => bullet.draw(this.ctx));
        this.enemies.forEach(enemy => enemy.draw(this.ctx));
        this.particles.forEach(particle => particle.draw(this.ctx));
    }
    
    drawStars() {
        const level = CONFIG.levels[this.currentLevel];
        this.ctx.fillStyle = level.theme.primary;
        
        // Simple star field effect
        for (let i = 0; i < 50; i++) {
            const x = (i * 137) % CONFIG.canvas.width;
            const y = (i * 97 + Date.now() * 0.05) % CONFIG.canvas.height;
            const size = Math.sin(i) * 2 + 1;
            this.ctx.fillRect(x, y, size, size);
        }
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Player Class
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = CONFIG.player.width;
        this.height = CONFIG.player.height;
        this.speed = CONFIG.player.speed;
        this.animationFrame = 0; // For arc reactor animation
    }
    
    update(keys) {
        // Movement
        if ((keys['ArrowLeft'] || keys['KeyA']) && this.x > 0) {
            this.x -= this.speed;
        }
        if ((keys['ArrowRight'] || keys['KeyD']) && this.x < CONFIG.canvas.width - this.width) {
            this.x += this.speed;
        }
        if ((keys['ArrowUp'] || keys['KeyW']) && this.y > 0) {
            this.y -= this.speed;
        }
        if ((keys['ArrowDown'] || keys['KeyS']) && this.y < CONFIG.canvas.height - this.height) {
            this.y += this.speed;
        }
        
        this.animationFrame += 0.2; // For arc reactor glow animation
    }
    
    draw(ctx) {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        
        ctx.save();
        
        // Iron Man's Head (helmet)
        ctx.fillStyle = '#DC143C'; // Dark red
        ctx.beginPath();
        ctx.arc(centerX, this.y + 8, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Helmet face plate
        ctx.fillStyle = '#FFD700'; // Gold
        ctx.fillRect(centerX - 6, this.y + 4, 12, 8);
        
        // Eye slits (glowing)
        ctx.fillStyle = '#00FFFF'; // Cyan glow
        ctx.shadowColor = '#00FFFF';
        ctx.shadowBlur = 5;
        ctx.fillRect(centerX - 4, this.y + 6, 2, 1);
        ctx.fillRect(centerX + 2, this.y + 6, 2, 1);
        ctx.shadowBlur = 0;
        
        // Torso/Chest
        ctx.fillStyle = '#DC143C'; // Dark red body
        ctx.fillRect(centerX - 8, this.y + 16, 16, 12);
        
        // Arc Reactor (animated glow)
        const reactorGlow = Math.sin(this.animationFrame) * 0.3 + 0.7;
        ctx.fillStyle = `rgba(0, 255, 255, ${reactorGlow})`;
        ctx.shadowColor = '#00FFFF';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(centerX, this.y + 22, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // Arms
        ctx.fillStyle = '#DC143C';
        ctx.fillRect(centerX - 12, this.y + 18, 4, 8); // Left arm
        ctx.fillRect(centerX + 8, this.y + 18, 4, 8);  // Right arm
        
        // Right hand/repulsor (where laser comes from)
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(centerX + 10, this.y + 26, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Repulsor glow effect
        ctx.fillStyle = `rgba(255, 255, 0, ${reactorGlow})`;
        ctx.shadowColor = '#FFFF00';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(centerX + 10, this.y + 26, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // Left hand
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(centerX - 10, this.y + 26, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Legs/boots
        ctx.fillStyle = '#DC143C';
        ctx.fillRect(centerX - 6, this.y + 28, 4, 8); // Left leg
        ctx.fillRect(centerX + 2, this.y + 28, 4, 8);  // Right leg
        
        // Boot thrusters
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(centerX - 5, this.y + 36, 2, 2); // Left thruster
        ctx.fillRect(centerX + 3, this.y + 36, 2, 2);  // Right thruster
        
        ctx.restore();
    }
}

// Enemy Class
class Enemy {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = CONFIG.enemies[type].width;
        this.height = CONFIG.enemies[type].height;
        this.speed = CONFIG.enemies[type].speed;
        this.health = CONFIG.enemies[type].health;
        this.maxHealth = CONFIG.enemies[type].health;
        this.active = true;
        this.lastShot = 0;
        this.movePattern = Math.random() * 3; // Different movement patterns
        this.hoverOffset = Math.random() * Math.PI * 2; // For floating animation
    }
    
    update() {
        // Movement patterns with hover effect
        const hoverEffect = Math.sin(Date.now() * 0.005 + this.hoverOffset) * 1;
        
        if (this.movePattern < 1) {
            // Straight down with hover
            this.y += this.speed;
            this.x += hoverEffect * 0.5;
        } else if (this.movePattern < 2) {
            // Zigzag with hover
            this.y += this.speed;
            this.x += Math.sin(this.y * 0.02) * 2 + hoverEffect;
        } else {
            // Circular with hover
            this.y += this.speed * 0.5;
            this.x += Math.cos(this.y * 0.03) * 3 + hoverEffect;
        }
        
        // Keep in bounds
        this.x = Math.max(0, Math.min(CONFIG.canvas.width - this.width, this.x));
        
        // Remove if off screen
        if (this.y > CONFIG.canvas.height + 50) {
            this.active = false;
        }
        
        // Enemy shooting
        const now = Date.now();
        if (now - this.lastShot > 2000 + Math.random() * 3000) {
            game.bullets.push(new Bullet(
                this.x + this.width / 2,
                this.y + this.height,
                'enemy'
            ));
            this.lastShot = now;
            game.audioManager.playSound('enemyShoot');
        }
    }
    
    draw(ctx) {
        const centerX = this.x + this.width / 2;
        const centerY = this.y + this.height / 2;
        
        ctx.save();
        
        // UFO designs based on type with alien colors
        if (this.type === 'boss') {
            // Large alien mothership
            ctx.shadowColor = '#FF00FF';
            ctx.shadowBlur = 15;
            
            // Main UFO dome (top)
            ctx.fillStyle = '#8A2BE2'; // Purple alien color
            ctx.beginPath();
            ctx.arc(centerX, centerY - 8, this.width * 0.4, 0, Math.PI, true);
            ctx.fill();
            
            // UFO base (bottom)
            ctx.fillStyle = '#4B0082'; // Dark purple
            ctx.beginPath();
            ctx.ellipse(centerX, centerY + 5, this.width * 0.45, this.height * 0.2, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Alien lights around the edge
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                const lightX = centerX + Math.cos(angle) * this.width * 0.4;
                const lightY = centerY + Math.sin(angle) * this.height * 0.15;
                ctx.fillStyle = i % 2 === 0 ? '#00FF00' : '#FF0080';
                ctx.beginPath();
                ctx.arc(lightX, lightY, 2, 0, Math.PI * 2);
                ctx.fill();
            }
            
            // Health bar for boss
            const healthPercent = this.health / this.maxHealth;
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#333';
            ctx.fillRect(this.x, this.y - 10, this.width, 5);
            ctx.fillStyle = healthPercent > 0.5 ? '#0f0' : healthPercent > 0.25 ? '#ff0' : '#f00';
            ctx.fillRect(this.x, this.y - 10, this.width * healthPercent, 5);
            
        } else {
            // Regular UFO types with different alien colors
            let domeColor, baseColor, lightColor;
            
            if (this.type === 'basic') {
                domeColor = '#00FF7F'; // Spring green
                baseColor = '#006400'; // Dark green
                lightColor = '#ADFF2F'; // Green yellow
                ctx.shadowColor = '#00FF7F';
            } else if (this.type === 'fast') {
                domeColor = '#FF1493'; // Deep pink
                baseColor = '#8B008B'; // Dark magenta
                lightColor = '#FF69B4'; // Hot pink
                ctx.shadowColor = '#FF1493';
            } else if (this.type === 'heavy') {
                domeColor = '#FF4500'; // Orange red
                baseColor = '#B22222'; // Fire brick
                lightColor = '#FFA500'; // Orange
                ctx.shadowColor = '#FF4500';
            }
            
            ctx.shadowBlur = 8;
            
            // UFO dome (top)
            ctx.fillStyle = domeColor;
            ctx.beginPath();
            ctx.arc(centerX, centerY - 3, this.width * 0.35, 0, Math.PI, true);
            ctx.fill();
            
            // UFO base (bottom)
            ctx.fillStyle = baseColor;
            ctx.beginPath();
            ctx.ellipse(centerX, centerY + 3, this.width * 0.4, this.height * 0.25, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Alien lights
            const numLights = this.type === 'heavy' ? 6 : 4;
            for (let i = 0; i < numLights; i++) {
                const angle = (i / numLights) * Math.PI * 2;
                const lightX = centerX + Math.cos(angle) * this.width * 0.3;
                const lightY = centerY + Math.sin(angle) * this.height * 0.1;
                ctx.fillStyle = lightColor;
                ctx.beginPath();
                ctx.arc(lightX, lightY, 1, 0, Math.PI * 2);
                ctx.fill();
            }
            
            // Central beam (abduction beam effect)
            ctx.fillStyle = `rgba(${this.type === 'basic' ? '0,255,127' : this.type === 'fast' ? '255,20,147' : '255,69,0'}, 0.3)`;
            ctx.fillRect(centerX - 2, centerY + 8, 4, 6);
        }
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// Bullet Class
class Bullet {
    constructor(x, y, owner) {
        this.x = x;
        this.y = y;
        this.owner = owner;
        this.width = CONFIG.bullets[owner].width;
        this.height = CONFIG.bullets[owner].height;
        this.speed = CONFIG.bullets[owner].speed * (owner === 'player' ? -1 : 1);
    }
    
    update() {
        this.y += this.speed;
    }
    
    draw(ctx) {
        ctx.save();
        
        if (this.owner === 'player') {
            // Iron Man repulsor blast
            ctx.shadowColor = '#FFFF00';
            ctx.shadowBlur = 10;
            ctx.fillStyle = '#FFFF00'; // Yellow energy blast
            
            // Draw energy blast with glow effect
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.width, 0, Math.PI * 2);
            ctx.fill();
            
            // Inner core
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.width / 2, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Alien plasma shots
            ctx.shadowColor = '#00FF00';
            ctx.shadowBlur = 8;
            ctx.fillStyle = '#00FF00'; // Green alien plasma
            
            // Draw alien plasma shot
            ctx.fillRect(this.x - this.width/2, this.y, this.width, this.height);
            
            // Add plasma effect
            ctx.fillStyle = '#90EE90';
            ctx.fillRect(this.x - this.width/4, this.y + 1, this.width/2, this.height - 2);
        }
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// Particle Class
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8;
        this.color = color;
        this.life = 30;
        this.maxLife = 30;
        this.active = true;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        
        if (this.life <= 0) {
            this.active = false;
        }
    }
    
    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, 3, 3);
        ctx.globalAlpha = 1;
    }
}

// Initialize game when page loads
let game;
window.addEventListener('load', () => {
    game = new Game();
});
