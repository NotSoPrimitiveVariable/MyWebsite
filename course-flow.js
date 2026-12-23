for (const board of document.querySelectorAll(".flow-board")) {
  const canvas = board.querySelector("canvas");
  const context = canvas.getContext("2d");
  const cards = Object.fromEntries(
    [...board.querySelectorAll(".course-node")].map((card) => [card.id, card]),
  );

  function drawConnections() {
    const { left, top, width, height } = board.getBoundingClientRect();
    const scale = window.devicePixelRatio;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);

    const color = getComputedStyle(board).getPropertyValue("--route").trim();
    const arrowWidth = width < 540 ? 15 : 18;
    const bounds = Object.fromEntries(
      Object.entries(cards).map(([id, card]) => {
        const rect = card.getBoundingClientRect();
        return [id, {
          left: rect.left - left,
          right: rect.right - left,
          top: rect.top - top,
          bottom: rect.bottom - top,
          x: rect.left - left + rect.width / 2,
          y: rect.top - top + rect.height / 2,
        }];
      }),
    );
    const edges = Object.entries(cards).flatMap(([id, card]) =>
      ["related", "around", "next"].flatMap((kind) =>
        (card.dataset[kind] || "").split(" ").filter(Boolean).map((target) => ({
          from: bounds[id],
          to: bounds[target],
          kind,
          sameRow: cards[target].style.getPropertyValue("--row") ===
            card.style.getPropertyValue("--row"),
        })),
      ),
    );

    for (const { from, to, kind, sameRow } of edges) {
      const path = new Path2D();
      const headLength = arrowWidth * 1.25;
      let tipX;
      let tipY;
      let angle;

      if (kind === "around") {
        // The outside rail takes alternate paths past intervening cards.
        tipX = to.right + 2;
        tipY = to.y;
        angle = Math.PI;
        const rail = width - arrowWidth / 2 - 3;
        const turn = Math.min(30, (rail - from.right) / 2);
        path.moveTo(from.right - 2, from.y);
        path.quadraticCurveTo(rail, from.y, rail, from.y + turn);
        path.lineTo(rail, tipY - turn);
        path.quadraticCurveTo(rail, tipY, tipX + headLength - 3, tipY);
      } else if (sameRow) {
        tipX = to.left - 2;
        tipY = to.y;
        angle = 0;
        const middle = (from.right + tipX) / 2;
        path.moveTo(from.right - 2, from.y);
        path.bezierCurveTo(middle, from.y, middle, tipY, tipX - headLength + 3, tipY);
      } else {
        const incoming = edges.filter((edge) =>
          edge.to === to && !edge.sameRow && edge.kind !== "around",
        );
        const offset = incoming.length > 1 ? Math.sign(from.x - to.x) * 18 : 0;
        tipX = to.x + offset;
        tipY = to.top - 2;
        angle = Math.PI / 2;
        const endY = tipY - headLength + 3;
        const bend = Math.max(8, (endY - from.bottom) * 0.57);
        path.moveTo(from.x, from.bottom - 2);
        path.bezierCurveTo(from.x, from.bottom + bend, tipX, endY - bend, tipX, endY);
      }

      const related = kind !== "next";
      context.strokeStyle = color;
      context.lineWidth = arrowWidth;
      context.lineCap = "butt";
      context.globalAlpha = related ? 0.55 : 0.9;
      context.setLineDash(related ? [11, 7] : []);
      context.stroke(path);

      context.strokeStyle = "#ffffff";
      context.lineWidth = 2;
      context.globalAlpha = related ? 0.28 : 0.42;
      context.stroke(path);

      context.save();
      context.translate(tipX, tipY);
      context.rotate(angle);
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(-headLength, -arrowWidth * 0.95);
      context.lineTo(-headLength, arrowWidth * 0.95);
      context.closePath();
      context.fillStyle = color;
      context.globalAlpha = related ? 0.75 : 1;
      context.fill();
      context.restore();
    }
  }

  new ResizeObserver(drawConnections).observe(board);
}
