import type { MatchPlayer, PassCandidate, ScoredPassCandidate, TeamTactics } from "./types";
import { deliveryBias } from "../finalThird";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function scorePassCandidates(
  passer: MatchPlayer,
  candidates: PassCandidate[],
  tactics: TeamTactics
): ScoredPassCandidate[] {
  const staminaFactor = 0.75 + (passer.stamina / 100) * 0.25;
  const passSkill = (passer.attrs.passing / 100) * staminaFactor;
  const visionSkill = passer.attrs.vision / 100;

  return candidates
    .map((c) => {
      const distPenalty = Math.min(0.45, c.distance / 120);
      const footPenalty = c.usesWeakFoot ? (100 - passer.attrs.weakFoot) / 350 : 0;
      const expectedCompletion = clamp01(
        0.52 + passSkill * 0.35 + c.laneClearance * 0.28 - distPenalty - footPenalty - passer.pressure * 0.14
      );

      const safety = expectedCompletion * (1 - c.interceptRisk * 0.6);
      const progression = clamp01((c.progressionGain + 10) / 45) * (0.4 + visionSkill * 0.6);

      let estimatedXa = 0.01;
      if (c.inBox) estimatedXa += 0.08;
      if (c.kind === "cutback") estimatedXa += 0.11;
      if (c.kind === "through_ball" || c.kind === "short_through") estimatedXa += 0.09;
      if (c.kind === "long_through") estimatedXa += 0.10;
      if (c.kind === "cross") estimatedXa += 0.05;
      estimatedXa = clamp01(estimatedXa * expectedCompletion);

      let tacticalBias = 0;
      if (tactics.directness === "short" && (c.kind === "long" || c.kind === "long_through" || c.distance > 28)) {
        tacticalBias -= 0.24;
      }
      if (tactics.directness === "direct" && (c.kind === "long" || c.kind === "long_through" || c.progressionGain > 12)) {
        tacticalBias += 0.22;
      }
      if (tactics.playOutFromDefence && passer.pos.x < 35 && c.distance < 22) tacticalBias += 0.18;
      if (
        tactics.moreRiskyPasses &&
        (c.kind === "through_ball" || c.kind === "short_through" || c.kind === "long_through" || c.kind === "switch")
      ) {
        tacticalBias += 0.2;
      }
      if (tactics.takeFewerRisks && c.interceptRisk > 0.35) tacticalBias -= 0.28;
      if (tactics.workBallIntoBox && c.kind === "clearance") tacticalBias -= 0.25;

      // Tempo tinggi mencari umpan maju; tempo sabar menjaga penguasaan dengan umpan aman.
      if (tactics.tempo === "high") {
        if (c.progressionGain > 5) tacticalBias += 0.1;
        else if (c.progressionGain < 0) tacticalBias -= 0.06;
      } else if (tactics.tempo === "low") {
        if (c.distance <= 20 && c.interceptRisk < 0.3) tacticalBias += 0.1;
        if (c.interceptRisk > 0.4) tacticalBias -= 0.12;
      }

      // Dihitung dari sudut pandang penyerang agar kiri dan kanan tidak terbalik untuk tim tamu.
      const yNorm = passer.team === "home" ? c.targetPos.y / 68 : 1 - c.targetPos.y / 68;
      const focusWeight = tactics.focusWeight ?? 1;
      if (tactics.focusArea === "left" && yNorm < 0.35) tacticalBias += 0.12 * focusWeight;
      if (tactics.focusArea === "right" && yNorm > 0.65) tacticalBias += 0.12 * focusWeight;
      if (tactics.focusArea === "middle" && yNorm >= 0.35 && yNorm <= 0.65) tacticalBias += 0.12 * focusWeight;
      if (tactics.focusArea === "wings" && (yNorm < 0.25 || yNorm > 0.75)) tacticalBias += 0.14 * focusWeight;
      tacticalBias += deliveryBias(c.kind, tactics.crossBias, tactics.cutbackBias);

      // Side-shift bonus: dorong umpan menyamping (buka ruang) & hindari through-ball paksa dari area sendiri
      const lateralShift = Math.abs(c.targetPos.y - passer.pos.y);
      if (lateralShift >= 10 && (c.kind === "short" || c.kind === "switch") && c.interceptRisk < 0.35) {
        tacticalBias += 0.18;
      }
      const inOwnHalf = passer.team === "home" ? passer.pos.x < 50 : passer.pos.x > 55;
      const inFinalThird = passer.team === "home" ? passer.pos.x >= 70 : passer.pos.x <= 35;
      if (inOwnHalf && (c.kind === "short_through" || c.kind === "long_through") && c.interceptRisk > 0.3) {
        tacticalBias -= 0.15;
      }
      // Ditekan di paruh sendiri: hindari memaksakan bola, utamakan opsi aman ke samping/belakang.
      if (inOwnHalf && passer.pressure > 0.6) {
        if (c.interceptRisk > 0.45) tacticalBias -= 0.35;
        else if (c.interceptRisk < 0.35 && c.progressionGain <= 2) tacticalBias += 0.15;
      }
      if (inFinalThird) {
        if (c.kind !== "cutback" && c.progressionGain < -6 && passer.pressure < 0.75) tacticalBias -= 0.35;
        if (c.inBox || c.progressionGain > 2) tacticalBias += 0.22;
      }

      // Scanning ruang kosong: bonus besar untuk penerima bebas, penalti keras jika penerima dijaga ketat (< 3.5m)
      const openSpaceBonus = Math.min(0.32, Math.max(0, c.closestDefenderDist - 2) * 0.045);
      const markedReceiverPenalty =
        c.closestDefenderDist < 3.5 ? (3.5 - c.closestDefenderDist) * 0.22 + 0.18 : 0;
      const sameClusterPenalty =
        passer.pressure > 0.45 && c.distance < 10 && c.closestDefenderDist < 4 ? 0.25 : 0;

      if (c.isOffsideSnapshot) tacticalBias -= 0.9;

      const score =
        safety * 0.38 +
        progression * 0.28 +
        estimatedXa * 1.4 +
        openSpaceBonus -
        markedReceiverPenalty -
        sameClusterPenalty +
        tacticalBias;

      return {
        ...c,
        score,
        expectedCompletion,
        estimatedXa,
        breakdown: { safety, progression, xa: estimatedXa, tacticalBias },
      };
    })
    .sort((a, b) => b.score - a.score);
}