const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.static(path.join(__dirname, '../public')));

const rooms = {}; 

io.on('connection', (socket) => {
    console.log(`Cihaz bağlandı: ${socket.id}`);

    socket.on('joinRoom', ({ roomCode, playerName }) => {
        if (!roomCode) return;
        
        if (!rooms[roomCode]) {
            rooms[roomCode] = { players: {} };
        }
        
        const currentPlayers = Object.keys(rooms[roomCode].players);
        if (currentPlayers.length >= 5) {
            socket.emit('roomFull', 'Bu oda zaten dolu! (Maksimum 5 Oyuncu)');
            return;
        }

        socket.join(roomCode);
        socket.roomCode = roomCode;

        rooms[roomCode].players[socket.id] = {
            id: socket.id,
            name: playerName || "İsimsiz Savaşçı",
            x: Math.floor(Math.random() * 600) + 100,
            y: Math.floor(Math.random() * 400) + 100,
            angle: 0,
            score: 0,
            health: 100,
            color: '#' + Math.floor(Math.random()*16777215).toString(16)
        };

        io.to(roomCode).emit('currentPlayers', rooms[roomCode].players);
    });

    socket.on('playerInput', (inputData) => {
        const roomCode = socket.roomCode;
        if (!roomCode || !rooms[roomCode]) return;

        const player = rooms[roomCode].players[socket.id];
        if (!player) return;

        const SPEED = 5;
        if (inputData.left) player.x -= SPEED;
        if (inputData.right) player.x += SPEED;
        if (inputData.up) player.y -= SPEED;
        if (inputData.down) player.y += SPEED;
        player.angle = inputData.angle;

        io.to(roomCode).emit('playerUpdated', player);
    });

    socket.on('shoot', (bulletData) => {
        const roomCode = socket.roomCode;
        if (!roomCode) return;
        
        io.to(roomCode).emit('bulletSpawned', {
            id: Math.random().toString(),
            ownerId: socket.id,
            x: bulletData.x,
            y: bulletData.y,
            targetX: bulletData.targetX,
            targetY: bulletData.targetY
        });
    });

    socket.on('disconnect', () => {
        const roomCode = socket.roomCode;
        if (roomCode && rooms[roomCode]) {
            delete rooms[roomCode].players[socket.id];
            io.to(roomCode).emit('playerDisconnected', socket.id);
            if (Object.keys(rooms[roomCode].players).length === 0) {
                delete rooms[roomCode];
            }
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Web Oyunu Sunucusu Aktif: Port ${PORT}`));