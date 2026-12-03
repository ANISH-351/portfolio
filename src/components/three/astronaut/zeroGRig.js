import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'

/**
 * Zero-gravity rig controller for a humanoid skeleton (Meshy / Mixamo-style
 * bone names). It reads the bind pose once, derives anatomical axes for each
 * joint in model space (flexion, abduction, twist…), and then drives the bones
 * as small rotations on top of their rest pose — so pivots stay exactly at the
 * real joints and the motion is rig-agnostic.
 *
 * Posture: NASA's "neutral body posture" — the relaxed pose a body settles
 * into in microgravity (arms float up and forward, elbows/hips/knees bent).
 * Every angle is a sum of slow, incommensurate sine waves (no visible loop),
 * clamped to human joint limits and heavily damped (nothing snaps).
 */

const TAU = Math.PI * 2
const UP = new Vector3(0, 1, 0)

/* Human joint limits (radians) for the driven motions. */
const LIMITS = {
  'Arm.flex': [-0.6, 2.6],
  'Arm.abduct': [-0.5, 2.5],
  'Arm.twist': [-1.1, 1.1],
  'ForeArm.flex': [0.05, 2.3], // elbows only bend one way
  'ForeArm.sway': [-0.6, 0.6],
  'Hand.curl': [-0.2, 0.9],
  'Hand.flex': [-0.5, 0.5],
  'UpLeg.flex': [-0.3, 1.6],
  'UpLeg.abduct': [-0.2, 0.6],
  'Leg.knee': [0.05, 2.1], // knees only bend one way
  'Foot.point': [-0.4, 0.8],
  'Head.yaw': [-0.75, 0.75],
  'Head.pitch': [-0.45, 0.55],
}

function limitFor(key) {
  const generic = key.replace(/^(Left|Right)/, '')
  return LIMITS[generic] ?? LIMITS[key] ?? null
}

/**
 * Smooth, non-repeating wobble in roughly [-1, 1]: two sines with
 * incommensurate periods (seconds) and a per-joint phase.
 */
function wobble(t, p1, p2, phase) {
  return 0.62 * Math.sin((t / p1) * TAU + phase) + 0.38 * Math.sin((t / p2) * TAU + phase * 1.7 + 1.3)
}

