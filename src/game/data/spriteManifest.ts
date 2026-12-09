// Bu fayl scripts/process-sprites.mjs tərəfindən avtomatik yaradılıb.
export interface ClipDef {
  start: number;
  end: number;
  fps: number;
  loop: boolean;
}

export interface SpriteSheetDef {
  id: string;
  src: string;
  frameCount: number;
  frameWidth: number;
  frameHeight: number;
  pivot: 'bottom' | 'center';
  clips: Record<string, ClipDef>;
}

export const SPRITE_MANIFEST: Record<string, SpriteSheetDef> = {
  "kebabRun": {
    "id": "kebabRun",
    "src": "./assets/sprites/kebab-run.webp",
    "frameCount": 8,
    "frameWidth": 194,
    "frameHeight": 236,
    "pivot": "bottom",
    "clips": {
      "run": {
        "start": 0,
        "end": 7,
        "fps": 14,
        "loop": true
      }
    }
  },
  "kebabJump": {
    "id": "kebabJump",
    "src": "./assets/sprites/kebab-jump.webp",
    "frameCount": 5,
    "frameWidth": 184,
    "frameHeight": 236,
    "pivot": "center",
    "clips": {
      "jump": {
        "start": 0,
        "end": 4,
        "fps": 12,
        "loop": false
      }
    }
  },
  "kebabFall": {
    "id": "kebabFall",
    "src": "./assets/sprites/kebab-fall.webp",
    "frameCount": 5,
    "frameWidth": 186,
    "frameHeight": 236,
    "pivot": "bottom",
    "clips": {
      "fall": {
        "start": 0,
        "end": 2,
        "fps": 10,
        "loop": true
      },
      "land": {
        "start": 3,
        "end": 4,
        "fps": 14,
        "loop": false
      }
    }
  },
  "kebabSlide": {
    "id": "kebabSlide",
    "src": "./assets/sprites/kebab-slide.webp",
    "frameCount": 6,
    "frameWidth": 284,
    "frameHeight": 236,
    "pivot": "bottom",
    "clips": {
      "slideEnter": {
        "start": 0,
        "end": 2,
        "fps": 16,
        "loop": false
      },
      "slideLoop": {
        "start": 3,
        "end": 5,
        "fps": 12,
        "loop": true
      }
    }
  },
  "kebabHit": {
    "id": "kebabHit",
    "src": "./assets/sprites/kebab-hit.webp",
    "frameCount": 4,
    "frameWidth": 208,
    "frameHeight": 236,
    "pivot": "bottom",
    "clips": {
      "hit": {
        "start": 0,
        "end": 3,
        "fps": 12,
        "loop": false
      }
    }
  },
  "kebabDefeat": {
    "id": "kebabDefeat",
    "src": "./assets/sprites/kebab-defeat.webp",
    "frameCount": 6,
    "frameWidth": 180,
    "frameHeight": 236,
    "pivot": "bottom",
    "clips": {
      "defeat": {
        "start": 0,
        "end": 5,
        "fps": 10,
        "loop": false
      }
    }
  },
  "chefRun": {
    "id": "chefRun",
    "src": "./assets/sprites/chef-run.webp",
    "frameCount": 10,
    "frameWidth": 204,
    "frameHeight": 296,
    "pivot": "bottom",
    "clips": {
      "run": {
        "start": 0,
        "end": 9,
        "fps": 15,
        "loop": true
      }
    }
  },
  "chefAttack": {
    "id": "chefAttack",
    "src": "./assets/sprites/chef-attack.webp",
    "frameCount": 6,
    "frameWidth": 286,
    "frameHeight": 296,
    "pivot": "bottom",
    "clips": {
      "attack": {
        "start": 0,
        "end": 5,
        "fps": 14,
        "loop": false
      }
    }
  },
  "chefCatch": {
    "id": "chefCatch",
    "src": "./assets/sprites/chef-catch.webp",
    "frameCount": 8,
    "frameWidth": 174,
    "frameHeight": 296,
    "pivot": "bottom",
    "clips": {
      "catch": {
        "start": 0,
        "end": 7,
        "fps": 10,
        "loop": false
      }
    }
  }
};
