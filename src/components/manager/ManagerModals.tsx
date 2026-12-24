'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Award, CheckCircle2, LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { Modal, StatusBadge, TeamCrest } from '@/components/shared/ui';
import {
  CheckField, CheckList, FormActions, FormError, NumberField, primaryButton, secondaryButton, SelectField,
  TextAreaField, TextField, useForm,
} from '@/components/shared/form';
import { useLeague } from '@/context/LeagueContext';
import { localDate, offsetDateStr, toKickoffInstant } from '@/domain/dates';
import { formatSquadEntry, parseSquadEntries } from '@/domain/squad';
import { DIVISIONS } from '@/domain/standings';
import { api, messageOf } from '@/lib/api';
import type {
  Announcement, AnnouncementCategory, CardType, CoachRecord, Competition, ConflictCheckResult, Division, Fixture,
  GoalScorer, MatchStage, MatchStatus, Team, TeamSquadNumbers, TeamStatus,
} from '@/types/league';

// Every form is mounted when it opens, so its fields start from the record being edited.

const toOptions = (list: { id: string; name: string }[]) => list.map((item) => ({ value: item.id, label: item.name }));

const POSITIONS: { key: keyof TeamSquadNumbers; label: string; placeholder: string; badge: string }[] = [
  { key: 'goalkeepers', label: 'Goalkeepers', placeholder: 'e.g. Ahmed Ali, Hassan Nur or 1, 13', badge: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]' },
  { key: 'defenders', label: 'Defenders', placeholder: 'e.g. #2 Muse Warsame, #4 Abdi Farah', badge: 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]' },
  { key: 'midfielders', label: 'Midfielders', placeholder: 'e.g. #6 Ismail Omar, #10 Saacid Elmi', badge: 'bg-[#E8F5EE] text-[#0F5132] border-[#B7DFC8]' },
  { key: 'attackers', label: 'Attackers', placeholder: 'e.g. #9 Yassin Omar, #11 Salman Jama', badge: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]' },
];

