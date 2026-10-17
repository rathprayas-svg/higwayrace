const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const { AudioController, InputController } = window;

class CarRenderer {
    constructor(context) { this.ctx = context; }

    shade(color, amount) {
        const channels = [1, 3, 5].map(index => Math.max(0, Math.min(255, parseInt(color.slice(index, index + 2), 16) * (100 + amount) / 100)));
        return `#${channels.map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
    }

    roundedRect(x, y, width, height, radius) {
        const context = this.ctx;
        if (context.roundRect) return context.roundRect(x, y, width, height, radius);
        context.moveTo(x + radius, y);
        context.lineTo(x + width - radius, y);
        context.quadraticCurveTo(x + width, y, x + width, y + radius);
        context.lineTo(x + width, y + height - radius);
        context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        context.lineTo(x + radius, y + height);
        context.quadraticCurveTo(x, y + height, x, y + height - radius);
        context.lineTo(x, y + radius);
        context.quadraticCurveTo(x, y, x + radius, y);
        context.closePath();
    }

    draw(car, indicators = {}) {
        const { x, y, width, height, color, style = 'sport' } = car;
        const context = this.ctx;
        context.save();
        context.fillStyle = 'rgba(0, 0, 0, 0.25)';
        context.beginPath();
        context.ellipse(x + width / 2, y + height - 4, width / 2 + 3, 8, 0, 0, Math.PI * 2);
        context.fill();

        if (style === 'truck') {
            this.drawTruck(car, indicators);
            context.restore();
            return;
        }

        const bodyTop = style === 'truck' ? 12 : style === 'sedan' ? 14 : 8;
        context.fillStyle = color;
        context.beginPath();
        this.roundedRect(x, y + bodyTop, width, height - bodyTop, style === 'racing' ? 6 : 10);
        context.fill();

        context.fillStyle = this.shade(color, -25);
        context.beginPath();
        if (style === 'racing') {
            context.ellipse(x + width / 2, y + height * 0.28, width * 0.23, height * 0.13, 0, 0, Math.PI * 2);
        } else {
            context.moveTo(x + width * 0.16, y + bodyTop + 5);
            context.lineTo(x + width * 0.28, y + 4);
            context.lineTo(x + width * 0.72, y + 4);
            context.lineTo(x + width * 0.84, y + bodyTop + 5);
            context.closePath();
        }
        context.fill();

        context.fillStyle = '#3498db';
        context.fillRect(x + width * 0.24, y + height * 0.16, width * 0.52, height * 0.14);
        if (style === 'racing') {
            context.fillStyle = '#fff';
            context.fillRect(x + width / 2 - 3, y + 6, 6, height - 18);
        }

        context.fillStyle = '#2c3e50';
        [0.25, 0.7].forEach(position => {
            context.fillRect(x - 3, y + height * position, 5, 18);
            context.fillRect(x + width - 2, y + height * position, 5, 18);
        });
        context.fillStyle = '#f1c40f';
        context.fillRect(x + 4, y + 12, 9, 5);
        context.fillRect(x + width - 13, y + 12, 9, 5);
        context.fillStyle = '#e74c3c';
        context.fillRect(x + 4, y + height - 12, 9, 5);
        context.fillRect(x + width - 13, y + height - 12, 9, 5);
        this.drawIndicators(car, indicators);
        context.restore();
    }

    drawTruck(car, indicators) {
        const { x, y, width, height, color } = car;
        const context = this.ctx;
        const cabHeight = height * 0.42;

        // The raised cab sits ahead of a distinct open cargo bed.
        context.fillStyle = this.shade(color, -18);
        context.fillRect(x + 3, y + cabHeight, width - 6, height - cabHeight - 6);
        context.strokeStyle = this.shade(color, -42);
        context.lineWidth = 1.5;
        for (let row = 0; row < 3; row += 1) {
            const lineY = y + cabHeight + 8 + row * (height * 0.13);
            context.beginPath();
            context.moveTo(x + 6, lineY);
            context.lineTo(x + width - 6, lineY);
            context.stroke();
        }

        context.fillStyle = color;
        context.beginPath();
        this.roundedRect(x, y + 10, width, cabHeight, 7);
        context.fill();
        context.fillStyle = this.shade(color, -30);
        context.fillRect(x + width * 0.15, y + 2, width * 0.7, height * 0.2);
        context.fillStyle = '#3498db';
        context.fillRect(x + width * 0.24, y + 6, width * 0.52, height * 0.13);

        // Front grille, bumper, mirrors, and larger tyres give the vehicle a truck profile.
        context.fillStyle = '#1f2933';
        context.fillRect(x + width * 0.22, y + 18, width * 0.56, 5);
        context.fillStyle = '#bdc3c7';
        context.fillRect(x + 2, y + 27, width - 4, 4);
        context.fillStyle = '#7f8c8d';
        context.fillRect(x - 7, y + 16, 6, 9);
        context.fillRect(x + width + 1, y + 16, 6, 9);
        context.fillStyle = '#f1c40f';
        context.fillRect(x + 4, y + 11, 11, 7);
        context.fillRect(x + width - 15, y + 11, 11, 7);
        context.fillStyle = '#e74c3c';
        context.fillRect(x + 4, y + height - 12, 10, 7);
        context.fillRect(x + width - 14, y + height - 12, 10, 7);
        context.fillStyle = '#17202a';
        [0.27, 0.7].forEach(position => {
            context.fillRect(x - 5, y + height * position, 8, 23);
            context.fillRect(x + width - 3, y + height * position, 8, 23);
        });
        this.drawIndicators(car, indicators);
    }

    drawIndicators(car, { left, right, blink } = {}) {
        if (!blink) return;
        const context = this.ctx;
        context.fillStyle = '#ffaa00';
        context.shadowColor = '#ff6600';
        context.shadowBlur = 12;
        if (left) {
            context.fillRect(car.x - 3, car.y + 5, 8, 10);
            context.fillRect(car.x - 3, car.y + car.height - 15, 8, 10);
        }
        if (right) {
            context.fillRect(car.x + car.width - 5, car.y + 5, 8, 10);
            context.fillRect(car.x + car.width - 5, car.y + car.height - 15, 8, 10);
        }
        context.shadowBlur = 0;
    }
}

class RoadRenderer {
    constructor(context, canvasElement, road) {
        this.ctx = context;
        this.canvas = canvasElement;
        this.road = road;
    }

    drawBackground(offset) {
        const { ctx, canvas, road } = this;
        const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
        sky.addColorStop(0, '#87ceeb');
        sky.addColorStop(0.35, '#b0e0e6');
        sky.addColorStop(1, '#90ee90');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#228b22';
        ctx.fillRect(0, 0, road.x, canvas.height);
        ctx.fillRect(road.x + road.width, 0, canvas.width - road.x - road.width, canvas.height);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        for (let y = -40; y < canvas.height; y += 90) {
            ctx.fillRect(road.x - 18, y + offset % 90, 3, 28);
            ctx.fillRect(road.x + road.width + 15, y + offset % 90, 3, 28);
        }
    }

    drawRoad(offset) {
        const { ctx, canvas, road } = this;
        ctx.fillStyle = '#2c3e50';
        ctx.fillRect(road.x, 0, road.width, canvas.height);
        ctx.fillStyle = '#34495e';
        ctx.fillRect(road.x, 0, 15, canvas.height);
        ctx.fillRect(road.x + road.width - 15, 0, 15, canvas.height);
        ctx.strokeStyle = '#ecf0f1';
        ctx.lineWidth = 3;
        ctx.setLineDash([25, 25]);
        ctx.lineDashOffset = -offset;
        for (let lane = 1; lane < road.lanes; lane += 1) {
            ctx.beginPath();
            ctx.moveTo(road.x + lane * road.laneWidth, 0);
            ctx.lineTo(road.x + lane * road.laneWidth, canvas.height);
            ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.fillStyle = '#ecf0f1';
        ctx.fillRect(road.x + 2, 0, 3, canvas.height);
        ctx.fillRect(road.x + road.width - 5, 0, 3, canvas.height);
    }

    drawDashboard(game) {
        const { ctx, canvas, road } = this;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(road.x + 10, canvas.height - 50, 150, 40);
        ctx.fillRect(canvas.width - 160, canvas.height - 50, 150, 40);
        ctx.fillStyle = '#f39c12';
        ctx.font = 'bold 14px Arial';
        ctx.fillText(`Speed: ${Math.round(game.speed * 20)} km/h`, road.x + 20, canvas.height - 27);
        ctx.fillStyle = '#3498db';
        ctx.fillText(`Distance: ${Math.floor(game.score * 0.1)} km`, canvas.width - 150, canvas.height - 27);
    }
}

class HighwayGame {
    constructor() {
        this.canvas = canvas;
        this.ctx = ctx;
        this.audio = new AudioController();
        // Four narrow lanes leave less room to dodge traffic and raise the difficulty.
        this.road = { lanes: 4, get x() { return canvas.width * 0.23; }, get width() { return canvas.width * 0.54; }, get laneWidth() { return this.width / this.lanes; } };
        this.cars = new CarRenderer(ctx);
        this.roadView = new RoadRenderer(ctx, canvas, this.road);
        this.player = { x: 0, width: 50, height: 80, speed: 5, color: '#e74c3c', style: 'sport' };
        this.reset();
        this.resize();
        this.input = new InputController(canvas, {
            horn: () => this.audio.horn(),
            leftSignal: () => this.startSignal('left'),
            rightSignal: () => this.startSignal('right'),
            hazard: () => { this.hazard = !this.hazard; this.blinkCount = 0; }
        });
        window.addEventListener('resize', () => this.resize());
        window.visualViewport?.addEventListener('resize', () => this.resize());
    }

    get playerY() {
        const mobile = window.matchMedia('(max-width: 600px)').matches;
        const landscape = window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
        return this.canvas.height - this.player.height - (mobile ? (landscape ? 108 : 212) : 20);
    }

    reset() {
        this.running = false;
        this.score = 0;
        this.lives = 2;
        this.speed = 4;
        this.targetSpeed = 4;
        this.roadOffset = 0;
        this.obstacles = [];
        this.lastTime = 0;
        this.obstacleTimer = 0;
        this.obstacleInterval = 1200;
        this.speedTimer = 0;
        this.maxObstacles = 8;
        this.hasCelebrated = false;
        document.getElementById('milestoneMessage')?.classList.remove('visible');
        this.leftSignal = false;
        this.rightSignal = false;
        this.hazard = false;
        this.indicatorBlink = false;
        this.lastBlink = 0;
        this.blinkCount = 0;
    }

    resize() {
        const viewport = window.visualViewport;
        this.canvas.width = Math.round(viewport?.width || window.innerWidth);
        this.canvas.height = Math.round(viewport?.height || window.innerHeight);
        const scale = Math.min(this.canvas.width / 400, 1.5);
        const dimensions = { sport: [50, 80], sedan: [52, 85], truck: [55, 90], racing: [48, 75] }[this.player.style];
        const handling = { sport: 5, sedan: 4.7, truck: 3.25, racing: 7.4 };
        [this.player.width, this.player.height] = dimensions.map(value => value * scale);
        this.player.speed = handling[this.player.style];
        this.player.x = Math.max(this.road.x + 8, Math.min(this.road.x + this.road.width - this.player.width - 8, this.player.x || this.canvas.width / 2 - this.player.width / 2));
        this.draw();
    }

    selectColor(element) {
        document.querySelectorAll('.color-btn').forEach(button => button.classList.remove('selected'));
        element.classList.add('selected');
        this.player.color = element.dataset.color;
    }

    selectStyle(element) {
        document.querySelectorAll('.style-btn').forEach(button => button.classList.remove('selected'));
        element.classList.add('selected');
        this.player.style = element.dataset.style;
        this.resize();
    }

    startSignal(direction) {
        if (this.leftSignal || this.rightSignal) return;
        this[`${direction}Signal`] = true;
        this.blinkCount = 0;
    }

    nextLane(currentLane) {
        if (currentLane === 0) return 1;
        if (currentLane === this.road.lanes - 1) return currentLane - 1;
        return currentLane + (Math.random() < 0.5 ? -1 : 1);
    }

    createObstacle() {
        const lane = Math.floor(Math.random() * this.road.lanes);
        const scale = Math.min(this.canvas.width / 400, 1.5);
        const width = 50 * scale;
        const height = 80 * scale;
        const targetLane = this.nextLane(lane);
        this.obstacles.push({
            x: this.road.x + lane * this.road.laneWidth + (this.road.laneWidth - width) / 2,
            y: -height, width, height,
            color: ['#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c'][Math.floor(Math.random() * 5)],
            speed: this.speed * (0.8 + Math.random() * 0.4), currentLane: lane, targetLane,
            laneTimer: 300 + Math.random() * 1200, changing: false
        });
    }

    updateObstacles(deltaTime) {
        this.obstacles.forEach(obstacle => {
            obstacle.laneTimer -= deltaTime;
            if (obstacle.laneTimer <= 0) obstacle.changing = true;
            if (obstacle.changing) {
                const targetX = this.road.x + obstacle.targetLane * this.road.laneWidth + (this.road.laneWidth - obstacle.width) / 2;
                const distance = targetX - obstacle.x;
                if (Math.abs(distance) > 3) obstacle.x += Math.sign(distance) * 5;
                else {
                    obstacle.x = targetX;
                    obstacle.changing = false;
                    obstacle.currentLane = obstacle.targetLane;
                    obstacle.targetLane = this.nextLane(obstacle.currentLane);
                    obstacle.laneTimer = 600 + Math.random() * 1500;
                }
            }
        });
    }

    collides(first, second) {
        return first.x < second.x + second.width && first.x + first.width > second.x && first.y < second.y + second.height && first.y + first.height > second.y;
    }

    update(timestamp) {
        if (!this.running) return;
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        this.roadOffset = (this.roadOffset + this.speed) % 60;
        if (this.input.isPressed('ArrowLeft', 'a', 'A')) this.player.x -= this.player.speed;
        if (this.input.isPressed('ArrowRight', 'd', 'D')) this.player.x += this.player.speed;
        this.player.x = Math.max(this.road.x, Math.min(this.road.x + this.road.width - this.player.width, this.player.x));
        const maxSpeed = this.player.style === 'racing' ? 19 : this.player.style === 'truck' ? 10 : 14;
        const acceleration = this.player.style === 'racing' ? 0.32 : this.player.style === 'truck' ? 0.12 : 0.2;
        if (this.input.isPressed('ArrowUp', 'w', 'W')) this.targetSpeed = Math.min(maxSpeed, this.targetSpeed + acceleration);
        else if (this.input.isPressed('ArrowDown', 's', 'S')) this.targetSpeed = Math.max(2, this.targetSpeed - 0.15);
        else this.targetSpeed += (5 - this.targetSpeed) * 0.02;
        this.speed += (this.targetSpeed - this.speed) * 0.04;
        this.obstacleTimer += deltaTime;
        if (this.obstacleTimer > this.obstacleInterval) {
            this.createObstacle();
            this.obstacleTimer = 0;
            this.obstacleInterval = Math.max(500, this.obstacleInterval - 30);
        }
        this.speedTimer += deltaTime;
        if (this.speedTimer > 3000) {
            this.targetSpeed = Math.min(this.player.style === 'racing' ? 16 : this.player.style === 'truck' ? 9 : 12, this.targetSpeed + 0.3);
            this.maxObstacles = Math.min(15, this.maxObstacles + 1);
            this.speedTimer = 0;
        }
        this.updateObstacles(deltaTime);
        const playerBox = { ...this.player, y: this.playerY, x: this.player.x + 3, width: this.player.width - 6, height: this.player.height - 6 };
        this.obstacles = this.obstacles.filter(obstacle => {
            obstacle.y += obstacle.speed;
            if (this.collides(playerBox, obstacle)) {
                this.lives -= 1;
                this.audio.collision();
                this.updateLives();
                if (!this.lives) this.gameOver();
                return false;
            }
            if (obstacle.y > this.canvas.height) {
                this.score += 10;
                document.getElementById('score').textContent = this.score;
                if (this.score >= 1000 && !this.hasCelebrated) this.showMilestone();
                this.audio.score();
                return false;
            }
            return true;
        }).slice(-this.maxObstacles);
        this.audio.updateEngine(this.speed);
    }

    updateIndicators(timestamp) {
        if (!(this.leftSignal || this.rightSignal || this.hazard)) return { blink: false };
        if (timestamp - this.lastBlink > 200) {
            this.indicatorBlink = !this.indicatorBlink;
            this.lastBlink = timestamp;
            if (!this.indicatorBlink && !this.hazard && ++this.blinkCount >= 6) this.leftSignal = this.rightSignal = false;
        }
        return { left: this.leftSignal || this.hazard, right: this.rightSignal || this.hazard, blink: this.indicatorBlink };
    }

    draw(timestamp = performance.now()) {
        this.roadView.drawBackground(this.roadOffset);
        this.roadView.drawRoad(this.roadOffset);
        this.obstacles.forEach(obstacle => {
            const signalling = obstacle.changing || obstacle.laneTimer < 550;
            this.cars.draw(obstacle, {
                left: signalling && obstacle.targetLane < obstacle.currentLane,
                right: signalling && obstacle.targetLane > obstacle.currentLane,
                blink: signalling && Math.floor(timestamp / 200) % 2 === 0
            });
        });
        this.cars.draw({ ...this.player, y: this.playerY }, this.updateIndicators(timestamp));
        if (this.running) this.roadView.drawDashboard(this);
    }

    loop = timestamp => {
        this.update(timestamp);
        this.draw(timestamp);
        if (this.running) requestAnimationFrame(this.loop);
    };

    updateLives() {
        document.getElementById('lives').textContent = '❤️'.repeat(this.lives) + '🖤'.repeat(2 - this.lives);
    }

    showMilestone() {
        this.hasCelebrated = true;
        const message = document.getElementById('milestoneMessage');
        message.classList.add('visible');
        window.setTimeout(() => message.classList.remove('visible'), 3000);
    }

    start() {
        this.audio.initialize();
        document.getElementById('startScreen').style.display = 'none';
        document.getElementById('gameOverScreen').style.display = 'none';
        this.reset();
        this.resize();
        this.player.x = this.canvas.width / 2 - this.player.width / 2;
        this.updateLives();
        document.getElementById('score').textContent = 0;
        this.audio.startEngine();
        this.running = true;
        this.lastTime = performance.now();
        requestAnimationFrame(this.loop);
    }

    gameOver() {
        this.running = false;
        this.audio.stopEngine();
        this.audio.gameOver();
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOverScreen').style.display = 'flex';
    }
}

const game = new HighwayGame();
window.startGame = () => game.start();
window.selectColor = element => game.selectColor(element);
window.selectStyle = element => game.selectStyle(element);
