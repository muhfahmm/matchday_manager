import { TacticsTab } from "../../tactics/TacticsTab";
import type { PlayerRow } from "../../home/HomeTab";

interface TeamManagementViewProps {
  players: PlayerRow[];
  currentDate: string;
  clubName: string;
  clubCountry?: string;
  clubLeague?: string;
  onProfileViewChange?: (isViewing: boolean) => void;
  defaultFormation?: string;
  onSaveToTeamSheet?: (formation: string) => void;
}

export function TeamManagementView({
  players,
  currentDate,
  clubName,
  clubCountry,
  clubLeague,
  onProfileViewChange,
  defaultFormation,
  onSaveToTeamSheet,
}: TeamManagementViewProps) {
  return (
    <TacticsTab
      players={players}
      currentDate={currentDate}
      clubName={clubName}
      clubCountry={clubCountry}
      clubLeague={clubLeague}
      onProfileViewChange={onProfileViewChange}
      defaultFormation={defaultFormation}
      onSaveToTeamSheet={onSaveToTeamSheet}
    />
  );
}
