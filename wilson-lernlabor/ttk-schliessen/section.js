// TTK · longitudinal tool section. Geometry in drawing units, not machine dimensions.
(() => {
  'use strict';
  const face = 530, stroke = 250, railY = 103;
  const gap = x => stroke * (100 - x) / 100;
  const pin = gap(72), angle = gap(58), chip = gap(92);
  const nose = face - angle, slope = .25;
  const pinY = x => 284 - slope * (x - nose);
  const copy = {
    view: ['Werkzeug im Schnitt', 'Tool section', '模具剖面'],
    pin: ['Führungssäule', 'Guide pin', '导柱'],
    bush: ['Buchse', 'Bushing', '导套'],
    core: ['Kern', 'Core', '型芯'],
    cavity: ['Kavität', 'Cavity', '型腔'],
    cam: ['Schrägbolzen', 'Angle pin', '斜导柱'],
    slide: ['Schieber', 'Slide', '滑块'],
    film: ['Klebefilm', 'Tape', '胶带'],
    paper: ['Gefaltetes Papier', 'Folded paper', '折叠纸'],
    chip: ['Restteil', 'Fragment', '残留件'],
    wear: ['Reibung', 'Friction', '摩擦']
  };
  let serial = 0;
  function mount(host) {
    const prefix = 'ttk-sec-' + ++serial + '-';
    const paint = key => 'url(#' + prefix + key + ')';
    const mint = '#52e5c1', gold = '#ffb364', coral = '#ff826f', pale = '#dcf1fd';
    const gradient = (key, stops, horizontal = false) =>
      `<linearGradient id="${prefix + key}" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">` +
      stops.split(' ').map(item => {
        const [offset, color] = item.split(':');
        return `<stop offset="${offset}%" stop-color="#${color}"/>`;
      }).join('') + '</linearGradient>';
    const cut = (d, material = 'tool', reverse = false) =>
      `<path d="${d}" fill="${paint(material)}" stroke="#041821" stroke-width="2"/>
       <path d="${d}" fill="${paint(reverse ? 'cross' : 'cut')}"/>`;
    const bolt = (x, y) => `<g transform="translate(${x} ${y})">
      <circle r="8" fill="#192d3a" stroke="#bcd1dd" stroke-width="1.3"/>
      <circle r="6" fill="${paint('plate')}"/><path d="M-4 0l2-3.5h4L4 0 2 3.5h-4Z" fill="#10222d"/>
    </g>`;
    const seat = (x, y) => `<g transform="translate(${x} ${y})">
      <circle r="10" stroke="#d1e4eb" stroke-width="1.6" fill="#203a49"/>
      <circle r="7" stroke="#071b26" stroke-width="2" fill="#357e9d"/>
      <path d="M-4 2Q-4 5 1 4" stroke="#79c5dc" fill="none" stroke-width="2"/>
    </g>`;
    // Both platen stacks are drawn outwards from their respective parting faces.
    const stack = `<path d="M162 49h22v292h-22Z" fill="${paint('plate')}" stroke="#091b25" stroke-width="2"/>
      <path d="M184 41h31l5 5v300l-5 5h-31Z" fill="${paint('back')}" stroke="#041722" stroke-width="2"/>
      <path d="M186 43v306m-22-297v286M218 47v299" fill="none" stroke="#c1d9e8" stroke-opacity=".64" stroke-width="2"/>
      <path d="M195 72h13v235h-13Z" fill="#203c4d" opacity=".8"/>
      <path d="M196 74v231" stroke="#132b39" stroke-width="3"/>
      ${bolt(202, 56)}${bolt(202, 336)}${bolt(173, 90)}${bolt(173, 302)}`;
    const callout = (name, right, bottom) => `<g data-part="${name}">
      <path stroke="#08212c" opacity=".9" stroke-width="5" fill="none"/>
      <path stroke="currentColor" stroke-width="1.9" fill="none"/>
      <circle r="5.2" fill="currentColor" stroke="#08212c" stroke-width="2"/>
      <text x="${right ? 799 : 21}" y="${bottom ? 384 : 33}" fill="currentColor" text-anchor="${right ? 'end' : 'start'}"></text>
    </g>`;

    host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 400"
      width="820" height="400" style="width:100%;height:auto;display:block" role="img" focusable="false">
      <defs>
        ${gradient('back','0:7692a2 2:526f81 40:335162 95:213e51 100:142e3f')}
        ${gradient('plate','0:c8dee5 4:8eaab9 40:668494 96:3a586b 100:223c50')}
        ${gradient('tool','0:e0eff6 3:acc4d2 50:8ba6b7 94:658496 100:3e5e72')}
        ${gradient('metal','0:4e6d80 14:abc5d5 30:effaff 47:95afbe 76:456479 94:294657 100:88a4b3')}
        ${gradient('guide','0:09796c 17:66f7cf 31:c9ffed 57:53d8b8 86:149480 100:14685f')}
        ${gradient('bronze','0:f3cf97 20:c7915d 50:a6642e 80:c89255 100:f9d8a1')}
        ${gradient('edge','0:284454 14:daeaf5 30:95b9c9 92:476579 100:203a48', true)}
        <pattern id="${prefix}grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" fill="none" stroke="#1b3741" stroke-width="1"/>
          <path d="M0 0h3m-3 0v3" stroke="#35515d" stroke-width=".9"/>
        </pattern>
        <pattern id="${prefix}cut" width="11" height="11" patternUnits="userSpaceOnUse">
          <path d="M0 11L11 0" fill="none" stroke="#193a4c" stroke-opacity=".26" stroke-width="1.4"/>
        </pattern>
        <pattern id="${prefix}cross" width="11" height="11" patternUnits="userSpaceOnUse">
          <path d="M0 0L11 11" fill="none" stroke="#193a4c" stroke-opacity=".28" stroke-width="1.4"/>
        </pattern>
      </defs>
      <rect width="820" height="400" fill="#0b212a"/>
      <rect width="820" height="400" fill="${paint('grid')}"/>
      <path d="M0 68H820v13H0ZM0 311H820v13H0Z" fill="${paint('metal')}" opacity=".72"/>
      <path d="M0 194H820" stroke="#628594" stroke-dasharray="14 5 3 5" opacity=".6"/>
      <rect data-part="ram" y="164" height="60" width="60" fill="${paint('metal')}"/>
      <path d="M0 142H17v104H0Z" fill="${paint('back')}"/>
      <path d="M17 149H32v90H17Z" fill="${paint('plate')}" stroke="#0a222e" stroke-width="2"/>
      <path d="M32 159H43v70H32Z" fill="${paint('edge')}"/>
      <path d="M807 152h13v84h-13l-57-32v-20Z" fill="${paint('metal')}" stroke="#11232b" stroke-width="2"/>
      <g transform="translate(${face} 0)">
        ${stack}
        ${cut('M129 55H162V337H129Z','plate',true)}
        ${cut('M0 61H129V337H0V219H43L56 210V178L43 169H0V132H94V74H0Z')}
        <path d="M1 63h126v271M1 134h95V75" fill="none" stroke="#edf9ff" stroke-width="2" opacity=".65"/>
        <path d="M0 169h45l13 9v32l-13 9H0" fill="none" stroke="#102c3c" stroke-width="6"/>
        <path d="M0 172h43l12 8v28l-12 8H0" fill="none" stroke="#87b2c8" stroke-width="2"/>
        <path d="M57 170H160v-5h34v10h26v38h-26v10h-34v-5H57Z" fill="${paint('edge')}" stroke="#163748" stroke-width="2"/>
        <path d="M57 185L217 190H290V198H217L57 203Z" fill="#061a26" stroke="#bbd9e6" stroke-width="1.3"/>
        <path d="M0 74H94v58H0Z" fill="#0a202b"/>
        <path d="M0 74h82v-5h12v17H6L0 90ZM0 116l6 4h88v17H82v-5H0Z" fill="${paint('bronze')}" stroke="#332722" stroke-width="1.5"/>
        <path d="M6 86h87M6 120h87" stroke="#ffe0a6" stroke-width="2"/>
        <path d="M106 65V333" stroke="#172c3c" stroke-opacity=".5" stroke-dasharray="4 5"/>
        ${bolt(146, 70)}${bolt(146, 322)}${seat(74, 151)}${seat(76, 294)}
        <path data-part="fragment" d="M0 140l-14-2-6 7v15l12 3 8-2Z" fill="#ff5946" stroke="#ffc3ab" stroke-width="1.4"/>
      </g>
      <g data-part="moving">
        <g transform="scale(-1 1)">${stack}</g>
        ${cut('M-161 50H-134V340H-161Z','plate')}
        ${cut('M-134 61H0V218H-34V233H-125V337H-134Z','tool',true)}
        <path d="M-132 63H-1M-132 65V335" stroke="#e4f2f9" stroke-width="2" fill="none" opacity=".8"/>
        <path d="M-133 104H-3" stroke="#143946" stroke-width="49"/>
        <path d="M-132 83H-4v40H-132Z" fill="${paint('edge')}"/>
        <path d="M-124 84H-110V90H${pin - 8}L${pin} 96V110L${pin-8} 116H-110V122H-124Z"
              fill="${paint('guide')}" stroke="#0a3539" stroke-width="1.6"/>
        <path d="M${pin - 8} 91V115M-13 90V116" stroke="#0b6d63" stroke-width="1.5"/>
        <path d="M-100 176H10L41 181L46 186V202L41 207L10 212H-100Z" fill="${paint('metal')}" stroke="#123345" stroke-width="2"/>
        <path d="M-100 160H-85V228H-100Z" fill="${paint('edge')}" stroke="#173345" stroke-width="1.8"/>
        <path d="M-132 191H-92V197H-132Z" fill="#1e4055"/>
        <path d="M-86 177V211" stroke="#e0f6ff" stroke-width="1.5"/>
        ${seat(-70, 145)}${bolt(-148, 70)}${bolt(-148, 322)}
        <g data-part="solid">
          ${cut('M-125 233H-34V218H0V337H-125Z','tool',true)}
          <path d="M-123 235H-1M-1 235V335" stroke="#c0d8e6" stroke-width="2" fill="none"/>
          ${seat(-70, 294)}${bolt(-101, 260)}${bolt(-101, 316)}
        </g>
        <g data-part="mechanism">
          <path d="M-124 234H-35V219H0V340H-124Z" fill="#061a24"/>
          <path d="M-124 234H-114V340H-124Z" fill="${paint('edge')}"/>
          <path d="M-134 337H-125V340H0V349H-134Z" fill="${paint('plate')}" stroke="#03151f" stroke-width="2"/>
          <g data-part="carriage">
            ${cut('M-114 262H-32V244.25H0V272L-114 300.5Z','plate')}
            ${cut('M-114 324.5L0 296V337H-114Z','plate')}
            <path d="M-112 263H-32V245.25H-1M-111 325L-1 297" stroke="#ffd199" stroke-width="2" fill="none"/>
            <path d="M-114 300.5L0 272M-114 324.5L0 296" stroke="#966035" fill="none" stroke-width="3"/>
            ${bolt(-95, 277)}${bolt(-20, 319)}
            <path data-part="wearSlide" d="M-25 278.25L0 272M-25 302.25L0 296" stroke="${coral}" fill="none" stroke-width="5"/>
          </g>
        </g>
        <path data-part="edge" d="M-2 133v36" stroke-width="3.5"/>
      </g>
      <g data-part="angle" transform="matrix(1 ${-slope} 0 1 ${nose} ${pinY(nose)})">
        <path d="M105-14H163V14H105Z" fill="#1a3444"/>
        <path d="M0-5L5-9H148V-12H162V12H148V9H5L0 5Z" fill="${paint('bronze')}" stroke="#583512" stroke-width="1.8"/>
        <path d="M0-4L6-8H148M1 4L6 8H148" fill="none" stroke="#ffd794" stroke-width="2"/>
        <path d="M6-5H148" stroke="${gold}" stroke-width="5"/>
        <path d="M8-7V7M106-9V9" stroke="#91572e" stroke-width="1.5"/>
      </g>
      <g data-part="film" transform="translate(${face} 0)">
        <path d="M-0.25 130v42" stroke="#ffc65b" stroke-width="3"/>
      </g>
      <g data-part="paper" transform="translate(${face} 0)">
        <path d="M-1 135v32q0 4 1 4t1-4v-37" fill="none" stroke="#fff8d8" stroke-width="2.5"/>
      </g>
      <g data-part="wear" transform="translate(${face} 0)">
        <path d="M2 85l7-7m0 7l7-7m0 7l7-7m-21 49l7-7m0 7l7-7m0 7l7-7" stroke="#ef592b" stroke-width="3"/>
        <path d="M2 88H22M2 118H22" stroke="${coral}" stroke-width="4"/>
      </g>
      <g data-part="pressure" fill="${mint}" stroke="#0a3539" stroke-width="2">
        <path d="M252 118H277V108L299 125L277 142V132H252Z M252 256H277V246L299 263L277 280V270H252Z"/>
        <path d="M808 118H783V108L761 125L783 142V132H808Z M808 256H783V246L761 263L783 280V270H808Z"/>
      </g>
      <g data-part="marker" fill="none">
        <circle r="26" stroke="#291f21" stroke-width="7"/>
        <circle r="26" stroke="${coral}" stroke-width="4"/>
      </g>
      <g font-family="system-ui, sans-serif" font-size="25" font-weight="650" stroke-linejoin="round">
        ${callout('upperLeft', false, false)}${callout('upperRight', true, false)}
        ${callout('lowerLeft', false, true)}${callout('lowerRight', true, true)}
      </g>
    </svg>`;
    const svg = host.firstElementChild;
    const part = name => svg.querySelector('[data-part="' + name + '"]');
    const moving = part('moving'), carriage = part('carriage'), edge = part('edge');
    const mech = part('mechanism'), solid = part('solid'), cam = part('angle');
    const fragment = part('fragment'), wear = part('wear'), wearSlide = part('wearSlide');
    const ram = part('ram'), pressure = part('pressure'), marker = part('marker');
    const labels = ['upperLeft', 'upperRight', 'lowerLeft', 'lowerRight'].map(id => part(id));
    let layout, previousX, previousPhase;
    function leader(index, key, color, start, x, y, i) {
      const top = index < 2;
      const nodes = labels[index].children;
      const d = `M${start} ${top ? 24 : 375}H${x}V${y}`;
      nodes[0].setAttribute('d', d);
      nodes[1].setAttribute('d', d);
      nodes[2].setAttribute('cx', x);
      nodes[2].setAttribute('cy', y);
      const text = copy[key][i];
      if (nodes[3].textContent !== text) nodes[3].textContent = text;
      labels[index].setAttribute('color', color);
    }
    function render(sample, settings, lang) {
      const i = lang === 'zh' ? 2 : lang === 'en' ? 1 : 0;
      const slide = settings.tool === 'slide';
      const film = settings.scenario === 'film', paper = settings.scenario === 'paper';
      const blocked = settings.scenario === 'obstacle', worn = settings.scenario === 'wear';
      const x = face - gap(Math.min(blocked ? 92 : 100, Math.max(0, sample.x)));
      const currentLayout = i + '/' + settings.tool + '/' + settings.scenario;
      const changed = currentLayout !== layout;
      if (sample.phase === 'clamp' || sample.phase !== previousPhase) {
        pressure.setAttribute('opacity', sample.phase === 'clamp' ? (sample.clamp || 0) / 100 : 0);
      }
      if (!changed && previousX === x && previousPhase === sample.phase && sample.phase !== 'fault') return;
      // Once engaged, the centreline of the bore follows the angle pin exactly.
      const shift = -slope * Math.max(0, x - nose);
      ram.setAttribute('width', x - 220);
      moving.setAttribute('transform', `translate(${x} 0)`);
      carriage.setAttribute('transform', `translate(0 ${shift})`);
      if (sample.phase !== previousPhase || changed || sample.phase === 'fault') {
        const fault = sample.phase === 'fault';
        edge.setAttribute('stroke', fault ? coral : ['approach','setup'].includes(sample.phase) ? '#466778' : mint);
        // Only reveal the exact point of first entry after a failed attempt.
        const entry = slide ? nose : face - pin;
        const stoppedAtEntry = x === entry && face - gap(settings.start) >= entry;
        const onSheet = (film && sample.x === 99.9) || (paper && sample.x === 99.6);
        const onChip = blocked && x === face - chip;
        marker.setAttribute('display', fault && (stoppedAtEntry || onChip || onSheet) ? 'inline' : 'none');
        const point = onSheet ? [face,151] : onChip ? [face - chip / 2, 151] : slide ? [nose, pinY(nose)] : [face, railY];
        marker.setAttribute('transform', 'translate(' + point.join(' ') + ')');
      }
      previousX = x;
      previousPhase = sample.phase;
      leader(0, 'pin', mint, 211, x - 24, railY, i);
      if (worn && slide) leader(2, 'wear', coral, 163, x - 20, 301 + shift, i);
      else if (slide) leader(2, 'slide', gold, 161, x - 68, 324 + shift, i);
      else leader(2, 'core', pale, 113, x + 22, 194, i);
      if (!changed) return;
      layout = currentLayout;
      mech.setAttribute('display', slide ? 'inline' : 'none');
      cam.setAttribute('display', slide ? 'inline' : 'none');
      solid.setAttribute('display', slide ? 'none' : 'inline');
      wear.setAttribute('display', worn && !slide ? 'inline' : 'none');
      wearSlide.setAttribute('display', worn && slide ? 'inline' : 'none');
      fragment.setAttribute('display', blocked ? 'inline' : 'none');
      part('film').setAttribute('display', film ? 'inline' : 'none');
      part('paper').setAttribute('display', paper ? 'inline' : 'none');
      const right = film || paper ? settings.scenario : blocked ? 'chip' : worn && !slide ? 'wear' : 'bush';
      leader(1, right, right === 'bush' ? pale : coral, paper ? 550 : 670,
        film || paper ? face : blocked ? face - chip / 2 : right === 'wear' ? face + 13 : face + 42,
        film || paper || blocked ? 151 : 80, i);
      if (slide) {
        const camX = worn ? 548 : 491;
        leader(3, 'cam', gold, 589, camX, pinY(camX), i);
      } else leader(3, 'cavity', pale, 674, face + 52, 213, i);
      svg.setAttribute('aria-label', [copy.view[i], ...labels.map(node => node.lastElementChild.textContent)].join(' · '));
    }
    render({ x: 0, phase: 'approach' }, {}, 'de');
    return { render };
  }
  globalThis.TTKSection = { release:'m01-061', mount };
})();
