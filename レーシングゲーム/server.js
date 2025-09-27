const express = require('express');
const http = require('http');
const socketIO = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.use(express.static(__dirname));

io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);

  socket.on('joinRoom', (roomId) => {
    socket.join(roomId);
    socket.to(roomId).emit('playerJoined', socket.id);
  });

  socket.on('playerUpdate', (data) => {
    socket.to(data.roomId).emit('updateOtherPlayer', data);
  });

  socket.on('startRace', (roomId) => {
    io.to(roomId).emit('raceStart');
  });

  socket.on('endRace', ({ roomId, results }) => {
    io.to(roomId).emit('raceEnd', results);
  });

  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
  });
});

server.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
