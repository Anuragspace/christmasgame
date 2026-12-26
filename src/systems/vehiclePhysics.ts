/**
 * Arcade Vehicle Physics Controller (inspired by wolffe/three.js-skills vehicle methods):
 * - Smooth acceleration, drag & realistic brake-before-reverse
 * - Spacebar handbrake (brightens rear brake lights!)
 * - Front-wheel steer angle & wheel spin proportional to speed
 * - Cosmetic chassis roll (turn g-force) & pitch (accel/brake squat/dive)
 * - Soft suspension micro-bounce over road & bridge seams
 */
export interface CarPhysicsState {
  speed: number; // signed forward speed (m/s)
  steerAngle: number; // current front wheel angle (rad)
  yawRate: number; // rad/s
  longAccel: number; // m/s^2 for pitch squat/dive
  roll: number; // rad (clamped +/-4.2 deg)
  pitch: number; // rad (clamped +/-2.5 deg)
  bounceY: number; // subtle vertical suspension bounce
  braking: boolean;
  wheelSpin: number;
  bouncePhase: number;
}

export interface CarInput {
  throttle: number; // -1 (S), 0, +1 (W)
  steer: number; // -1 (right), +1 (left)
  handbrake: boolean;
}

const MAX_SPEED = 11.2;
const MAX_REVERSE = -5.2;
const ACCEL = 7.4;
const BRAKE = 24.0;
const HANDBRAKE = 38.0;
const DRAG = 5.2;
const MAX_STEER = 0.56; // ~32 deg
const MAX_ROLL = (4.2 * Math.PI) / 180;
const MAX_PITCH = (2.5 * Math.PI) / 180;

export function createCarPhysicsState(): CarPhysicsState {
  return {
    speed: 0,
    steerAngle: 0,
    yawRate: 0,
    longAccel: 0,
    roll: 0,
    pitch: 0,
    bounceY: 0,
    braking: false,
    wheelSpin: 0,
    bouncePhase: 0,
  };
}

export function stepCarPhysics(
  state: CarPhysicsState,
  input: CarInput,
  dt: number
): { forwardDist: number; yawDelta: number } {
  const prevSpeed = state.speed;
  state.braking = input.handbrake;

  if (input.handbrake) {
    const decel = HANDBRAKE * dt;
    if (Math.abs(state.speed) <= decel) state.speed = 0;
    else state.speed -= Math.sign(state.speed) * decel;
  } else if (input.throttle > 0) {
    if (state.speed < -0.25) {
      // Opposite direction only brakes first!
      state.speed = Math.min(0, state.speed + BRAKE * dt);
      state.braking = true;
    } else {
      state.speed = Math.min(MAX_SPEED, state.speed + ACCEL * dt);
    }
  } else if (input.throttle < 0) {
    if (state.speed > 0.25) {
      state.speed = Math.max(0, state.speed - BRAKE * dt);
      state.braking = true;
    } else {
      state.speed = Math.max(MAX_REVERSE, state.speed - ACCEL * 0.72 * dt);
    }
  } else {
    const drag = DRAG * dt;
    if (Math.abs(state.speed) <= drag) state.speed = 0;
    else state.speed -= Math.sign(state.speed) * drag;
  }

  // Smooth steering curve (tighter at mid-speed, calm stability at high speed)
  const speedRatio = Math.min(1, Math.abs(state.speed) / MAX_SPEED);
  const steerLimit = MAX_STEER * (1.0 - speedRatio * 0.34);
  const targetSteer = input.steer * steerLimit;
  state.steerAngle += (targetSteer - state.steerAngle) * Math.min(1, dt * 8.5);

  // Bicycle-model turning: yawRate proportional to forward speed * tan(steerAngle) / wheelbase
  const wheelbase = 2.65;
  state.yawRate = (state.speed / wheelbase) * Math.tan(state.steerAngle);
  const yawDelta = state.yawRate * dt;
  const forwardDist = state.speed * dt;

  // Longitudinal acceleration & cosmetic roll / pitch smoothing
  state.longAccel = dt > 0.0001 ? (state.speed - prevSpeed) / dt : 0;
  const targetRoll = Math.max(
    -MAX_ROLL,
    Math.min(MAX_ROLL, -state.speed * state.yawRate * 0.0065)
  );
  const targetPitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, -state.longAccel * 0.0038));
  const smooth = 1 - Math.exp(-8.5 * dt);
  state.roll += (targetRoll - state.roll) * smooth;
  state.pitch += (targetPitch - state.pitch) * smooth;

  // Subtle vertical suspension micro-bounce proportional to speed
  if (Math.abs(state.speed) > 0.5) {
    state.bouncePhase += dt * (4.0 + Math.abs(state.speed) * 0.65);
    state.bounceY = Math.sin(state.bouncePhase) * 0.018 * speedRatio;
  } else {
    state.bounceY *= 0.85;
  }

  // Wheel rotation in radians (radius 0.32m)
  state.wheelSpin += forwardDist / 0.32;

  return { forwardDist, yawDelta };
}
