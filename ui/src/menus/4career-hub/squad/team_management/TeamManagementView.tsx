import { TacticsTab } from "../../tactics/TacticsTab";
import type { PlayerRow } from "../../home/HomeTab";

interface TeamManagementViewProps {
  players: PlayerRow[];
  saveId: string;
  clubId: string;
  currentDate: string;
  careerStartDate: string;
  clubName: string;
  clubCountry?: string;
  clubLeague?: string;
  onProfileViewChange?: (isViewing: boolean) => void;
  defaultFormation?: string;
  onSaveToTeamSheet?: (formation: string) => void;
}

export function TeamManagementView({
  players,
  saveId,
  clubId,
  currentDate,
  careerStartDate,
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
      saveId={saveId}
      clubId={clubId}
      currentDate={currentDate}
      careerStartDate={careerStartDate}
      clubName={clubName}
      clubCountry={clubCountry}
      clubLeague={clubLeague}
      onProfileViewChange={onProfileViewChange}
      defaultFormation={defaultFormation}
      onSaveToTeamSheet={onSaveToTeamSheet}
    />
  );
}
