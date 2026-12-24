'use client';

import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { Modal } from '@/components/shared/ui';
import {
  CheckField, CheckList, FormActions, NumberField, primaryButton, SelectField, TextAreaField, TextField, useForm,
} from '@/components/shared/form';
import { useLeague } from '@/context/LeagueContext';
import { offsetDateStr } from '@/domain/dates';
import { api } from '@/lib/api';
import type {
  AccountStatus, Competition, CompetitionFormat, CompetitionStatus, District, LeagueManager, Stadium, StadiumContact, StadiumStatus,
} from '@/types/league';

// Every form is mounted when it opens, so its fields start from the record being edited.

const ACCOUNT_STATUSES: AccountStatus[] = ['Active', 'Suspended', 'Inactive'];
const named = (list: { id: string; name: string }[]) => list.map(({ id, name }) => ({ id, label: name }));

export const ManagerFormModal: React.FC<{ onClose: () => void; editing: LeagueManager | null }> = ({ onClose, editing }) => {
  const { districts, competitions, save } = useLeague();
  const [created, setCreated] = useState(false);
  const form = useForm(() => (editing ? onClose() : setCreated(true)));

  const [fullName, setFullName] = useState(editing?.fullName ?? '');
  const [email, setEmail] = useState(editing?.email ?? '');
  const [phone, setPhone] = useState(editing?.phone ?? '');
  const [status, setStatus] = useState<AccountStatus>(editing?.status ?? 'Active');
  const [districtIds, setDistrictIds] = useState(editing?.assignedDistrictIds ?? []);
  const [competitionIds, setCompetitionIds] = useState(editing?.assignedCompetitionIds ?? []);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== repeat) {
      form.setError('The two passwords are not the same.');
      return;
    }
    const body = { fullName, email, phone, status, districtIds, competitionIds, password };
    form.submit(() =>
      save(
        () => (editing ? api('PUT', `/admin/managers/${editing.id}`, body) : api('POST', '/admin/managers', body)),
        editing ? 'League Manager updated' : 'League Manager registered', fullName
      )
    );
  };

  if (created) {
    return (
      <Modal open onClose={onClose} title="League Manager Account Created" subtitle="The password is not shown again. Pass it on privately.">
        <div className="p-4 rounded-xl bg-[#E8F5EE] border border-[#A7F3D0] flex items-start gap-3 text-xs text-[#0A3622]">
          <CheckCircle2 className="w-5 h-5 text-[#0F5132] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-display font-bold text-[#0F5132]">{fullName} can sign in</p>
            <p>Login: <strong className="font-mono-num">{email.trim().toLowerCase()}</strong></p>
            <p>
              Competitions:{' '}
              {competitions.filter((c) => competitionIds.includes(c.id)).map((c) => c.name).join(', ') || 'none assigned yet'} · Status: {status}
            </p>
          </div>
        </div>
        <div className="flex justify-end pt-5">
          <button type="button" onClick={onClose} className={primaryButton}>Done</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open onClose={onClose} maxWidth="max-w-2xl" title={editing ? 'Edit League Manager & Assignments' : 'Register League Manager'}
      subtitle="Account details, access credentials and competition assignment."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label="Full Name *" required value={fullName} onChange={setFullName} />
          <TextField label="Username / Official Email *" required type="email" value={email} onChange={setEmail} />
          <TextField label="Phone Number" type="tel" value={phone} onChange={setPhone} placeholder="+252 63 ..." />
          <SelectField label="Account Status" value={status} onChange={setStatus} options={ACCOUNT_STATUSES} />
        </div>
        <fieldset className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3EB]">
          <legend className="px-1 text-xs font-semibold text-[#0B192C]">
            <KeyRound className="w-3.5 h-3.5 text-[#0F5132] inline mr-1" />
            {editing ? 'Set New Password (Optional)' : 'Initial Password'}
          </legend>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField
              label={editing ? 'New Password' : 'Password *'} type={showPassword ? 'text' : 'password'} autoComplete="new-password"
              required={!editing} minLength={8} value={password} onChange={setPassword}
              hint={editing ? 'Leave empty to keep the current password.' : 'At least 8 characters, with letters and numbers.'}
            />
            <TextField
              label="Repeat Password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
              required={!editing || Boolean(password)} value={repeat} onChange={setRepeat}
            />
          </div>
          <button type="button" onClick={() => setShowPassword((v) => !v)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0B192C]">
            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPassword ? 'Hide passwords' : 'Show passwords'}
          </button>
        </fieldset>
        <div className="grid sm:grid-cols-2 gap-4">
          <CheckList
            label="Assigned Competitions" items={competitions.map((c) => ({ id: c.id, label: `${c.name} (${c.season})` }))}
            selected={competitionIds} onChange={setCompetitionIds} empty="Create a competition first, then assign it here."
          />
          <CheckList label="Assigned Districts" items={named(districts)} selected={districtIds} onChange={setDistrictIds} />
        </div>
        <p className="text-[11px] text-[#5B6B80]">The League Manager can only open and change the competitions ticked here.</p>
        <FormActions onCancel={onClose} submitLabel={editing ? 'Save Changes' : 'Register League Manager'} pending={form.pending} error={form.error} />
      </form>
    </Modal>
  );
};

