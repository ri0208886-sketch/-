export class GameCore {
  constructor(phaserScene) {
    this.scene = phaserScene;
    this.player = null;
    this.aiRacers = [];
    this.items = [];
    this.checkpoints = [];
    this.surfaceType = "asphalt";
    this.nitroLevel = 100;
    this.currentCP = 0;
    this.lap = 1;
    this.maxLap = 3;
    this.racers = [];
    this.socket = null;
    this.roomId = null;
  }

  initPlayer(sprite) {
    this.player = {
      sprite,
      speed: 0,
      angle: 0,
      distance: 0,
      currentItem: null
    };
    this.racers.push(this.player);
  }

  initAI(aiSprites) {
    aiSprites.forEach((sprite, i) => {
      const ai = {
        name: `AI${i + 1}`,
        sprite,
        speed: 0,
        angle: 0,
        distance: 0,
        currentCP: 0
      };
      this.aiRacers.push(ai);
      this.racers.push(ai);
    });
  }

  updatePhysics() {
    const friction = this.getFriction(this.surfaceType);
    this.player.speed *= friction;
    this.updateNitro();
    this.updateDrift(this.player);
    this.updateUI();
  }

  getFriction(surface) {
    return { asphalt: 0.98, sand: 0.9, ice: 0.75 }[surface] || 0.95;
  }

  activateNitro() {
    if (this.nitroLevel >= 20) {
      this.player.speed *= 1.5;
      this.nitroLevel -= 20;
    }
  }

  updateNitro() {
    this.nitroLevel = Math.min(this.nitroLevel + 0.1, 100);
  }

  updateDrift(player) {
    const drifting = Math.abs(player.sprite.body.angularVelocity) > 100 && player.speed > 100;
    if (drifting) {
      this.scene.add.particles('smoke').createEmitter({
        x: player.sprite.x,
        y: player.sprite.y,
        speed: { min: -20, max: 20 },
        lifespan: 300,
        scale: { start: 0.5, end: 0 },
        quantity: 2
      });
    }
  }

  checkCollision(obstacles) {
    obstacles.forEach(obj => {
      if (Phaser.Geom.Intersects.RectangleToRectangle(this.player.sprite.getBounds(), obj.getBounds())) {
        this.player.speed *= -0.3;
      }
    });
  }

  checkCheckpoint() {
    const cp = this.checkpoints[this.currentCP];
    if (Phaser.Geom.Intersects.RectangleToRectangle(this.player.sprite.getBounds(), cp.getBounds())) {
      this.currentCP++;
      if (this.currentCP >= this.checkpoints.length) {
        this.lap++;
        this.currentCP = 0;
      }
    }
  }

  updateUI() {
    document.getElementById("speedValue").textContent = `${Math.floor(this.player.speed)} km/h`;
    document.getElementById("nitroFill").style.width = `${this.nitroLevel}%`;
    document.getElementById("lapDisplay").textContent = `Lap ${this.lap} / ${this.maxLap}`;
    document.getElementById("cpDisplay").textContent = `CP ${this.currentCP} / ${this.checkpoints.length}`;
    this.updatePosition();
  }

  updatePosition() {
    this.racers.sort((a, b) => b.distance - a.distance);
    const position = this.racers.findIndex(r => r === this.player) + 1;
    document.getElementById("positionDisplay").textContent = `${position} 位`;
  }

  handleItemPickup(itemBox) {
    const item = this.getRandomItem();
    this.player.currentItem = item;
    itemBox.destroy();
    document.getElementById("itemDisplay").textContent = `🎁 ${item}`;
  }

  useItem() {
    const item = this.player.currentItem;
    if (!item) return;
    switch (item) {
      case "nitro": this.activateNitro(); break;
      case "oil": this.dropOilTrap(); break;
      case "shield": break;
      case "emp": break;
      case "teleport": break;
    }
    this.player.currentItem = null;
    document.getElementById("itemDisplay").textContent = "";
  }

  getRandomItem() {
    const items = ["nitro", "oil", "shield", "emp", "teleport"];
    return items[Math.floor(Math.random() * items.length)];
  }

  dropOilTrap() {
    this.scene.add.sprite(this.player.sprite.x, this.player.sprite.y, "oil");
  }

  connectMultiplayer(serverUrl, roomId) {
    this.socket = io(serverUrl);
    this.roomId = roomId;
    this.socket.emit("joinRoom", roomId);

    this.socket.on("playerJoined", (id) => {
      console.log("Player joined:", id);
    });

    this.socket.on("updateOtherPlayer", (data) => {
      // update other players
    });

    this.socket.on("raceStart", () => {
      console.log("Race started");
    });

    this.socket.on("raceEnd", (results) => {
      console.log("Race ended", results);
    });
  }

  sendPlayerUpdate() {
    if (!this.socket || !this.roomId) return;
    this.socket.emit("playerUpdate", {
      roomId: this.roomId,
      id: this.socket.id,
      x: this.player.sprite.x,
      y: this.player.sprite.y,
      angle: this.player.sprite.angle,
      speed: this.player.speed
    });
  }
}
