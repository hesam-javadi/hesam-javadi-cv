// The skeleton's measurements, shared by the model, the clothes and the animator so they always
// agree. Rest pose: standing, arms hanging straight down, facing +z. Heights are from the ground
// with the character 2.08 tall, which makes him a little under four heads high: a stylised adult.

/** Pelvis joint. */
export const HIPS_Y = 0.96
/** Hip joints, relative to the pelvis. */
export const HIP = { x: 0.09, y: -0.04 }
export const THIGH = 0.4
export const SHIN = 0.41
/** Ankle joint height when the sole is flat on the ground. */
export const ANKLE_Y = 0.11
/** Pivots of the foot's roll, in front of the ankle: the heel's edge and the ball of the foot. */
export const HEEL_Z = -0.07
export const BALL_Z = 0.1

export const SPINE_Y = 0.08
export const CHEST_Y = 0.16
export const NECK_Y = 0.29
export const HEAD_Y = 0.076
/** Shoulder joints, relative to the chest. */
export const SHOULDER = { x: 0.2, y: 0.196 }
export const UPPER_ARM = 0.28
export const FORE_ARM = 0.245
/** Knuckles below the wrist, and the middle finger joints below the knuckles. */
export const KNUCKLE = 0.088
export const FINGER = 0.046
export const THUMB = { x: 0.012, y: -0.03, z: 0.03 }

/** The head was modelled at 1:1 for a much bigger-headed figure. */
export const HEAD_SCALE = 0.71

const CHEST = HIPS_Y + SPINE_Y + CHEST_Y
const SHOULDER_Y = CHEST + SHOULDER.y
const WRIST_Y = SHOULDER_Y - UPPER_ARM - FORE_ARM

/** Joints the skin follows, with their rest positions in the character's own space. */
export const BONES = [
  ['hips', 0, HIPS_Y, 0],
  ['spine', 0, HIPS_Y + SPINE_Y, 0],
  ['torso', 0, CHEST, 0],
  ['neck', 0, CHEST + NECK_Y, 0],
  ['head', 0, CHEST + NECK_Y + HEAD_Y, 0],
  ...([1, -1] as const).flatMap((s) => {
    const n = s === 1 ? 'L' : 'R'
    return [
      [`upperArm${n}`, s * SHOULDER.x, SHOULDER_Y, 0],
      [`foreArm${n}`, s * SHOULDER.x, SHOULDER_Y - UPPER_ARM, 0],
      [`hand${n}`, s * SHOULDER.x, WRIST_Y, 0],
      [`fingers${n}`, s * SHOULDER.x, WRIST_Y - KNUCKLE, 0],
      [`tips${n}`, s * SHOULDER.x, WRIST_Y - KNUCKLE - FINGER, 0],
      [`thumb${n}`, s * (SHOULDER.x - THUMB.x), WRIST_Y + THUMB.y, THUMB.z],
      [`thigh${n}`, s * HIP.x, HIPS_Y + HIP.y, 0],
      [`shin${n}`, s * HIP.x, HIPS_Y + HIP.y - THIGH, 0],
      [`ankle${n}`, s * HIP.x, ANKLE_Y, 0],
      [`toe${n}`, s * HIP.x, 0.03, BALL_Z],
    ] as [string, number, number, number][]
  }),
] as [string, number, number, number][]

export const boneIndex = Object.fromEntries(BONES.map(([name], i) => [name, i])) as Record<string, number>
export const REST = { chest: CHEST, shoulder: SHOULDER_Y, elbow: SHOULDER_Y - UPPER_ARM, wrist: WRIST_Y, hip: HIPS_Y + HIP.y, knee: HIPS_Y + HIP.y - THIGH }