export const StadiumFormModal: React.FC<{ onClose: () => void; editing: Stadium | null; contact: StadiumContact | null }> = ({
  onClose, editing, contact,
}) => {
  const { districts, save } = useLeague();
  const form = useForm(onClose);
  const [name, setName] = useState(editing?.name ?? '');
  const [districtId, setDistrictId] = useState(editing?.districtId ?? districts[0]?.id ?? '');
  const [location, setLocation] = useState(editing?.location ?? '');
  const [capacity, setCapacity] = useState(editing?.capacity ?? 8000);
  const [surface, setSurface] = useState<Stadium['surface']>(editing?.surface ?? 'FIFA Pro Turf');
  const [floodlights, setFloodlights] = useState(editing?.floodlights ?? true);
  const [status, setStatus] = useState<StadiumStatus>(editing?.status ?? 'Operational');
  const [contactName, setContactName] = useState(contact?.fullName ?? '');
  const [contactEmail, setContactEmail] = useState(contact?.email ?? '');
  const [contactPhone, setContactPhone] = useState(contact?.phone ?? '');
  const [contactStatus, setContactStatus] = useState<AccountStatus>(contact?.status ?? 'Active');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() && (contactEmail.trim() || contactPhone.trim())) {
      form.setError('Enter the name of the stadium administrator.');
      return;
    }
    const body = {
      stadium: { name, districtId, location, capacity, surface, floodlights, status },
      contact: contactName.trim() ? { fullName: contactName, email: contactEmail, phone: contactPhone, status: contactStatus } : null,
    };
    form.submit(() =>
      save(
        () => (editing ? api('PUT', `/admin/stadiums/${editing.id}`, body) : api('POST', '/admin/stadiums', body)),
        editing ? 'Stadium updated' : 'Stadium registered', name
      )
    );
  };

  return (
    <Modal open onClose={onClose} maxWidth="max-w-2xl" title={editing ? 'Edit Stadium' : 'Register Stadium'} subtitle="Venue details and the person responsible for it.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label="Stadium Name *" required value={name} onChange={setName} />
          <SelectField label="District *" required value={districtId} onChange={setDistrictId} options={districts.map((d) => ({ value: d.id, label: d.name }))} />
          <TextField label="Location / Address" value={location} onChange={setLocation} />
          <NumberField label="Capacity" min={0} max={200000} value={capacity} onChange={setCapacity} />
          <SelectField label="Pitch Surface" value={surface} onChange={setSurface} options={['Natural Turf', 'Hybrid Grass', 'FIFA Pro Turf']} />
          <SelectField label="Stadium Status" value={status} onChange={setStatus} options={['Operational', 'Maintenance', 'Reserved']} hint="Matches cannot be scheduled at a stadium under maintenance." />
          <CheckField label="Floodlights installed" checked={floodlights} onChange={setFloodlights} />
        </div>
        <fieldset className="pt-1 space-y-3">
          <legend className="text-xs font-semibold text-[#0B192C]">Stadium Administrator (Optional)</legend>
          <p className="text-[11px] text-[#5B6B80]">A contact record only. Stadium administrators do not have a login.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Full Name" value={contactName} onChange={setContactName} />
            <TextField label="Email" type="email" value={contactEmail} onChange={setContactEmail} />
            <TextField label="Phone Number" type="tel" value={contactPhone} onChange={setContactPhone} />
            <SelectField label="Record Status" value={contactStatus} onChange={setContactStatus} options={ACCOUNT_STATUSES} />
          </div>
        </fieldset>
        <FormActions onCancel={onClose} submitLabel="Save Stadium" pending={form.pending} error={form.error} />
      </form>
    </Modal>
  );
};