export const TeamFormModal: React.FC<{ onClose: () => void; editingTeam: Team | null; competition: Competition }> = ({
  onClose, editingTeam: team, competition,
}) => {
  const { districts, settings, save } = useLeague();
  const form = useForm(onClose);
  const competitionDistricts = districts.filter(
    (d) => competition.districtIds.length === 0 || competition.districtIds.includes(d.id) || d.id === team?.districtId
  );

  const [name, setName] = useState(team?.name ?? '');
  const [shortCode, setShortCode] = useState(team?.shortCode ?? '');
  const [logoPrimary, setLogoPrimary] = useState(team?.logoPrimary ?? '#0f5132');
  const [logoSecondary, setLogoSecondary] = useState(team?.logoSecondary ?? '#ffffff');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [districtId, setDistrictId] = useState(team?.districtId ?? competitionDistricts[0]?.id ?? '');
  const [division, setDivision] = useState<Division>(team?.division ?? 'Division 1');
  const [headCoachName, setHeadCoachName] = useState(team?.headCoachName ?? '');
  const [headCoachPhone, setHeadCoachPhone] = useState(team?.headCoachPhone ?? '');
  const [assistantCoachName, setAssistantCoachName] = useState(team?.assistantCoachName ?? '');
  const [totalPlayers, setTotalPlayers] = useState(team?.totalPlayers ?? 22);
  const [registrationDate, setRegistrationDate] = useState(team?.registrationDate ?? offsetDateStr(0));
  const [status, setStatus] = useState<TeamStatus>(team?.status ?? 'Pending');
  const [squadText, setSquadText] = useState(() =>
    Object.fromEntries(POSITIONS.map((p) => [p.key, team?.squadNumbers?.[p.key].join(', ') ?? '']))
  );
  // Set once the team exists, so that trying again after a failed logo upload does not register it twice.
  const [savedId, setSavedId] = useState(team?.id);

  const squad = useMemo(
    () => Object.fromEntries(POSITIONS.map((p) => [p.key, parseSquadEntries(squadText[p.key])])) as unknown as TeamSquadNumbers,
    [squadText]
  );
  const listed = Object.values(squad).flat() as string[];
  const duplicates = listed.filter((entry, i) => listed.findIndex((e) => e.toLowerCase() === entry.toLowerCase()) !== i);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (duplicates.length > 0) {
      form.setError(`Each player can be listed in one position only: ${duplicates.map(formatSquadEntry).join(', ')}.`);
      return;
    }
    if (listed.length > totalPlayers) {
      form.setError(`You listed ${listed.length} players, but the total is ${totalPlayers}. Correct one of them.`);
      return;
    }
    const body = {
      competitionId: competition.id, districtId, name, shortCode, logoPrimary, logoSecondary, division,
      headCoachName, headCoachPhone, assistantCoachName, totalPlayers, squad: listed.length ? squad : null,
      registrationDate, status,
    };
    form.submit(() =>
      save(
        async () => {
          const { id } = savedId
            ? await api<{ id: string }>('PUT', `/teams/${savedId}`, body)
            : await api<{ id: string }>('POST', '/teams', body);
          setSavedId(id);
          if (logoFile) {
            const upload = new FormData();
            upload.set('logo', logoFile);
            await api('PUT', `/teams/${id}/logo`, upload);
          } else if (removeLogo) {
            await api('DELETE', `/teams/${id}/logo`);
          }
        },
        team ? 'Team updated' : 'Team registered',
        name
      )
    );
  };

  return (
    <Modal open onClose={onClose} title={team ? 'Edit Team Registration' : 'Register New Team'} subtitle={competition.name} maxWidth="max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <TextField label="Team Name *" required value={name} onChange={setName} placeholder="e.g. Al-Badr United FC" className="sm:col-span-2" />
          <TextField label="Club Code *" required maxLength={3} pattern="[A-Za-z0-9]{2,3}" title="2 or 3 letters or numbers" value={shortCode} onChange={(v) => setShortCode(v.toUpperCase())} placeholder="BAD" />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <SelectField label="Division *" value={division} onChange={setDivision} options={DIVISIONS} />
          <SelectField label="District *" required value={districtId} onChange={setDistrictId} options={toOptions(competitionDistricts)} />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label="Head Coach Full Name *" required value={headCoachName} onChange={setHeadCoachName} />
          <TextField label="Head Coach Phone Number *" required type="tel" value={headCoachPhone} onChange={setHeadCoachPhone} placeholder="+252 63 ..." />
          <TextField label="Assistant Coach (Optional)" value={assistantCoachName} onChange={setAssistantCoachName} />
          <NumberField
            label="Total Registered Players *" value={totalPlayers} onChange={setTotalPlayers}
            min={settings.minPlayersPerTeam} max={settings.maxPlayersPerTeam}
            hint={`Between ${settings.minPlayersPerTeam} and ${settings.maxPlayersPerTeam}. This is the official squad size.`}
          />
          <TextField label="Registration Date *" required type="date" value={registrationDate} onChange={setRegistrationDate} />
          <SelectField label="Registration Status" value={status} onChange={setStatus} options={['Pending', 'Approved', 'Rejected']} />
        </div>

        <fieldset className="rounded-xl border border-[#DCE3EB] p-4 space-y-3">
          <legend className="px-1 text-xs font-semibold text-[#0B192C]">Team Logo</legend>
          <div className="flex flex-wrap items-end gap-4">
            <TeamCrest
              team={{ name: name || 'Team', shortCode: shortCode || 'FC', logoPrimary, logoSecondary, logoUrl: logoFile || removeLogo ? undefined : team?.logoUrl }}
              size="lg"
            />
            <TextField label="Crest Colour" type="color" value={logoPrimary} onChange={setLogoPrimary} className="w-24" />
            <TextField label="Trim Colour" type="color" value={logoSecondary} onChange={setLogoSecondary} className="w-24" />
            <label className="block text-xs flex-1 min-w-52">
              <span className="block font-medium text-[#334155] mb-1">Logo Image (Optional)</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  const tooLarge = Boolean(file && file.size > 1024 * 1024);
                  form.setError(tooLarge ? 'The logo can be at most 1 MB.' : '');
                  if (tooLarge) e.target.value = '';
                  setLogoFile(tooLarge ? null : file);
                }}
                className="w-full text-xs file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-[#E8F5EE] file:text-[#0F5132] file:font-semibold"
              />
              <span className="block mt-1 text-[11px] text-[#5B6B80]">PNG, JPEG or WebP, up to 1 MB. Without an image, the crest is shown.</span>
            </label>
          </div>
          {team?.logoUrl && !logoFile && <CheckField label="Remove the current logo" checked={removeLogo} onChange={setRemoveLogo} />}
        </fieldset>

        <details className="rounded-xl border border-[#DCE3EB] bg-[#F8FAFC] p-4" open={listed.length > 0}>
          <summary className="text-xs font-semibold text-[#0B192C] cursor-pointer">
            Squad by Position (Optional) · {listed.length} listed
          </summary>
          <p className="mt-2 text-[11px] text-[#5B6B80]">
            Names, jersey numbers or both, separated by commas or new lines. The list is shown publicly.
          </p>
          <div className="mt-3 grid sm:grid-cols-2 gap-3">
            {POSITIONS.map((p) => (
              <div key={p.key} className="space-y-2">
                <TextAreaField
                  label={`${p.label} (${squad[p.key].length})`} rows={2} value={squadText[p.key]} placeholder={p.placeholder}
                  onChange={(value) => setSquadText((all) => ({ ...all, [p.key]: value }))}
                />
                <div className="flex flex-wrap gap-1">
                  {squad[p.key].map((entry) => (
                    <span key={entry} className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${p.badge}`}>
                      {formatSquadEntry(entry)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>

        <FormActions onCancel={onClose} submitLabel={team ? 'Save Team Changes' : 'Register Team'} pending={form.pending} error={form.error} />
      </form>
    </Modal>
  );
};

export const CoachFormModal: React.FC<{ onClose: () => void; editingCoach: CoachRecord | null; competitionId: string }> = ({
  onClose, editingCoach: coach, competitionId,
}) => {
  const { teams, save } = useLeague();
  const form = useForm(onClose);
  const compTeams = teams.filter((t) => t.competitionId === competitionId);

  const [fullName, setFullName] = useState(coach?.fullName ?? '');
  const [phone, setPhone] = useState(coach?.phone ?? '');
  const [email, setEmail] = useState(coach?.email ?? '');
  const [teamId, setTeamId] = useState(coach?.teamId ?? compTeams[0]?.id ?? '');
  // Registering a team already records its head coach.
  const [role, setRole] = useState<CoachRecord['role']>(coach?.role ?? 'Assistant Coach');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = { fullName, phone, email, teamId, role };
    form.submit(() =>
      save(
        () => (coach ? api('PUT', `/coaches/${coach.id}`, body) : api('POST', '/coaches', body)),
        coach ? 'Coach record updated' : 'Coach record added', fullName
      )
    );
  };

  return (
    <Modal
      open onClose={onClose} title={coach ? 'Edit Coach Record' : 'Add Coach Record'}
      subtitle="Administrative directory only. Coaches do not receive a login."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField label="Full Name *" required value={fullName} onChange={setFullName} />
        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label={role === 'Head Coach' ? 'Phone Number *' : 'Phone Number'} required={role === 'Head Coach'} type="tel" value={phone} onChange={setPhone} />
          <TextField label="Email (Optional)" type="email" value={email} onChange={setEmail} />
          <SelectField label="Assigned Team *" required value={teamId} onChange={setTeamId} options={toOptions(compTeams)} />
          <SelectField
            label="Coaching Role" value={role} onChange={setRole} options={['Head Coach', 'Assistant Coach']}
            disabled={coach?.role === 'Head Coach'}
            hint={coach?.role === 'Head Coach' ? 'Every team needs a head coach. Change the name to replace this person.' : undefined}
          />
        </div>
        <FormActions onCancel={onClose} submitLabel="Save Coach Record" pending={form.pending} error={form.error} />
      </form>
    </Modal>
  );
};

type ConflictState = { key: string; result?: ConflictCheckResult; error?: string };

/** Asks the server about clashes shortly after the last change, so the check covers every competition. */
function useConflictCheck(input: Record<string, string | undefined> | null) {
  const key = input ? JSON.stringify(input) : '';
  const [state, setState] = useState<ConflictState>({ key: '' });
  useEffect(() => {
    if (!key) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      try {
        const result = await api<ConflictCheckResult>('POST', '/fixtures/conflicts', JSON.parse(key));
        if (current) setState({ key, result });
      } catch (error) {
        if (current) setState({ key, error: messageOf(error) });
      }
    }, 350);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [key]);
  return { checking: Boolean(key) && state.key !== key, ...(state.key === key ? state : { result: undefined, error: undefined }) };
}

const STAGES: Record<Competition['format'], MatchStage[]> = {
  'Round-Robin': ['Round-Robin'],
  Knockout: ['Knockout'],
  'Group + Knockout': ['Group Stage', 'Knockout'],
};

const LINEUP_SIDES = ['home', 'away'] as const;

export const FixtureScheduleModal: React.FC<{ onClose: () => void; editingFixture: Fixture | null; competition: Competition }> = ({
  onClose, editingFixture: fixture, competition,
}) => {
  const { teams, stadiums, settings, save } = useLeague();
  const form = useForm(onClose);
  const compTeams = teams.filter((t) => t.competitionId === competition.id && (t.status === 'Approved' || fixture));

  const [round, setRound] = useState(fixture?.round ?? 'Matchday 1');
  const [stage, setStage] = useState<MatchStage>(fixture?.stage ?? STAGES[competition.format][0]);
  const [homeTeamId, setHomeTeamId] = useState(fixture?.homeTeamId ?? compTeams[0]?.id ?? '');
  const [awayTeamId, setAwayTeamId] = useState(fixture?.awayTeamId ?? compTeams[1]?.id ?? '');
  const [stadiumId, setStadiumId] = useState(
    fixture?.stadiumId ?? stadiums.find((s) => s.status === 'Operational')?.id ?? stadiums[0]?.id ?? ''
  );
  const [date, setDate] = useState(fixture?.date ?? offsetDateStr(1));
  const [kickoffTime, setKickoffTime] = useState(fixture?.kickoffTime ?? '20:30');
  const [status, setStatus] = useState<MatchStatus>(fixture?.status ?? 'Scheduled');
  const [referee, setReferee] = useState(fixture?.referee ?? '');
  const [changeReason, setChangeReason] = useState(fixture?.changeReason ?? '');
  const [publishAnnouncement, setPublishAnnouncement] = useState(settings.autoPublishFixtureChanges);
  const [lineup, setLineup] = useState({
    homeFormation: fixture?.lineup?.homeFormation ?? '',
    awayFormation: fixture?.lineup?.awayFormation ?? '',
    homeStarters: fixture?.lineup?.homeStarters.join(', ') ?? '',
    awayStarters: fixture?.lineup?.awayStarters.join(', ') ?? '',
    homeSubstitutes: fixture?.lineup?.homeSubstitutes?.join(', ') ?? '',
    awaySubstitutes: fixture?.lineup?.awaySubstitutes?.join(', ') ?? '',
  });

  const sameTeam = Boolean(homeTeamId) && homeTeamId === awayTeamId;
  const isOff = status === 'Postponed' || status === 'Cancelled';
  const complete = homeTeamId && awayTeamId && stadiumId && date && kickoffTime;
  const conflict = useConflictCheck(
    complete && !sameTeam && !isOff ? { fixtureId: fixture?.id, homeTeamId, awayTeamId, stadiumId, date, kickoffTime } : null
  );
  const clash = conflict.result?.hasConflict ? conflict.result : null;
  const blocked = sameTeam || conflict.checking || Boolean(clash);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked) return;
    const hasLineup = Object.values(lineup).some((text) => text.trim());
    const schedule = {
      stadiumId, date, kickoffTime, status, referee,
      lineup: hasLineup
        ? {
            homeFormation: lineup.homeFormation, awayFormation: lineup.awayFormation,
            homeStarters: parseSquadEntries(lineup.homeStarters), awayStarters: parseSquadEntries(lineup.awayStarters),
            homeSubstitutes: parseSquadEntries(lineup.homeSubstitutes), awaySubstitutes: parseSquadEntries(lineup.awaySubstitutes),
          }
        : null,
    };
    form.submit(() =>
      save(
        () =>
          fixture
            ? api('PUT', `/fixtures/${fixture.id}`, { ...schedule, changeReason, publishAnnouncement })
            : api('POST', '/fixtures', { ...schedule, competitionId: competition.id, round, stage, homeTeamId, awayTeamId }),
        fixture ? 'Fixture updated' : 'Fixture created'
      )
    );
  };

  return (
    <Modal
      open onClose={onClose} title={fixture ? 'Reschedule / Update Fixture' : 'Create Match Fixture'}
      subtitle="Kickoff times are Hargeisa time. Overlapping team or stadium bookings are blocked." maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <SelectField label="Home Team *" required disabled={Boolean(fixture)} value={homeTeamId} onChange={setHomeTeamId} options={toOptions(compTeams)} />
          <SelectField label="Away Team *" required disabled={Boolean(fixture)} value={awayTeamId} onChange={setAwayTeamId} options={toOptions(compTeams)} />
          <TextField label="Competition Round *" required disabled={Boolean(fixture)} value={round} onChange={setRound} />
          <SelectField label="Stage" disabled={Boolean(fixture)} value={stage} onChange={setStage} options={fixture ? [fixture.stage] : STAGES[competition.format]} />
          <TextField label="Match Date *" required type="date" value={date} onChange={setDate} />
          <TextField label="Kickoff Time *" required type="time" value={kickoffTime} onChange={setKickoffTime} />
          <SelectField
            label="Assigned Stadium *" required value={stadiumId} onChange={setStadiumId}
            options={stadiums.map((s) => ({ value: s.id, label: s.status === 'Operational' ? s.name : `${s.name} (${s.status})` }))}
          />
          <SelectField
            label="Match Status" value={status} onChange={setStatus}
            options={fixture ? ['Scheduled', 'Upcoming', 'Live', 'Postponed', 'Cancelled'] : ['Scheduled', 'Upcoming', 'Live']}
            hint="A match becomes Played when you confirm its result."
          />
          <TextField label="Match Referee (Optional)" value={referee} onChange={setReferee} className="sm:col-span-2" />
        </div>

        {fixture && (
          <div className="space-y-3 pt-3 border-t border-[#EDF2F7]">
            <TextField
              label="Reason for the Change (Shown Publicly)" value={changeReason} onChange={setChangeReason}
              placeholder="e.g. Kickoff moved by 45 minutes due to a stadium lighting check"
            />
            <CheckField
              label="Publish a public Fixture Change announcement when the date, time, stadium or status changes"
              checked={publishAnnouncement} onChange={setPublishAnnouncement}
            />
          </div>
        )}

        <details className="rounded-xl border border-[#DCE3EB] bg-[#F8FAFC] p-4" open={Boolean(fixture?.lineup)}>
          <summary className="text-xs font-semibold text-[#0B192C] cursor-pointer">Match Line-ups (Optional)</summary>
          <p className="mt-2 text-[11px] text-[#5B6B80]">Separate players with commas or new lines. Visitors see them before kickoff.</p>
          <div className="mt-3 grid sm:grid-cols-2 gap-4">
            {LINEUP_SIDES.map((side) => {
              const field = (part: 'Formation' | 'Starters' | 'Substitutes') => {
                const key = `${side}${part}` as keyof typeof lineup;
                return { value: lineup[key], onChange: (value: string) => setLineup((all) => ({ ...all, [key]: value })) };
              };
              const team = teams.find((t) => t.id === (side === 'home' ? homeTeamId : awayTeamId));
              return (
                <fieldset key={side} className="space-y-2.5 min-w-0">
                  <legend className="text-xs font-bold text-[#0B192C] mb-2">{team?.name ?? (side === 'home' ? 'Home Team' : 'Away Team')}</legend>
                  <TextField label="Formation" placeholder="e.g. 4-3-3" {...field('Formation')} />
                  <TextAreaField label={`Starting XI (${parseSquadEntries(field('Starters').value).length} of 11)`} rows={3} placeholder="#1 Ahmed Ali, #9 Yassin Omar" {...field('Starters')} />
                  <TextAreaField label={`Substitutes (${parseSquadEntries(field('Substitutes').value).length})`} rows={2} {...field('Substitutes')} />
                </fieldset>
              );
            })}
          </div>
        </details>

        <div aria-live="polite">
          {sameTeam && <FormError message="Home and away must be two different teams." />}
          {conflict.error && <FormError message={conflict.error} />}
          {conflict.checking && (
            <p className="p-3 rounded-lg bg-[#F8FAFC] border border-[#DCE3EB] text-xs text-[#475569] flex items-center gap-2">
              <LoaderCircle className="w-4 h-4 animate-spin" /> Checking for schedule conflicts…
            </p>
          )}
          {conflict.result && !clash && (
            <p className="p-3 rounded-lg bg-[#E8F5EE] border border-[#B7DFC8] text-xs text-[#0F5132] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> No team or stadium conflicts for {date} at {kickoffTime}.
            </p>
          )}
          {clash && (
            <div className="p-4 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] space-y-3 text-xs text-[#991B1B]">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Scheduling conflict: this fixture cannot be saved yet</p>
                  {[...clash.teamConflicts, ...clash.stadiumConflicts].map((message) => (
                    <p key={message}>{message}</p>
                  ))}
                </div>
              </div>
              {clash.suggestedSlots.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-medium">Free kickoff times on this day:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {clash.suggestedSlots.map((slot) => (
                      <button key={slot} type="button" onClick={() => setKickoffTime(slot)} className="px-2.5 py-1 rounded bg-white border border-[#FCA5A5] text-[#0B192C] font-mono-num font-semibold hover:border-[#0F5132]">
                        Use {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {clash.stadiumConflicts.length > 0 && clash.availableStadiumIds.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-medium">Stadiums free at {kickoffTime}:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {clash.availableStadiumIds.map((id) => (
                      <button key={id} type="button" onClick={() => setStadiumId(id)} className="px-2.5 py-1 rounded bg-white border border-[#FCA5A5] text-[#0B192C] font-medium hover:border-[#0F5132]">
                        {stadiums.find((s) => s.id === id)?.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <FormActions onCancel={onClose} submitLabel={fixture ? 'Save Schedule Update' : 'Create Fixture'} pending={form.pending} blocked={blocked || !complete} error={form.error} />
      </form>
    </Modal>
  );
};

const FORMAT_HELP: Record<Competition['format'], string> = {
  'Round-Robin': 'Every approved team plays every other team once. Only missing matches are added.',
  Knockout: 'Draws the next round. Confirm all results of a round, then generate again for the following one.',
  'Group + Knockout':
    'First draws the groups and their matches. When every group result is confirmed, generate again: the top two of each group go through to the knockout rounds.',
};

export const AutoGenerateFixturesModal: React.FC<{ onClose: () => void; competition: Competition }> = ({ onClose, competition }) => {
  const { teams, stadiums, save } = useLeague();
  const form = useForm(onClose);
  const usable = stadiums.filter((s) => s.status === 'Operational');
  const [division, setDivision] = useState<'all' | Division>('all');
  const [startDate, setStartDate] = useState(offsetDateStr(2));
  const [times, setTimes] = useState(['19:30', '21:45']);
  const [stadiumIds, setStadiumIds] = useState(usable.map((s) => s.id));
  const [groupCount, setGroupCount] = useState(2);

  const approved = teams.filter(
    (t) => t.competitionId === competition.id && t.status === 'Approved' && (division === 'all' || t.division === division)
  );
  const drawsGroups = competition.format === 'Group + Knockout' && !approved.some((t) => t.groupName);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    form.submit(() =>
      save(
        () => api('POST', '/fixtures/generate', {
          competitionId: competition.id, division, startDate, kickoffTimes: times.filter(Boolean), stadiumIds, groupCount,
        }),
        'Fixtures generated', 'The new matches are on the schedule without conflicts.'
      )
    );
  };

  return (
    <Modal open onClose={onClose} title="Automatic Fixture Generator" subtitle={`${competition.name} · ${competition.format}`}>
      <form onSubmit={handleGenerate} className="space-y-4">
        <p className="p-3 bg-[#F8FAFC] border border-[#DCE3EB] rounded-lg text-xs text-[#475569] leading-relaxed">
          {FORMAT_HELP[competition.format]} <strong className="text-[#0B192C]">{approved.length} approved teams</strong> take part.
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          <SelectField label="Teams" value={division} onChange={setDivision} options={[{ value: 'all', label: 'All Divisions' }, ...DIVISIONS]} />
          <TextField label="First Match Day *" required type="date" min={offsetDateStr(0)} value={startDate} onChange={setStartDate} />
          {drawsGroups && <NumberField label="Number of Groups *" min={2} max={8} value={groupCount} onChange={setGroupCount} />}
        </div>
        <fieldset>
          <legend className="text-xs font-semibold text-[#0B192C] mb-2">Kickoff Times</legend>
          <div className="flex flex-wrap items-center gap-2">
            {times.map((time, i) => (
              <span key={i} className="inline-flex items-center gap-1 border border-[#DCE3EB] rounded-lg pl-2 pr-1 py-1">
                <input
                  type="time" required aria-label={`Kickoff time ${i + 1}`} value={time}
                  onChange={(e) => setTimes((all) => all.map((t, n) => (n === i ? e.target.value : t)))}
                  className="text-sm font-mono-num"
                />
                {times.length > 1 && (
                  <button type="button" aria-label={`Remove kickoff time ${i + 1}`} onClick={() => setTimes((all) => all.filter((_, n) => n !== i))} className="p-1 text-[#DC2626]">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </span>
            ))}
            {times.length < 6 && (
              <button type="button" onClick={() => setTimes((all) => [...all, '17:00'])} className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-[#0F5132]">
                <Plus className="w-3.5 h-3.5" /> Add time
              </button>
            )}
          </div>
        </fieldset>
        <CheckList
          label="Stadiums to Use" items={usable.map((s) => ({ id: s.id, label: s.name }))} selected={stadiumIds} onChange={setStadiumIds}
          empty="No stadium is operational. Ask the System Admin to update the stadiums."
        />
        <FormActions onCancel={onClose} submitLabel="Generate Conflict-Free Fixtures" pending={form.pending} blocked={stadiumIds.length === 0} error={form.error} />
      </form>
    </Modal>
  );
};

type ScorerRow = Omit<GoalScorer, 'id'> & { key: string };

export const MatchResultModal: React.FC<{ onClose: () => void; fixture: Fixture }> = ({ onClose, fixture }) => {
  const { teams, save } = useLeague();
  const form = useForm(onClose);
  const home = teams.find((t) => t.id === fixture.homeTeamId);
  const away = teams.find((t) => t.id === fixture.awayTeamId);
  const sides = [
    { value: fixture.homeTeamId, label: home?.name ?? 'Home Team' },
    { value: fixture.awayTeamId, label: away?.name ?? 'Away Team' },
  ];

  const [homeScore, setHomeScore] = useState(fixture.homeScore ?? 0);
  const [awayScore, setAwayScore] = useState(fixture.awayScore ?? 0);
  const [homePenalties, setHomePenalties] = useState(fixture.homePenalties ?? NaN);
  const [awayPenalties, setAwayPenalties] = useState(fixture.awayPenalties ?? NaN);
  const [referee, setReferee] = useState(fixture.referee ?? '');
  const [matchNotes, setMatchNotes] = useState(fixture.matchNotes ?? '');
  const [scorers, setScorers] = useState<ScorerRow[]>(fixture.goalScorers.map(({ id, ...g }) => ({ ...g, key: id })));
  const [scorerName, setScorerName] = useState('');
  const [scorerTeam, setScorerTeam] = useState(fixture.homeTeamId);
  const [scorerMinute, setScorerMinute] = useState(45);
  const [motmName, setMotmName] = useState(fixture.manOfTheMatch?.playerName ?? '');
  const [motmTeamId, setMotmTeamId] = useState(fixture.manOfTheMatch?.teamId ?? fixture.homeTeamId);
  const [motmJersey, setMotmJersey] = useState(fixture.manOfTheMatch?.jerseyNumber ?? '');
  const [now] = useState(() => Date.now());

  const kickedOff = Date.parse(toKickoffInstant(fixture.date, fixture.kickoffTime)) <= now;
  const needsPenalties = fixture.stage === 'Knockout' && homeScore === awayScore;
  const goalsOf = (teamId: string, list: ScorerRow[]) => list.filter((g) => g.teamId === teamId).length;

  /** The list with whatever is still in the entry row, so a typed name is never silently lost. */
  const withEntry = (): ScorerRow[] =>
    scorerName.trim()
      ? [...scorers, { key: `new-${scorers.length}-${scorerName}`, playerName: scorerName.trim(), teamId: scorerTeam, minute: scorerMinute }]
      : scorers;
  const addScorer = () => {
    setScorers(withEntry());
    setScorerName('');
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const list = withEntry();
    if (goalsOf(fixture.homeTeamId, list) > homeScore || goalsOf(fixture.awayTeamId, list) > awayScore) {
      form.setError('There are more goal scorers than goals for one of the teams.');
      return;
    }
    form.submit(() =>
      save(
        () => api('PUT', `/fixtures/${fixture.id}/result`, {
          homeScore, awayScore,
          homePenalties: needsPenalties ? homePenalties : null, awayPenalties: needsPenalties ? awayPenalties : null,
          goalScorers: list.map(({ playerName, teamId, minute }) => ({ playerName, teamId, minute })),
          motmName, motmTeamId, motmJersey, referee, matchNotes,
        }),
        'Result confirmed', `${sides[0].label} ${homeScore} - ${awayScore} ${sides[1].label}. Standings are up to date.`
      )
    );
  };

  return (
    <Modal
      open onClose={onClose} title={fixture.status === 'Played' ? 'Correct Match Result' : 'Record & Confirm Match Result'}
      subtitle={`${fixture.round} · ${fixture.date} at ${fixture.kickoffTime}`} maxWidth="max-w-2xl"
    >
      <form onSubmit={handleConfirm} className="space-y-5">
        {!kickedOff && <FormError message="This match has not kicked off yet. The result can be confirmed after kickoff." />}
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-4 bg-[#F8FAFC] border border-[#DCE3EB] rounded-lg p-4">
          <NumberField label={`${sides[0].label} (home)`} min={0} max={99} value={homeScore} onChange={setHomeScore} />
          <span className="font-mono-num text-lg font-bold text-[#5B6B80] pb-2">:</span>
          <NumberField label={`${sides[1].label} (away)`} min={0} max={99} value={awayScore} onChange={setAwayScore} />
          {needsPenalties && (
            <>
              <NumberField label="Penalties (home) *" min={0} max={99} value={homePenalties} onChange={setHomePenalties} />
              <span className="font-mono-num text-lg font-bold text-[#5B6B80] pb-2">:</span>
              <NumberField label="Penalties (away) *" min={0} max={99} value={awayPenalties} onChange={setAwayPenalties} />
            </>
          )}
        </div>

        <fieldset className="space-y-2.5">
          <legend className="text-xs font-semibold text-[#0B192C] mb-2">
            Goal Scorers · {goalsOf(fixture.homeTeamId, scorers)} of {homeScore || 0} home, {goalsOf(fixture.awayTeamId, scorers)} of {awayScore || 0} away
          </legend>
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
            <TextField
              label="Player Name" value={scorerName} onChange={setScorerName} className="col-span-2 sm:col-span-5"
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                addScorer();
              }}
            />
            <SelectField label="Team" value={scorerTeam} onChange={setScorerTeam} options={sides} className="col-span-2 sm:col-span-4" />
            <NumberField label="Minute" min={1} max={120} value={scorerMinute} onChange={setScorerMinute} className="sm:col-span-2" />
            <button type="button" onClick={addScorer} aria-label="Add goal scorer" className="h-9.5 rounded-lg bg-[#0B192C] text-white inline-flex items-center justify-center hover:bg-[#132844]">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          {scorers.length > 0 && (
            <ul className="border border-[#DCE3EB] rounded-lg divide-y divide-[#EDF2F7]">
              {scorers.map((g) => (
                <li key={g.key} className="px-3 py-2 flex items-center justify-between gap-3 text-xs">
                  <span>
                    <strong className="text-[#0B192C]">{g.playerName}</strong> · {sides.find((s) => s.value === g.teamId)?.label}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono-num font-bold text-[#0F5132]">{g.minute}&apos;</span>
                    <button
                      type="button" aria-label={`Remove ${g.playerName}, minute ${g.minute}`}
                      onClick={() => setScorers((all) => all.filter((x) => x.key !== g.key))} className="text-[#DC2626] hover:text-[#991B1B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        <fieldset className="rounded-lg border border-[#FDE68A] bg-[#FEF9C3]/40 p-3.5">
          <legend className="px-1 text-xs font-semibold text-[#92400E]">
            <Award className="w-4 h-4 text-[#D97706] inline mr-1" />Man of the Match (Optional)
          </legend>
          <div className="grid sm:grid-cols-12 gap-2">
            <TextField label="Player Name" value={motmName} onChange={setMotmName} className="sm:col-span-5" />
            <SelectField label="Team" value={motmTeamId} onChange={setMotmTeamId} options={sides} className="sm:col-span-5" />
            <TextField label="Jersey #" maxLength={3} value={motmJersey} onChange={setMotmJersey} className="sm:col-span-2" />
          </div>
        </fieldset>

        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label="Referee (Optional)" value={referee} onChange={setReferee} />
          <TextField label="Match Notes (Shown Publicly)" value={matchNotes} onChange={setMatchNotes} />
        </div>
        <FormActions onCancel={onClose} submitLabel="Confirm Final Result" pending={form.pending} blocked={!kickedOff} error={form.error} />
      </form>
    </Modal>
  );
};

export const DisciplinaryFormModal: React.FC<{ onClose: () => void; competitionId: string; defaultMatchId?: string }> = ({
  onClose, competitionId, defaultMatchId,
}) => {
  const { teams, fixtures, save } = useLeague();
  const form = useForm(onClose);
  const today = localDate(new Date());
  const matches = fixtures
    .filter((f) => f.competitionId === competitionId && (f.id === defaultMatchId || f.status === 'Live' || f.status === 'Played' || f.date <= today))
    .filter((f) => f.status !== 'Cancelled' && f.status !== 'Postponed')
    .sort((a, b) => `${b.date} ${b.kickoffTime}`.localeCompare(`${a.date} ${a.kickoffTime}`));

  const [matchId, setMatchId] = useState(defaultMatchId ?? matches[0]?.id ?? '');
  const match = matches.find((m) => m.id === matchId);
  const sides = teams.filter((t) => t.id === match?.homeTeamId || t.id === match?.awayTeamId);
  const [chosenTeam, setChosenTeam] = useState('');
  const teamId = sides.some((t) => t.id === chosenTeam) ? chosenTeam : (match?.homeTeamId ?? '');
  const [playerName, setPlayerName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [cardType, setCardType] = useState<CardType>('Yellow');
  const [minute, setMinute] = useState(45);
  const [reason, setReason] = useState('');
  const nameOf = (id: string) => teams.find((t) => t.id === id)?.name ?? 'Team';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!match) return;
    form.submit(() =>
      save(
        () => api('POST', '/cards', { competitionId, matchId, teamId, playerName, jerseyNumber, cardType, minute, reason, date: match.date }),
        `${cardType} card recorded`, `${playerName}, ${nameOf(teamId)}`
      )
    );
  };

  return (
    <Modal open onClose={onClose} title="Record Disciplinary Card" subtitle="The card appears in the match report and on the public website.">
      {matches.length === 0 ? (
        <p className="text-sm text-[#475569]">Cards can be recorded once a match has kicked off.</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <SelectField
            label="Match *" value={matchId} onChange={setMatchId}
            options={matches.map((m) => ({ value: m.id, label: `${nameOf(m.homeTeamId)} vs ${nameOf(m.awayTeamId)} (${m.date})` }))}
          />
          <div className="grid sm:grid-cols-3 gap-3">
            <TextField label="Player Name *" required value={playerName} onChange={setPlayerName} className="sm:col-span-2" />
            <TextField label="Jersey # (Optional)" maxLength={3} value={jerseyNumber} onChange={setJerseyNumber} />
            <SelectField label="Team *" value={teamId} onChange={setChosenTeam} options={toOptions(sides)} />
            <SelectField label="Card" value={cardType} onChange={setCardType} options={[{ value: 'Yellow', label: 'Yellow Card' }, { value: 'Red', label: 'Red Card' }]} />
            <NumberField label="Minute *" min={1} max={120} value={minute} onChange={setMinute} />
          </div>
          <TextField label="Reason (Optional)" value={reason} onChange={setReason} placeholder="e.g. Reckless tackle" />
          <FormActions onCancel={onClose} submitLabel="Record Card" pending={form.pending} error={form.error} />
        </form>
      )}
    </Modal>
  );
};

const CATEGORIES: AnnouncementCategory[] = [
  'Competition Opening', 'Registration Deadline', 'League Regulations', 'Matchday', 'League Decision', 'Fixture Change', 'Emergency',
];

export const AnnouncementFormModal: React.FC<{ onClose: () => void; editing: Announcement | null; competitionId: string }> = ({
  onClose, editing, competitionId,
}) => {
  const { save, user } = useLeague();
  const form = useForm(onClose);
  const [title, setTitle] = useState(editing?.title ?? '');
  const [category, setCategory] = useState<AnnouncementCategory>(editing?.category ?? 'Matchday');
  const [content, setContent] = useState(editing?.content ?? '');
  const [preview, setPreview] = useState(false);
  const isPublic = editing?.status === 'Published';

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const pressed = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status = pressed?.value === 'Draft' ? 'Draft' : 'Published';
    const body = { competitionId, title, category, content, status };
    form.submit(() =>
      save(
        () => (editing ? api('PUT', `/announcements/${editing.id}`, body) : api('POST', '/announcements', body)),
        status === 'Published' ? 'Announcement published' : 'Draft saved', title
      )
    );
  };

  return (
    <Modal
      open onClose={onClose} title={editing ? 'Edit Announcement' : 'Compose Public Announcement'}
      subtitle="Published announcements appear on the public website right away."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex justify-end">
          <button type="button" onClick={() => setPreview((p) => !p)} className="text-xs font-semibold text-[#0F5132] hover:underline">
            {preview ? 'Back to Editor' : 'Preview Public Card'}
          </button>
        </div>
        {preview ? (
          <div className="bg-[#F6F8FA] border border-[#DCE3EB] rounded-lg p-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0F5132]">{category}</span>
              <StatusBadge status="Published" compact />
            </div>
            <h3 className="text-base font-display font-bold text-[#0B192C]">{title || 'Announcement headline'}</h3>
            <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line">{content || 'Your notice appears here.'}</p>
            <p className="text-xs text-[#5B6B80] pt-2">Issued by {editing?.authorName ?? user.fullName}</p>
          </div>
        ) : (
          <>
            <TextField label="Announcement Title *" required minLength={3} maxLength={200} value={title} onChange={setTitle} />
            <SelectField label="Category" value={category} onChange={setCategory} options={CATEGORIES} />
            <TextAreaField label="Notice Details *" required minLength={3} maxLength={5000} rows={5} value={content} onChange={setContent} />
          </>
        )}
        <div className="space-y-3 pt-4 border-t border-[#DCE3EB]">
          <FormError message={form.error} />
          <div className="flex flex-wrap justify-end gap-2.5">
            <button type="button" onClick={onClose} className={secondaryButton}>Cancel</button>
            <button type="submit" value="Draft" disabled={form.pending} className={`${secondaryButton} bg-[#F1F5F9]`}>
              {isPublic ? 'Unpublish to Draft' : 'Save Draft'}
            </button>
            <button type="submit" value="Published" disabled={form.pending} className={primaryButton}>
              {form.pending ? 'Saving…' : isPublic ? 'Save Changes' : 'Publish'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