export function createZeroGRig(root) {
  const bones = {}
  root.traverse((obj) => {
    if (obj.isBone) bones[obj.name] = obj
  })
  if (!bones.Hips || !bones.LeftArm || !bones.RightArm) return null

  root.updateMatrixWorld(true)
  const rootInv = new Matrix4().copy(root.matrixWorld).invert()
  const tmpM = new Matrix4()
  const modelPos = (bone) => new Vector3().setFromMatrixPosition(tmpM.multiplyMatrices(rootInv, bone.matrixWorld))
  const modelQuat = (bone) => {
    const q = new Quaternion()
    tmpM.multiplyMatrices(rootInv, bone.matrixWorld).decompose(new Vector3(), q, new Vector3())
    return q
  }

  // Anatomical frame, verified from the skeleton (characters usually face +Z).
  const LEFT = modelPos(bones.LeftArm).sub(modelPos(bones.RightArm)).setY(0).normalize()
  const RIGHT = LEFT.clone().negate()
  const FWD = new Vector3().crossVectors(LEFT, UP).normalize()
  const BACK = FWD.clone().negate()
  const DOWN = UP.clone().negate()

  const joints = {}

  function joint(name, childName, fallbackDir) {
    const bone = bones[name]
    if (!bone) return null
    const qInv = modelQuat(bone).invert()
    const child = childName && bones[childName]
    const dir = child ? modelPos(child).sub(modelPos(bone)).normalize() : fallbackDir.clone()
    const j = { bone, rest: bone.quaternion.clone(), dir, qInv, motions: {} }
    joints[name] = j
    return j
  }

  /* Rotate the bone's rest direction toward `target` (model space). */
  function bend(j, key, target) {
    if (!j) return
    const axis = new Vector3().crossVectors(j.dir, target)
    if (axis.lengthSq() < 1e-6) axis.crossVectors(j.dir, FWD)
    j.motions[key] = axis.normalize().applyQuaternion(j.qInv).normalize()
  }

  /* Rotate about a fixed model-space axis. */
  function spin(j, key, axis) {
    if (!j) return
    j.motions[key] = axis.clone().normalize().applyQuaternion(j.qInv).normalize()
  }

  // Spine chain (Hips → Spine02 → Spine01 → Spine → neck → Head)
  for (const [name, child] of [
    ['Spine02', 'Spine01'],
    ['Spine01', 'Spine'],
    ['Spine', 'neck'],
  ]) {
    const j = joint(name, child, UP)
    bend(j, 'flex', FWD)
    bend(j, 'side', RIGHT)
    spin(j, 'twist', UP)
  }
  for (const [name, child] of [
    ['neck', 'Head'],
    ['Head', 'head_end'],
  ]) {
    const j = joint(name, child, UP)
    bend(j, 'pitch', FWD) // nod down
    spin(j, 'yaw', UP) // turn toward the character's left
  }

  for (const side of ['Left', 'Right']) {
    const out = side === 'Left' ? LEFT : RIGHT
    const medial = side === 'Left' ? RIGHT : LEFT

    bend(joint(`${side}Shoulder`, `${side}Arm`, out), 'shrug', UP)

    const arm = joint(`${side}Arm`, `${side}ForeArm`, DOWN)
    bend(arm, 'flex', FWD) // raise forward
    bend(arm, 'abduct', UP) // raise out to the side
    if (arm) spin(arm, 'twist', arm.dir)

    const fore = joint(`${side}ForeArm`, `${side}Hand`, DOWN)
    bend(fore, 'flex', FWD) // elbow flexion
    bend(fore, 'sway', UP) // side-to-side (used for the wave)
    if (fore) spin(fore, 'twist', fore.dir)

    const hand = joint(`${side}Hand`, null, fore ? fore.dir : DOWN)
    bend(hand, 'curl', medial) // close toward the palm (glove fingers)
    bend(hand, 'flex', FWD)

    const thigh = joint(`${side}UpLeg`, `${side}Leg`, DOWN)
    bend(thigh, 'flex', FWD) // hip flexion
    bend(thigh, 'abduct', out)

    bend(joint(`${side}Leg`, `${side}Foot`, DOWN), 'knee', BACK) // knee flexion
    bend(joint(`${side}Foot`, `${side}ToeBase`, FWD), 'point', DOWN) // plantar flexion
  }

  const current = {}
  const target = {}
  const qTmp = new Quaternion()

  /**
   * Advance the rig.
   *  t        — seconds (rig's own clock)
   *  dt       — frame delta (seconds)
   *  amp      — overall motion amount (reduced motion uses a small value)
   *  look     — { yaw, pitch } head target (radians, character frame)
   *  wave     — 0…1, blends in a slow wave with the right arm
   */
  function update(t, dt, { amp = 1, look = null, wave = 0 } = {}) {
    // ---- targets: neutral body posture + slow independent drift ----------
    for (const side of ['Left', 'Right']) {
      const ph = side === 'Left' ? 0 : 2.37
      target[`${side}Shoulder.shrug`] = 0.06 + 0.05 * wobble(t, 9.3, 13.7, ph + 0.3) * amp
      target[`${side}Arm.flex`] = 0.68 + 0.2 * wobble(t, 7.3, 11.1, ph) * amp
      target[`${side}Arm.abduct`] = 0.12 + 0.13 * wobble(t, 9.7, 13.3, ph + 0.8) * amp
      target[`${side}Arm.twist`] = 0.12 * wobble(t, 10.9, 15.1, ph + 2.0) * amp
      target[`${side}ForeArm.flex`] = 0.78 + 0.3 * wobble(t, 6.1, 8.9, ph + 1.1) * amp
      target[`${side}ForeArm.sway`] = 0
      target[`${side}ForeArm.twist`] = 0.15 * wobble(t, 8.1, 12.9, ph + 0.6) * amp
      // Gloves have no finger bones: the hand "curls and relaxes" at the wrist.
      target[`${side}Hand.curl`] = 0.28 + 0.18 * wobble(t, 4.7, 7.9, ph + 0.4) * amp
      target[`${side}Hand.flex`] = 0.1 * wobble(t, 5.9, 9.4, ph + 1.4) * amp
      target[`${side}UpLeg.flex`] = 0.48 + 0.17 * wobble(t, 8.3, 12.1, ph + 2.6) * amp
      target[`${side}UpLeg.abduct`] = 0.08 + 0.05 * wobble(t, 10.1, 14.3, ph) * amp
      target[`${side}Leg.knee`] = 0.8 + 0.28 * wobble(t, 7.7, 10.3, ph + 0.9) * amp
      target[`${side}Foot.point`] = 0.32 + 0.14 * wobble(t, 6.7, 9.1, ph + 1.9) * amp
    }
    for (const [name, ph] of [
      ['Spine02', 0.2],
      ['Spine01', 1.1],
      ['Spine', 2.0],
    ]) {
      target[`${name}.flex`] = 0.06 + 0.035 * wobble(t, 10.5, 14.9, ph) * amp
      target[`${name}.side`] = 0.025 * wobble(t, 12.3, 17.1, ph + 0.5) * amp
      target[`${name}.twist`] = 0.04 * wobble(t, 12.7, 16.3, ph + 1.0) * amp
    }
    const lookYaw = look ? look.yaw : 0
    const lookPitch = look ? look.pitch : 0
    target['neck.yaw'] = lookYaw * 0.35 + 0.03 * wobble(t, 11.3, 15.7, 0.4) * amp
    target['neck.pitch'] = 0.08 + lookPitch * 0.35
    target['Head.yaw'] = lookYaw * 0.65 + 0.06 * wobble(t, 9.1, 13.9, 1.2) * amp
    target['Head.pitch'] = 0.1 + lookPitch * 0.65 + 0.04 * wobble(t, 8.7, 12.4, 2.2) * amp

    // ---- the wave: right arm up and out, open hand, slow side-to-side ----
    if (wave > 0.001) {
      const w = wave
      const mix = (key, value) => {
        target[key] = MathUtils.lerp(target[key], value, w)
      }
      // Upper arm out to the side, rotated outward so the elbow bends up:
      // forearm vertical beside the helmet, palm toward the viewer.
      mix('RightArm.flex', 0.4)
      mix('RightArm.abduct', 1.2)
      mix('RightArm.twist', 1.1)
      mix('RightForeArm.flex', 1.2)
      mix('RightHand.curl', -0.05)
      mix('RightHand.flex', 0)
      target['RightForeArm.sway'] = w * 0.36 * Math.sin((t / 2.1) * TAU)
      target['RightHand.flex'] += w * 0.12 * Math.sin((t / 2.1) * TAU - 0.6)
    }

    // ---- clamp + damp (heavy, floaty) + apply -----------------------------
    for (const key in target) {
      const lim = limitFor(key)
      const value = lim ? MathUtils.clamp(target[key], lim[0], lim[1]) : target[key]
      const lambda = key.endsWith('.sway') || key === 'RightHand.flex' ? 3.5 : 1.8
      current[key] = current[key] === undefined ? value : MathUtils.damp(current[key], value, lambda, dt)
    }

    for (const name in joints) {
      const j = joints[name]
      j.bone.quaternion.copy(j.rest)
      for (const motion in j.motions) {
        const angle = current[`${name}.${motion}`]
        if (!angle) continue
        qTmp.setFromAxisAngle(j.motions[motion], angle)
        j.bone.quaternion.multiply(qTmp)
      }
    }
  }

  /** Put every bone back in its bind pose. */
  function reset() {
    for (const name in joints) joints[name].bone.quaternion.copy(joints[name].rest)
  }

  return { update, reset, bones, frame: { LEFT, FWD, UP } }
}
