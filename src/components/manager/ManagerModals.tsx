import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Award, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useRclms } from '../../context/RclmsContext';
import {
  checkFixtureConflict,
  DIVISIONS,
  formatSquadEntry,
  offsetDateStr,
  parseSquadEntries,
} from '../../data/rclmsData';
import {
  Announcement,
  AnnouncementCategory,
  CardType,
  CoachRecord,
  CompetitionFormat,
  Division,
  Fixture,
  GoalScorer,
  MatchLineup,
  MatchStatus,
  Team,
  TeamStatus,
} from '../../types/rclms';
import { Modal, StatusBadge } from '../shared/RclmsPrimitives';

export const TeamFormModal: React.FC<{
  open: boolean;
  onClose: () => void;
  editingTeam: Team | null;
  competitionId: string;
}> = ({ open, onClose, editingTeam, competitionId }) => {
  const { districts, settings, addTeam, updateTeam } = useRclms();

  const [name, setName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [logoPrimary, setLogoPrimary] = useState('#0F5132');
  const [logoSecondary, setLogoSecondary] = useState('#FFFFFF');
  const [districtId, setDistrictId] = useState(districts[0]?.id || '');
  const [division, setDivision] = useState<Division>('Division 1');
  const [headCoachName, setHeadCoachName] = useState('');
  const [headCoachPhone, setHeadCoachPhone] = useState('');
  const [assistantCoachName, setAssistantCoachName] = useState('');
  const [totalPlayers, setTotalPlayers] = useState(22);
  const [gkInput, setGkInput] = useState('');
  const [defInput, setDefInput] = useState('');
  const [midInput, setMidInput] = useState('');
  const [attInput, setAttInput] = useState('');
  const [registrationDate, setRegistrationDate] = useState(() => offsetDateStr(0));
  const [status, setStatus] = useState<TeamStatus>('Pending');
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingTeam) {
      setName(editingTeam.name);
      setShortCode(editingTeam.shortCode);
      setLogoPrimary(editingTeam.logoPrimary);
      setLogoSecondary(editingTeam.logoSecondary);
      setDistrictId(editingTeam.districtId);
      setDivision(editingTeam.division || 'Division 1');
      setHeadCoachName(editingTeam.headCoachName);
      setHeadCoachPhone(editingTeam.headCoachPhone);
      setAssistantCoachName(editingTeam.assistantCoachName || '');
      setTotalPlayers(editingTeam.totalPlayers);
      setGkInput(editingTeam.squadNumbers?.goalkeepers.join(', ') || '');
      setDefInput(editingTeam.squadNumbers?.defenders.join(', ') || '');
      setMidInput(editingTeam.squadNumbers?.midfielders.join(', ') || '');
      setAttInput(editingTeam.squadNumbers?.attackers.join(', ') || '');
      setRegistrationDate(editingTeam.registrationDate);
      setStatus(editingTeam.status);
    } else {
      setName('');
      setShortCode('');
      setLogoPrimary('#0F5132');
      setLogoSecondary('#FFFFFF');
      setDistrictId(districts[0]?.id || '');
      setDivision('Division 1');
      setHeadCoachName('');
      setHeadCoachPhone('');
      setAssistantCoachName('');
      setTotalPlayers(22);
      setGkInput('');
      setDefInput('');
      setMidInput('');
      setAttInput('');
      setRegistrationDate(offsetDateStr(0));
      setStatus('Pending');
    }
    setError('');
  }, [editingTeam, open, districts]);

  const parsedSquad = useMemo(() => {
    const goalkeepers = parseSquadEntries(gkInput);
    const defenders = parseSquadEntries(defInput);
    const midfielders = parseSquadEntries(midInput);
    const attackers = parseSquadEntries(attInput);
    const allEntries = [...goalkeepers, ...defenders, ...midfielders, ...attackers];
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const entry of allEntries) {
      const k = entry.toLowerCase();
      if (seen.has(k)) duplicates.add(formatSquadEntry(entry));
      seen.add(k);
    }
    return {
      goalkeepers,
      defenders,
      midfielders,
      attackers,
      total: allEntries.length,
      duplicates: Array.from(duplicates),
    };
  }, [gkInput, defInput, midInput, attInput]);

  const effectiveTotalPlayers =
    parsedSquad.total >= settings.minPlayersPerTeam ? parsedSquad.total : totalPlayers;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !headCoachName.trim() || !headCoachPhone.trim()) {
      setError('Team name, head coach full name, and head coach phone number are required.');
      return;
    }
    if (parsedSquad.duplicates.length > 0) {
      setError(
        `Duplicate player/number found across positions: ${parsedSquad.duplicates.join(', ')}. Each entry must belong to one position.`
      );
      return;
    }
    if (
      effectiveTotalPlayers < settings.minPlayersPerTeam ||
      effectiveTotalPlayers > settings.maxPlayersPerTeam
    ) {
      setError(
        `Total team players must be between ${settings.minPlayersPerTeam} and ${settings.maxPlayersPerTeam} (currently ${effectiveTotalPlayers}).`
      );
      return;
    }

    const code =
      shortCode.trim().toUpperCase().slice(0, 3) ||
      name.trim().slice(0, 3).toUpperCase();

    const squadPayload =
      parsedSquad.total > 0
        ? {
            goalkeepers: parsedSquad.goalkeepers,
            defenders: parsedSquad.defenders,
            midfielders: parsedSquad.midfielders,
            attackers: parsedSquad.attackers,
          }
        : undefined;

    if (editingTeam) {
      updateTeam({
        ...editingTeam,
        name: name.trim(),
        shortCode: code,
        logoPrimary,
        logoSecondary,
        districtId,
        division,
        headCoachName: headCoachName.trim(),
        headCoachPhone: headCoachPhone.trim(),
        assistantCoachName: assistantCoachName.trim() || undefined,
        totalPlayers: effectiveTotalPlayers,
        squadNumbers: squadPayload,
        registrationDate,
        status,
      });
    } else {
      addTeam({
        name: name.trim(),
        shortCode: code,
        logoPrimary,
        logoSecondary,
        districtId,
        competitionId,
        division,
        headCoachName: headCoachName.trim(),
        headCoachPhone: headCoachPhone.trim(),
        assistantCoachName: assistantCoachName.trim() || undefined,
        totalPlayers: effectiveTotalPlayers,
        squadNumbers: squadPayload,
        registrationDate,
        status,
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTeam ? 'Edit Team Registration' : 'Register New Team'}
      subtitle="Optionally list player names and/or jersey numbers by position — Goalkeepers, Defenders, Midfielders, and Attackers."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] text-xs text-[#991B1B]">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Team Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Al-Badr United FC"
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Club Code
            </label>
            <input
              type="text"
              maxLength={3}
              value={shortCode}
              onChange={(e) => setShortCode(e.target.value.toUpperCase())}
              placeholder="BAD"
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Division *
            </label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value as Division)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
            >
              {DIVISIONS.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              District *
            </label>
            <select
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Crest Primary Color
            </label>
            <input
              type="color"
              value={logoPrimary}
              onChange={(e) => setLogoPrimary(e.target.value)}
              className="w-full h-9 p-1 border border-[#DCE3EB] rounded-lg bg-white cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Crest Trim Color
            </label>
            <input
              type="color"
              value={logoSecondary}
              onChange={(e) => setLogoSecondary(e.target.value)}
              className="w-full h-9 p-1 border border-[#DCE3EB] rounded-lg bg-white cursor-pointer"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Head Coach Full Name *
            </label>
            <input
              type="text"
              value={headCoachName}
              onChange={(e) => setHeadCoachName(e.target.value)}
              placeholder="Coach full name"
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Head Coach Phone Number *
            </label>
            <input
              type="tel"
              value={headCoachPhone}
              onChange={(e) => setHeadCoachPhone(e.target.value)}
              placeholder="+252 61 ..."
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Assistant Coach (Optional)
            </label>
            <input
              type="text"
              value={assistantCoachName}
              onChange={(e) => setAssistantCoachName(e.target.value)}
              placeholder="Assistant name"
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Registration Date
            </label>
            <input
              type="date"
              value={registrationDate}
              onChange={(e) => setRegistrationDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Registration Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TeamStatus)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg focus:outline-none focus:border-[#0F5132]"
            >
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Optional Squad Players & Numbers by Position */}
        <div className="rounded-xl border border-[#DCE3EB] bg-[#F8FAFC] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-display font-bold text-[#0B192C]">
                Team Squad by Position (Optional)
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Enter player names, jersey numbers, or both separated by commas or new lines (e.g. <span className="font-medium text-[#334155]">#1 Ahmed Ali, #13 Hassan Nur</span> or <span className="font-medium text-[#334155]">1, 13, 25</span>). Allowed total: {settings.minPlayersPerTeam}–{settings.maxPlayersPerTeam} players.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-mono-num font-bold">
              Total Team: {effectiveTotalPlayers}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {[
              {
                label: 'Goalkeepers',
                short: 'GK',
                value: gkInput,
                setValue: setGkInput,
                entries: parsedSquad.goalkeepers,
                placeholder: 'e.g. Ahmed Ali, Hassan Nur or 1, 13',
                badgeClass: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
              },
              {
                label: 'Defenders',
                short: 'DEF',
                value: defInput,
                setValue: setDefInput,
                entries: parsedSquad.defenders,
                placeholder: 'e.g. #2 Muse Warsame, #4 Abdi Farah',
                badgeClass: 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]',
              },
              {
                label: 'Midfielders',
                short: 'MID',
                value: midInput,
                setValue: setMidInput,
                entries: parsedSquad.midfielders,
                placeholder: 'e.g. #6 Ismail Omar, #10 Saacid Elmi',
                badgeClass: 'bg-[#E8F5EE] text-[#0F5132] border-[#B7DFC8]',
              },
              {
                label: 'Attackers',
                short: 'ATT',
                value: attInput,
                setValue: setAttInput,
                entries: parsedSquad.attackers,
                placeholder: 'e.g. #9 Yassin Omar, #11 Salman Jama',
                badgeClass: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
              },
            ].map((pos) => (
              <div key={pos.short} className="bg-white border border-[#DCE3EB] rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#0B192C]">
                    {pos.label}
                  </label>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-mono-num font-bold ${pos.badgeClass}`}
                  >
                    {pos.entries.length} {pos.short}
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={pos.value}
                  onChange={(e) => pos.setValue(e.target.value)}
                  placeholder={pos.placeholder}
                  className="w-full px-2.5 py-1.5 text-xs border border-[#DCE3EB] rounded-md focus:outline-none focus:border-[#0F5132] resize-y"
                />
                {pos.entries.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {pos.entries.map((entry) => (
                      <span
                        key={`${pos.short}-${entry}`}
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${pos.badgeClass}`}
                      >
                        {formatSquadEntry(entry)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DCE3EB] text-[11px] text-[#475569] font-mono-num">
            <span>
              GK: <strong>{parsedSquad.goalkeepers.length}</strong> · DEF:{' '}
              <strong>{parsedSquad.defenders.length}</strong> · MID:{' '}
              <strong>{parsedSquad.midfielders.length}</strong> · ATT:{' '}
              <strong>{parsedSquad.attackers.length}</strong>
              {parsedSquad.total > 0 && (
                <>
                  {' '}· Listed: <strong>{parsedSquad.total}</strong>
                </>
              )}
            </span>
            {parsedSquad.duplicates.length > 0 && (
              <span className="text-[#DC2626] font-semibold">
                Duplicate: {parsedSquad.duplicates.join(', ')}
              </span>
            )}
          </div>

          {parsedSquad.total < settings.minPlayersPerTeam && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-[#64748B]">
                {parsedSquad.total === 0
                  ? 'Optional: enter total team count without listing individual players:'
                  : 'Total registered players (since listed players are optional):'}
              </span>
              <input
                type="number"
                min={settings.minPlayersPerTeam}
                max={settings.maxPlayersPerTeam}
                value={totalPlayers}
                onChange={(e) => setTotalPlayers(Number(e.target.value))}
                className="w-20 px-2.5 py-1 text-xs font-mono-num border border-[#DCE3EB] rounded-md bg-white focus:outline-none focus:border-[#0F5132]"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#DCE3EB]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#334155] border border-[#DCE3EB] rounded-lg hover:bg-[#F8FAFC]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
          >
            {editingTeam ? 'Save Team Changes' : 'Register Team'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const CoachFormModal: React.FC<{
  open: boolean;
  onClose: () => void;
  editingCoach: CoachRecord | null;
  competitionId: string;
}> = ({ open, onClose, editingCoach, competitionId }) => {
  const { teams, addCoach, updateCoach } = useRclms();
  const compTeams = teams.filter((t) => t.competitionId === competitionId);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [teamId, setTeamId] = useState(compTeams[0]?.id || '');
  const [role, setRole] = useState<'Head Coach' | 'Assistant Coach'>('Head Coach');
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingCoach) {
      setFullName(editingCoach.fullName);
      setPhone(editingCoach.phone);
      setEmail(editingCoach.email || '');
      setTeamId(editingCoach.teamId);
      setRole(editingCoach.role);
    } else {
      setFullName('');
      setPhone('');
      setEmail('');
      setTeamId(compTeams[0]?.id || '');
      setRole('Head Coach');
    }
    setError('');
  }, [editingCoach, open, competitionId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !teamId) {
      setError('Full name, phone number, and assigned team are required.');
      return;
    }
    if (editingCoach) {
      updateCoach({
        ...editingCoach,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        teamId,
        role,
      });
    } else {
      addCoach({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        teamId,
        role,
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCoach ? 'Edit Coach Record' : 'Add Coach Record'}
      subtitle="Administrative directory only — coaches do not receive login credentials or private portal access."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-[#FEE2E2] text-xs text-[#991B1B]">
            {error}
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Full Name *
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Phone Number *
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Assigned Team *
            </label>
            <select
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            >
              {compTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Coaching Role
            </label>
            <select
              value={role}
              onChange={(e) =>
                setRole(e.target.value as 'Head Coach' | 'Assistant Coach')
              }
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            >
              <option value="Head Coach">Head Coach</option>
              <option value="Assistant Coach">Assistant Coach</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE3EB]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
          >
            Save Coach Record
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const FixtureScheduleModal: React.FC<{
  open: boolean;
  onClose: () => void;
  editingFixture: Fixture | null;
  competitionId: string;
}> = ({ open, onClose, editingFixture, competitionId }) => {
  const {
    teams,
    stadiums,
    fixtures,
    competitions,
    settings,
    addFixture,
    updateFixtureSchedule,
  } = useRclms();

  const comp = competitions.find((c) => c.id === competitionId);
  const approvedTeams = teams.filter(
    (t) => t.competitionId === competitionId && t.status === 'Approved'
  );

  const [round, setRound] = useState('Matchday 3');
  const [formatStage, setFormatStage] = useState('Group Stage');
  const [homeTeamId, setHomeTeamId] = useState(approvedTeams[0]?.id || '');
  const [awayTeamId, setAwayTeamId] = useState(approvedTeams[1]?.id || '');
  const [stadiumId, setStadiumId] = useState(stadiums[0]?.id || '');
  const [date, setDate] = useState(() => offsetDateStr(1));
  const [kickoffTime, setKickoffTime] = useState('20:30');
  const [status, setStatus] = useState<MatchStatus>('Scheduled');
  const [referee, setReferee] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [publishAnnouncement, setPublishAnnouncement] = useState(true);

  const [homeFormation, setHomeFormation] = useState('');
  const [awayFormation, setAwayFormation] = useState('');
  const [homeStartersInput, setHomeStartersInput] = useState('');
  const [awayStartersInput, setAwayStartersInput] = useState('');
  const [homeSubsInput, setHomeSubsInput] = useState('');
  const [awaySubsInput, setAwaySubsInput] = useState('');

  useEffect(() => {
    if (editingFixture) {
      setRound(editingFixture.round);
      setFormatStage(editingFixture.formatStage);
      setHomeTeamId(editingFixture.homeTeamId);
      setAwayTeamId(editingFixture.awayTeamId);
      setStadiumId(editingFixture.stadiumId);
      setDate(editingFixture.date);
      setKickoffTime(editingFixture.kickoffTime);
      setStatus(editingFixture.status);
      setReferee(editingFixture.referee || '');
      setChangeReason(editingFixture.changeReason || '');
      setPublishAnnouncement(settings.autoPublishFixtureChanges);
      setHomeFormation(editingFixture.lineup?.homeFormation || '');
      setAwayFormation(editingFixture.lineup?.awayFormation || '');
      setHomeStartersInput(editingFixture.lineup?.homeStarters?.join(', ') || '');
      setAwayStartersInput(editingFixture.lineup?.awayStarters?.join(', ') || '');
      setHomeSubsInput(editingFixture.lineup?.homeSubstitutes?.join(', ') || '');
      setAwaySubsInput(editingFixture.lineup?.awaySubstitutes?.join(', ') || '');
    } else {
      setRound('Matchday 4');
      setFormatStage(comp?.format || 'Group Stage');
      setHomeTeamId(approvedTeams[0]?.id || '');
      setAwayTeamId(approvedTeams[1]?.id || approvedTeams[0]?.id || '');
      setStadiumId(stadiums.find((s) => s.status === 'Operational')?.id || stadiums[0]?.id || '');
      setDate(offsetDateStr(1));
      setKickoffTime('20:30');
      setStatus('Scheduled');
      setReferee('');
      setChangeReason('');
      setPublishAnnouncement(true);
      setHomeFormation('');
      setAwayFormation('');
      setHomeStartersInput('');
      setAwayStartersInput('');
      setHomeSubsInput('');
      setAwaySubsInput('');
    }
  }, [editingFixture, open, competitionId]);

  const sameTeamError = homeTeamId && awayTeamId && homeTeamId === awayTeamId;

  const conflict = useMemo(() => {
    if (!homeTeamId || !awayTeamId || !stadiumId || !date || !kickoffTime) {
      return null;
    }
    return checkFixtureConflict({
      fixtureId: editingFixture?.id,
      homeTeamId,
      awayTeamId,
      stadiumId,
      date,
      kickoffTime,
      fixtures,
      teams,
      stadiums,
      windowMinutes: settings.matchDurationMinutes + settings.minBufferMinutes,
    });
  }, [
    editingFixture,
    homeTeamId,
    awayTeamId,
    stadiumId,
    date,
    kickoffTime,
    status,
    fixtures,
    teams,
    stadiums,
    settings,
  ]);

  const blocked = Boolean(sameTeamError || conflict?.hasConflict);

  const parsedHomeStarters = useMemo(
    () => parseSquadEntries(homeStartersInput),
    [homeStartersInput]
  );
  const parsedAwayStarters = useMemo(
    () => parseSquadEntries(awayStartersInput),
    [awayStartersInput]
  );
  const parsedHomeSubs = useMemo(
    () => parseSquadEntries(homeSubsInput),
    [homeSubsInput]
  );
  const parsedAwaySubs = useMemo(
    () => parseSquadEntries(awaySubsInput),
    [awaySubsInput]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked) return;

    const hasLineup =
      parsedHomeStarters.length > 0 ||
      parsedAwayStarters.length > 0 ||
      parsedHomeSubs.length > 0 ||
      parsedAwaySubs.length > 0 ||
      homeFormation.trim().length > 0 ||
      awayFormation.trim().length > 0;

    const lineupPayload: MatchLineup | undefined = hasLineup
      ? {
          homeFormation: homeFormation.trim() || undefined,
          awayFormation: awayFormation.trim() || undefined,
          homeStarters: parsedHomeStarters,
          awayStarters: parsedAwayStarters,
          homeSubstitutes: parsedHomeSubs.length > 0 ? parsedHomeSubs : undefined,
          awaySubstitutes: parsedAwaySubs.length > 0 ? parsedAwaySubs : undefined,
        }
      : undefined;

    if (editingFixture) {
      updateFixtureSchedule(
        editingFixture.id,
        {
          date,
          kickoffTime,
          stadiumId,
          status,
          changeReason: changeReason.trim() || undefined,
          lineup: lineupPayload,
        },
        publishAnnouncement
      );
    } else {
      addFixture({
        competitionId,
        round: round.trim() || 'Matchday',
        formatStage,
        homeTeamId,
        awayTeamId,
        stadiumId,
        date,
        kickoffTime,
        status,
        referee: referee.trim() || undefined,
        goalScorers: [],
        lineup: lineupPayload,
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingFixture ? 'Reschedule / Update Fixture' : 'Create Match Fixture'}
      subtitle="Automatic conflict validation prevents overlapping team or stadium bookings."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Home Team *
            </label>
            <select
              disabled={Boolean(editingFixture)}
              value={homeTeamId}
              onChange={(e) => setHomeTeamId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg disabled:bg-[#F8FAFC]"
            >
              {approvedTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Away Team *
            </label>
            <select
              disabled={Boolean(editingFixture)}
              value={awayTeamId}
              onChange={(e) => setAwayTeamId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg disabled:bg-[#F8FAFC]"
            >
              {approvedTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Competition Round
            </label>
            <input
              type="text"
              disabled={Boolean(editingFixture)}
              value={round}
              onChange={(e) => setRound(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg disabled:bg-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Match Date *
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Kickoff Time *
            </label>
            <input
              type="time"
              value={kickoffTime}
              onChange={(e) => setKickoffTime(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Assigned Stadium *
            </label>
            <select
              value={stadiumId}
              onChange={(e) => setStadiumId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            >
              {stadiums.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Match Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as MatchStatus)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            >
              <option value="Scheduled">Scheduled</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Played">Played</option>
            </select>
          </div>
        </div>

        {!editingFixture && (
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Match Referee (Optional)
            </label>
            <input
              type="text"
              value={referee}
              onChange={(e) => setReferee(e.target.value)}
              placeholder="Assigned referee name"
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            />
          </div>
        )}

        {editingFixture && (
          <div className="space-y-3 pt-2 border-t border-[#EDF2F7]">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Schedule Update / Postponement Note (Shown Publicly)
              </label>
              <input
                type="text"
                value={changeReason}
                onChange={(e) => setChangeReason(e.target.value)}
                placeholder="e.g. Kickoff moved by 45 minutes due to stadium lighting check"
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={publishAnnouncement}
                onChange={(e) => setPublishAnnouncement(e.target.checked)}
                className="rounded border-[#DCE3EB] text-[#0F5132]"
              />
              Automatically publish a public Fixture Change announcement
            </label>
          </div>
        )}

        {/* Optional Match Lineups */}
        <div className="rounded-xl border border-[#DCE3EB] bg-[#F8FAFC] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-display font-bold text-[#0B192C]">
                Match Lineups (Optional)
              </h3>
              <p className="text-[11px] text-[#64748B]">
                List starting players and substitutes separated by commas or new lines (e.g. #1 Ahmed Ali, #9 Yassin Omar). Visible to public viewers before kickoff.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {[
              {
                label: teams.find((t) => t.id === homeTeamId)?.name || 'Home Team',
                side: 'Home',
                formation: homeFormation,
                setFormation: setHomeFormation,
                startersValue: homeStartersInput,
                setStartersValue: setHomeStartersInput,
                starters: parsedHomeStarters,
                subsValue: homeSubsInput,
                setSubsValue: setHomeSubsInput,
                subs: parsedHomeSubs,
              },
              {
                label: teams.find((t) => t.id === awayTeamId)?.name || 'Away Team',
                side: 'Away',
                formation: awayFormation,
                setFormation: setAwayFormation,
                startersValue: awayStartersInput,
                setStartersValue: setAwayStartersInput,
                starters: parsedAwayStarters,
                subsValue: awaySubsInput,
                setSubsValue: setAwaySubsInput,
                subs: parsedAwaySubs,
              },
            ].map((team) => (
              <div
                key={team.side}
                className="bg-white border border-[#DCE3EB] rounded-lg p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0B192C] truncate">
                    {team.label}
                  </p>
                  <span className="text-[10px] font-mono-num font-semibold text-[#0F5132] bg-[#E8F5EE] border border-[#B7DFC8] px-1.5 py-0.5 rounded shrink-0">
                    {team.starters.length} XI
                  </span>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-[#475569] mb-1">
                    Formation (Optional)
                  </label>
                  <input
                    type="text"
                    value={team.formation}
                    onChange={(e) => team.setFormation(e.target.value)}
                    placeholder="e.g. 4-3-3"
                    className="w-full px-2.5 py-1.5 text-xs font-mono-num border border-[#DCE3EB] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-[#475569] mb-1">
                    Starting XI
                  </label>
                  <textarea
                    rows={3}
                    value={team.startersValue}
                    onChange={(e) => team.setStartersValue(e.target.value)}
                    placeholder="#1 GK Name, #2 DEF Name, #9 ATT Name..."
                    className="w-full px-2.5 py-1.5 text-xs border border-[#DCE3EB] rounded-md resize-y"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-[#475569] mb-1">
                    Substitutes (Optional · {team.subs.length})
                  </label>
                  <textarea
                    rows={2}
                    value={team.subsValue}
                    onChange={(e) => team.setSubsValue(e.target.value)}
                    placeholder="#13 Sub Name, #14 Sub Name..."
                    className="w-full px-2.5 py-1.5 text-xs border border-[#DCE3EB] rounded-md resize-y"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Conflict Validation Feedback */}
        {sameTeamError && (
          <div className="p-3.5 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] text-xs text-[#991B1B] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Invalid Team Pairing</p>
              <p className="mt-0.5">
                Home team and Away team must be two distinct clubs.
              </p>
            </div>
          </div>
        )}

        {conflict?.hasConflict && (
          <div className="p-4 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] space-y-3 text-xs text-[#991B1B]">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Scheduling Conflict Detected — Saving Blocked
                </p>
                {conflict.teamConflicts.map((msg, i) => (
                  <p key={`tc-${i}`}>• Team conflict: {msg}</p>
                ))}
                {conflict.stadiumConflicts.map((msg, i) => (
                  <p key={`sc-${i}`}>• Stadium conflict: {msg}</p>
                ))}
              </div>
            </div>

            {conflict.suggestedSlots.length > 0 && (
              <div className="pt-2 border-t border-[#FCA5A5]/60">
                <p className="font-medium text-[#7F1D1D] mb-1.5">
                  Select a conflict-free kickoff slot on {date}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {conflict.suggestedSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setKickoffTime(slot)}
                      className="px-2.5 py-1 rounded bg-white border border-[#FCA5A5] text-[#0B192C] font-mono-num font-semibold hover:bg-[#E8F5EE] hover:border-[#0F5132]"
                    >
                      Use {slot}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {conflict.availableStadiumIds.length > 0 && (
              <div className="pt-2 border-t border-[#FCA5A5]/60">
                <p className="font-medium text-[#7F1D1D] mb-1.5">
                  Or switch to an available stadium at {kickoffTime}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {conflict.availableStadiumIds.map((sid) => {
                    const std = stadiums.find((s) => s.id === sid);
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => setStadiumId(sid)}
                        className="px-2.5 py-1 rounded bg-white border border-[#FCA5A5] text-[#0B192C] font-medium hover:bg-[#E8F5EE] hover:border-[#0F5132]"
                      >
                        {std?.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {!blocked && (
          <div className="p-3 rounded-lg bg-[#E8F5EE] border border-[#B7DFC8] text-xs text-[#0F5132] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              No team or stadium scheduling conflicts detected for {date} at {kickoffTime}.
            </span>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE3EB]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={blocked}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg"
          >
            {editingFixture ? 'Save Schedule Update' : 'Publish Fixture'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const AutoGenerateFixturesModal: React.FC<{
  open: boolean;
  onClose: () => void;
  competitionId: string;
}> = ({ open, onClose, competitionId }) => {
  const { teams, stadiums, fixtures, addFixturesBatch, notify } = useRclms();
  const approvedTeams = teams.filter(
    (t) => t.competitionId === competitionId && t.status === 'Approved'
  );
  const operationalStadiums = stadiums.filter((s) => s.status === 'Operational');

  const [format, setFormat] = useState<CompetitionFormat>('Round-Robin');
  const [startDate, setStartDate] = useState(() => offsetDateStr(2));
  const [roundLabel, setRoundLabel] = useState('Matchday 5');

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (approvedTeams.length < 2 || operationalStadiums.length === 0) {
      notify(
        'Cannot generate schedule',
        'Need at least 2 approved teams and 1 operational stadium.',
        'error'
      );
      return;
    }

    const pairs: { home: Team; away: Team; round: string; stage: string }[] = [];
    if (format === 'Knockout') {
      for (let i = 0; i + 1 < approvedTeams.length; i += 2) {
        pairs.push({
          home: approvedTeams[i],
          away: approvedTeams[i + 1],
          round: roundLabel || 'Knockout Round',
          stage: 'Knockout',
        });
      }
    } else {
      // Single round pairing for next matchday slice
      const list = [...approvedTeams];
      for (let i = 0; i < Math.floor(list.length / 2); i++) {
        pairs.push({
          home: list[i],
          away: list[list.length - 1 - i],
          round: roundLabel || 'Matchday',
          stage: format,
        });
      }
    }

    const slots = ['19:30', '20:30', '21:45'];
    const generated: Omit<Fixture, 'id' | 'updatedAt'>[] = [];
    const baseDate = new Date(startDate);

    pairs.forEach((pair, idx) => {
      const dayOffset = Math.floor(idx / 2);
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + dayOffset);
      const dateStr = d.toISOString().slice(0, 10);

      // Find first conflict-free stadium + slot
      let chosenStadium = operationalStadiums[idx % operationalStadiums.length].id;
      let chosenSlot = slots[idx % slots.length];

      for (const s of operationalStadiums) {
        for (const sl of slots) {
          const check = checkFixtureConflict({
            homeTeamId: pair.home.id,
            awayTeamId: pair.away.id,
            stadiumId: s.id,
            date: dateStr,
            kickoffTime: sl,
            fixtures: [
              ...fixtures,
              ...generated.map((g, i) => ({
                ...g,
                id: `tmp-${i}`,
                updatedAt: '',
              })),
            ],
            teams,
            stadiums,
          });
          if (!check.hasConflict) {
            chosenStadium = s.id;
            chosenSlot = sl;
            break;
          }
        }
      }

      generated.push({
        competitionId,
        round: pair.round,
        formatStage: pair.stage,
        homeTeamId: pair.home.id,
        awayTeamId: pair.away.id,
        stadiumId: chosenStadium,
        date: dateStr,
        kickoffTime: chosenSlot,
        status: 'Scheduled',
        goalScorers: [],
      });
    });

    addFixturesBatch(generated);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Automatic Fixture Generator"
      subtitle="Automatically pairs approved clubs into conflict-free time slots and operational stadiums."
    >
      <form onSubmit={handleGenerate} className="space-y-4">
        <div className="p-3 bg-[#F8FAFC] border border-[#DCE3EB] rounded-lg text-xs text-[#475569]">
          Using <strong className="text-[#0B192C]">{approvedTeams.length}</strong>{' '}
          approved teams across{' '}
          <strong className="text-[#0B192C]">{operationalStadiums.length}</strong>{' '}
          operational stadiums.
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Format Mode
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as CompetitionFormat)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            >
              <option value="Round-Robin">Round-Robin</option>
              <option value="Knockout">Knockout</option>
              <option value="Group + Knockout">Group + Knockout</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Round Label
            </label>
            <input
              type="text"
              value={roundLabel}
              onChange={(e) => setRoundLabel(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE3EB]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
          >
            Generate Conflict-Free Fixtures
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const MatchResultModal: React.FC<{
  open: boolean;
  onClose: () => void;
  fixture: Fixture | null;
}> = ({ open, onClose, fixture }) => {
  const { teams, confirmMatchResult } = useRclms();

  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [referee, setReferee] = useState('');
  const [matchNotes, setMatchNotes] = useState('');
  const [scorers, setScorers] = useState<GoalScorer[]>([]);

  const [newScorerName, setNewScorerName] = useState('');
  const [newScorerTeam, setNewScorerTeam] = useState('');
  const [newScorerMin, setNewScorerMin] = useState(45);

  const [motmName, setMotmName] = useState('');
  const [motmTeamId, setMotmTeamId] = useState('');
  const [motmJersey, setMotmJersey] = useState('');

  useEffect(() => {
    if (fixture) {
      setHomeScore(fixture.homeScore ?? 0);
      setAwayScore(fixture.awayScore ?? 0);
      setReferee(fixture.referee || '');
      setMatchNotes(fixture.matchNotes || '');
      setScorers(fixture.goalScorers || []);
      setNewScorerTeam(fixture.homeTeamId);
      setNewScorerName('');
      setNewScorerMin(45);
      setMotmName(fixture.manOfTheMatch?.playerName || '');
      setMotmTeamId(fixture.manOfTheMatch?.teamId || fixture.homeTeamId);
      setMotmJersey(fixture.manOfTheMatch?.jerseyNumber || '');
    }
  }, [fixture, open]);

  if (!fixture) return null;

  const homeTeam = teams.find((t) => t.id === fixture.homeTeamId);
  const awayTeam = teams.find((t) => t.id === fixture.awayTeamId);

  const addScorerRow = () => {
    if (!newScorerName.trim()) return;
    setScorers((prev) => [
      ...prev,
      {
        id: `g-${Date.now()}`,
        playerName: newScorerName.trim(),
        teamId: newScorerTeam || fixture.homeTeamId,
        minute: Math.max(1, Math.min(120, newScorerMin)),
      },
    ]);
    setNewScorerName('');
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    confirmMatchResult(fixture.id, {
      homeScore,
      awayScore,
      goalScorers: scorers,
      manOfTheMatch: motmName.trim()
        ? {
            playerName: motmName.trim(),
            teamId: motmTeamId || fixture.homeTeamId,
            jerseyNumber: motmJersey.trim() || undefined,
          }
        : undefined,
      referee: referee.trim() || undefined,
      matchNotes: matchNotes.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record & Confirm Match Result"
      subtitle="Enter manual goal scorer names and minutes — individual player profiles are not required. Confirming recalculates league standings."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleConfirm} className="space-y-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 bg-[#F8FAFC] border border-[#DCE3EB] rounded-lg p-4">
          <div>
            <p className="text-xs text-[#64748B]">Home Team</p>
            <p className="font-display font-bold text-sm text-[#0B192C]">
              {homeTeam?.name}
            </p>
            <input
              type="number"
              min={0}
              max={30}
              value={homeScore}
              onChange={(e) => setHomeScore(Math.max(0, Number(e.target.value)))}
              className="mt-2 w-20 px-3 py-2 text-lg font-mono-num font-bold border border-[#DCE3EB] rounded-lg bg-white"
            />
          </div>

          <span className="font-mono-num text-lg font-bold text-[#64748B]">:</span>

          <div className="text-right">
            <p className="text-xs text-[#64748B]">Away Team</p>
            <p className="font-display font-bold text-sm text-[#0B192C]">
              {awayTeam?.name}
            </p>
            <input
              type="number"
              min={0}
              max={30}
              value={awayScore}
              onChange={(e) => setAwayScore(Math.max(0, Number(e.target.value)))}
              className="mt-2 w-20 px-3 py-2 text-lg font-mono-num font-bold border border-[#DCE3EB] rounded-lg bg-white ml-auto"
            />
          </div>
        </div>

        {/* Manual Goal Scorer Entry */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#0B192C]">
            Goal Scorers (Manual Name Entry)
          </p>
          <div className="grid sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={newScorerName}
              onChange={(e) => setNewScorerName(e.target.value)}
              placeholder="Player full name"
              className="sm:col-span-5 px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg"
            />
            <select
              value={newScorerTeam}
              onChange={(e) => setNewScorerTeam(e.target.value)}
              className="sm:col-span-4 px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg"
            >
              <option value={fixture.homeTeamId}>{homeTeam?.name}</option>
              <option value={fixture.awayTeamId}>{awayTeam?.name}</option>
            </select>
            <input
              type="number"
              min={1}
              max={120}
              value={newScorerMin}
              onChange={(e) => setNewScorerMin(Number(e.target.value))}
              placeholder="Min"
              className="sm:col-span-2 px-3 py-2 text-xs font-mono-num border border-[#DCE3EB] rounded-lg"
            />
            <button
              type="button"
              onClick={addScorerRow}
              className="sm:col-span-1 px-2.5 py-2 rounded-lg bg-[#0B192C] text-white inline-flex items-center justify-center hover:bg-[#132844]"
              aria-label="Add goal scorer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {scorers.length > 0 && (
            <div className="border border-[#DCE3EB] rounded-lg divide-y divide-[#EDF2F7]">
              {scorers.map((g) => (
                <div
                  key={g.id}
                  className="px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span>
                    <strong className="text-[#0B192C]">{g.playerName}</strong> ·{' '}
                    {teams.find((t) => t.id === g.teamId)?.name}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num font-bold text-[#0F5132]">
                      {g.minute}&apos;
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setScorers((prev) => prev.filter((x) => x.id !== g.id))
                      }
                      className="text-[#DC2626] hover:text-[#991B1B]"
                      aria-label="Remove goal scorer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Man of the Match */}
        <div className="space-y-2.5 rounded-lg border border-[#FDE68A] bg-[#FEF9C3]/40 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#92400E] inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#D97706]" />
              Man of the Match (Optional)
            </p>
            {motmName && (
              <button
                type="button"
                onClick={() => {
                  setMotmName('');
                  setMotmJersey('');
                }}
                className="text-[11px] font-medium text-[#92400E] hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="grid sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={motmName}
              onChange={(e) => setMotmName(e.target.value)}
              placeholder="Player full name"
              className="sm:col-span-5 px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-white"
            />
            <select
              value={motmTeamId}
              onChange={(e) => setMotmTeamId(e.target.value)}
              className="sm:col-span-5 px-3 py-2 text-xs border border-[#DCE3EB] rounded-lg bg-white"
            >
              <option value={fixture.homeTeamId}>{homeTeam?.name}</option>
              <option value={fixture.awayTeamId}>{awayTeam?.name}</option>
            </select>
            <input
              type="text"
              value={motmJersey}
              onChange={(e) => setMotmJersey(e.target.value)}
              placeholder="# No."
              maxLength={3}
              className="sm:col-span-2 px-3 py-2 text-xs font-mono-num border border-[#DCE3EB] rounded-lg bg-white"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Referee (Optional)
            </label>
            <input
              type="text"
              value={referee}
              onChange={(e) => setReferee(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Match Notes
            </label>
            <input
              type="text"
              value={matchNotes}
              onChange={(e) => setMatchNotes(e.target.value)}
              placeholder="Optional official summary"
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE3EB]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
          >
            Confirm Final Result & Recalculate Standings
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const DisciplinaryFormModal: React.FC<{
  open: boolean;
  onClose: () => void;
  competitionId: string;
  defaultMatchId?: string;
}> = ({ open, onClose, competitionId, defaultMatchId }) => {
  const { teams, fixtures, addDisciplinary } = useRclms();
  const compMatches = fixtures
    .filter((f) => f.competitionId === competitionId)
    .sort((a, b) => `${b.date} ${b.kickoffTime}`.localeCompare(`${a.date} ${a.kickoffTime}`));

  const [matchId, setMatchId] = useState(defaultMatchId || compMatches[0]?.id || '');
  const selectedMatch = compMatches.find((m) => m.id === matchId) || compMatches[0];
  const matchTeams = selectedMatch
    ? teams.filter(
        (t) => t.id === selectedMatch.homeTeamId || t.id === selectedMatch.awayTeamId
      )
    : teams.filter((t) => t.competitionId === competitionId && t.status === 'Approved');

  const [playerName, setPlayerName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [teamId, setTeamId] = useState(matchTeams[0]?.id || '');
  const [cardType, setCardType] = useState<CardType>('Yellow');
  const [minute, setMinute] = useState(45);
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(() => selectedMatch?.date || offsetDateStr(0));

  useEffect(() => {
    if (!open) return;
    const nextMatchId = defaultMatchId || compMatches[0]?.id || '';
    setMatchId(nextMatchId);
    const targetMatch = compMatches.find((m) => m.id === nextMatchId);
    if (targetMatch) {
      setTeamId(targetMatch.homeTeamId);
      setDate(targetMatch.date);
    }
    setPlayerName('');
    setJerseyNumber('');
    setCardType('Yellow');
    setMinute(45);
    setReason('');
  }, [open, defaultMatchId, competitionId]);

  const handleMatchChange = (nextMatchId: string) => {
    setMatchId(nextMatchId);
    const targetMatch = compMatches.find((m) => m.id === nextMatchId);
    if (targetMatch) {
      setDate(targetMatch.date);
      if (teamId !== targetMatch.homeTeamId && teamId !== targetMatch.awayTeamId) {
        setTeamId(targetMatch.homeTeamId);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !teamId || !matchId) return;
    addDisciplinary({
      competitionId,
      playerName: playerName.trim(),
      jerseyNumber: jerseyNumber.trim() || undefined,
      teamId,
      matchId,
      cardType,
      minute: Math.max(1, Math.min(120, minute)),
      reason: reason.trim() || undefined,
      date,
    });
    setPlayerName('');
    setJerseyNumber('');
    setReason('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Disciplinary Card"
      subtitle="Logged cards appear immediately under the player's team in Matches & Results and on the Public Website."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Player Name *
            </label>
            <input
              type="text"
              required
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Player full name"
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Jersey # (Optional)
            </label>
            <input
              type="text"
              value={jerseyNumber}
              onChange={(e) => setJerseyNumber(e.target.value)}
              placeholder="e.g. 10"
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Match *
            </label>
            <select
              value={matchId}
              onChange={(e) => handleMatchChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            >
              {compMatches.map((m) => {
                const h = teams.find((t) => t.id === m.homeTeamId)?.name || 'Home';
                const a = teams.find((t) => t.id === m.awayTeamId)?.name || 'Away';
                return (
                  <option key={m.id} value={m.id}>
                    {h} vs {a} ({m.date})
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Assigned Team *
            </label>
            <select
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            >
              {matchTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Card Type
            </label>
            <select
              value={cardType}
              onChange={(e) => setCardType(e.target.value as CardType)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            >
              <option value="Yellow">Yellow Card</option>
              <option value="Red">Red Card</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Minute Received
            </label>
            <input
              type="number"
              min={1}
              max={120}
              value={minute}
              onChange={(e) => setMinute(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Reason (Optional)
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Reckless tackle"
            className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-[#DCE3EB]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
          >
            Record Card
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const AnnouncementFormModal: React.FC<{
  open: boolean;
  onClose: () => void;
  editing: Announcement | null;
  competitionId: string;
  authorName: string;
}> = ({ open, onClose, editing, competitionId, authorName }) => {
  const { saveAnnouncement } = useRclms();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('Matchday');
  const [content, setContent] = useState('');
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    if (editing) {
      setTitle(editing.title);
      setCategory(editing.category);
      setContent(editing.content);
    } else {
      setTitle('');
      setCategory('Matchday');
      setContent('');
    }
    setPreviewMode(false);
  }, [editing, open]);

  const submitWithStatus = (status: 'Draft' | 'Published') => {
    if (!title.trim() || !content.trim()) return;
    saveAnnouncement({
      id: editing?.id,
      competitionId,
      title: title.trim(),
      category,
      content: content.trim(),
      status,
      authorName,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Announcement' : 'Compose Public Announcement'}
      subtitle="All published announcements appear immediately on the Public League Website."
    >
      <div className="space-y-4">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className="text-xs font-semibold text-[#0F5132] hover:underline"
          >
            {previewMode ? 'Back to Editor' : 'Preview Public Card'}
          </button>
        </div>

        {previewMode ? (
          <div className="bg-[#F6F8FA] border border-[#DCE3EB] rounded-lg p-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-[#475569]">
              <span className="font-semibold text-[#0F5132]">{category}</span>
              <StatusBadge status="Published" compact />
            </div>
            <h3 className="text-base font-display font-bold text-[#0B192C]">
              {title || 'Announcement Headline'}
            </h3>
            <p className="text-sm text-[#334155] leading-relaxed">
              {content || 'Announcement message preview...'}
            </p>
            <p className="text-xs text-[#64748B] pt-2">Issued by {authorName}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Announcement Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Clear notice headline"
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as AnnouncementCategory)
                }
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              >
                <option value="Competition Opening">Competition Opening</option>
                <option value="Registration Deadline">Registration Deadline</option>
                <option value="League Regulations">League Regulations</option>
                <option value="Matchday">Matchday</option>
                <option value="League Decision">League Decision</option>
                <option value="Fixture Change">Fixture Change</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Notice Details *
              </label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write the official notice for teams, coaches, and supporters..."
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-4 border-t border-[#DCE3EB]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => submitWithStatus('Draft')}
            className="px-3.5 py-2 text-xs font-semibold text-[#0B192C] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => submitWithStatus('Published')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
          >
            Confirm & Publish
          </button>
        </div>
      </div>
    </Modal>
  );
};
