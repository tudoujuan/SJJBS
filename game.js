class ArcheryGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        
        this.gameState = 'menu';
        this.gameMode = 'campaign';
        this.currentLevel = 0;
        this.unlockedLevels = 1;
        this.levelStars = {};
        
        this.score = 0;
        this.arrowsLeft = 5;
        this.totalShots = 0;
        this.shotScores = [];
        this.timeLeft = 60;
        
        this.bow = null;
        this.arrows = [];
        this.activeArrow = null;
        this.target = null;
        this.wind = { angle: 0, speed: 0 };
        
        this.mouse = { x: 0, y: 0 };
        this.isDragging = false;
        this.dragStart = { x: 0, y: 0 };
        this.power = 0;
        this.maxPower = 40;
        this.minShootPower = 5;
        
        this.gravity = 0.15;
        this.arrowSpeed = 0.35;
        this.powerMultiplier = 0.22;
        
        this.bowPositionX = 220;
        
        this.levels = this.createLevels();
        this.init();
    }
    
    createLevels() {
        return [
            { name: '新手入门', arrows: 5, distance: 300, targetSize: 1, windRange: [0, 1], stars: [20, 35, 50] },
            { name: '初级靶场', arrows: 5, distance: 350, targetSize: 0.9, windRange: [0, 2], stars: [25, 40, 55] },
            { name: '微风挑战', arrows: 5, distance: 400, targetSize: 0.9, windRange: [1, 3], stars: [25, 40, 55] },
            { name: '精准射击', arrows: 5, distance: 400, targetSize: 0.7, windRange: [0, 2], stars: [28, 42, 56] },
            { name: '风中漫步', arrows: 5, distance: 450, targetSize: 0.8, windRange: [2, 4], stars: [25, 38, 52] },
            { name: '远距离', arrows: 5, distance: 500, targetSize: 1, windRange: [1, 3], stars: [25, 38, 52] },
            { name: '缩小靶心', arrows: 5, distance: 450, targetSize: 0.6, windRange: [1, 3], stars: [30, 44, 56] },
            { name: '狂风暴雨', arrows: 5, distance: 450, targetSize: 0.8, windRange: [3, 6], stars: [22, 35, 48] },
            { name: '大师之路', arrows: 5, distance: 550, targetSize: 0.7, windRange: [2, 5], stars: [28, 40, 52] },
            { name: '终极挑战', arrows: 5, distance: 600, targetSize: 0.5, windRange: [3, 7], stars: [30, 42, 54] },
            { name: '极限距离', arrows: 5, distance: 700, targetSize: 0.8, windRange: [2, 5], stars: [25, 38, 50] },
            { name: '百发百中', arrows: 5, distance: 500, targetSize: 0.4, windRange: [1, 4], stars: [35, 46, 56] }
        ];
    }
    
    init() {
        this.setupEventListeners();
        this.loadProgress();
        this.renderLevelButtons();
        this.gameLoop();
    }
    
    resizeCanvas() {
        const container = document.getElementById('gameContainer');
        const rect = container.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        this.centerY = this.canvas.height / 2;
    }
    
    setupEventListeners() {
        window.addEventListener('resize', () => this.resizeCanvas());
        
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.canvas.addEventListener('mouseleave', (e) => this.handleMouseUp(e));
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.handleMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
        });
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.handleMouseDown({ clientX: touch.clientX, clientY: touch.clientY });
        });
        this.canvas.addEventListener('touchend', (e) => this.handleMouseUp(e));
        
        document.getElementById('btnCampaign').addEventListener('click', () => this.showLevelSelect());
        document.getElementById('btnTimed').addEventListener('click', () => this.startTimedMode());
        document.getElementById('btnHelp').addEventListener('click', () => this.showHelp());
        
        document.getElementById('btnBackFromLevels').addEventListener('click', () => this.showMainMenu());
        document.getElementById('btnBackFromHelp').addEventListener('click', () => this.showMainMenu());
        
        document.getElementById('btnPause').addEventListener('click', () => this.pauseGame());
        document.getElementById('btnResume').addEventListener('click', () => this.resumeGame());
        document.getElementById('btnRestart').addEventListener('click', () => this.restartLevel());
        document.getElementById('btnQuit').addEventListener('click', () => this.quitToMenu());
        
        document.getElementById('btnNextLevel').addEventListener('click', () => this.nextLevel());
        document.getElementById('btnRetryLevel').addEventListener('click', () => this.restartLevel());
        document.getElementById('btnBackToMenu').addEventListener('click', () => this.quitToMenu());
        
        document.getElementById('btnRetryTimed').addEventListener('click', () => this.startTimedMode());
        document.getElementById('btnTimedToMenu').addEventListener('click', () => this.quitToMenu());
    }
    
    getCanvasPos(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }
    
    handleMouseMove(e) {
        this.mouse = this.getCanvasPos(e);
    }
    
    handleMouseDown(e) {
        if (this.gameState !== 'playing') return;
        if (this.arrowsLeft <= 0 && this.gameMode === 'campaign') return;
        if (this.activeArrow) return;
        
        const pos = this.getCanvasPos(e);
        const bowX = this.bowPositionX;
        const bowY = this.centerY;
        
        const dist = Math.sqrt((pos.x - bowX) ** 2 + (pos.y - bowY) ** 2);
        if (dist < 300) {
            this.isDragging = true;
            this.dragStart = { ...pos };
            this.power = 0;
        }
    }
    
    handleMouseUp(e) {
        if (!this.isDragging || this.gameState !== 'playing') return;
        
        this.isDragging = false;
        
        if (this.power > this.minShootPower) {
            this.shootArrow();
        }
        
        this.power = 0;
        this.updatePowerBar();
    }
    
    shootArrow() {
        const bowX = this.bowPositionX;
        const bowY = this.centerY;
        
        const dx = bowX - this.mouse.x;
        const dy = bowY - this.mouse.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) return;
        
        const direction = { x: dx / distance, y: dy / distance };
        const speed = this.power * this.arrowSpeed;
        
        this.activeArrow = {
            x: bowX + direction.x * 50,
            y: bowY + direction.y * 50,
            vx: direction.x * speed,
            vy: direction.y * speed,
            angle: Math.atan2(direction.y, direction.x),
            trail: [],
            active: true
        };
        
        this.arrowsLeft--;
        this.totalShots++;
        this.updateArrowCount();
    }
    
    updateArrow(arrow) {
        if (!arrow.active) return;
        
        arrow.trail.push({ x: arrow.x, y: arrow.y });
        if (arrow.trail.length > 50) arrow.trail.shift();
        
        arrow.vx += this.wind.speed * Math.cos(this.wind.angle) * 0.02;
        arrow.vy += this.gravity;
        
        arrow.x += arrow.vx;
        arrow.y += arrow.vy;
        
        arrow.angle = Math.atan2(arrow.vy, arrow.vx);
        
        this.checkTargetCollision(arrow);
        
        if (arrow.y > this.canvas.height + 100 || arrow.x > this.canvas.width + 100 || arrow.x < -100) {
            arrow.active = false;
            this.onArrowMiss();
        }
    }
    
    checkTargetCollision(arrow) {
        if (!this.target) return;
        
        const targetX = this.target.x;
        const targetY = this.target.y;
        const targetRadius = this.target.radius;
        
        const dx = arrow.x - targetX;
        const dy = arrow.y - targetY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        const arrowAngle = arrow.angle;
        const targetAngle = 0;
        const angleDiff = Math.abs(arrowAngle - targetAngle);
        
        if (distance < targetRadius + 20 && angleDiff < Math.PI / 2 && arrow.vx > 0) {
            const hitDistance = distance;
            const score = this.calculateScore(hitDistance, targetRadius);
            
            arrow.active = false;
            arrow.hitPoint = { x: arrow.x, y: arrow.y };
            arrow.hitScore = score;
            arrow.hitDistance = hitDistance;
            
            this.arrows.push({
                x: arrow.x,
                y: arrow.y,
                angle: arrow.angle,
                score: score
            });
            
            this.onArrowHit(score);
        }
    }
    
    calculateScore(distance, radius) {
        const rings = [
            { inner: 0, outer: radius * 0.1, score: 10, name: 'X' },
            { inner: radius * 0.1, outer: radius * 0.2, score: 10, name: '10' },
            { inner: radius * 0.2, outer: radius * 0.3, score: 9, name: '9' },
            { inner: radius * 0.3, outer: radius * 0.4, score: 8, name: '8' },
            { inner: radius * 0.4, outer: radius * 0.5, score: 7, name: '7' },
            { inner: radius * 0.5, outer: radius * 0.6, score: 6, name: '6' },
            { inner: radius * 0.6, outer: radius * 0.7, score: 5, name: '5' },
            { inner: radius * 0.7, outer: radius * 0.8, score: 4, name: '4' },
            { inner: radius * 0.8, outer: radius * 0.9, score: 3, name: '3' },
            { inner: radius * 0.9, outer: radius * 1.0, score: 2, name: '2' },
        ];
        
        for (const ring of rings) {
            if (distance >= ring.inner && distance < ring.outer) {
                return ring.score;
            }
        }
        
        return 0;
    }
    
    onArrowHit(score) {
        this.score += score;
        this.shotScores.push(score);
        this.activeArrow = null;
        this.updateScore();
        
        if (this.gameMode === 'campaign') {
            if (this.arrowsLeft <= 0) {
                setTimeout(() => this.endLevel(), 1000);
            }
        }
        
        this.showScorePopup(score);
    }
    
    onArrowMiss() {
        this.shotScores.push(0);
        this.activeArrow = null;
        
        if (this.gameMode === 'campaign') {
            if (this.arrowsLeft <= 0) {
                setTimeout(() => this.endLevel(), 1000);
            }
        }
        
        this.showScorePopup(0);
    }
    
    showScorePopup(score) {
        const popup = document.createElement('div');
        popup.className = 'scorePopup';
        popup.textContent = score === 0 ? '脱靶!' : `+${score}`;
        
        let color;
        let glow;
        if (score >= 9) {
            color = '#FFD700';
            glow = '0 0 30px rgba(255, 215, 0, 0.8)';
        } else if (score >= 5) {
            color = '#90EE90';
            glow = '0 0 25px rgba(144, 238, 144, 0.6)';
        } else if (score > 0) {
            color = '#FFFFFF';
            glow = '0 0 20px rgba(255, 255, 255, 0.5)';
        } else {
            color = '#FF6B6B';
            glow = '0 0 25px rgba(255, 107, 107, 0.6)';
        }
        
        popup.style.color = color;
        popup.style.textShadow = glow;
        
        document.getElementById('gameContainer').appendChild(popup);
        
        setTimeout(() => popup.remove(), 1200);
    }
    
    updatePowerBar() {
        const powerFill = document.getElementById('powerFill');
        const percentage = Math.min((this.power / this.maxPower) * 100, 100);
        powerFill.style.height = `${percentage}%`;
    }
    
    updateScore() {
        document.getElementById('currentScore').textContent = this.score;
    }
    
    updateArrowCount() {
        document.getElementById('arrowsLeft').textContent = this.arrowsLeft;
    }
    
    updateWindDisplay() {
        const windArrow = document.getElementById('windArrow');
        const windSpeed = document.getElementById('windSpeed');
        
        const angle = this.wind.angle * 180 / Math.PI;
        windArrow.style.transform = `rotate(${angle}deg)`;
        
        windSpeed.textContent = `${this.wind.speed.toFixed(1)}m/s`;
    }
    
    updateTimer() {
        document.getElementById('timeLeft').textContent = Math.ceil(this.timeLeft);
        
        const timerValue = document.getElementById('timeLeft');
        if (this.timeLeft <= 10) {
            timerValue.classList.add('warning');
        } else {
            timerValue.classList.remove('warning');
        }
    }
    
    generateWind(level) {
        const [minSpeed, maxSpeed] = level.windRange;
        this.wind.speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
        this.wind.angle = (Math.random() - 0.5) * Math.PI;
        this.updateWindDisplay();
    }
    
    showMainMenu() {
        this.gameState = 'menu';
        document.getElementById('mainMenu').classList.remove('hidden');
        document.getElementById('levelSelect').classList.add('hidden');
        document.getElementById('helpScreen').classList.add('hidden');
        document.getElementById('gameUI').classList.add('hidden');
        document.getElementById('pauseMenu').classList.add('hidden');
        document.getElementById('levelComplete').classList.add('hidden');
        document.getElementById('timedComplete').classList.add('hidden');
    }
    
    showLevelSelect() {
        this.renderLevelButtons();
        document.getElementById('mainMenu').classList.add('hidden');
        document.getElementById('levelSelect').classList.remove('hidden');
    }
    
    showHelp() {
        document.getElementById('mainMenu').classList.add('hidden');
        document.getElementById('helpScreen').classList.remove('hidden');
    }
    
    renderLevelButtons() {
        const container = document.getElementById('levelButtons');
        container.innerHTML = '';
        
        this.levels.forEach((level, index) => {
            const btn = document.createElement('button');
            btn.className = 'levelBtn';
            
            if (index < this.unlockedLevels) {
                const stars = this.levelStars[index] || 0;
                btn.innerHTML = `
                    <span>${index + 1}</span>
                    <span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
                `;
                btn.addEventListener('click', () => this.startLevel(index));
            } else {
                btn.classList.add('locked');
                btn.innerHTML = `
                    <span>🔒</span>
                    <span class="stars empty">☆☆☆</span>
                `;
            }
            
            container.appendChild(btn);
        });
    }
    
    startLevel(levelIndex) {
        this.gameMode = 'campaign';
        this.currentLevel = levelIndex;
        const level = this.levels[levelIndex];
        
        this.score = 0;
        this.arrowsLeft = level.arrows;
        this.totalShots = 0;
        this.shotScores = [];
        this.arrows = [];
        this.activeArrow = null;
        
        const baseTargetRadius = 80;
        this.target = {
            x: this.canvas.width - 100 - (level.distance - 300) * 0.3,
            y: this.centerY,
            radius: baseTargetRadius * level.targetSize
        };
        
        this.bow = {
            x: this.bowPositionX,
            y: this.centerY
        };
        
        this.generateWind(level);
        
        this.updateScore();
        this.updateArrowCount();
        
        document.getElementById('timerDisplay').classList.add('hidden');
        document.getElementById('levelSelect').classList.add('hidden');
        document.getElementById('gameUI').classList.remove('hidden');
        
        this.gameState = 'playing';
    }
    
    startTimedMode() {
        this.gameMode = 'timed';
        this.currentLevel = -1;
        
        this.score = 0;
        this.arrowsLeft = 999;
        this.totalShots = 0;
        this.shotScores = [];
        this.arrows = [];
        this.activeArrow = null;
        this.timeLeft = 60;
        
        this.target = {
            x: this.canvas.width - 200,
            y: this.centerY,
            radius: 80
        };
        
        this.bow = {
            x: this.bowPositionX,
            y: this.centerY
        };
        
        this.wind.speed = 1 + Math.random() * 3;
        this.wind.angle = (Math.random() - 0.5) * Math.PI;
        this.updateWindDisplay();
        
        this.updateScore();
        this.updateArrowCount();
        this.updateTimer();
        
        document.getElementById('timerDisplay').classList.remove('hidden');
        document.getElementById('mainMenu').classList.add('hidden');
        document.getElementById('gameUI').classList.remove('hidden');
        
        this.gameState = 'playing';
        this.startTimer();
    }
    
    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        
        this.timerInterval = setInterval(() => {
            if (this.gameState === 'playing') {
                this.timeLeft -= 0.1;
                this.updateTimer();
                
                if (this.timeLeft <= 0) {
                    this.endTimedMode();
                }
            }
        }, 100);
    }
    
    pauseGame() {
        if (this.gameState !== 'playing') return;
        this.gameState = 'paused';
        document.getElementById('pauseMenu').classList.remove('hidden');
    }
    
    resumeGame() {
        this.gameState = 'playing';
        document.getElementById('pauseMenu').classList.add('hidden');
    }
    
    restartLevel() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        
        if (this.gameMode === 'timed') {
            this.startTimedMode();
        } else {
            this.startLevel(this.currentLevel);
        }
    }
    
    quitToMenu() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.showMainMenu();
    }
    
    endLevel() {
        this.gameState = 'levelComplete';
        
        const level = this.levels[this.currentLevel];
        let stars = 0;
        
        if (this.score >= level.stars[0]) stars = 1;
        if (this.score >= level.stars[1]) stars = 2;
        if (this.score >= level.stars[2]) stars = 3;
        
        if (stars > (this.levelStars[this.currentLevel] || 0)) {
            this.levelStars[this.currentLevel] = stars;
        }
        
        if (stars >= 1 && this.currentLevel + 1 > this.unlockedLevels - 1) {
            this.unlockedLevels = Math.min(this.currentLevel + 2, this.levels.length);
        }
        
        this.saveProgress();
        
        document.getElementById('finalScoreValue').textContent = this.score;
        
        const starRating = document.getElementById('starRating');
        starRating.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const span = document.createElement('span');
            span.textContent = '★';
            span.className = i < stars ? '' : 'empty';
            starRating.appendChild(span);
        }
        
        const breakdown = document.getElementById('scoreBreakdown');
        breakdown.innerHTML = `
            <h4>得分详情</h4>
            <div class="row"><span class="label">总箭矢:</span><span class="value">${level.arrows}</span></div>
            <div class="row"><span class="label">命中:</span><span class="value">${this.shotScores.filter(s => s > 0).length}</span></div>
            <div class="row"><span class="label">最高分:</span><span class="value">${Math.max(...this.shotScores, 0)}</span></div>
            <div class="row"><span class="label">平均分:</span><span class="value">${(this.score / level.arrows).toFixed(1)}</span></div>
        `;
        
        const nextBtn = document.getElementById('btnNextLevel');
        if (this.currentLevel >= this.levels.length - 1) {
            nextBtn.classList.add('hidden');
        } else {
            nextBtn.classList.remove('hidden');
        }
        
        document.getElementById('levelComplete').classList.remove('hidden');
    }
    
    endTimedMode() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        this.gameState = 'timedComplete';
        
        document.getElementById('timedScoreValue').textContent = this.score;
        document.getElementById('shotsMadeValue').textContent = this.totalShots;
        document.getElementById('avgScoreValue').textContent = 
            this.totalShots > 0 ? (this.score / this.totalShots).toFixed(1) : '0';
        
        document.getElementById('timedComplete').classList.remove('hidden');
    }
    
    nextLevel() {
        if (this.currentLevel < this.levels.length - 1) {
            this.startLevel(this.currentLevel + 1);
        }
    }
    
    saveProgress() {
        try {
            localStorage.setItem('archery_unlocked', this.unlockedLevels);
            localStorage.setItem('archery_stars', JSON.stringify(this.levelStars));
        } catch (e) {
            console.log('Could not save progress:', e);
        }
    }
    
    loadProgress() {
        try {
            const unlocked = localStorage.getItem('archery_unlocked');
            const stars = localStorage.getItem('archery_stars');
            
            if (unlocked) this.unlockedLevels = parseInt(unlocked);
            if (stars) this.levelStars = JSON.parse(stars);
        } catch (e) {
            console.log('Could not load progress:', e);
        }
    }
    
    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        if (this.isDragging) {
            const dx = this.dragStart.x - this.mouse.x;
            const dy = this.dragStart.y - this.mouse.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            this.power = Math.min(distance * this.powerMultiplier, this.maxPower);
            this.updatePowerBar();
        }
        
        if (this.activeArrow) {
            this.updateArrow(this.activeArrow);
        }
    }
    
    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawBackground();
        
        if (this.gameState === 'menu') return;
        
        this.drawTarget();
        this.drawArrowsInTarget();
        this.drawBow();
        
        if (this.activeArrow) {
            this.drawArrowTrail(this.activeArrow);
            this.drawArrow(this.activeArrow);
        }
        
        if (this.isDragging) {
            this.drawAimLine();
            this.drawPredictedTrajectory();
        }
    }
    
    drawBackground() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        
        const skyGradient = ctx.createLinearGradient(0, 0, 0, h * 0.7);
        skyGradient.addColorStop(0, '#4A90D9');
        skyGradient.addColorStop(0.5, '#87CEEB');
        skyGradient.addColorStop(1, '#B0E0E6');
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, w, h * 0.7);
        
        const groundGradient = ctx.createLinearGradient(0, h * 0.6, 0, h);
        groundGradient.addColorStop(0, '#7CFC00');
        groundGradient.addColorStop(0.3, '#32CD32');
        groundGradient.addColorStop(1, '#228B22');
        ctx.fillStyle = groundGradient;
        ctx.fillRect(0, h * 0.6, w, h * 0.4);
        
        this.drawCloud(100, 80, 0.8);
        this.drawCloud(w * 0.4, 60, 1);
        this.drawCloud(w * 0.7, 100, 0.6);
        this.drawCloud(w - 150, 120, 0.7);
        
        this.drawMountains();
    }
    
    drawCloud(x, y, scale) {
        const ctx = this.ctx;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.arc(35, -5, 25, 0, Math.PI * 2);
        ctx.arc(60, 5, 30, 0, Math.PI * 2);
        ctx.arc(30, 15, 20, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
    
    drawMountains() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const groundY = this.canvas.height * 0.6;
        
        ctx.fillStyle = '#6B8E23';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(w * 0.15, groundY - 120);
        ctx.lineTo(w * 0.3, groundY - 60);
        ctx.lineTo(w * 0.5, groundY - 180);
        ctx.lineTo(w * 0.7, groundY - 100);
        ctx.lineTo(w * 0.85, groundY - 150);
        ctx.lineTo(w, groundY - 80);
        ctx.lineTo(w, groundY);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.moveTo(w * 0.15, groundY - 120);
        ctx.lineTo(w * 0.18, groundY - 100);
        ctx.lineTo(w * 0.12, groundY - 100);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(w * 0.5, groundY - 180);
        ctx.lineTo(w * 0.53, groundY - 150);
        ctx.lineTo(w * 0.47, groundY - 150);
        ctx.closePath();
        ctx.fill();
    }
    
    drawTarget() {
        if (!this.target) return;
        
        const ctx = this.ctx;
        const x = this.target.x;
        const y = this.target.y;
        const r = this.target.radius;
        
        const rings = [
            { r: r * 1.0, color: '#FFFFFF', border: '#999' },
            { r: r * 0.8, color: '#FFFFFF', border: '#999' },
            { r: r * 0.6, color: '#333333', border: '#666' },
            { r: r * 0.4, color: '#1E90FF', border: '#4169E1' },
            { r: r * 0.2, color: '#FF0000', border: '#CC0000' },
            { r: r * 0.1, color: '#FFD700', border: '#DAA520' },
        ];
        
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 5;
        ctx.shadowOffsetY = 5;
        
        for (const ring of rings) {
            ctx.beginPath();
            ctx.arc(x, y, ring.r, 0, Math.PI * 2);
            ctx.fillStyle = ring.color;
            ctx.fill();
            ctx.strokeStyle = ring.border;
            ctx.lineWidth = 1;
            ctx.stroke();
        }
        
        ctx.restore();
        
        ctx.beginPath();
        ctx.arc(x, y, r * 0.05, 0, Math.PI * 2);
        ctx.fillStyle = '#8B0000';
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x, y + r);
        ctx.moveTo(x - r, y);
        ctx.lineTo(x + r, y);
        ctx.stroke();
    }
    
    drawArrowsInTarget() {
        const ctx = this.ctx;
        
        for (const arrow of this.arrows) {
            ctx.save();
            ctx.translate(arrow.x, arrow.y);
            ctx.rotate(arrow.angle);
            
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(-30, -1.5, 30, 3);
            
            ctx.fillStyle = '#D2691E';
            ctx.fillRect(-30, -1.5, 8, 3);
            
            ctx.fillStyle = '#C0C0C0';
            ctx.beginPath();
            ctx.moveTo(5, 0);
            ctx.lineTo(-5, -3);
            ctx.lineTo(-5, 3);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#888';
            ctx.lineWidth = 0.5;
            ctx.stroke();
            
            ctx.fillStyle = '#FF0000';
            ctx.beginPath();
            ctx.moveTo(-30, -1.5);
            ctx.lineTo(-38, -6);
            ctx.lineTo(-35, -1.5);
            ctx.closePath();
            ctx.fill();
            
            ctx.beginPath();
            ctx.moveTo(-30, 1.5);
            ctx.lineTo(-38, 6);
            ctx.lineTo(-35, 1.5);
            ctx.closePath();
            ctx.fill();
            
            ctx.restore();
        }
    }
    
    drawBow() {
        if (!this.bow) return;
        
        const ctx = this.ctx;
        const x = this.bow.x;
        const y = this.bow.y;
        
        let aimAngle = 0;
        if (this.isDragging) {
            const dx = x - this.mouse.x;
            const dy = y - this.mouse.y;
            aimAngle = Math.atan2(dy, dx);
        }
        
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(aimAngle);
        
        let pullBack = 0;
        if (this.isDragging) {
            pullBack = Math.min(this.power * 2, 40);
        }
        
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        ctx.arc(0, 0, 50, -Math.PI * 0.7, Math.PI * 0.7);
        ctx.stroke();
        
        ctx.strokeStyle = '#D2691E';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 50, -Math.PI * 0.7, Math.PI * 0.7);
        ctx.stroke();
        
        ctx.strokeStyle = '#DEB887';
        ctx.lineWidth = 2;
        
        const topX = Math.cos(-Math.PI * 0.7) * 50;
        const topY = Math.sin(-Math.PI * 0.7) * 50;
        const bottomX = Math.cos(Math.PI * 0.7) * 50;
        const bottomY = Math.sin(Math.PI * 0.7) * 50;
        
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.lineTo(-pullBack, 0);
        ctx.lineTo(bottomX, bottomY);
        ctx.stroke();
        
        if (this.isDragging) {
            ctx.save();
            ctx.translate(-pullBack, 0);
            
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(-40, -1.5, 45, 3);
            
            ctx.fillStyle = '#C0C0C0';
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(0, -3);
            ctx.lineTo(0, 3);
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = '#FF0000';
            ctx.beginPath();
            ctx.moveTo(-40, -1.5);
            ctx.lineTo(-48, -6);
            ctx.lineTo(-45, -1.5);
            ctx.closePath();
            ctx.fill();
            
            ctx.beginPath();
            ctx.moveTo(-40, 1.5);
            ctx.lineTo(-48, 6);
            ctx.lineTo(-45, 1.5);
            ctx.closePath();
            ctx.fill();
            
            ctx.restore();
        }
        
        ctx.restore();
    }
    
    drawArrow(arrow) {
        const ctx = this.ctx;
        
        ctx.save();
        ctx.translate(arrow.x, arrow.y);
        ctx.rotate(arrow.angle);
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(-40, -1, 45, 2);
        
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(-40, -1.5, 45, 3);
        
        ctx.fillStyle = '#D2691E';
        ctx.fillRect(-40, -1.5, 10, 3);
        
        ctx.fillStyle = '#C0C0C0';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(0, -3);
        ctx.lineTo(0, 3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#888';
        ctx.lineWidth = 0.5;
        ctx.stroke();
        
        ctx.fillStyle = '#FF0000';
        ctx.beginPath();
        ctx.moveTo(-40, -1.5);
        ctx.lineTo(-48, -6);
        ctx.lineTo(-45, -1.5);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(-40, 1.5);
        ctx.lineTo(-48, 6);
        ctx.lineTo(-45, 1.5);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-40, -1.5);
        ctx.lineTo(-44, -4);
        ctx.lineTo(-42, -1.5);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(-40, 1.5);
        ctx.lineTo(-44, 4);
        ctx.lineTo(-42, 1.5);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    }
    
    drawArrowTrail(arrow) {
        if (arrow.trail.length < 2) return;
        
        const ctx = this.ctx;
        
        ctx.beginPath();
        ctx.moveTo(arrow.trail[0].x, arrow.trail[0].y);
        
        for (let i = 1; i < arrow.trail.length; i++) {
            ctx.lineTo(arrow.trail[i].x, arrow.trail[i].y);
        }
        
        const gradient = ctx.createLinearGradient(
            arrow.trail[0].x, arrow.trail[0].y,
            arrow.x, arrow.y
        );
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0.5)');
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
    
    drawAimLine() {
        if (!this.bow) return;
        
        const ctx = this.ctx;
        const x = this.bow.x;
        const y = this.bow.y;
        
        const dx = x - this.mouse.x;
        const dy = y - this.mouse.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) return;
        
        const dirX = dx / distance;
        const dirY = dy / distance;
        
        const startX = x + dirX * 60;
        const startY = y + dirY * 60;
        
        ctx.save();
        ctx.setLineDash([5, 10]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX + dirX * 200, startY + dirY * 200);
        ctx.stroke();
        
        ctx.restore();
    }
    
    drawPredictedTrajectory() {
        if (!this.bow || !this.isDragging || this.power < this.minShootPower) return;
        
        const ctx = this.ctx;
        const x = this.bow.x;
        const y = this.bow.y;
        
        const dx = x - this.mouse.x;
        const dy = y - this.mouse.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) return;
        
        const dirX = dx / distance;
        const dirY = dy / distance;
        const speed = this.power * this.arrowSpeed;
        
        let px = x + dirX * 60;
        let py = y + dirY * 60;
        let vx = dirX * speed;
        let vy = dirY * speed;
        
        ctx.save();
        
        const points = [];
        
        for (let i = 0; i < 80; i++) {
            px += vx;
            py += vy;
            vy += this.gravity;
            vx += this.wind.speed * Math.cos(this.wind.angle) * 0.02;
            
            if (i % 2 === 0) {
                points.push({ x: px, y: py, index: i });
            }
            
            if (py > this.canvas.height + 100 || px > this.canvas.width + 200) break;
            if (px < -100) break;
        }
        
        for (let i = 0; i < points.length; i++) {
            const point = points[i];
            const alpha = 1 - i / points.length;
            const size = 2 + (1 - alpha) * 3;
            
            ctx.globalAlpha = alpha * 0.7;
            
            const powerRatio = this.power / this.maxPower;
            if (powerRatio > 0.7) {
                ctx.fillStyle = `rgba(255, ${Math.floor(100 * (1 - powerRatio))}, 0, 0.8)`;
            } else if (powerRatio > 0.4) {
                ctx.fillStyle = `rgba(255, 200, 0, 0.8)`;
            } else {
                ctx.fillStyle = `rgba(100, 255, 100, 0.8)`;
            }
            
            ctx.beginPath();
            ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
}

const style = document.createElement('style');
style.textContent = `
@keyframes popupAnim {
    0% {
        opacity: 1;
        transform: translate(-50%, -50%) scale(0.5);
    }
    20% {
        transform: translate(-50%, -50%) scale(1.2);
    }
    40% {
        transform: translate(-50%, -50%) scale(1);
    }
    100% {
        opacity: 0;
        transform: translate(-50%, -150%) scale(1);
    }
}
`;
document.head.appendChild(style);

window.addEventListener('load', () => {
    new ArcheryGame();
});
