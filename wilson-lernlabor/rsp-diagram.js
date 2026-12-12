/* Original teaching schematic. No manufacturer drawing or dimensional data. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.RSPDiagram = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const scale = 18; // Display units per assumed millimetre; not machine geometry.
  const ball = Object.freeze({ closedX: 320, axisY: 160, radius: 40, seatX: 288, openingRadius: 24 });
  const mirror = points => points.map(([x, y]) => [x, 320 - y]);
  const path = points => points.map(([x, y], i) => (i ? "L" : "M") + x + " " + y).join(" ");
  function geometry(kind, lift, stroke) {
    if (!["ball", "ring"].includes(kind) || !Number.isFinite(lift) || !Number.isFinite(stroke) || stroke <= 0 || lift < 0 || lift > stroke + 1e-9) throw new RangeError("Invalid diagram state");
    const shift = scale * lift;
    if (kind === "ball") {
      const cx = ball.closedX + shift;
      // The oblique segment is parallel to the tangent seat. Even as the gap
      // approaches zero, the centreline stays outside the solid sphere.
      const upper = [[40,104],[130,104],[222,156],[268,160],[280.5+shift/2,146],[288+shift/2,136],[306+shift/2,112],[cx,112],[566,112]];
      return { kind, shift, cx, cy: ball.axisY, r: ball.radius, seatX: ball.seatX,
        openingRadius: ball.openingRadius, stopX: ball.closedX + scale * stroke + ball.radius,
        flowPoints: [upper, mirror(upper)], paths: [path(upper), path(mirror(upper))] };
    }
    const upper = [[40,104],[210,104],[218+shift/2,104],[218+shift/2,136],[370,136],[432,104],[566,104]];
    return { kind, shift, ringX: 218 + shift, paths: [path(upper), path(mirror(upper))], flowPoints: [upper, mirror(upper)] };
  }
  function template(kind) {
    const isBall = kind === "ball";
    const hatch = kind + "Steel", forward = kind + "FlowArrow", pressure = kind + "PressureArrow";
    const steel = 'fill="url(#' + hatch + ')" stroke="#9db1c0" stroke-width="1.5"';
    const frame = '<rect x="22" y="88" width="556" height="144" fill="#69472e"/>' +
      '<path d="M22 72H578V88H22ZM22 232H578V248H22Z" ' + steel + '/>' +
      '<path d="M20 160H580" stroke="#c5d3dd" opacity=".28" stroke-dasharray="12 5 2 5"/>';
    const body = isBall ?
      '<path data-part="body" d="M22 133H132L172 88H468V232H172L132 187H22Z" ' + steel + '/>' +
      '<path data-part="inlet" d="M112 92H144L236 146L222 162ZM112 228H144L236 174L222 158Z" fill="#69472e" stroke="#c4a07a" stroke-width="1.5"/>' +
      '<path d="M222 146H280.5L312 104H468V216H312L280.5 174H222Z" fill="#69472e" stroke="#c4a07a" stroke-width="1.5"/>' +
      '<g data-part="seat" data-contact-x="288" data-opening-radius="24" data-axis-y="160"><path d="M280.5 146L312 104M280.5 174L312 216" stroke="#ffd37c" stroke-width="5" fill="none"/></g>' :
      '<path data-part="body" d="M22 148H396L436 118L498 160L436 202L396 172H22Z" ' + steel + '/>' +
      '<path d="M160 116H218V148H160ZM160 172H218V204H160Z" ' + steel + '/>' +
      '<g data-part="seat"><path d="M218 116V126M218 194V204" stroke="#ffd37c" stroke-width="5"/></g>';
    const moving = isBall ?
      '<circle data-part="ball" cx="320" cy="160" r="40" fill="url(#ballSurface)" stroke="#b4ffff" stroke-width="3"/>' +
      '<text data-part="ball-number" x="320" y="167" class="diagram-number" text-anchor="middle">1</text>' +
      '<circle data-part="stop" cx="374" cy="160" r="6" fill="#d5e0e7" stroke="#526879" stroke-width="2"/>' +
      '<g data-part="contact"><circle cx="288" cy="136" r="4" fill="#ffe3a2"/><circle cx="288" cy="184" r="4" fill="#ffe3a2"/></g>' :
      '<g data-part="ring" transform="translate(0 0)" fill="#7ce2e0" stroke="#b4ffff" stroke-width="2"><path d="M218 88H303V126H218ZM218 194H303V232H218Z"/></g>';
    const labels = isBall ?
      '<path d="M274 274L300 200" class="diagram-leader"/><text x="268" y="293" class="diagram-key">2</text>' +
      '<path d="M174 51L189 128" class="diagram-leader"/><text x="169" y="45" class="diagram-key">3</text>' +
      '<path data-part="stop-leader" d="M420 274L380 168" class="diagram-leader"/><text x="415" y="293" class="diagram-key">4</text>' +
      '<path d="M480 52L434 96" class="diagram-leader"/><text x="475" y="45" class="diagram-key">5</text>' :
      '<path data-part="ring-leader" d="M278 52L264 96" class="diagram-leader"/><text x="273" y="45" class="diagram-key">1</text>' +
      '<path d="M196 274L190 190" class="diagram-leader"/><text x="190" y="293" class="diagram-key">2</text>' +
      '<path d="M450 274L448 182" class="diagram-leader"/><text x="445" y="293" class="diagram-key">3</text>';
    return '<title id="' + kind + 'DrawingTitle"></title><desc id="' + kind + 'DrawingDesc"></desc>' +
      '<defs><pattern id="' + hatch + '" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="9" height="9" fill="#506777"/><path d="M0 0V9" stroke="#8399a8" stroke-width="2"/></pattern>' +
      '<radialGradient id="' + kind + 'Surface" cx="32%" cy="28%" r="75%"><stop stop-color="#e4ffff"/><stop offset=".48" stop-color="#78dedb"/><stop offset="1" stop-color="#238e99"/></radialGradient>' +
      '<marker id="' + forward + '" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto-start-reverse"><path d="M0 0L6 3L0 6Z" fill="#ffd098"/></marker>' +
      '<marker id="' + pressure + '" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#b9c9ff"/></marker></defs>' + frame + body +
      '<g data-part="flow"></g>' + moving +
      '<g data-part="pressure" fill="none" stroke="#b9c9ff" stroke-width="2.5"><path class="pressure-arrow" marker-end="url(#' + pressure + ')"/><path class="pressure-arrow" marker-end="url(#' + pressure + ')"/></g>' + labels;
  }
  function render(svg, kind, model, stroke, phase, tr) {
    const g = geometry(kind, model.lift, stroke);
    if (svg.dataset.diagram !== kind) {
      svg.innerHTML = template(kind);
      svg.dataset.diagram = kind;
      svg.setAttribute("aria-labelledby", kind + "DrawingTitle " + kind + "DrawingDesc");
    }
    svg.dataset.lift = String(model.lift);
    const title = svg.querySelector("title"), description = svg.querySelector("desc");
    title.textContent = tr(kind);
    description.textContent = tr(kind + "Desc" + (phase === "dose" ? "Dose" : model.openFraction > 0 ? "Closing" : "Closed"));
    const flow = svg.querySelector('[data-part="flow"]');
    const mode = phase === "dose" ? "forward" : model.rate > 1e-10 ? "reverse" : "none";
    if (flow.dataset.mode !== mode) {
      flow.dataset.mode = mode;
      flow.innerHTML = mode === "none" ? "" : [0,1].map(() => '<path class="melt-flow ' + mode + '" fill="none" stroke-dasharray="9 7" marker-' + (mode === "forward" ? "end" : "start") + '="url(#' + kind + 'FlowArrow)"/>').join("");
    }
    flow.dataset.assumedLeak = String(mode === "reverse" && model.openFraction === 0);
    svg.querySelector('#' + kind + 'FlowArrow path').setAttribute("fill", mode === "forward" ? "#ffd098" : "#ff8b89");
    flow.querySelectorAll("path").forEach((el, i) => {
      el.setAttribute("d", g.paths[i]);
      el.setAttribute("stroke", mode === "forward" ? "#ffd098" : "#ff8b89");
      const nominalWidth = mode === "forward" ? 3.5 : Math.max(1.5, Math.min(3.5, 1.5 + model.rate * .5));
      // An almost closed gap must not be painted over by a wide flow line.
      el.setAttribute("stroke-width", String(model.lift > 0 ? Math.min(nominalWidth, .6 * g.shift) : nominalWidth));
    });
    if (kind === "ball") {
      svg.querySelector('[data-part="ball"]').setAttribute("cx", g.cx);
      svg.querySelector('[data-part="ball-number"]').setAttribute("x", g.cx);
      svg.querySelector('[data-part="stop"]').setAttribute("cx", g.stopX + 6);
      svg.querySelector('[data-part="stop-leader"]').setAttribute("d", "M420 274L" + (g.stopX + 6) + " 170");
      svg.querySelector('[data-part="contact"]').style.display = model.lift <= 1e-9 ? "" : "none";
    } else {
      svg.querySelector('[data-part="ring"]').setAttribute("transform", "translate(" + g.shift + " 0)");
      svg.querySelector('[data-part="ring-leader"]').setAttribute("d", "M278 52L" + (264 + g.shift) + " 96");
    }
    const pressure = svg.querySelector('[data-part="pressure"]');
    pressure.style.display = phase === "dose" ? "none" : "";
    const endX = kind === "ball" ? g.cx + Math.sqrt(g.r * g.r - 16 * 16) + 10 : 510;
    pressure.querySelectorAll("path").forEach((el, i) => el.setAttribute("d", "M556 " + (144 + 32 * i) + "H" + endX));
    return g;
  }
  return Object.freeze({ geometry, render, scale, ball });
});
