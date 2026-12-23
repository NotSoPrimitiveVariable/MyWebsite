for (const board of document.querySelectorAll(".flow-board")) {
  const canvas = board.querySelector("canvas");
  const context = canvas.getContext("2d");
  const cards = Object.fromEntries(
    [...board.querySelectorAll(".course-node")].map((card) => [card.id, card]),
  );

  function drawConnections() {
    const { left, top, width, height } = board.getBoundingClientRect();
    if (!width || !height) return;
    const scale = window.devicePixelRatio;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);

    const boardStyle = getComputedStyle(board);
    const color = boardStyle.getPropertyValue("--route").trim();
    const columnGap = parseFloat(boardStyle.columnGap);
    const arrowWidth = Math.min(18, width * 0.035, columnGap / 2);
    const clearance = 3;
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
          route: card.dataset.via?.split(" ").find((entry) =>
            entry.startsWith(target + ":"),
          )?.split(":")[1] || (kind === "around" ? "right" : undefined),
          sameRow: cards[target].style.getPropertyValue("--row") ===
            card.style.getPropertyValue("--row"),
        })),
      ),
    );

    const verticalEdges = edges.filter((edge) => !edge.route && !edge.sameRow);
    function portX(edge, side, opposite) {
      const card = edge[side];
      const group = verticalEdges.filter((candidate) => candidate[side] === card);
      group.sort((a, b) => a[opposite].x - b[opposite].x);
      const span = card.right - card.left - 2 * (arrowWidth + clearance);
      const spacing = Math.min(arrowWidth * 2.2, span / Math.max(1, group.length - 1));
      return card.x + (group.indexOf(edge) - (group.length - 1) / 2) * spacing;
    }

    // Keep the card bounds clear even when font metrics or layout sizes change.
    const openSpace = new Path2D();
    openSpace.rect(0, 0, width, height);
    for (const card of Object.values(bounds)) {
      openSpace.rect(card.left, card.top, card.right - card.left, card.bottom - card.top);
    }
    context.save();
    context.clip(openSpace, "evenodd");

    for (const edge of edges) {
      const { from, to, kind, route, sameRow } = edge;
      const path = new Path2D();
      let headLength = arrowWidth * 1.3;
      let tipX;
      let tipY;
      let angle;

      if (route) {
        // Route long connectors through a clear gap between or beside cards.
        const outerRight = route === "right";
        const direction = outerRight ? -1 : 1;
        const rail = outerRight ? width - arrowWidth / 2 - clearance
          : from.left - columnGap / 2;
        const startX = outerRight ? from.right + clearance : from.left - clearance;
        const startY = from.y + arrowWidth;
        tipX = outerRight ? to.right + clearance : to.left - clearance;
        tipY = to.y - arrowWidth;
        angle = outerRight ? Math.PI : 0;
        headLength = Math.min(headLength, Math.abs(rail - tipX));
        const turn = Math.min(24, Math.abs(startX - rail), (tipY - startY) / 2);
        path.moveTo(startX, startY);
        path.quadraticCurveTo(rail, startY, rail, startY + turn);
        path.lineTo(rail, tipY - turn);
        path.quadraticCurveTo(rail, tipY, tipX - direction * (headLength - 1), tipY);
      } else if (sameRow) {
        const startX = from.right + clearance;
        tipX = to.left - clearance;
        tipY = to.y;
        angle = 0;
        headLength = Math.min(headLength, (tipX - startX) / 2);
        const endX = tipX - headLength + 1;
        const middle = (startX + endX) / 2;
        path.moveTo(startX, from.y);
        path.bezierCurveTo(middle, from.y, middle, tipY, endX, tipY);
      } else {
        const startX = portX(edge, "from", "to");
        const startY = from.bottom + clearance;
        tipX = portX(edge, "to", "from");
        tipY = to.top - clearance;
        angle = Math.PI / 2;
        const endY = tipY - headLength + 1;
        const curveStart = startY + arrowWidth * 0.55;
        const bend = (endY - curveStart) * 0.55;
        path.moveTo(startX, startY);
        path.lineTo(startX, curveStart);
        path.bezierCurveTo(startX, curveStart + bend, tipX, endY - bend, tipX, endY);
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
    context.restore();
  }

  const observer = new ResizeObserver(drawConnections);
  observer.observe(board);
  for (const card of Object.values(cards)) observer.observe(card);
}