export const CompetitionFormModal: React.FC<{ onClose: () => void; editing: Competition | null }> = ({ onClose, editing }) => {
  const { districts, managers, settings, fixtures, save } = useLeague();
  const form = useForm(onClose);
  const [name, setName] = useState(editing?.name ?? '');
  const [season, setSeason] = useState(editing?.season ?? settings.currentSeason);
  const [format, setFormat] = useState<CompetitionFormat>(editing?.format ?? 'Group + Knockout');
  const [status, setStatus] = useState<CompetitionStatus>(editing?.status ?? 'Registration Open');
  const [startDate, setStartDate] = useState(editing?.startDate ?? offsetDateStr(0));
  const [endDate, setEndDate] = useState(editing?.endDate ?? offsetDateStr(30));
  const [description, setDescription] = useState(editing?.description ?? '');
  const [districtIds, setDistrictIds] = useState(editing?.districtIds ?? districts.map((d) => d.id));
  const [managerIds, setManagerIds] = useState(editing?.managerIds ?? []);
  const started = Boolean(editing && fixtures.some((f) => f.competitionId === editing.id));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = { name, season, format, status, startDate, endDate, description, districtIds, managerIds };
    form.submit(() =>
      save(
        () => (editing ? api('PUT', `/admin/competitions/${editing.id}`, body) : api('POST', '/admin/competitions', body)),
        editing ? 'Competition updated' : 'Competition created', name
      )
    );
  };

  return (
    <Modal open onClose={onClose} maxWidth="max-w-2xl" title={editing ? 'Edit Competition' : 'Create Competition'} subtitle="Format, dates, districts and responsible League Managers.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label="Competition Name *" required value={name} onChange={setName} />
          <TextField label="Season *" required value={season} onChange={setSeason} />
          <SelectField
            label="Format" value={format} onChange={setFormat} options={['Round-Robin', 'Knockout', 'Group + Knockout']}
            disabled={started} hint={started ? 'The format is fixed once matches are scheduled.' : undefined}
          />
          <SelectField label="Status" value={status} onChange={setStatus} options={['Registration Open', 'Upcoming', 'Active', 'Completed']} />
          <TextField label="Start Date *" required type="date" value={startDate} onChange={setStartDate} />
          <TextField label="End Date *" required type="date" min={startDate} value={endDate} onChange={setEndDate} />
        </div>
        <TextAreaField label="Description (Shown Publicly)" rows={2} maxLength={1000} value={description} onChange={setDescription} />
        <div className="grid sm:grid-cols-2 gap-4">
          <CheckList label="Participating Districts" items={named(districts)} selected={districtIds} onChange={setDistrictIds} />
          <CheckList label="Assigned League Managers" items={managers.map((m) => ({ id: m.id, label: m.fullName }))} selected={managerIds} onChange={setManagerIds} />
        </div>
        <FormActions onCancel={onClose} submitLabel="Save Competition" pending={form.pending} error={form.error} />
      </form>
    </Modal>
  );
};

export const DistrictFormModal: React.FC<{ onClose: () => void; editing: District | null }> = ({ onClose, editing }) => {
  const { save } = useLeague();
  const form = useForm(onClose);
  const [name, setName] = useState(editing?.name ?? '');
  const [code, setCode] = useState(editing?.code ?? '');
  const [region, setRegion] = useState(editing?.region ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = { name, code, region };
    form.submit(() =>
      save(
        () => (editing ? api('PUT', `/admin/districts/${editing.id}`, body) : api('POST', '/admin/districts', body)),
        editing ? 'District updated' : 'District added', name
      )
    );
  };

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit District' : 'Add District'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField label="District Name *" required value={name} onChange={setName} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="District Code *" required maxLength={6} pattern="[A-Za-z0-9]{2,6}" title="2 to 6 letters or numbers" value={code} onChange={(v) => setCode(v.toUpperCase())} />
          <TextField label="Region / Zone" value={region} onChange={setRegion} />
        </div>
        <FormActions onCancel={onClose} submitLabel="Save District" pending={form.pending} error={form.error} />
      </form>
    </Modal>
  );
};
