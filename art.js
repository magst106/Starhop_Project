// This file draws the background and lettering. The sky only needs repainting
// when the window changes size. All artwork is local, including the type.
"use strict";

function paintSky(canvas) {
  const c = canvas.getContext("2d");
  const h = canvas.height = 432;
  const w = canvas.width = Math.round(h * canvas.clientWidth / canvas.clientHeight);
  let seed = 74;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function box(x, y, width, height, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), width, height);
  }
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#020208");
  sky.addColorStop(.56, "#050514");
  sky.addColorStop(.79, "#100f2c");
  sky.addColorStop(.96, "#352561");
  sky.addColorStop(1, "#534082");
  box(0, 0, w, h, sky);

  function halo(x, y, radius, color) {
    const light = c.createRadialGradient(x,y,0,x,y,radius);
    light.addColorStop(0, color);
    light.addColorStop(1, "transparent");
    box(x-radius, y-radius, 2*radius, 2*radius, light);
  }
  // A mix of faint pinpoints and brighter four-point stars.
  for (let i = 0; i < w * .79; i++) {
    const x = random()*w, y = random()*h;
    c.globalAlpha = .22 + .75 * random();
    const tint = ["#ffffff","#abbcff","#a796ee","#ffe7bd"][i%4];
    if (i%29 === 0) {
      halo(x,y,7,"#617bfa66");
      box(x-2,y,5,1,tint);
      box(x,y-2,1,5,tint);
      box(x,y,1,1,"#fff");
    } else {
      box(x,y,1,1,tint);
    }
  }
  c.globalAlpha = 1;
  for (const [x,y,length] of [[.77,.17,28],[.25,.62,17],[.92,.39,11]]) {
    for (let i=0; i<length; i++) {
      c.globalAlpha = (1-i/length)**2;
      box(x*w+i,y*h-i*.52,1,1,"#b5c8ff");
    }
    c.globalAlpha = 1;
  }

  // Draw small, shaded planets a pixel at a time. The near part of the ring
  // covers the planet, and the far part disappears behind it.
  function planet(cx,cy,r,ring) {
    const colors = ring
      ? ["#fed3d5","#e29bd4","#ba77cc","#9057b7","#6a4399","#48337d","#32275d","#1e1946"]
      : ["#beebff","#77c9f1","#529adb","#4770be","#3c4a96","#313271","#252257","#16173e"];
    halo(cx,cy, r*2.3,ring ? "#ad66f333" : "#557afe33");
    for (let i=-2*r;i<=2*r;i++) {
      for (let j=-r;j<=r;j++) {
        const x=i/r, y=j/r;
        const distance=x*x+y*y;
        const u=.94*x-.34*y, v=.34*x+.94*y;
        const orbit=Math.sqrt(u*u+v*v*15);
        let color;
        if (distance<=1) {
          const z=Math.sqrt(1-distance);
          const light=.55*z-.55*x-.63*y;
          const band=Math.sin((y-.25*x+.27*z)*19) + .65*Math.cos(y*31-6*x);
          const shade=Math.floor(5.7-4.65*light+.52*band+.48*random());
          color = colors[Math.min(7,Math.max(0,shade))];
          if (distance>.9 && light>.03) color=colors[light>.48 ? 0:2];
        }
        if (ring && (distance>1 || v>0) && orbit>1.28 && orbit<1.94) {
          if (orbit<1.4) color="#9561b2";
          if (orbit>1.47) color=orbit<1.72 ? "#f7bbd7" : "#a772ce";
          if (orbit>1.84) color="#5a468b";
        }
        if (color) box(cx+i,cy+j,1,1,color);
      }
    }
  }
  if (w>470) {
    planet(w*.158, h*.36, 26, true);
    planet(w*.835, h*.61, 14, false);
  } else {
    planet(w*.17, h*.214, 14, true);
    planet(w*.87, h*.58, 9, false);
  }

  // Irregular ridgelines. Each nearer layer is a darker violet.
  function ridge(base, height, color, glint, phase) {
    for (let x=0; x<w; x++) {
      const t=x/w;
      const edge=Math.abs(2*t-1);
      const ripple=Math.sin(x*.049+phase)*.19 + Math.cos(x*.12+phase)*.08
                   + Math.sin(x*.26)*.035 + random()*.07;
      const y=Math.floor(h*(base-height*(edge**2 + ripple)));
      box(x,y,1,h-y,color);
      if (random()>.21) box(x,y,1,1+Math.floor(random()*3),glint);
    }
  }
  ridge(.932,.092,"#352963","#59438a",4);
  ridge(.951,.109,"#211d46","#372c66",1);
  ridge(.969,.079,"#141431","#27224c",6);
  ridge(.989,.062,"#0a0b21","#1b173a",3);
}

// A small pixel alphabet. Each number represents one row of five pixels.
const letters = {
  A:[14,17,17,31,17,17,17], E:[31,16,16,30,16,16,31],
  G:[15,16,16,23,17,17,15], I:[31,4,4,4,4,4,31],
  L:[16,16,16,16,16,16,31], M:[17,27,21,21,17,17,17],
  N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], Y:[17,17,10,4,4,4,4],
  D:[30,17,17,17,17,17,30], " ":[0,0,0,0,0,0,0],
  0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14],
  2:[14,17,1,2,4,8,31], 3:[30,1,1,14,1,1,30],
  4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8],
  8:[14,17,17,14,17,17,14], 9:[14,17,17,15,1,1,14]
};
function writePixels(canvas, text, color = "#fff") {
  const pen = canvas.getContext("2d");
  canvas.width = text.length*14-3;
  canvas.height = 14;
  canvas.setAttribute("aria-label", text);
  pen.fillStyle = color;
  [...text].forEach((letter,i) => {
    letters[letter].forEach((bits,y) => {
      for (let x=0; x<5; x++) {
        if (bits & (16 >> x)) pen.fillRect(i*14 + 2*x, 2*y, 3, 2);
      }
    });
  });
}
