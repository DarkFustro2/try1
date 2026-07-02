const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#0c1020',
    physics: {
        default: 'arcade',
        arcade: { debug: false }
    },
    scene: [SceneMain]
};

window.startGameEngine = () => {
    new Phaser.Game(config);
};