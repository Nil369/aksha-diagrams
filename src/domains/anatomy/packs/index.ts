import type { RawAnatomySvgAsset } from '../types.js';
import { ANATOMY_PACK_CARDIO } from './cardio.js';
import { ANATOMY_PACK_DIGESTIVE } from './digestive.js';
import { ANATOMY_PACK_ENDOCRINE } from './endocrine.js';
import { ANATOMY_PACK_INTEGUMENTARY } from './integumentary.js';
import { ANATOMY_PACK_LYMPHATIC } from './lymphatic.js';
import { ANATOMY_PACK_MUSCULAR } from './muscular.js';
import { ANATOMY_PACK_NERVOUS } from './nervous.js';
import { ANATOMY_PACK_REPRODUCTIVE } from './reproductive.js';
import { ANATOMY_PACK_RESPIRATORY } from './respiratory.js';
import { ANATOMY_PACK_SENSORY } from './sensory.js';
import { ANATOMY_PACK_SKELETAL } from './skeletal.js';
import { ANATOMY_PACK_URINARY } from './urinary.js';

const PACKS: Record<string, RawAnatomySvgAsset>[] = [
  ANATOMY_PACK_CARDIO,
  ANATOMY_PACK_SKELETAL,
  ANATOMY_PACK_MUSCULAR,
  ANATOMY_PACK_DIGESTIVE,
  ANATOMY_PACK_URINARY,
  ANATOMY_PACK_REPRODUCTIVE,
  ANATOMY_PACK_NERVOUS,
  ANATOMY_PACK_RESPIRATORY,
  ANATOMY_PACK_ENDOCRINE,
  ANATOMY_PACK_LYMPHATIC,
  ANATOMY_PACK_INTEGUMENTARY,
  ANATOMY_PACK_SENSORY,
];

function collectAllKeys(): string[] {
  const keys: string[] = [];
  for (const pack of PACKS) {
    keys.push(...Object.keys(pack));
  }
  return keys;
}

export const ALL_ANATOMY_ASSETS: Record<string, RawAnatomySvgAsset> = new Proxy(
  {} as Record<string, RawAnatomySvgAsset>,
  {
    get(_target, prop) {
      if (typeof prop === 'symbol') return undefined;
      return getAnatomySvgAsset(prop);
    },
    has(_target, prop) {
      if (typeof prop === 'symbol') return false;
      return getAnatomySvgAsset(prop) !== undefined;
    },
    ownKeys() {
      return collectAllKeys();
    },
    getOwnPropertyDescriptor(_target, prop) {
      if (typeof prop === 'symbol') return undefined;
      const val = getAnatomySvgAsset(prop);
      if (!val) return undefined;
      return {
        configurable: true,
        enumerable: true,
        value: val,
        writable: true,
      };
    },
  }
);

export function getAnatomySvgAsset(assetKey: string): RawAnatomySvgAsset | undefined {
  for (const pack of PACKS) {
    if (assetKey in pack) {
      return pack[assetKey];
    }
  }
  return undefined;
}
