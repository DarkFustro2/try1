class SceneMain extends Phaser.Scene {
    constructor() { super({ key: 'SceneMain' }); }

    preload() {
        this.load.image('bullet', 'https://labs.phaser.io/assets/sprites/purple_ball.png');
    }

    create() {
        const self = this;
        this.socket = io();
        this.otherPlayers = this.physics.add.group();
        this.bullets = this.physics.add.group();

        const { room, name } = window.gameData;
        this.socket.emit('joinRoom', { roomCode: room, playerName: name });

        this.socket.on('currentPlayers', (players) => {
            Object.keys(players).forEach((id) => {
                if (id === self.socket.id) {
                    self.addLocalPlayer(self, players[id]);
                } else {
                    self.addRemotePlayer(self, players[id]);
                }
            });
        });

        this.socket.on('roomFull', (msg) => { alert(msg); window.location.reload(); });

        this.socket.on('playerUpdated', (playerInfo) => {
            if (playerInfo.id === self.socket.id) {
                self.playerContainer.setPosition(playerInfo.x, playerInfo.y);
                self.playerContainer.getAt(0).setAngle(playerInfo.angle);
            } else {
                self.otherPlayers.getChildren().forEach((otherPlayer) => {
                    if (playerInfo.id === otherPlayer.playerId) {
                        otherPlayer.setPosition(playerInfo.x, playerInfo.y);
                        otherPlayer.getAt(0).setAngle(playerInfo.angle);
                    }
                });
            }
        });

        this.socket.on('bulletSpawned', (bData) => {
            let bullet = self.physics.add.sprite(bData.x, bData.y, 'bullet').setScale(0.5);
            self.bullets.add(bullet);
            let angle = Phaser.Math.Angle.Between(bData.x, bData.y, bData.targetX, bData.targetY);
            self.physics.velocityFromRotation(angle, 600, bullet.body.velocity);
            self.time.delayedCall(2000, () => { bullet.destroy(); });
        });

        this.socket.on('playerDisconnected', (id) => {
            self.otherPlayers.getChildren().forEach((op) => { if(op.playerId === id) op.destroy(); });
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.input.on('pointerdown', (pointer) => {
            if (!self.playerContainer) return;
            self.socket.emit('shoot', {
                x: self.playerContainer.x,
                y: self.playerContainer.y,
                targetX: pointer.worldX,
                targetY: pointer.worldY
            });
        });
    }

    update() {
        if (!this.playerContainer) return;

        const inputState = {
            left: this.cursors.left.isDown || this.wasd.A.isDown,
            right: this.cursors.right.isDown || this.wasd.D.isDown,
            up: this.cursors.up.isDown || this.wasd.W.isDown,
            down: this.cursors.down.isDown || this.wasd.S.isDown,
            angle: 0
        };

        let pointer = this.input.activePointer;
        inputState.angle = Phaser.Math.Angle.Between(this.playerContainer.x, this.playerContainer.y, pointer.worldX, pointer.worldY) * (180 / Math.PI);

        if (inputState.left || inputState.right || inputState.up || inputState.down || this.playerContainer.getAt(0).angle !== inputState.angle) {
            this.socket.emit('playerInput', inputState);
        }
    }

    addLocalPlayer(self, pInfo) {
        let triangle = self.add.triangle(0, 0, 0, -15, 12, 15, -12, 15, pInfo.color.replace('#', '0x'));
        let text = self.add.text(-25, -35, pInfo.name, { fontSize: '12px', fill: '#00f2fe', fontWeight: 'bold' });
        self.playerContainer = self.add.container(pInfo.x, pInfo.y, [triangle, text]);
        self.physics.add.existing(self.playerContainer);
    }

    addRemotePlayer(self, pInfo) {
        let triangle = self.add.triangle(0, 0, 0, -15, 12, 15, -12, 15, pInfo.color.replace('#', '0x'));
        let text = self.add.text(-25, -35, pInfo.name, { fontSize: '12px', fill: '#fff' });
        let container = self.add.container(pInfo.x, pInfo.y, [triangle, text]);
        container.playerId = pInfo.id;
        self.otherPlayers.add(container);
    }
}