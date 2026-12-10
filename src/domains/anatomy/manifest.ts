import { drawHumanBrain, drawReproductiveSystem } from '../bioAnatomy.js';
import { drawActionPotential, drawNephron, drawNeuron, drawSarcomere } from '../bioPhd.js';
import {
  drawEndocrineSystemPlate,
  drawLongBonePlate,
  drawMaleReproductivePlate,
  drawNervousSystemPlate,
  drawOvarianFolliclePlate,
  drawSkullCrossSectionPlate,
  drawSpinalReflexPlate,
  drawSynapsePlate,
  drawUrinarySystemPlate,
  drawVertebraePlate,
} from './plates.js';
import type { AnatomyAssetEntry, AnatomyBodySystem, AnatomySourceMeta } from './types.js';

const AKSHA_ORIGINAL_SOURCE: AnatomySourceMeta = {
  origin: 'Aksha Scientific Illustration Studio',
  creator: 'Aksha Diagrams Biomedical Engineering',
  url: 'https://aksha-diagrams.akashhalder.in/',
  license: 'MIT',
  attribution: 'Aksha Scientific Illustration Studio (MIT)',
  attributionRequired: false,
  modificationStatus: 'original-vector',
};

export const ANATOMY_MANIFEST: Record<string, AnatomyAssetEntry> = {
  // =========================================================================
  // A. SKELETAL SYSTEM
  // =========================================================================
  'human-skeletal-system': {
    id: 'human-skeletal-system',
    title: 'Human Skeletal System',
    subtitle: 'Axial & Appendicular Skeleton (206 Bones)',
    system: 'skeletal',
    aliases: ['skeletal', 'skeleton', 'skeletal-system', 'anterior-skeleton', 'posterior-skeleton'],
    defaultView: 'anterior',
    description: 'Complete anterior and posterior views of the human axial and appendicular skeleton.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        assetKey: 'skeleton-anterior',
        structures: [
          { id: 'skull', name: 'Cranium & Mandible (Skull)', scientificName: 'Cranium', layer: 'axial', x: 0.48, y: 0.08, side: 'left' },
          { id: 'clavicle', name: 'Clavicle', scientificName: 'Clavicula', layer: 'appendicular', x: 0.42, y: 0.19, side: 'left' },
          { id: 'sternum', name: 'Sternum', scientificName: 'Sternum', layer: 'axial', x: 0.50, y: 0.25, side: 'right' },
          { id: 'ribs', name: 'Rib cage (Thoracic cage)', scientificName: 'Costae', layer: 'axial', x: 0.40, y: 0.28, side: 'left' },
          { id: 'humerus', name: 'Humerus', scientificName: 'Humerus', layer: 'appendicular', x: 0.30, y: 0.30, side: 'left' },
          { id: 'vertebrae', name: 'Vertebral column', scientificName: 'Columna vertebralis', layer: 'axial', x: 0.50, y: 0.41, side: 'right' },
          { id: 'radius-ulna', name: 'Radius & Ulna', scientificName: 'Radius et Ulna', layer: 'appendicular', x: 0.24, y: 0.43, side: 'left' },
          { id: 'pelvis', name: 'Pelvic girdle (Os coxae)', scientificName: 'Pelvis', layer: 'appendicular', x: 0.61, y: 0.46, side: 'right' },
          { id: 'hand', name: 'Carpals, Metacarpals & Phalanges', scientificName: 'Ossa manus', layer: 'appendicular', x: 0.19, y: 0.54, side: 'left' },
          { id: 'femur', name: 'Femur', scientificName: 'Femur', layer: 'appendicular', x: 0.60, y: 0.62, side: 'right' },
          { id: 'patella', name: 'Patella', scientificName: 'Patella', layer: 'appendicular', x: 0.59, y: 0.72, side: 'right' },
          { id: 'tibia-fibula', name: 'Tibia & Fibula', scientificName: 'Tibia et Fibula', layer: 'appendicular', x: 0.59, y: 0.84, side: 'right' },
        ],
      },
      posterior: {
        view: 'posterior',
        label: 'Posterior View',
        assetKey: 'skeleton-posterior',
        structures: [
          { id: 'skull', name: 'Cranium (Occipital & Parietal)', scientificName: 'Cranium', layer: 'axial', x: 0.50, y: 0.08, side: 'left' },
          { id: 'cervical-vertebrae', name: 'Cervical vertebrae (C1–C7)', scientificName: 'Vertebrae cervicales', layer: 'axial', x: 0.50, y: 0.15, side: 'right' },
          { id: 'scapula', name: 'Scapula', scientificName: 'Scapula', layer: 'appendicular', x: 0.38, y: 0.24, side: 'left' },
          { id: 'thoracic-vertebrae', name: 'Thoracic vertebrae (T1–T12)', scientificName: 'Vertebrae thoracicae', layer: 'axial', x: 0.50, y: 0.28, side: 'right' },
          { id: 'humerus', name: 'Humerus', scientificName: 'Humerus', layer: 'appendicular', x: 0.29, y: 0.31, side: 'left' },
          { id: 'lumbar-vertebrae', name: 'Lumbar vertebrae (L1–L5)', scientificName: 'Vertebrae lumbales', layer: 'axial', x: 0.50, y: 0.39, side: 'right' },
          { id: 'sacrum', name: 'Sacrum & Coccyx', scientificName: 'Os sacrum', layer: 'axial', x: 0.50, y: 0.46, side: 'right' },
          { id: 'pelvis', name: 'Pelvic girdle (Ilium, Ischium)', scientificName: 'Os coxae', layer: 'appendicular', x: 0.39, y: 0.47, side: 'left' },
          { id: 'femur', name: 'Femur', scientificName: 'Femur', layer: 'appendicular', x: 0.60, y: 0.62, side: 'right' },
          { id: 'tibia-fibula', name: 'Tibia & Fibula', scientificName: 'Tibia et Fibula', layer: 'appendicular', x: 0.59, y: 0.84, side: 'right' },
          { id: 'calcaneus', name: 'Calcaneus & Tarsals', scientificName: 'Calcaneus', layer: 'appendicular', x: 0.58, y: 0.94, side: 'right' },
        ],
      },
    },
  },
  'human-skull': {
    id: 'human-skull',
    title: 'Human Skull',
    subtitle: 'Cranial & Facial Bones (Neurocranium & Viscerocranium)',
    system: 'skeletal',
    aliases: ['skull', 'cranium', 'skull-cross-section'],
    defaultView: 'anterior',
    description: 'Detailed anterior, lateral, and midsagittal cross-sectional views of the human skull.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        assetKey: 'skull-anterior',
        structures: [
          { id: 'frontal', name: 'Frontal bone', scientificName: 'Os frontale', x: 0.50, y: 0.22, side: 'left' },
          { id: 'parietal', name: 'Parietal bone', scientificName: 'Os parietale', x: 0.77, y: 0.28, side: 'right' },
          { id: 'sphenoid', name: 'Sphenoid bone', scientificName: 'Os sphenoidale', x: 0.23, y: 0.40, side: 'left' },
          { id: 'temporal', name: 'Temporal bone', scientificName: 'Os temporale', x: 0.78, y: 0.46, side: 'right' },
          { id: 'nasal', name: 'Nasal bone', scientificName: 'Os nasale', x: 0.50, y: 0.45, side: 'left' },
          { id: 'zygomatic', name: 'Zygomatic bone', scientificName: 'Os zygomaticum', x: 0.72, y: 0.55, side: 'right' },
          { id: 'maxilla', name: 'Maxilla', scientificName: 'Maxilla', x: 0.42, y: 0.65, side: 'left' },
          { id: 'mandible', name: 'Mandible', scientificName: 'Mandibula', x: 0.52, y: 0.86, side: 'right' },
        ],
      },
      lateral: {
        view: 'lateral',
        label: 'Lateral View',
        assetKey: 'skull-lateral',
        structures: [
          { id: 'frontal', name: 'Frontal bone', scientificName: 'Os frontale', x: 0.22, y: 0.27, side: 'left' },
          { id: 'parietal', name: 'Parietal bone', scientificName: 'Os parietale', x: 0.45, y: 0.24, side: 'left' },
          { id: 'occipital', name: 'Occipital bone', scientificName: 'Os occipitale', x: 0.74, y: 0.44, side: 'right' },
          { id: 'temporal', name: 'Temporal bone', scientificName: 'Os temporale', x: 0.51, y: 0.54, side: 'right' },
          { id: 'sphenoid', name: 'Sphenoid bone', scientificName: 'Os sphenoidale', x: 0.30, y: 0.46, side: 'left' },
          { id: 'zygomatic', name: 'Zygomatic arch', scientificName: 'Arcus zygomaticus', x: 0.34, y: 0.56, side: 'left' },
          { id: 'maxilla', name: 'Maxilla', scientificName: 'Maxilla', x: 0.20, y: 0.62, side: 'left' },
          { id: 'mandible', name: 'Mandible', scientificName: 'Mandibula', x: 0.36, y: 0.78, side: 'right' },
        ],
      },
      'cross-section': {
        view: 'cross-section',
        label: 'Midsagittal Section',
        procedural: drawSkullCrossSectionPlate,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
    },
  },
  'vertebral-column': {
    id: 'vertebral-column',
    title: 'Vertebral Column & Regional Vertebrae',
    subtitle: 'Cervical, Thoracic, Lumbar, Sacral & Coccygeal Regions',
    system: 'skeletal',
    aliases: ['vertebrae', 'spine', 'cervical-vertebrae', 'thoracic-vertebrae', 'lumbar-vertebrae'],
    defaultView: 'lateral',
    description: 'Curvatures of the human vertebral column and regional vertebral morphology.',
    views: {
      lateral: {
        view: 'lateral',
        label: 'Lateral Curvature',
        assetKey: 'vertebral-column',
        structures: [
          { id: 'cervical', name: 'Cervical curvature (C1–C7)', scientificName: 'Pars cervicalis', x: 0.56, y: 0.14, side: 'left' },
          { id: 'thoracic', name: 'Thoracic curvature (T1–T12)', scientificName: 'Pars thoracica', x: 0.66, y: 0.36, side: 'right' },
          { id: 'lumbar', name: 'Lumbar curvature (L1–L5)', scientificName: 'Pars lumbalis', x: 0.62, y: 0.64, side: 'left' },
          { id: 'sacrum', name: 'Sacrum (S1–S5 fused)', scientificName: 'Os sacrum', x: 0.72, y: 0.84, side: 'right' },
          { id: 'coccyx', name: 'Coccyx', scientificName: 'Os coccygis', x: 0.68, y: 0.94, side: 'right' },
        ],
      },
      comparison: {
        view: 'comparison',
        label: 'Cervical vs Thoracic vs Lumbar',
        procedural: drawVertebraePlate,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
    },
  },
  'rib-cage': {
    id: 'rib-cage',
    title: 'Thoracic Cage (Rib Cage & Sternum)',
    subtitle: 'True Ribs (1–7), False Ribs (8–10), Floating Ribs (11–12) & Costal Cartilage',
    system: 'skeletal',
    aliases: ['thoracic-cage', 'thoracic-skeleton', 'sternum', 'ribs'],
    defaultView: 'anterior',
    description: 'Anterior thoracic skeleton showing sternum, costal cartilages, and rib pairs.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        assetKey: 'thoracic-skeleton',
        structures: [
          { id: 'manubrium', name: 'Manubrium of sternum', scientificName: 'Manubrium sterni', x: 0.50, y: 0.20, side: 'left' },
          { id: 'clavicle', name: 'Clavicle', scientificName: 'Clavicula', x: 0.34, y: 0.10, side: 'left' },
          { id: 'true-ribs', name: 'True ribs (I–VII)', scientificName: 'Costae verae', x: 0.24, y: 0.42, side: 'left' },
          { id: 'sternum-body', name: 'Body of sternum', scientificName: 'Corpus sterni', x: 0.50, y: 0.44, side: 'right' },
          { id: 'xiphoid', name: 'Xiphoid process', scientificName: 'Processus xiphoideus', x: 0.50, y: 0.58, side: 'right' },
          { id: 'costal-cartilage', name: 'Costal cartilages', scientificName: 'Cartilagines costales', x: 0.68, y: 0.54, side: 'right' },
          { id: 'false-ribs', name: 'False & Floating ribs (VIII–XII)', scientificName: 'Costae spuriae', x: 0.78, y: 0.72, side: 'right' },
        ],
      },
    },
  },
  'pelvic-girdle': {
    id: 'pelvic-girdle',
    title: 'Pelvic Girdle',
    subtitle: 'Ilium, Ischium, Pubis, Sacrum & Acetabulum',
    system: 'skeletal',
    aliases: ['pelvis', 'hip-bone'],
    defaultView: 'anterior',
    description: 'Detailed anterior pelvic girdle anatomy.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        assetKey: 'pelvic-girdle-female',
        structures: [
          { id: 'iliac-crest', name: 'Iliac crest & Wing of ilium', scientificName: 'Crista iliaca', x: 0.18, y: 0.28, side: 'left' },
          { id: 'sacrum', name: 'Sacrum', scientificName: 'Os sacrum', x: 0.50, y: 0.30, side: 'right' },
          { id: 'acetabulum', name: 'Acetabulum', scientificName: 'Acetabulum', x: 0.16, y: 0.58, side: 'left' },
          { id: 'obturator-foramen', name: 'Obturator foramen', scientificName: 'Foramen obturatum', x: 0.74, y: 0.72, side: 'right' },
          { id: 'pubic-symphysis', name: 'Pubic symphysis', scientificName: 'Symphysis pubica', x: 0.50, y: 0.83, side: 'right' },
          { id: 'ischium', name: 'Ischial tuberosity', scientificName: 'Tuber ischiadicum', x: 0.31, y: 0.86, side: 'left' },
        ],
      },
    },
  },
  'hand-bones': {
    id: 'hand-bones',
    title: 'Bones of the Human Hand',
    subtitle: 'Carpals (8), Metacarpals (5) & Phalanges (14)',
    system: 'skeletal',
    aliases: ['hand', 'upper-limb-bones'],
    defaultView: 'anterior',
    description: 'Anterior (palmar) osteology of the right human hand and wrist.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Palmar View',
        assetKey: 'hand-bones',
        structures: [
          { id: 'distal-phalanges', name: 'Distal phalanges', scientificName: 'Phalanges distales', x: 0.45, y: 0.10, side: 'left' },
          { id: 'middle-phalanges', name: 'Middle phalanges', scientificName: 'Phalanges mediae', x: 0.45, y: 0.25, side: 'left' },
          { id: 'proximal-phalanges', name: 'Proximal phalanges', scientificName: 'Phalanges proximales', x: 0.62, y: 0.36, side: 'right' },
          { id: 'metacarpals', name: 'Metacarpal bones (I–V)', scientificName: 'Ossa metacarpi', x: 0.56, y: 0.56, side: 'right' },
          { id: 'carpals', name: 'Carpal bones (Wrist)', scientificName: 'Ossa carpi', x: 0.48, y: 0.77, side: 'left' },
          { id: 'radius-ulna', name: 'Distal Radius & Ulna', scientificName: 'Radius et Ulna', x: 0.46, y: 0.90, side: 'right' },
        ],
      },
    },
  },
  'foot-bones': {
    id: 'foot-bones',
    title: 'Bones of the Human Foot',
    subtitle: 'Tarsals (7), Metatarsals (5) & Phalanges (14)',
    system: 'skeletal',
    aliases: ['foot', 'lower-limb-bones'],
    defaultView: 'dorsal',
    description: 'Dorsal osteology of the human foot and ankle.',
    views: {
      dorsal: {
        view: 'dorsal',
        label: 'Dorsal View',
        assetKey: 'foot-bones',
        structures: [
          { id: 'phalanges', name: 'Phalanges (Toes)', scientificName: 'Phalanges pedis', x: 0.42, y: 0.14, side: 'left' },
          { id: 'metatarsals', name: 'Metatarsal bones (I–V)', scientificName: 'Ossa metatarsi', x: 0.48, y: 0.42, side: 'left' },
          { id: 'cuneiforms', name: 'Cuneiforms & Navicular', scientificName: 'Ossa cuneiformia', x: 0.56, y: 0.66, side: 'right' },
          { id: 'talus', name: 'Talus', scientificName: 'Talus', x: 0.54, y: 0.78, side: 'right' },
          { id: 'calcaneus', name: 'Calcaneus (Heel bone)', scientificName: 'Calcaneus', x: 0.58, y: 0.90, side: 'right' },
        ],
      },
    },
  },
  'major-joints': {
    id: 'major-joints',
    title: 'Major Synovial Joints',
    subtitle: 'Knee, Shoulder & Hip Articulations',
    system: 'skeletal',
    aliases: ['knee-joint', 'shoulder-joint', 'hip-joint', 'joints'],
    defaultView: 'knee',
    description: 'Synovial joint anatomy across knee, glenohumeral (shoulder), and coxal (hip) joints.',
    views: {
      knee: {
        view: 'knee',
        label: 'Knee Joint (Anterior)',
        assetKey: 'knee-joint',
        structures: [
          { id: 'femur', name: 'Femur (Distal condyles)', scientificName: 'Femur', x: 0.52, y: 0.20, side: 'left' },
          { id: 'meniscus', name: 'Articular cartilage & Meniscus', scientificName: 'Meniscus', x: 0.34, y: 0.48, side: 'left' },
          { id: 'patella', name: 'Patella', scientificName: 'Patella', x: 0.52, y: 0.36, side: 'right' },
          { id: 'tibia', name: 'Tibia', scientificName: 'Tibia', x: 0.60, y: 0.74, side: 'right' },
          { id: 'fibula', name: 'Fibula', scientificName: 'Fibula', x: 0.18, y: 0.77, side: 'left' },
        ],
      },
      shoulder: {
        view: 'shoulder',
        label: 'Shoulder Joint',
        assetKey: 'shoulder-joint',
        structures: [
          { id: 'clavicle', name: 'Clavicle', scientificName: 'Clavicula', x: 0.48, y: 0.18, side: 'left' },
          { id: 'acromion', name: 'Acromion & Scapula', scientificName: 'Scapula', x: 0.36, y: 0.36, side: 'left' },
          { id: 'humeral-head', name: 'Head of humerus', scientificName: 'Caput humeri', x: 0.64, y: 0.45, side: 'right' },
          { id: 'humerus-shaft', name: 'Humerus shaft', scientificName: 'Corpus humeri', x: 0.68, y: 0.78, side: 'right' },
        ],
      },
      hip: {
        view: 'hip',
        label: 'Hip Joint',
        assetKey: 'hip-joint',
        structures: [
          { id: 'ilium', name: 'Ilium', scientificName: 'Os ilium', x: 0.44, y: 0.20, side: 'left' },
          { id: 'femoral-head', name: 'Femoral head & Acetabulum', scientificName: 'Caput femoris', x: 0.42, y: 0.46, side: 'left' },
          { id: 'greater-trochanter', name: 'Greater trochanter', scientificName: 'Trochanter major', x: 0.66, y: 0.52, side: 'right' },
          { id: 'femoral-shaft', name: 'Femur shaft', scientificName: 'Corpus femoris', x: 0.62, y: 0.80, side: 'right' },
        ],
      },
    },
  },
  'long-bone': {
    id: 'long-bone',
    title: 'Long Bone Internal Anatomy & Osteon',
    subtitle: 'Compact vs. Spongy Bone, Epiphysis, Diaphysis & Haversian System',
    system: 'skeletal',
    aliases: ['compact-spongy-bone', 'bone-anatomy', 'osteon'],
    defaultView: 'cross-section',
    description: 'Longitudinal section of a long bone with Haversian osteon microstructure.',
    views: {
      'cross-section': {
        view: 'cross-section',
        label: 'Longitudinal Section & Osteon',
        procedural: drawLongBonePlate,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
    },
  },

  // =========================================================================
  // B. MUSCULAR SYSTEM
  // =========================================================================
  'human-muscular-system': {
    id: 'human-muscular-system',
    title: 'Human Muscular System',
    subtitle: 'Superficial Skeletal Myology & Tendon Aponeuroses',
    system: 'muscular',
    aliases: ['muscular', 'muscles', 'muscular-system'],
    defaultView: 'anterior',
    description: 'Complete anterior and posterior views of the human superficial muscular anatomy.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        assetKey: 'musculature-anterior',
        structures: [
          { id: 'facial-muscles', name: 'Facial & Masseter muscles', scientificName: 'Mm. faciei', layer: 'head', x: 0.46, y: 0.06, side: 'left' },
          { id: 'sternocleidomastoid', name: 'Sternocleidomastoid', scientificName: 'M. sternocleidomastoideus', layer: 'neck', x: 0.44, y: 0.14, side: 'left' },
          { id: 'deltoid', name: 'Deltoid', scientificName: 'M. deltoideus', layer: 'upper-limb', x: 0.25, y: 0.22, side: 'left' },
          { id: 'pectoralis', name: 'Pectoralis major', scientificName: 'M. pectoralis major', layer: 'chest', x: 0.61, y: 0.23, side: 'right' },
          { id: 'biceps', name: 'Biceps brachii', scientificName: 'M. biceps brachii', layer: 'upper-limb', x: 0.21, y: 0.31, side: 'left' },
          { id: 'rectus-abdominis', name: 'Rectus abdominis', scientificName: 'M. rectus abdominis', layer: 'abdomen', x: 0.55, y: 0.35, side: 'right' },
          { id: 'oblique', name: 'External abdominal oblique', scientificName: 'M. obliquus externus', layer: 'abdomen', x: 0.34, y: 0.38, side: 'left' },
          { id: 'brachioradialis', name: 'Brachioradialis & Forearm flexors', scientificName: 'M. brachioradialis', layer: 'upper-limb', x: 0.14, y: 0.43, side: 'left' },
          { id: 'quadriceps', name: 'Quadriceps femoris', scientificName: 'M. quadriceps femoris', layer: 'lower-limb', x: 0.62, y: 0.60, side: 'right' },
          { id: 'sartorius', name: 'Sartorius', scientificName: 'M. sartorius', layer: 'lower-limb', x: 0.39, y: 0.58, side: 'left' },
          { id: 'tibialis-anterior', name: 'Tibialis anterior & Gastrocnemius', scientificName: 'M. tibialis anterior', layer: 'lower-limb', x: 0.61, y: 0.80, side: 'right' },
        ],
      },
      posterior: {
        view: 'posterior',
        label: 'Posterior View',
        assetKey: 'musculature-posterior',
        structures: [
          { id: 'trapezius', name: 'Trapezius', scientificName: 'M. trapezius', layer: 'back', x: 0.44, y: 0.20, side: 'left' },
          { id: 'posterior-deltoid', name: 'Deltoid (Posterior)', scientificName: 'M. deltoideus', layer: 'upper-limb', x: 0.24, y: 0.22, side: 'left' },
          { id: 'triceps', name: 'Triceps brachii', scientificName: 'M. triceps brachii', layer: 'upper-limb', x: 0.78, y: 0.31, side: 'right' },
          { id: 'lats', name: 'Latissimus dorsi', scientificName: 'M. latissimus dorsi', layer: 'back', x: 0.38, y: 0.32, side: 'left' },
          { id: 'forearm-extensors', name: 'Forearm extensors', scientificName: 'Mm. extensores antebrachii', layer: 'upper-limb', x: 0.85, y: 0.43, side: 'right' },
          { id: 'glutes', name: 'Gluteus maximus', scientificName: 'M. gluteus maximus', layer: 'pelvis', x: 0.38, y: 0.49, side: 'left' },
          { id: 'hamstrings', name: 'Hamstrings (Biceps femoris)', scientificName: 'Mm. ischiocrurales', layer: 'lower-limb', x: 0.37, y: 0.63, side: 'left' },
          { id: 'gastrocnemius', name: 'Gastrocnemius & Soleus', scientificName: 'M. gastrocnemius', layer: 'lower-limb', x: 0.62, y: 0.78, side: 'right' },
          { id: 'achilles', name: 'Calcaneal (Achilles) tendon', scientificName: 'Tendo calcaneus', layer: 'lower-limb', x: 0.60, y: 0.90, side: 'right' },
        ],
      },
    },
  },
  'skeletal-muscle-structure': {
    id: 'skeletal-muscle-structure',
    title: 'Skeletal Muscle Organization',
    subtitle: 'Muscle Belly, Epimysium, Perimysium, Fascicle, Endomysium & Myofibril',
    system: 'muscular',
    aliases: ['muscle-fascicle', 'muscle-fiber', 'myofibril', 'muscle-cross-section'],
    defaultView: 'fascicle',
    description: 'Hierarchical organization of skeletal muscle from fascicle to myofibril.',
    views: {
      fascicle: {
        view: 'fascicle',
        label: 'Muscle Fascicle & Fiber',
        assetKey: 'muscle-fascicle',
        structures: [
          { id: 'epimysium', name: 'Epimysium (Outer sheath)', scientificName: 'Epimysium', x: 0.24, y: 0.30, side: 'left' },
          { id: 'fascicle', name: 'Muscle fascicle (Perimysium)', scientificName: 'Fasciculus muscularis', x: 0.48, y: 0.28, side: 'left' },
          { id: 'muscle-fiber', name: 'Muscle fiber (Myocyte)', scientificName: 'Myofibra', x: 0.68, y: 0.52, side: 'right' },
          { id: 'myofibril', name: 'Myofibril bundle', scientificName: 'Myofibrilla', x: 0.86, y: 0.64, side: 'right' },
        ],
      },
      fiber: {
        view: 'fiber',
        label: 'Single Muscle Fiber',
        assetKey: 'muscle-fiber',
        structures: [
          { id: 'sarcolemma', name: 'Sarcolemma', scientificName: 'Sarcolemma', x: 0.30, y: 0.34, side: 'left' },
          { id: 'myofibril', name: 'Myofibrils', scientificName: 'Myofibrillae', x: 0.64, y: 0.28, side: 'right' },
          { id: 'sarcoplasm', name: 'Sarcoplasm & Nuclei', scientificName: 'Sarcoplasma', x: 0.50, y: 0.72, side: 'right' },
        ],
      },
      myofibril: {
        view: 'myofibril',
        label: 'Myofibril & Sarcomeres',
        assetKey: 'muscle-myofibril',
        structures: [
          { id: 'a-band', name: 'A-Band (Myosin + Actin)', x: 0.38, y: 0.28, side: 'left' },
          { id: 'i-band', name: 'I-Band (Actin only)', x: 0.56, y: 0.28, side: 'right' },
          { id: 'z-disc', name: 'Z-Disc boundary', x: 0.72, y: 0.52, side: 'right' },
        ],
      },
      sarcomere: {
        view: 'sarcomere',
        label: 'Sarcomere Sliding Filament',
        procedural: drawSarcomere,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
    },
  },

  // =========================================================================
  // C. DIGESTIVE SYSTEM
  // =========================================================================
  'human-digestive-system': {
    id: 'human-digestive-system',
    title: 'Human Digestive System',
    subtitle: 'Alimentary Canal, Hepatobiliary Tree & Accessory Glands',
    system: 'digestive',
    aliases: ['digestive', 'gi', 'gi-tract', 'digestive-system'],
    defaultView: 'anterior',
    description: 'Complete human gastrointestinal tract from oral cavity and esophagus to rectum.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        assetKey: 'digestive-system',
        structures: [
          { id: 'oral-cavity', name: 'Oral cavity & Salivary glands', scientificName: 'Cavitas oris', layer: 'upper', x: 0.50, y: 0.14, side: 'left' },
          { id: 'pharynx-esophagus', name: 'Pharynx & Esophagus', scientificName: 'Esophagus', layer: 'upper', x: 0.49, y: 0.30, side: 'left' },
          { id: 'liver', name: 'Liver', scientificName: 'Hepar', layer: 'accessory', x: 0.34, y: 0.53, side: 'left' },
          { id: 'stomach', name: 'Stomach', scientificName: 'Gaster', layer: 'upper', x: 0.63, y: 0.57, side: 'right' },
          { id: 'gallbladder', name: 'Gallbladder', scientificName: 'Vesica biliaris', layer: 'accessory', x: 0.38, y: 0.61, side: 'left' },
          { id: 'pancreas', name: 'Pancreas', scientificName: 'Pancreas', layer: 'accessory', x: 0.58, y: 0.64, side: 'right' },
          { id: 'large-intestine', name: 'Large intestine (Colon)', scientificName: 'Intestinum crassum', layer: 'lower', x: 0.25, y: 0.72, side: 'left' },
          { id: 'small-intestine', name: 'Small intestine', scientificName: 'Intestinum tenue', layer: 'lower', x: 0.54, y: 0.76, side: 'right' },
          { id: 'appendix', name: 'Vermiform appendix', scientificName: 'Appendix vermiformis', layer: 'lower', x: 0.26, y: 0.85, side: 'left' },
          { id: 'rectum', name: 'Rectum & Anal canal', scientificName: 'Rectum', layer: 'lower', x: 0.52, y: 0.94, side: 'right' },
        ],
      },
    },
  },
  'oral-cavity': {
    id: 'oral-cavity',
    title: 'Oral Cavity & Pharynx',
    subtitle: 'Palate, Uvula, Tongue, Tonsils & Dentition',
    system: 'digestive',
    aliases: ['mouth', 'pharynx'],
    defaultView: 'anterior',
    description: 'Detailed anatomical view of the human oral cavity.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        assetKey: 'oral-cavity',
        structures: [
          { id: 'hard-palate', name: 'Hard & Soft palate', scientificName: 'Palatum', x: 0.45, y: 0.28, side: 'left' },
          { id: 'uvula', name: 'Palatine uvula', scientificName: 'Uvula palatina', x: 0.46, y: 0.44, side: 'right' },
          { id: 'tonsils', name: 'Palatine tonsils', scientificName: 'Tonsillae palatinae', x: 0.62, y: 0.45, side: 'right' },
          { id: 'tongue', name: 'Tongue', scientificName: 'Lingua', x: 0.46, y: 0.62, side: 'left' },
          { id: 'teeth', name: 'Dentition (Incisors, Canines, Molars)', scientificName: 'Dentes', x: 0.28, y: 0.58, side: 'left' },
        ],
      },
    },
  },
  stomach: {
    id: 'stomach',
    title: 'Human Stomach & Gastric Wall',
    subtitle: 'Fundus, Body, Pyloric Antrum, Sphincters & Gastric Mucosa',
    system: 'digestive',
    aliases: ['gastric', 'stomach-wall'],
    defaultView: 'anterior',
    description: 'External/coronal stomach and histological gastric wall.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Gross Anatomy',
        assetKey: 'stomach',
        structures: [
          { id: 'esophagus', name: 'Abdominal esophagus', scientificName: 'Esophagus', x: 0.56, y: 0.14, side: 'left' },
          { id: 'fundus', name: 'Gastric fundus', scientificName: 'Fundus gastricus', x: 0.78, y: 0.24, side: 'right' },
          { id: 'body', name: 'Body of stomach', scientificName: 'Corpus gastricum', x: 0.62, y: 0.48, side: 'right' },
          { id: 'lesser-curvature', name: 'Lesser curvature', scientificName: 'Curvatura minor', x: 0.48, y: 0.40, side: 'left' },
          { id: 'greater-curvature', name: 'Greater curvature', scientificName: 'Curvatura major', x: 0.76, y: 0.68, side: 'right' },
          { id: 'pylorus', name: 'Pyloric antrum & Sphincter', scientificName: 'Pylorus', x: 0.30, y: 0.72, side: 'left' },
          { id: 'duodenum', name: 'Duodenum', scientificName: 'Duodenum', x: 0.14, y: 0.64, side: 'left' },
        ],
      },
      wall: {
        view: 'wall',
        label: 'Gastric Wall Histology',
        assetKey: 'stomach-wall',
        structures: [
          { id: 'gastric-pit', name: 'Gastric pits & Mucous cells', x: 0.48, y: 0.18, side: 'left' },
          { id: 'parietal-cells', name: 'Parietal cells (HCl)', x: 0.52, y: 0.42, side: 'right' },
          { id: 'chief-cells', name: 'Chief cells (Pepsinogen)', x: 0.46, y: 0.64, side: 'left' },
          { id: 'muscularis', name: 'Smooth muscle layers', x: 0.50, y: 0.86, side: 'right' },
        ],
      },
    },
  },
  liver: {
    id: 'liver',
    title: 'Liver & Hepatic Lobule',
    subtitle: 'Right & Left Lobes, Falciform Ligament, Portal Triad & Sinusoids',
    system: 'digestive',
    aliases: ['gallbladder', 'hepatic-lobule', 'hepar'],
    defaultView: 'anterior',
    description: 'Gross anatomy of the liver and microscopic hexagonal hepatic lobule.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Gross Anterior View',
        assetKey: 'liver',
        structures: [
          { id: 'right-lobe', name: 'Right hepatic lobe', scientificName: 'Lobus hepatis dexter', x: 0.32, y: 0.44, side: 'left' },
          { id: 'falciform-ligament', name: 'Falciform ligament', scientificName: 'Ligamentum falciforme', x: 0.62, y: 0.38, side: 'right' },
          { id: 'left-lobe', name: 'Left hepatic lobe', scientificName: 'Lobus hepatis sinister', x: 0.78, y: 0.34, side: 'right' },
          { id: 'gallbladder', name: 'Gallbladder fossa', scientificName: 'Vesica biliaris', x: 0.42, y: 0.78, side: 'left' },
        ],
      },
      lobule: {
        view: 'lobule',
        label: 'Hepatic Lobule',
        assetKey: 'liver-lobule',
        structures: [
          { id: 'central-vein', name: 'Central vein', scientificName: 'Vena centralis', x: 0.54, y: 0.52, side: 'right' },
          { id: 'hepatocytes', name: 'Hepatocyte plates', scientificName: 'Hepatocyti', x: 0.36, y: 0.42, side: 'left' },
          { id: 'portal-triad', name: 'Portal triad (Bile duct, Artery, Portal vein)', scientificName: 'Trias hepatica', x: 0.68, y: 0.22, side: 'right' },
        ],
      },
    },
  },
  pancreas: {
    id: 'pancreas',
    title: 'Pancreas (Exocrine & Endocrine)',
    subtitle: 'Head, Body, Tail, Main Pancreatic Duct & Duodenal Papilla',
    system: 'digestive',
    aliases: ['pancreatic-duct'],
    defaultView: 'anterior',
    description: 'Gross morphology of the human pancreas and main pancreatic duct.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        assetKey: 'pancreas',
        structures: [
          { id: 'head', name: 'Head of pancreas', scientificName: 'Caput pancreatis', x: 0.18, y: 0.64, side: 'left' },
          { id: 'duct', name: 'Main pancreatic duct (Wirsung)', scientificName: 'Ductus pancreaticus', x: 0.44, y: 0.56, side: 'left' },
          { id: 'body', name: 'Body of pancreas', scientificName: 'Corpus pancreatis', x: 0.56, y: 0.46, side: 'right' },
          { id: 'tail', name: 'Tail of pancreas', scientificName: 'Cauda pancreatis', x: 0.86, y: 0.26, side: 'right' },
        ],
      },
    },
  },
  'small-intestine': {
    id: 'small-intestine',
    title: 'Small Intestine & Intestinal Villi',
    subtitle: 'Duodenum, Jejunum, Ileum, Lacteals & Microvilli Brush Border',
    system: 'digestive',
    aliases: ['intestinal-villi', 'intestinal-wall', 'duodenum', 'jejunum', 'ileum'],
    defaultView: 'villi',
    description: 'Absorptive intestinal villi with capillary network & lacteals, plus gross small intestine.',
    views: {
      villi: {
        view: 'villi',
        label: 'Intestinal Villi',
        assetKey: 'intestinal-villi',
        structures: [
          { id: 'enterocytes', name: 'Enterocytes & Brush border', scientificName: 'Enterocyti', x: 0.34, y: 0.22, side: 'left' },
          { id: 'goblet-cells', name: 'Goblet cells (Mucus)', scientificName: 'Exocrinocytus caliciformis', x: 0.44, y: 0.34, side: 'left' },
          { id: 'capillary-bed', name: 'Villus capillary network', scientificName: 'Rete capillare', x: 0.55, y: 0.40, side: 'right' },
          { id: 'lacteal', name: 'Central lacteal (Lymphatic)', scientificName: 'Vas lymphaticum centrale', x: 0.62, y: 0.48, side: 'right' },
          { id: 'crypt', name: 'Intestinal crypt (Crypt of Lieberkühn)', scientificName: 'Glandula intestinalis', x: 0.48, y: 0.72, side: 'left' },
        ],
      },
      gross: {
        view: 'gross',
        label: 'Gross Coils',
        assetKey: 'small-intestine',
        structures: [
          { id: 'jejunum', name: 'Jejunum', scientificName: 'Jejunum', x: 0.38, y: 0.36, side: 'left' },
          { id: 'ileum', name: 'Ileum', scientificName: 'Ileum', x: 0.62, y: 0.68, side: 'right' },
        ],
      },
    },
  },
  'large-intestine': {
    id: 'large-intestine',
    title: 'Large Intestine (Colon & Rectum)',
    subtitle: 'Cecum, Ascending, Transverse, Descending, Sigmoid Colon & Haustra',
    system: 'digestive',
    aliases: ['colon', 'rectum'],
    defaultView: 'anterior',
    description: 'Complete large intestine segments, taeniae coli, haustra, and rectum.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Colon',
        assetKey: 'colon',
        structures: [
          { id: 'transverse-colon', name: 'Transverse colon', scientificName: 'Colon transversum', x: 0.50, y: 0.22, side: 'left' },
          { id: 'ascending-colon', name: 'Ascending colon', scientificName: 'Colon ascendens', x: 0.18, y: 0.52, side: 'left' },
          { id: 'cecum', name: 'Cecum & Appendix', scientificName: 'Caecum', x: 0.16, y: 0.80, side: 'left' },
          { id: 'descending-colon', name: 'Descending colon', scientificName: 'Colon descendens', x: 0.82, y: 0.48, side: 'right' },
          { id: 'sigmoid-colon', name: 'Sigmoid colon', scientificName: 'Colon sigmoideum', x: 0.72, y: 0.82, side: 'right' },
          { id: 'rectum', name: 'Rectum', scientificName: 'Rectum', x: 0.52, y: 0.90, side: 'right' },
        ],
      },
      rectum: {
        view: 'rectum',
        label: 'Rectum & Anal Canal',
        assetKey: 'rectum',
        structures: [
          { id: 'rectal-ampulla', name: 'Rectal ampulla', x: 0.50, y: 0.38, side: 'left' },
          { id: 'anal-sphincter', name: 'Internal & External anal sphincters', x: 0.50, y: 0.78, side: 'right' },
        ],
      },
    },
  },

  // =========================================================================
  // D. URINARY & EXCRETORY SYSTEM
  // =========================================================================
  'human-urinary-system': {
    id: 'human-urinary-system',
    title: 'Human Urinary & Excretory System',
    subtitle: 'Kidneys, Renal Vessels, Ureters, Urinary Bladder & Urethra',
    system: 'urinary',
    aliases: ['urinary', 'urinary-system', 'excretory', 'excretory-system'],
    defaultView: 'anterior',
    description: 'Complete urinary tract anatomy composed with external and coronal kidney views.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        procedural: drawUrinarySystemPlate,
        source: {
          origin: 'Servier Medical Art + Aksha Atlas Composition',
          creator: 'Servier & Aksha Studio',
          url: 'https://smart.servier.com/',
          license: 'CC-BY-3.0',
          attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
          attributionRequired: true,
          modificationStatus: 'composed-anatomical-plate',
        },
        structures: [],
      },
    },
  },
  'human-kidney': {
    id: 'human-kidney',
    title: 'Human Kidney',
    subtitle: 'Renal Cortex, Medullary Pyramids, Renal Pelvis, Calyces & Hilum',
    system: 'urinary',
    aliases: ['kidney', 'kidney-section', 'renal-cortex', 'renal-medulla', 'renal-pelvis'],
    defaultView: 'longitudinal',
    description: 'Longitudinal coronal section and external anterior morphology of the human kidney.',
    views: {
      longitudinal: {
        view: 'longitudinal',
        label: 'Longitudinal Section',
        assetKey: 'kidney-section',
        structures: [
          { id: 'renal-capsule', name: 'Fibrous renal capsule', scientificName: 'Capsula fibrosa', x: 0.24, y: 0.16, side: 'left' },
          { id: 'renal-cortex', name: 'Renal cortex', scientificName: 'Cortex renalis', x: 0.22, y: 0.36, side: 'left' },
          { id: 'renal-medulla', name: 'Renal medulla (Pyramids)', scientificName: 'Pyramides renales', x: 0.38, y: 0.44, side: 'left' },
          { id: 'renal-column', name: 'Renal columns', scientificName: 'Columnae renales', x: 0.46, y: 0.28, side: 'right' },
          { id: 'minor-calyx', name: 'Minor & Major calyces', scientificName: 'Calices renales', x: 0.66, y: 0.52, side: 'right' },
          { id: 'renal-pelvis', name: 'Renal pelvis', scientificName: 'Pelvis renalis', x: 0.80, y: 0.46, side: 'right' },
          { id: 'ureter', name: 'Ureter', scientificName: 'Ureter', x: 0.90, y: 0.82, side: 'right' },
        ],
      },
      external: {
        view: 'external',
        label: 'External View',
        assetKey: 'kidney-external',
        structures: [
          { id: 'renal-capsule', name: 'Renal capsule', scientificName: 'Capsula fibrosa', x: 0.36, y: 0.28, side: 'left' },
          { id: 'hilum', name: 'Renal hilum', scientificName: 'Hilum renale', x: 0.72, y: 0.46, side: 'right' },
          { id: 'ureter', name: 'Proximal ureter', scientificName: 'Ureter', x: 0.90, y: 0.78, side: 'right' },
        ],
      },
    },
  },
  'human-nephron': {
    id: 'human-nephron',
    title: 'Renal Nephron & Urine Formation',
    subtitle: 'Glomerulus, Bowman’s Capsule, PCT, Loop of Henle, DCT & Collecting Duct',
    system: 'urinary',
    aliases: ['nephron', 'glomerulus', 'bowmans-capsule', 'loop-of-henle', 'urine-formation'],
    defaultView: 'physiological',
    description: 'Functional unit of the kidney illustrating filtration, reabsorption, and secretion.',
    views: {
      physiological: {
        view: 'physiological',
        label: 'Physiological Plate',
        procedural: drawNephron,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
      vector: {
        view: 'vector',
        label: 'Anatomical Vector',
        assetKey: 'nephron-2d',
        structures: [
          { id: 'glomerulus', name: 'Glomerulus & Bowman’s capsule', scientificName: 'Corpusculum renale', x: 0.24, y: 0.26, side: 'left' },
          { id: 'pct', name: 'Proximal convoluted tubule', scientificName: 'Tubulus contortus proximalis', x: 0.42, y: 0.30, side: 'left' },
          { id: 'loop-of-henle', name: 'Loop of Henle', scientificName: 'Ansa nephroni', x: 0.44, y: 0.80, side: 'left' },
          { id: 'dct', name: 'Distal convoluted tubule', scientificName: 'Tubulus contortus distalis', x: 0.72, y: 0.24, side: 'right' },
          { id: 'collecting-duct', name: 'Collecting duct', scientificName: 'Ductus colligens', x: 0.88, y: 0.62, side: 'right' },
        ],
      },
    },
  },
  'urinary-bladder': {
    id: 'urinary-bladder',
    title: 'Urinary Bladder & Urethra',
    subtitle: 'Detrusor Muscle, Trigone, Ureteric Orifices & Urethral Sphincters',
    system: 'urinary',
    aliases: ['bladder', 'urethra'],
    defaultView: 'coronal',
    description: 'Coronal cutaway of the urinary bladder, trigone, and proximal urethra.',
    views: {
      coronal: {
        view: 'coronal',
        label: 'Coronal Cutaway',
        assetKey: 'bladder',
        structures: [
          { id: 'ureters', name: 'Ureters', scientificName: 'Ureteres', x: 0.18, y: 0.20, side: 'left' },
          { id: 'detrusor', name: 'Detrusor muscle wall', scientificName: 'M. detrusor vesicae', x: 0.20, y: 0.56, side: 'left' },
          { id: 'rugae', name: 'Transitional epithelium (Rugae)', scientificName: 'Tunica mucosa', x: 0.50, y: 0.48, side: 'right' },
          { id: 'trigone', name: 'Vesical trigone', scientificName: 'Trigonum vesicae', x: 0.50, y: 0.68, side: 'right' },
          { id: 'urethra', name: 'Internal sphincter & Urethra', scientificName: 'Urethra', x: 0.50, y: 0.90, side: 'right' },
        ],
      },
    },
  },

  // =========================================================================
  // E. REPRODUCTIVE SYSTEM
  // =========================================================================
  'female-reproductive-system': {
    id: 'female-reproductive-system',
    title: 'Human Female Reproductive System',
    subtitle: 'Uterus (Endometrium, Myometrium), Fallopian Tubes, Fimbriae, Ovaries, Cervix & Vagina',
    system: 'reproductive',
    aliases: ['reproductive', 'female-reproductive', 'uterus', 'ovaries'],
    defaultView: 'coronal',
    description: 'Coronal and sagittal views of the female pelvic reproductive anatomy.',
    views: {
      coronal: {
        view: 'coronal',
        label: 'Coronal Section',
        procedural: (d, opts) => drawReproductiveSystem(d, { ...opts, type: 'female' }),
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
      sagittal: {
        view: 'sagittal',
        label: 'Sagittal Pelvic Section',
        assetKey: 'female-reproductive',
        structures: [
          { id: 'fallopian-tube', name: 'Fallopian (Uterine) tube', scientificName: 'Tuba uterina', x: 0.42, y: 0.36, side: 'left' },
          { id: 'ovary', name: 'Ovary', scientificName: 'Ovarium', x: 0.34, y: 0.46, side: 'left' },
          { id: 'uterus', name: 'Uterus', scientificName: 'Uterus', x: 0.52, y: 0.42, side: 'right' },
          { id: 'bladder', name: 'Urinary bladder (anterior)', scientificName: 'Vesica urinaria', x: 0.34, y: 0.64, side: 'left' },
          { id: 'cervix', name: 'Cervix', scientificName: 'Cervix uteri', x: 0.54, y: 0.58, side: 'right' },
          { id: 'rectum', name: 'Rectum (posterior)', scientificName: 'Rectum', x: 0.72, y: 0.62, side: 'right' },
          { id: 'vagina', name: 'Vagina', scientificName: 'Vagina', x: 0.56, y: 0.78, side: 'right' },
        ],
      },
    },
  },
  'male-reproductive-system': {
    id: 'male-reproductive-system',
    title: 'Human Male Reproductive System',
    subtitle: 'Testes, Epididymis, Vas Deferens, Seminal Vesicles, Prostate, Urethra & Penis',
    system: 'reproductive',
    aliases: ['male-reproductive', 'penis-anatomy', 'testes', 'prostate'],
    defaultView: 'sagittal',
    description: 'Anatomically accurate sagittal pelvic section of the male reproductive system.',
    views: {
      sagittal: {
        view: 'sagittal',
        label: 'Sagittal Pelvic Section',
        procedural: drawMaleReproductivePlate,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
    },
  },
  'ovarian-follicle': {
    id: 'ovarian-follicle',
    title: 'Ovarian Follicle & Ovulation',
    subtitle: 'Primordial, Primary, Secondary & Graafian Follicles, Ovulation & Corpus Luteum',
    system: 'reproductive',
    aliases: ['ovary-follicle', 'folliculogenesis'],
    defaultView: 'cross-section',
    description: 'Ovarian follicular development and luteal regression cycle.',
    views: {
      'cross-section': {
        view: 'cross-section',
        label: 'Ovarian Section',
        procedural: drawOvarianFolliclePlate,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
    },
  },

  // =========================================================================
  // F. NERVOUS SYSTEM
  // =========================================================================
  'human-nervous-system': {
    id: 'human-nervous-system',
    title: 'Human Nervous System',
    subtitle: 'Central Nervous System (Brain, Spinal Cord) & Peripheral Nerve Plexuses',
    system: 'nervous',
    aliases: ['nervous-system', 'pns', 'cns'],
    defaultView: 'anterior',
    description: 'Complete overview of the central and peripheral human nervous systems.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior Overview',
        procedural: drawNervousSystemPlate,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
    },
  },
  'human-brain': {
    id: 'human-brain',
    title: 'Human Brain',
    subtitle: 'Cerebrum, Cortical Lobes, Corpus Callosum, Thalamus, Cerebellum & Brainstem',
    system: 'nervous',
    aliases: ['brain', 'nervous', 'cerebrum', 'cerebellum', 'brainstem'],
    defaultView: 'sagittal',
    description: 'Mid-sagittal cross-section, lateral cortical lobes, and superior encephalon views.',
    views: {
      sagittal: {
        view: 'sagittal',
        label: 'Mid-Sagittal Cross-Section',
        procedural: (d, opts) => drawHumanBrain(d, { ...opts, view: 'sagittal' }),
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
      lobes: {
        view: 'lobes',
        label: 'Lateral Cortical Lobes',
        procedural: (d, opts) => drawHumanBrain(d, { ...opts, view: 'lobes' }),
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
      lateral: {
        view: 'lateral',
        label: 'Lateral Atlas View',
        assetKey: 'brain-lateral',
        structures: [
          { id: 'frontal-lobe', name: 'Frontal lobe', scientificName: 'Lobus frontalis', x: 0.25, y: 0.34, side: 'left' },
          { id: 'parietal-lobe', name: 'Parietal lobe', scientificName: 'Lobus parietalis', x: 0.56, y: 0.20, side: 'right' },
          { id: 'occipital-lobe', name: 'Occipital lobe', scientificName: 'Lobus occipitalis', x: 0.84, y: 0.48, side: 'right' },
          { id: 'temporal-lobe', name: 'Temporal lobe', scientificName: 'Lobus temporalis', x: 0.44, y: 0.58, side: 'left' },
          { id: 'cerebellum', name: 'Cerebellum', scientificName: 'Cerebellum', x: 0.72, y: 0.76, side: 'right' },
          { id: 'brainstem', name: 'Brainstem (Pons & Medulla)', scientificName: 'Truncus encephali', x: 0.56, y: 0.84, side: 'left' },
        ],
      },
      superior: {
        view: 'superior',
        label: 'Superior Ventral/Cortical View',
        assetKey: 'brain-superior',
        structures: [
          { id: 'left-hemisphere', name: 'Left cerebral hemisphere', scientificName: 'Hemispherium sinistrum', x: 0.30, y: 0.42, side: 'left' },
          { id: 'longitudinal-fissure', name: 'Longitudinal fissure', scientificName: 'Fissura longitudinalis', x: 0.50, y: 0.22, side: 'left' },
          { id: 'right-hemisphere', name: 'Right cerebral hemisphere', scientificName: 'Hemispherium dextrum', x: 0.70, y: 0.42, side: 'right' },
          { id: 'cerebellum', name: 'Cerebellum', scientificName: 'Cerebellum', x: 0.52, y: 0.82, side: 'right' },
        ],
      },
    },
  },
  'spinal-cord': {
    id: 'spinal-cord',
    title: 'Spinal Cord & Reflex Arc',
    subtitle: 'Gray & White Matter, Dorsal Root Ganglion, Sensory/Motor Pathways & Effector',
    system: 'nervous',
    aliases: ['reflex-arc', 'spinal-nerves'],
    defaultView: 'reflex',
    description: 'Spinal cord transverse section with complete somatic reflex arc and motor pathways.',
    views: {
      reflex: {
        view: 'reflex',
        label: 'Cross-Section & Reflex Arc',
        procedural: drawSpinalReflexPlate,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
      motor: {
        view: 'motor',
        label: 'Anterior Horn Motor Pathway',
        assetKey: 'spinal-cord-motor',
        structures: [
          { id: 'spinal-cord', name: 'Spinal cord segment', scientificName: 'Medulla spinalis', x: 0.38, y: 0.16, side: 'left' },
          { id: 'anterior-horn', name: 'Anterior horn motor neurons', scientificName: 'Cornu anterius', x: 0.36, y: 0.54, side: 'left' },
          { id: 'motor-nerve', name: 'Peripheral motor nerve', scientificName: 'Nervus motorius', x: 0.58, y: 0.72, side: 'right' },
          { id: 'skeletal-muscle', name: 'Target skeletal muscle', scientificName: 'Musculus skeletalis', x: 0.46, y: 0.92, side: 'right' },
        ],
      },
    },
  },
  'human-neuron': {
    id: 'human-neuron',
    title: 'Human Neuron & Action Potential',
    subtitle: 'Dendrites, Soma, Axon Hillock, Myelin Sheath, Nodes of Ranvier & Terminals',
    system: 'nervous',
    aliases: ['neuron', 'multipolar-neuron', 'bipolar-neuron', 'unipolar-neuron', 'myelinated-axon'],
    defaultView: 'multipolar',
    description: 'Multipolar motor neuron, sensory neuron, and pyramidal neuron structures.',
    views: {
      multipolar: {
        view: 'multipolar',
        label: 'Multipolar Motor Neuron',
        procedural: drawNeuron,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
      motor: {
        view: 'motor',
        label: 'Motor Neuron (Atlas)',
        assetKey: 'motor-neuron',
        structures: [
          { id: 'dendrites', name: 'Dendrites', scientificName: 'Dendrita', x: 0.24, y: 0.22, side: 'left' },
          { id: 'soma', name: 'Cell body (Soma) & Nucleus', scientificName: 'Perikaryon', x: 0.36, y: 0.28, side: 'left' },
          { id: 'axon', name: 'Axon', scientificName: 'Axon', x: 0.52, y: 0.54, side: 'left' },
          { id: 'myelin', name: 'Myelin sheath (Schwann cells)', scientificName: 'Stratum myelini', x: 0.62, y: 0.64, side: 'right' },
          { id: 'axon-terminals', name: 'Axon terminals', scientificName: 'Telodendria', x: 0.78, y: 0.84, side: 'right' },
        ],
      },
      sensory: {
        view: 'sensory',
        label: 'Pseudounipolar Sensory Neuron',
        assetKey: 'sensory-neuron',
        structures: [
          { id: 'receptors', name: 'Peripheral sensory receptors', x: 0.20, y: 0.20, side: 'left' },
          { id: 'soma', name: 'Dorsal root ganglion soma', x: 0.50, y: 0.42, side: 'left' },
          { id: 'axon', name: 'Central axon & terminals', x: 0.78, y: 0.76, side: 'right' },
        ],
      },
      pyramidal: {
        view: 'pyramidal',
        label: 'Cortical Pyramidal Neuron',
        assetKey: 'pyramidal-neuron',
        structures: [
          { id: 'apical-dendrite', name: 'Apical dendrite', x: 0.50, y: 0.16, side: 'left' },
          { id: 'soma', name: 'Pyramidal soma', x: 0.50, y: 0.44, side: 'right' },
          { id: 'basal-dendrites', name: 'Basal dendritic arbor', x: 0.30, y: 0.54, side: 'left' },
          { id: 'axon', name: 'Efferent axon', x: 0.50, y: 0.84, side: 'right' },
        ],
      },
    },
  },
  synapse: {
    id: 'synapse',
    title: 'Chemical Synapse & Neuromuscular Junction',
    subtitle: 'Presynaptic Vesicles, Ca2+ Influx, Synaptic Cleft & Postsynaptic Receptors',
    system: 'nervous',
    aliases: ['neuromuscular-junction', 'nmj'],
    defaultView: 'synapse',
    description: 'Ultrastructure of synaptic transmission across a chemical synapse / NMJ.',
    views: {
      synapse: {
        view: 'synapse',
        label: 'Synaptic Ultrastructure',
        procedural: drawSynapsePlate,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
    },
  },

  // =========================================================================
  // G. CARDIOVASCULAR SYSTEM
  // =========================================================================
  'human-heart': {
    id: 'human-heart',
    title: 'Human Heart',
    subtitle: 'Chambers, Great Vessels, Valves, Coronary Supply & Cardiac Conduction',
    system: 'cardiovascular',
    aliases: ['heart', 'cardiovascular', 'circulatory', 'heart-valves', 'cardiac-conduction'],
    defaultView: 'cross-section',
    description: 'Anatomically accurate human heart with coronal 4-chamber section, external anterior/posterior views, valves, conduction system, and coronary circulation.',
    views: {
      'cross-section': {
        view: 'cross-section',
        label: 'Coronal 4-Chamber Section',
        assetKey: 'heart-cross-section',
        structures: [
          { id: 'superior-vena-cava', name: 'Superior vena cava', scientificName: 'Vena cava superior', layer: 'vessels', x: 0.24, y: 0.19, side: 'left' },
          { id: 'right-atrium', name: 'Right atrium', scientificName: 'Atrium dextrum', layer: 'chambers', x: 0.22, y: 0.44, side: 'left' },
          { id: 'tricuspid-valve', name: 'Tricuspid valve', scientificName: 'Valva tricuspidalis', layer: 'valves', x: 0.30, y: 0.58, side: 'left' },
          { id: 'right-ventricle', name: 'Right ventricle', scientificName: 'Ventriculus dexter', layer: 'chambers', x: 0.36, y: 0.72, side: 'left' },
          { id: 'inferior-vena-cava', name: 'Inferior vena cava', scientificName: 'Vena cava inferior', layer: 'vessels', x: 0.26, y: 0.86, side: 'left' },
          { id: 'aorta', name: 'Aorta (Aortic arch)', scientificName: 'Arcus aortae', layer: 'vessels', x: 0.56, y: 0.14, side: 'right' },
          { id: 'pulmonary-artery', name: 'Pulmonary trunk & arteries', scientificName: 'Truncus pulmonalis', layer: 'vessels', x: 0.68, y: 0.32, side: 'right' },
          { id: 'left-atrium', name: 'Left atrium', scientificName: 'Atrium sinistrum', layer: 'chambers', x: 0.74, y: 0.44, side: 'right' },
          { id: 'mitral-valve', name: 'Mitral (bicuspid) valve', scientificName: 'Valva mitralis', layer: 'valves', x: 0.66, y: 0.56, side: 'right' },
          { id: 'left-ventricle', name: 'Left ventricle', scientificName: 'Ventriculus sinister', layer: 'chambers', x: 0.68, y: 0.72, side: 'right' },
          { id: 'septum', name: 'Interventricular septum', scientificName: 'Septum interventriculare', layer: 'chambers', x: 0.52, y: 0.78, side: 'right' },
        ],
      },
      external: {
        view: 'external',
        label: 'Anterior External & Coronary View',
        assetKey: 'heart-front',
        structures: [
          { id: 'superior-vena-cava', name: 'Superior vena cava', scientificName: 'Vena cava superior', layer: 'vessels', x: 0.22, y: 0.32, side: 'left' },
          { id: 'right-atrium', name: 'Right auricle (atrium)', scientificName: 'Auricula dextra', layer: 'chambers', x: 0.24, y: 0.50, side: 'left' },
          { id: 'right-coronary', name: 'Right coronary artery', scientificName: 'A. coronaria dextra', layer: 'coronary', x: 0.28, y: 0.66, side: 'left' },
          { id: 'inferior-vena-cava', name: 'Inferior vena cava', scientificName: 'Vena cava inferior', layer: 'vessels', x: 0.24, y: 0.88, side: 'left' },
          { id: 'aorta', name: 'Aortic arch', scientificName: 'Arcus aortae', layer: 'vessels', x: 0.52, y: 0.18, side: 'right' },
          { id: 'pulmonary-trunk', name: 'Pulmonary trunk', scientificName: 'Truncus pulmonalis', layer: 'vessels', x: 0.62, y: 0.34, side: 'right' },
          { id: 'left-atrium', name: 'Left auricle', scientificName: 'Auricula sinistra', layer: 'chambers', x: 0.76, y: 0.44, side: 'right' },
          { id: 'coronary-arteries', name: 'LAD Coronary artery', scientificName: 'R. interventricularis anterior', layer: 'coronary', x: 0.58, y: 0.66, side: 'right' },
          { id: 'apex', name: 'Cardiac apex (Left ventricle)', scientificName: 'Apex cordis', layer: 'chambers', x: 0.76, y: 0.86, side: 'right' },
        ],
      },
      anterior: {
        view: 'anterior',
        label: 'Anterior External View',
        assetKey: 'heart-front',
        structures: [
          { id: 'superior-vena-cava', name: 'Superior vena cava', x: 0.22, y: 0.32, side: 'left' },
          { id: 'right-atrium', name: 'Right atrium', x: 0.24, y: 0.50, side: 'left' },
          { id: 'inferior-vena-cava', name: 'Inferior vena cava', x: 0.24, y: 0.88, side: 'left' },
          { id: 'aorta', name: 'Aortic arch', x: 0.52, y: 0.18, side: 'right' },
          { id: 'pulmonary-trunk', name: 'Pulmonary trunk', x: 0.62, y: 0.34, side: 'right' },
          { id: 'coronary-arteries', name: 'LAD Coronary artery', x: 0.58, y: 0.66, side: 'right' },
          { id: 'left-ventricle', name: 'Left ventricle (Apex)', x: 0.76, y: 0.86, side: 'right' },
        ],
      },
      posterior: {
        view: 'posterior',
        label: 'Posterior View',
        assetKey: 'heart-back',
        structures: [
          { id: 'aorta', name: 'Aortic arch', x: 0.56, y: 0.16, side: 'left' },
          { id: 'pulmonary-veins', name: 'Left & Right pulmonary veins', x: 0.42, y: 0.36, side: 'left' },
          { id: 'coronary-sinus', name: 'Coronary sinus', x: 0.62, y: 0.54, side: 'right' },
          { id: 'superior-vena-cava', name: 'Superior vena cava', x: 0.84, y: 0.26, side: 'right' },
          { id: 'inferior-vena-cava', name: 'Inferior vena cava', x: 0.84, y: 0.84, side: 'right' },
        ],
      },
      valves: {
        view: 'valves',
        label: 'Heart Valves (Superior Aspect)',
        assetKey: 'heart-valves',
        structures: [
          { id: 'pulmonary-valve', name: 'Pulmonary semilunar valve', x: 0.44, y: 0.26, side: 'left' },
          { id: 'aortic-valve', name: 'Aortic semilunar valve', x: 0.50, y: 0.46, side: 'left' },
          { id: 'tricuspid-valve', name: 'Tricuspid (Right AV) valve', x: 0.34, y: 0.66, side: 'left' },
          { id: 'mitral-valve', name: 'Mitral (Left AV) valve', x: 0.68, y: 0.62, side: 'right' },
        ],
      },
      conduction: {
        view: 'conduction',
        label: 'Cardiac Conduction System',
        assetKey: 'heart-conduction',
        structures: [
          { id: 'sa-node', name: 'Sinoatrial (SA) node', x: 0.24, y: 0.36, side: 'left' },
          { id: 'av-node', name: 'Atrioventricular (AV) node', x: 0.44, y: 0.48, side: 'left' },
          { id: 'bundle-of-his', name: 'Bundle of His (AV bundle)', x: 0.52, y: 0.56, side: 'right' },
          { id: 'bundle-branches', name: 'Right & Left bundle branches', x: 0.54, y: 0.70, side: 'right' },
          { id: 'purkinje-fibers', name: 'Purkinje fibers', x: 0.72, y: 0.78, side: 'right' },
        ],
      },
      coronary: {
        view: 'coronary',
        label: 'Coronary Circulation',
        assetKey: 'heart-vascularization',
        structures: [
          { id: 'rca', name: 'Right coronary artery (RCA)', x: 0.34, y: 0.54, side: 'left' },
          { id: 'lca', name: 'Left main & Circumflex artery', x: 0.72, y: 0.46, side: 'right' },
          { id: 'lad', name: 'Left anterior descending (LAD)', x: 0.58, y: 0.66, side: 'right' },
          { id: 'cardiac-veins', name: 'Great cardiac vein', x: 0.64, y: 0.74, side: 'right' },
        ],
      },
    },
  },
  'pulmonary-circulation': {
    id: 'pulmonary-circulation',
    title: 'Pulmonary & Systemic Circulation',
    subtitle: 'Right Heart -> Pulmonary Trunk -> Alveolar Capillaries -> Left Heart',
    system: 'cardiovascular',
    aliases: ['systemic-circulation', 'circulation'],
    defaultView: 'pulmonary',
    description: 'Pulmonary vascular circuit and systemic venous return.',
    views: {
      pulmonary: {
        view: 'pulmonary',
        label: 'Pulmonary Circuit',
        assetKey: 'pulmonary-circulation',
        structures: [
          { id: 'trachea', name: 'Trachea', x: 0.49, y: 0.16, side: 'left' },
          { id: 'pulmonary-arteries', name: 'Pulmonary arteries (Deoxygenated)', x: 0.36, y: 0.48, side: 'left' },
          { id: 'pulmonary-veins', name: 'Pulmonary veins (Oxygenated)', x: 0.74, y: 0.54, side: 'right' },
          { id: 'heart', name: 'Heart (Pump)', x: 0.54, y: 0.78, side: 'right' },
        ],
      },
      venous: {
        view: 'venous',
        label: 'Systemic Venous System',
        assetKey: 'venous-system',
        structures: [
          { id: 'jugular', name: 'Internal jugular & Subclavian veins', x: 0.24, y: 0.44, side: 'left' },
          { id: 'vena-cava', name: 'Superior & Inferior vena cava', x: 0.48, y: 0.46, side: 'left' },
          { id: 'femoral-vein', name: 'Iliac & Femoral veins', x: 0.72, y: 0.52, side: 'right' },
        ],
      },
    },
  },
  'capillary-exchange': {
    id: 'capillary-exchange',
    title: 'Capillary Bed & Vascular Tunics',
    subtitle: 'Arteriole -> Capillary Network -> Venule & Vessel Wall Histology',
    system: 'cardiovascular',
    aliases: ['capillaries', 'arteries-and-veins', 'blood-vessels'],
    defaultView: 'capillary-bed',
    description: 'Microvascular capillary exchange bed and arterial/venous vessel structure.',
    views: {
      'capillary-bed': {
        view: 'capillary-bed',
        label: 'Capillary Microcirculation',
        assetKey: 'capillaries',
        structures: [
          { id: 'arteriole', name: 'Arteriole (Oxygenated inflow)', x: 0.22, y: 0.62, side: 'left' },
          { id: 'capillary-network', name: 'Capillary exchange bed', x: 0.50, y: 0.50, side: 'left' },
          { id: 'venule', name: 'Venule (Deoxygenated outflow)', x: 0.78, y: 0.46, side: 'right' },
        ],
      },
      vessels: {
        view: 'vessels',
        label: 'Artery vs. Vein Structure',
        assetKey: 'arteries-and-veins',
        structures: [
          { id: 'tunica-intima', name: 'Tunica intima (Endothelium)', x: 0.34, y: 0.36, side: 'left' },
          { id: 'tunica-media', name: 'Tunica media (Smooth muscle)', x: 0.32, y: 0.58, side: 'left' },
          { id: 'tunica-adventitia', name: 'Tunica externa (Adventitia)', x: 0.68, y: 0.62, side: 'right' },
          { id: 'venous-valve', name: 'Venous valve', x: 0.66, y: 0.34, side: 'right' },
        ],
      },
    },
  },

  // =========================================================================
  // H. RESPIRATORY SYSTEM
  // =========================================================================
  'human-respiratory-system': {
    id: 'human-respiratory-system',
    title: 'Human Respiratory System',
    subtitle: 'Upper Airway, Larynx, Trachea, Bronchial Tree & Pulmonary Lobes',
    system: 'respiratory',
    aliases: ['respiratory', 'lungs', 'lung', 'respiratory-system'],
    defaultView: 'full',
    description: 'Complete respiratory system including upper airway, tracheobronchial tree, and lungs.',
    views: {
      full: {
        view: 'full',
        label: 'Lungs & Tracheobronchial Tree',
        assetKey: 'lung-full',
        structures: [
          { id: 'larynx', name: 'Larynx (Thyroid cartilage)', scientificName: 'Larynx', layer: 'airway', x: 0.51, y: 0.06, side: 'left' },
          { id: 'trachea', name: 'Trachea (Cartilage rings)', scientificName: 'Trachea', layer: 'airway', x: 0.51, y: 0.20, side: 'left' },
          { id: 'carina', name: 'Carina', scientificName: 'Carina tracheae', layer: 'airway', x: 0.51, y: 0.34, side: 'right' },
          { id: 'right-superior', name: 'Right superior lobe', scientificName: 'Lobus superior dexter', layer: 'lungs', x: 0.28, y: 0.32, side: 'left' },
          { id: 'right-middle', name: 'Right middle & inferior lobes', scientificName: 'Lobus medius et inferior', layer: 'lungs', x: 0.24, y: 0.66, side: 'left' },
          { id: 'bronchi', name: 'Primary & Secondary bronchi', scientificName: 'Bronchi principales', layer: 'airway', x: 0.62, y: 0.44, side: 'right' },
          { id: 'left-lung', name: 'Left lung (Superior & Inferior lobes)', scientificName: 'Pulmo sinister', layer: 'lungs', x: 0.78, y: 0.46, side: 'right' },
          { id: 'cardiac-notch', name: 'Cardiac notch', scientificName: 'Incisura cardiaca', layer: 'lungs', x: 0.64, y: 0.72, side: 'right' },
        ],
      },
      'upper-airway': {
        view: 'upper-airway',
        label: 'Upper Respiratory Tract',
        assetKey: 'respiratory-tract',
        structures: [
          { id: 'nasal-cavity', name: 'Nasal cavity & Conchae', scientificName: 'Cavitas nasi', x: 0.24, y: 0.44, side: 'left' },
          { id: 'pharynx', name: 'Pharynx (Naso/Oropharynx)', scientificName: 'Pharynx', x: 0.44, y: 0.46, side: 'left' },
          { id: 'larynx', name: 'Larynx & Epiglottis', scientificName: 'Larynx', x: 0.48, y: 0.66, side: 'right' },
          { id: 'trachea', name: 'Trachea', scientificName: 'Trachea', x: 0.54, y: 0.84, side: 'right' },
        ],
      },
      bronchi: {
        view: 'bronchi',
        label: 'Bronchial Tree & Alveoli',
        assetKey: 'trachea-bronchi',
        structures: [
          { id: 'trachea', name: 'Trachea', x: 0.48, y: 0.16, side: 'left' },
          { id: 'primary-bronchus', name: 'Primary bronchus', x: 0.36, y: 0.36, side: 'left' },
          { id: 'bronchioles', name: 'Terminal bronchioles', x: 0.72, y: 0.56, side: 'right' },
          { id: 'alveoli', name: 'Alveolar sacs', x: 0.68, y: 0.78, side: 'right' },
        ],
      },
      'gas-exchange': {
        view: 'gas-exchange',
        label: 'Alveolar-Capillary Gas Exchange',
        assetKey: 'gas-exchange-pulmonary',
        structures: [
          { id: 'alveolus', name: 'Alveolar lumen (O2 high)', x: 0.50, y: 0.26, side: 'left' },
          { id: 'membrane', name: 'Respiratory membrane', x: 0.50, y: 0.54, side: 'right' },
          { id: 'capillary', name: 'Pulmonary capillary (RBCs)', x: 0.52, y: 0.74, side: 'right' },
        ],
      },
    },
  },
  larynx: {
    id: 'larynx',
    title: 'Human Larynx',
    subtitle: 'Hyoid Bone, Thyroid Cartilage, Cricoid Cartilage & Tracheal Rings',
    system: 'respiratory',
    aliases: ['voice-box'],
    defaultView: 'anterior',
    description: 'Cartilaginous framework of the human larynx and upper trachea.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Anterior View',
        assetKey: 'larynx',
        structures: [
          { id: 'epiglottis', name: 'Epiglottis & Hyoid bone', x: 0.54, y: 0.16, side: 'left' },
          { id: 'thyroid-cartilage', name: 'Thyroid cartilage', x: 0.54, y: 0.38, side: 'left' },
          { id: 'cricoid-cartilage', name: 'Cricoid cartilage', x: 0.54, y: 0.60, side: 'right' },
          { id: 'tracheal-rings', name: 'Tracheal hyaline rings', x: 0.55, y: 0.82, side: 'right' },
        ],
      },
    },
  },
  'nasal-cavity': {
    id: 'nasal-cavity',
    title: 'Nasal Cavity & Paranasal Sinuses',
    subtitle: 'Superior, Middle & Inferior Nasal Conchae, Hard Palate & Nasopharynx',
    system: 'respiratory',
    aliases: ['nasal', 'sinuses'],
    defaultView: 'sagittal',
    description: 'Sagittal section of the nasal cavity, meatuses, and nasopharynx.',
    views: {
      sagittal: {
        view: 'sagittal',
        label: 'Sagittal Section',
        assetKey: 'nasal-cavity',
        structures: [
          { id: 'frontal-sinus', name: 'Frontal sinus', x: 0.28, y: 0.26, side: 'left' },
          { id: 'conchae', name: 'Nasal conchae (Turbinates)', x: 0.46, y: 0.52, side: 'left' },
          { id: 'sphenoid-sinus', name: 'Sphenoidal sinus', x: 0.68, y: 0.34, side: 'right' },
          { id: 'nasopharynx', name: 'Nasopharynx', x: 0.76, y: 0.58, side: 'right' },
          { id: 'hard-palate', name: 'Hard palate', x: 0.42, y: 0.78, side: 'left' },
        ],
      },
    },
  },

  // =========================================================================
  // I. ENDOCRINE SYSTEM
  // =========================================================================
  'human-endocrine-system': {
    id: 'human-endocrine-system',
    title: 'Human Endocrine System',
    subtitle: 'Hypothalamus, Pituitary, Pineal, Thyroid, Parathyroid, Thymus, Adrenals & Islets',
    system: 'endocrine',
    aliases: ['endocrine', 'endocrine-system', 'thyroid', 'adrenal', 'pituitary', 'hypothalamus', 'pineal'],
    defaultView: 'anterior',
    description: 'Complete human endocrine system and hypothalamic-pituitary neuroendocrine axis.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Complete Endocrine Map',
        procedural: drawEndocrineSystemPlate,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
      'cns-axis': {
        view: 'cns-axis',
        label: 'Hypothalamic-Pituitary Axis',
        assetKey: 'endocrine-cns',
        structures: [
          { id: 'hypothalamus', name: 'Hypothalamus', x: 0.50, y: 0.38, side: 'left' },
          { id: 'pituitary', name: 'Pituitary gland (Adenohypophysis/Neurohypophysis)', x: 0.53, y: 0.46, side: 'right' },
          { id: 'pineal', name: 'Pineal gland', x: 0.59, y: 0.34, side: 'right' },
        ],
      },
      islets: {
        view: 'islets',
        label: 'Pancreatic Islets (Langerhans)',
        assetKey: 'pancreatic-islets',
        structures: [
          { id: 'alpha-cells', name: 'Alpha cells (Glucagon)', x: 0.38, y: 0.38, side: 'left' },
          { id: 'beta-cells', name: 'Beta cells (Insulin)', x: 0.54, y: 0.50, side: 'right' },
          { id: 'acinar-cells', name: 'Exocrine pancreatic acini', x: 0.26, y: 0.72, side: 'left' },
          { id: 'capillaries', name: 'Endocrine capillary network', x: 0.64, y: 0.70, side: 'right' },
        ],
      },
    },
  },

  // =========================================================================
  // J. LYMPHATIC & IMMUNE SYSTEM
  // =========================================================================
  'human-lymphatic-system': {
    id: 'human-lymphatic-system',
    title: 'Human Lymphatic & Immune System',
    subtitle: 'Lymphatic Vessels, Cervical/Axillary/Inguinal Nodes, Thymus, Spleen & Tonsils',
    system: 'lymphatic',
    aliases: ['lymphatic', 'immune', 'lymphatic-system', 'lymph-vessels', 'thymus', 'tonsils'],
    defaultView: 'anterior',
    description: 'Whole-body lymphatic vessels, nodal chains, spleen, and thymus.',
    views: {
      anterior: {
        view: 'anterior',
        label: 'Whole Body Lymphatic Atlas',
        assetKey: 'lymphatic-system',
        structures: [
          { id: 'tonsils', name: 'Tonsils (Waldeyer ring)', scientificName: 'Tonsillae', x: 0.46, y: 0.14, side: 'left' },
          { id: 'cervical-nodes', name: 'Cervical lymph nodes', scientificName: 'Nodi lymphoidei cervicales', x: 0.42, y: 0.22, side: 'left' },
          { id: 'thymus', name: 'Thymus', scientificName: 'Thymus', x: 0.54, y: 0.30, side: 'right' },
          { id: 'axillary-nodes', name: 'Axillary lymph nodes', scientificName: 'Nodi axillares', x: 0.32, y: 0.36, side: 'left' },
          { id: 'thoracic-duct', name: 'Thoracic duct', scientificName: 'Ductus thoracicus', x: 0.52, y: 0.40, side: 'right' },
          { id: 'spleen', name: 'Spleen', scientificName: 'Splen (Lien)', x: 0.62, y: 0.44, side: 'right' },
          { id: 'inguinal-nodes', name: 'Inguinal lymph nodes', scientificName: 'Nodi inguinales', x: 0.42, y: 0.64, side: 'left' },
          { id: 'lymphatic-vessels', name: 'Deep & Superficial lymphatic vessels', scientificName: 'Vasa lymphatica', x: 0.64, y: 0.78, side: 'right' },
        ],
      },
      spleen: {
        view: 'spleen',
        label: 'Spleen Anatomy',
        assetKey: 'spleen',
        structures: [
          { id: 'capsule', name: 'Splenic capsule & Red/White pulp', x: 0.44, y: 0.38, side: 'left' },
          { id: 'hilum', name: 'Splenic hilum (Artery & Vein)', x: 0.74, y: 0.52, side: 'right' },
        ],
      },
      'lymph-node': {
        view: 'lymph-node',
        label: 'Lymph Node Cross-Section',
        assetKey: 'lymph-node',
        structures: [
          { id: 'afferent-vessels', name: 'Afferent lymphatic vessels', x: 0.28, y: 0.20, side: 'left' },
          { id: 'cortex-follicles', name: 'Lymphoid follicles (B-cell cortex)', x: 0.42, y: 0.34, side: 'left' },
          { id: 'medulla', name: 'Medullary cords & sinuses', x: 0.54, y: 0.58, side: 'right' },
          { id: 'efferent-vessel', name: 'Efferent lymphatic vessel (Hilum)', x: 0.52, y: 0.84, side: 'right' },
        ],
      },
    },
  },

  // =========================================================================
  // K. INTEGUMENTARY SYSTEM
  // =========================================================================
  'human-skin': {
    id: 'human-skin',
    title: 'Human Skin Cross-Section (Integumentary System)',
    subtitle: 'Epidermis, Dermis, Hypodermis, Hair Follicle, Sebaceous & Sweat Glands, Vessels',
    system: 'integumentary',
    aliases: ['skin', 'integumentary', 'skin-cross-section', 'epidermis', 'dermis', 'hypodermis', 'hair-follicle'],
    defaultView: 'cross-section',
    description: '3D histological cross-section of human skin and hair follicle adnexa.',
    views: {
      'cross-section': {
        view: 'cross-section',
        label: 'Skin Cross-Section',
        assetKey: 'skin-cross-section',
        structures: [
          { id: 'hair-shaft', name: 'Hair shaft', scientificName: 'Scapus pili', layer: 'appendages', x: 0.34, y: 0.12, side: 'left' },
          { id: 'epidermis', name: 'Epidermis (Stratified squamous)', scientificName: 'Epidermis', layer: 'layers', x: 0.16, y: 0.26, side: 'left' },
          { id: 'sebaceous-gland', name: 'Sebaceous gland', scientificName: 'Glandula sebacea', layer: 'glands', x: 0.44, y: 0.38, side: 'left' },
          { id: 'dermis', name: 'Dermis (Collagen & Elastin)', scientificName: 'Dermis', layer: 'layers', x: 0.82, y: 0.44, side: 'right' },
          { id: 'sweat-gland', name: 'Eccrine sweat gland', scientificName: 'Glandula sudorifera', layer: 'glands', x: 0.72, y: 0.60, side: 'right' },
          { id: 'hair-follicle', name: 'Hair follicle & Dermal papilla', scientificName: 'Folliculus pili', layer: 'appendages', x: 0.38, y: 0.72, side: 'left' },
          { id: 'blood-vessels', name: 'Cutaneous plexus (Arterioles & Venules)', scientificName: 'Plexus vascularis', layer: 'vessels', x: 0.56, y: 0.74, side: 'right' },
          { id: 'hypodermis', name: 'Hypodermis (Subcutaneous adipose)', scientificName: 'Tela subcutanea', layer: 'layers', x: 0.26, y: 0.90, side: 'left' },
        ],
      },
      'hair-follicle': {
        view: 'hair-follicle',
        label: 'Hair Follicle Detail',
        assetKey: 'hair-follicle',
        structures: [
          { id: 'hair-shaft', name: 'Hair shaft (Cuticle & Cortex)', x: 0.50, y: 0.20, side: 'left' },
          { id: 'bulb', name: 'Hair bulb & Matrix', x: 0.52, y: 0.80, side: 'right' },
          { id: 'papilla', name: 'Dermal papilla & Capillaries', x: 0.52, y: 0.90, side: 'right' },
        ],
      },
    },
  },

  // =========================================================================
  // L. SENSORY ORGANS
  // =========================================================================
  'human-eye': {
    id: 'human-eye',
    title: 'Human Eye Cross-Section & Retina',
    subtitle: 'Cornea, Iris, Lens, Ciliary Body, Vitreous, Retina, Macula & Optic Nerve',
    system: 'sensory',
    aliases: ['eye', 'eye-cross-section', 'retina', 'optic-nerve'],
    defaultView: 'cross-section',
    description: 'Sagittal cross-section of the human eyeball and retinal photoreceptor layers.',
    views: {
      'cross-section': {
        view: 'cross-section',
        label: 'Sagittal Cross-Section',
        assetKey: 'eye-cross-section',
        structures: [
          { id: 'cornea', name: 'Cornea', scientificName: 'Cornea', x: 0.08, y: 0.50, side: 'left' },
          { id: 'iris', name: 'Iris & Pupil', scientificName: 'Iris', x: 0.14, y: 0.36, side: 'left' },
          { id: 'lens', name: 'Crystalline lens', scientificName: 'Lens', x: 0.19, y: 0.50, side: 'left' },
          { id: 'ciliary-body', name: 'Ciliary body & Suspensory ligaments', scientificName: 'Corpus ciliare', x: 0.22, y: 0.24, side: 'left' },
          { id: 'sclera', name: 'Sclera', scientificName: 'Sclera', x: 0.48, y: 0.12, side: 'right' },
          { id: 'choroid', name: 'Choroid', scientificName: 'Choroidea', x: 0.58, y: 0.16, side: 'right' },
          { id: 'retina', name: 'Retina (Photoreceptor layer)', scientificName: 'Retina', x: 0.72, y: 0.28, side: 'right' },
          { id: 'vitreous', name: 'Vitreous humor', scientificName: 'Corpus vitreum', x: 0.48, y: 0.52, side: 'right' },
          { id: 'optic-nerve', name: 'Optic nerve (CN II) & Disc', scientificName: 'Nervus opticus', x: 0.88, y: 0.58, side: 'right' },
        ],
      },
      retina: {
        view: 'retina',
        label: 'Retinal Layers',
        assetKey: 'retina',
        structures: [
          { id: 'photoreceptors', name: 'Rods & Cones (Photoreceptors)', x: 0.34, y: 0.36, side: 'left' },
          { id: 'bipolar-cells', name: 'Bipolar neurons', x: 0.52, y: 0.52, side: 'right' },
          { id: 'ganglion-cells', name: 'Retinal ganglion cells (Optic nerve)', x: 0.70, y: 0.68, side: 'right' },
        ],
      },
    },
  },
  'human-ear': {
    id: 'human-ear',
    title: 'Human Ear & Organ of Corti',
    subtitle: 'Pinna, Auditory Canal, Tympanic Membrane, Ossicles, Semicircular Canals & Cochlea',
    system: 'sensory',
    aliases: ['ear', 'ear-anatomy', 'cochlea', 'semicircular-canals', 'corti-organ'],
    defaultView: 'cross-section',
    description: 'Outer, middle, and inner ear anatomy plus organ of Corti cross-section.',
    views: {
      'cross-section': {
        view: 'cross-section',
        label: 'Outer, Middle & Inner Ear',
        assetKey: 'ear-anatomy',
        structures: [
          { id: 'pinna', name: 'Auricle (Pinna)', scientificName: 'Auricula', x: 0.14, y: 0.40, side: 'left' },
          { id: 'auditory-canal', name: 'External acoustic meatus', scientificName: 'Meatus acusticus externus', x: 0.36, y: 0.52, side: 'left' },
          { id: 'tympanic-membrane', name: 'Tympanic membrane (Eardrum)', scientificName: 'Membrana tympani', x: 0.50, y: 0.54, side: 'left' },
          { id: 'ossicles', name: 'Auditory ossicles (Malleus, Incus, Stapes)', scientificName: 'Ossicula auditus', x: 0.56, y: 0.44, side: 'right' },
          { id: 'semicircular-canals', name: 'Semicircular canals (Vestibular)', scientificName: 'Canales semicirculares', x: 0.68, y: 0.32, side: 'right' },
          { id: 'cochlea', name: 'Cochlea', scientificName: 'Cochlea', x: 0.78, y: 0.46, side: 'right' },
          { id: 'auditory-nerve', name: 'Vestibulocochlear nerve (CN VIII)', scientificName: 'N. vestibulocochlearis', x: 0.88, y: 0.38, side: 'right' },
          { id: 'eustachian-tube', name: 'Eustachian (Auditory) tube', scientificName: 'Tuba auditiva', x: 0.64, y: 0.72, side: 'right' },
        ],
      },
      'corti-organ': {
        view: 'corti-organ',
        label: 'Organ of Corti',
        assetKey: 'corti-organ',
        structures: [
          { id: 'tectorial-membrane', name: 'Tectorial membrane', x: 0.32, y: 0.38, side: 'left' },
          { id: 'hair-cells', name: 'Inner & Outer hair cells', x: 0.46, y: 0.56, side: 'left' },
          { id: 'basilar-membrane', name: 'Basilar membrane', x: 0.56, y: 0.78, side: 'right' },
          { id: 'cochlear-nerve', name: 'Cochlear nerve fibers', x: 0.76, y: 0.62, side: 'right' },
        ],
      },
    },
  },
  'tongue-papillae': {
    id: 'tongue-papillae',
    title: 'Tongue Papillae & Taste Buds',
    subtitle: 'Vallate, Fungiform, Filiform Papillae & Gustatory Receptor Cells',
    system: 'sensory',
    aliases: ['taste-buds', 'tongue', 'gustation'],
    defaultView: 'cross-section',
    description: 'Lingual papillae and taste bud chemoreceptor cross-section.',
    views: {
      'cross-section': {
        view: 'cross-section',
        label: 'Taste Bud Cross-Section',
        assetKey: 'tongue-papillae',
        structures: [
          { id: 'taste-pore', name: 'Taste pore & Microvilli', x: 0.52, y: 0.16, side: 'left' },
          { id: 'gustatory-cells', name: 'Gustatory receptor cells', x: 0.46, y: 0.46, side: 'left' },
          { id: 'supporting-cells', name: 'Supporting & Basal cells', x: 0.62, y: 0.56, side: 'right' },
          { id: 'cranial-nerve', name: 'Sensory nerve fibers (CN VII / IX)', x: 0.54, y: 0.86, side: 'right' },
        ],
      },
    },
  },
  'olfactory-epithelium': {
    id: 'olfactory-epithelium',
    title: 'Olfactory Epithelium & Olfactory Bulb',
    subtitle: 'Olfactory Receptor Neurons, Cribriform Plate, Glomeruli & Mitral Cells',
    system: 'sensory',
    aliases: ['olfactory-bulb', 'olfaction'],
    defaultView: 'cross-section',
    description: 'Histology of olfaction across the nasal mucosa, cribriform plate, and olfactory bulb.',
    views: {
      'cross-section': {
        view: 'cross-section',
        label: 'Olfactory Pathway',
        assetKey: 'olfactory-bulb',
        structures: [
          { id: 'mitral-cells', name: 'Mitral cells (Olfactory bulb)', x: 0.42, y: 0.24, side: 'left' },
          { id: 'glomeruli', name: 'Olfactory glomeruli', x: 0.36, y: 0.42, side: 'left' },
          { id: 'cribriform-plate', name: 'Cribriform plate (Ethmoid)', x: 0.56, y: 0.52, side: 'right' },
          { id: 'receptor-neurons', name: 'Olfactory receptor neurons', x: 0.44, y: 0.72, side: 'right' },
        ],
      },
    },
  },
  'action-potential': {
    id: 'action-potential',
    title: 'Neuronal Action Potential & Ion Conductance',
    subtitle: 'Hodgkin–Huxley Membrane Potential (mV) vs Time (ms)',
    system: 'nervous',
    aliases: [],
    defaultView: 'waveform',
    description: 'Action potential depolarization, repolarization, hyperpolarization & Na+/K+ conductances.',
    views: {
      waveform: {
        view: 'waveform',
        label: 'Electrophysiology Plot',
        procedural: drawActionPotential,
        source: AKSHA_ORIGINAL_SOURCE,
        structures: [],
      },
    },
  },
};

const ALIAS_INDEX = new Map<string, AnatomyAssetEntry>();
for (const entry of Object.values(ANATOMY_MANIFEST)) {
  ALIAS_INDEX.set(entry.id.toLowerCase(), entry);
  for (const alias of entry.aliases) {
    ALIAS_INDEX.set(alias.toLowerCase(), entry);
  }
}

export function resolveAnatomyEntry(query: string): AnatomyAssetEntry | undefined {
  const norm = query.trim().toLowerCase().replace(/[\s_]+/g, '-');
  return ALIAS_INDEX.get(norm);
}

export function listAnatomyEntriesBySystem(system?: AnatomyBodySystem): AnatomyAssetEntry[] {
  const all = Object.values(ANATOMY_MANIFEST);
  return system ? all.filter((e) => e.system === system) : all;
}
