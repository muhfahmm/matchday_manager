import { TacticsTab } from "../../tactics/TacticsTab";
import type { PlayerRow } from "../../home/HomeTab";

interface TeamManagementViewProps {
  players: PlayerRow[];
  defaultFormation?: string;
  onSaveToTeamSheet?: (formation: string) => void;
}

export function TeamManagementView({
  players,
  defaultFormation,
  onSaveToTeamSheet,
}: TeamManagementViewProps) {
  return (
    <TacticsTab
      players={players}
      defaultFormation={defaultFormation}
      onSaveToTeamSheet={onSaveToTeamSheet}
    />
  );
}
