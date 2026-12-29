// Plan3DRenderer.js - simple isometric 3D preview of the floor plan.

const COS_30 = Math.cos(Math.PI / 6);
const SIN_30 = Math.sin(Math.PI / 6);

export default class Plan3DRenderer {
    constructor(canvas, store) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.store = store;
        this.width = canvas.width;
        this.height = canvas.height;
    }

    setSize(width, height) {
        if (this.width === width && this.height === height) return;
        this.width = width;
        this.height = height;
        this.canvas.width = width;
        this.canvas.height = height;
    }

    project(x, y, z = 0) {
        return {
            x: (x - y) * COS_30,
            y: (x + y) * SIN_30 - z
        };
    }

    render(state) {
        const ctx = this.ctx;
        if (!ctx) return;

        const width = this.canvas.width;
        const height = this.canvas.height;
        ctx.clearRect(0, 0, width, height);

        if (!width || !height) return;

        const walls = state.walls?.walls || [];
        const rooms = state.rooms?.rooms || [];
        const wallHeight = (state.walls?.defaultHeight || 2800) / 10;

        if (walls.length === 0 && rooms.length === 0) {
            ctx.fillStyle = '#6b6b6b';
            ctx.font = '14px Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Немає даних для 3D-перегляду.', width / 2, height / 2 - 10);
            ctx.fillText('Створіть стіни та кімнати.', width / 2, height / 2 + 12);
            return;
        }

        const wallBoxes = walls.map(wall => {
            const thickness = (wall.thickness || state.walls?.defaultThickness || 100) / 10;
            const wallH = (wall.height || state.walls?.defaultHeight || 2800) / 10 || wallHeight;
            const dx = wall.end.x - wall.start.x;
            const dy = wall.end.y - wall.start.y;
            const length = Math.hypot(dx, dy) || 1;
            const nx = (-dy / length) * (thickness / 2);
            const ny = (dx / length) * (thickness / 2);

            const base = [
                { x: wall.start.x + nx, y: wall.start.y + ny },
                { x: wall.end.x + nx, y: wall.end.y + ny },
                { x: wall.end.x - nx, y: wall.end.y - ny },
                { x: wall.start.x - nx, y: wall.start.y - ny }
            ];

            return {
                base,
                top: base.map(point => ({ ...point, z: wallH })),
                depth: (wall.start.x + wall.start.y + wall.end.x + wall.end.y) / 2
            };
        });

        const roomPolygons = rooms.map(room => {
            const points = room.path || room.points || [];
            return {
                points: points.map(point => ({ ...point, z: 0 })),
                color: room.color || 'rgba(255, 255, 255, 0.45)'
            };
        });

        // Fit projected geometry into the canvas.
        const projectedPoints = [];
        roomPolygons.forEach(room => {
            room.points.forEach(point => projectedPoints.push(this.project(point.x, point.y, 0)));
        });
        wallBoxes.forEach(box => {
            box.base.forEach(point => {
                projectedPoints.push(this.project(point.x, point.y, 0));
                projectedPoints.push(this.project(point.x, point.y, point.z));
            });
        });

        if (projectedPoints.length === 0) return;

        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        projectedPoints.forEach(point => {
            minX = Math.min(minX, point.x);
            maxX = Math.max(maxX, point.x);
            minY = Math.min(minY, point.y);
            maxY = Math.max(maxY, point.y);
        });

        const padding = 48;
        const spanX = Math.max(maxX - minX, 1);
        const spanY = Math.max(maxY - minY, 1);
        const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);
        const offsetX = width / 2 - ((minX + maxX) / 2) * scale;
        const offsetY = height / 2 - ((minY + maxY) / 2) * scale;

        const toScreen = (point) => {
            const projected = this.project(point.x, point.y, point.z || 0);
            return {
                x: offsetX + projected.x * scale,
                y: offsetY + projected.y * scale
            };
        };

        // Room floors.
        roomPolygons.forEach(room => {
            if (room.points.length < 3) return;
            ctx.beginPath();
            room.points.forEach((point, index) => {
                const screen = toScreen(point);
                if (index === 0) ctx.moveTo(screen.x, screen.y);
                else ctx.lineTo(screen.x, screen.y);
            });
            ctx.closePath();
            ctx.fillStyle = room.color;
            ctx.fill();
            ctx.strokeStyle = 'rgba(80, 80, 80, 0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
        });

        // Walls, drawn from far to near.
        const sideShades = ['#9aa0ae', '#7b8190', '#a8aebb', '#858b99'];
        wallBoxes
            .sort((a, b) => a.depth - b.depth)
            .forEach(box => {
                for (let i = 0; i < 4; i++) {
                    const next = (i + 1) % 4;
                    const bottomA = toScreen({ ...box.base[i], z: 0 });
                    const bottomB = toScreen({ ...box.base[next], z: 0 });
                    const topA = toScreen(box.top[i]);
                    const topB = toScreen(box.top[next]);

                    ctx.beginPath();
                    ctx.moveTo(bottomA.x, bottomA.y);
                    ctx.lineTo(bottomB.x, bottomB.y);
                    ctx.lineTo(topB.x, topB.y);
                    ctx.lineTo(topA.x, topA.y);
                    ctx.closePath();
                    ctx.fillStyle = sideShades[i];
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(45, 50, 62, 0.55)';
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }

                // Top face of the wall.
                ctx.beginPath();
                box.top.forEach((point, index) => {
                    const screen = toScreen(point);
                    if (index === 0) ctx.moveTo(screen.x, screen.y);
                    else ctx.lineTo(screen.x, screen.y);
                });
                ctx.closePath();
                ctx.fillStyle = '#c2c7d3';
                ctx.fill();
                ctx.strokeStyle = 'rgba(45, 50, 62, 0.55)';
                ctx.lineWidth = 1;
                ctx.stroke();
            });
    }
}
