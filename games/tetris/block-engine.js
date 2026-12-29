export const W = 8, H = 14;
const SHAPES = [
    [[0, 0], [1, 0]],
    [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [1, 1]]
];
const row = () => Array(W).fill(0);
export const empty = () => Array.from({ length: H }, row);

export function makeGame(seed) {
    let board = empty(), piece, score = 0, lines = 0;
    let pending = 0, done = false, random = seed >>> 0;
    function rng() {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
        return random / 4294967296;
    }
    function fits(p) {
        return p.cells.every(([dx, dy]) => {
            const x = p.x + dx, y = p.y + dy;
            return x >= 0 && x < W && y >= 0 && y < H && !board[y][x];
        });
    }
    function spawn() {
        const i = Math.floor(rng() * SHAPES.length);
        piece = { x: 3, y: 0, color: i + 1, cells: SHAPES[i] };
        if (!fits(piece)) done = true;
    }
    function lock() {
        for (const [dx, dy] of piece.cells)
            board[piece.y + dy][piece.x + dx] = piece.color;
        const left = board.filter(r => r.some(v => v === 0));
        const cleared = H - left.length;
        board = [...Array.from({ length: cleared }, row), ...left];
        lines += cleared;
        score += cleared * 100;
        // 다음 블록을 만들기 전에 대기 중인 방해 줄을 적용한다.
        while (pending > 0 && !done) {
            if (board[0].some(Boolean)) { done = true; break; }
            board.shift();
            const garbage = Array(W).fill(5);
            garbage[(lines + pending) % W] = 0;
            board.push(garbage); pending--;
        }
        if (!done) spawn();
    }
    function move(kind) {
        if (done) return;
        if (kind === "drop") {
            while (fits({ ...piece, y: piece.y + 1 })) piece.y++;
            lock(); return;
        }
        let p = { ...piece };
        if (kind === "left") p.x--;
        else if (kind === "right") p.x++;
        else if (kind === "down") p.y++;
        else if (kind === "turn") {
            const rotated = p.cells.map(([x, y]) => [-y, x]);
            const minX = Math.min(...rotated.map(v => v[0]));
            const minY = Math.min(...rotated.map(v => v[1]));
            p.cells = rotated.map(([x, y]) => [x - minX, y - minY]);
        } else return;
        if (fits(p)) piece = p;
        else if (kind === "down") lock();
    }
    spawn();
    return {
        move, stop() { done = true; },
        addGarbage(n) { if (!done) pending = Math.min(8, pending + n); },
        snapshot() {
            const cells = board.map(r => r.slice());
            if (!done) for (const [dx, dy] of piece.cells)
                cells[piece.y + dy][piece.x + dx] = piece.color;
            return { cells, score, lines, done, pending };
        }
    };
}

export function draw(canvas, cells) {
    const ctx = canvas.getContext("2d"), w = canvas.width / W, h = canvas.height / H;
    const colors = ["#152f2a", "#e5b96b", "#59a7ab", "#d17b74", "#9e87c7", "#85958a"];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    cells.forEach((r, y) => r.forEach((v, x) => {
        ctx.fillStyle = colors[v] || colors[0];
        ctx.fillRect(x * w + 1, y * h + 1, w - 2, h - 2);
    }));
}