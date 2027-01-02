// Small, self-contained portraits for the family tree. No SVG IDs, external
// assets or per-animal CSS. The coat and markings are the same as on the island.
(()=>{
 'use strict';
 const ns='http://www.w3.org/2000/svg';
 const paint=(hex,fallback)=>/^#[0-9a-f]{6}$/i.test(hex)?hex:fallback;
 const ink='#17233b',ivory='#fff0ca',gold='#ffbe43';
 window.hatchling=function(d){
   const base=paint(d.color,'#1da796'),accent=paint(d.accent,'#56ccaa');
   const svg=document.createElementNS(ns,'svg'),group=document.createElementNS(ns,'g');
   svg.setAttribute('viewBox','0 0 128 128');
   svg.setAttribute('aria-hidden','true');
   svg.setAttribute('focusable','false');
   group.setAttribute('stroke','none'); // override the game's outline-icon style
   svg.append(group);
   function face(fill,points,alpha=1){
     const path=document.createElementNS(ns,'path');
     path.setAttribute('fill',fill);
     path.setAttribute('d',points);
     if(alpha!==1)path.setAttribute('opacity',String(alpha));
     group.append(path);
   }
   // Scalloped frill, pale marginal spikes and a faceted rim.
   face(ivory,'M9 75 1 61 14 60 5 38 25 43 23 14 44 31 48 7 61 22 64 1 71 22 83 7 85 31 105 14 103 43 123 38 114 60 127 61 119 75Z');
   face('#c2a983','M1 61 14 60 14 69ZM5 38 25 43 21 51ZM23 14 44 31 34 31ZM48 7 61 22 54 22ZM64 1 71 22 64 19ZM83 7 85 31 78 28ZM105 14 103 43 96 39ZM123 38 114 60 107 52ZM127 61 119 75 115 69Z');
   const frill='M9 65 15 46 28 30 47 21 64 16 81 21 100 30 113 46 119 65 115 82 100 98 64 106 28 98 13 82Z';
   face(base,frill);
   face(ink,frill,.43);
   face(base,'M12 61 19 45 30 32 47 21 64 16 81 21 98 32 109 45 116 61 110 77 96 89 32 89 18 77Z');
   face('#fff','M12 61 19 45 30 32 47 21 64 16 81 21 51 31 27 47Z',.19);
   face(ink,'M64 46 98 32 109 45 96 58 116 61 110 77 96 89 32 89 18 77 12 61 38 61Z',.18);
   // Four patterns: dots, spots, stripes and gold diamonds.
   const motifs=[
     'M59 29a5 5 0 1 0 10 0a5 5 0 1 0-10 0M43 35a4 4 0 1 0 8 0a4 4 0 1 0-8 0M77 35a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
     'M55 29 62 23 71 26 73 33 65 41 56 37ZM42 33 48 29 53 36 49 41 42 39ZM77 31 84 30 87 37 81 42 75 38Z',
     'M59 23 68 23 64 41 57 41ZM43 31 51 27 53 44 46 43ZM77 27 86 31 81 43 74 44Z',
     'M64 20 77 32 64 45 51 32ZM45 29 52 37 45 44 38 36ZM83 29 90 36 83 44 76 37Z'
   ];
   face(accent,motifs[d.mark]||motifs[0]);
   if(d.mark===3)face(gold,'M64 24 72 32 64 40 56 32Z');
   face(accent,'M15 61 20 55 27 60 23 68 16 67ZM101 60 108 55 113 61 112 67 105 68Z');
   // Face and two brow horns with ivory tips.
   face(base,'M21 79 31 60 49 48 64 44 79 48 97 60 107 79 102 95 83 112 45 112 26 95Z');
   face('#fff','M31 60 49 48 64 44 79 48 60 54 45 63Z',.16);
   face(ink,'M85 54 97 60 107 79 102 95 83 112 45 112 26 95 24 86 43 94 87 90 95 76Z',.23);
   face(gold,'M27 27 47 42 52 56 43 61 33 53ZM101 27 81 42 76 56 85 61 95 53Z');
   face('#b97527','M33 53 36 45 43 61ZM87 45 95 53 85 61 76 56Z');
   face(ivory,'M25 21 47 42 36 45 31 47ZM103 21 81 42 87 45 97 47Z');
   face('#dbc091','M25 21 36 45 31 47ZM103 21 97 47 87 45Z');
   // Eyes and reflections.
   face(ivory,'M25 74 30 64 40 60 49 65 52 76 48 87 37 90 28 85ZM76 76 79 65 88 60 98 64 103 74 100 85 91 90 80 87Z');
   face(ink,'M28 75 32 66 40 63 48 68 51 77 47 87 37 89 30 84ZM77 77 80 68 88 63 96 66 100 75 98 84 91 89 81 87Z');
   face('#fff','M32 71 35 67 40 68 41 73 37 76 33 75ZM81 71 84 67 89 68 90 73 86 76 82 75Z');
   face('#9fd3e3','M44 79a2 2 0 1 0 0 4a2 2 0 1 0 0-4M93 79a2 2 0 1 0 0 4a2 2 0 1 0 0-4');
   face(accent,'M26 91 35 90 40 96 33 100 27 97ZM102 91 93 90 88 96 95 100 101 97Z');
   // Beak, nasal horn, nostrils and a small smile.
   face('#d2b88b','M35 102 43 117 56 123 72 123 85 117 93 102Z');
   face(ivory,'M33 103 43 90 56 84 72 84 85 90 95 103 83 114 64 118 45 114Z');
   face('#ecd19d','M72 84 85 90 95 103 83 114 64 118 73 105 82 98Z');
   face('#fff8dc','M54 87 64 65 74 87 64 92Z');
   face(gold,'M64 65 74 87 64 92Z');
   face(ink,'M47 98 48 93 53 92 56 97 53 101 49 101ZM81 98 80 93 75 92 72 97 75 101 79 101ZM39 103 Q64 115 89 103 Q64 123 39 103Z');
   return svg;
 };
})();
