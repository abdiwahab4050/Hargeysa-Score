import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useRclms } from '../../context/RclmsContext';
import { offsetDateStr } from '../../data/rclmsData';
import {
  AccountStatus,
  Competition,
  CompetitionFormat,
  CompetitionStatus,
  District,
  LeagueManager,
  Stadium,
  StadiumAdmin,
  StadiumStatus,
} from '../../types/rclms';
import { Modal } from '../shared/RclmsPrimitives';

export const ManagerFormModal: React.FC<{
  open: boolean;
  onClose: () => void;
  editing: LeagueManager | null;
}> = ({ open, onClose, editing }) => {
  const { districts, competitions, saveManager } = useRclms();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<AccountStatus>('Active');
  const [assignedDistrictIds, setAssignedDistrictIds] = useState<string[]>([]);
  const [assignedCompetitionId, setAssignedCompetitionId] = useState<string>('');
  const [initialPassword, setInitialPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [createdSummary, setCreatedSummary] = useState<{
    fullName: string;
    email: string;
    status: AccountStatus;
    competitionName: string;
    districtCount: number;
  } | null>(null);

  useEffect(() => {
    setError('');
    setCreatedSummary(null);
    setInitialPassword('');
    setConfirmPassword('');
    setShowPassword(false);

    if (editing) {
      setFullName(editing.fullName);
      setEmail(editing.email);
      setPhone(editing.phone);
      setStatus(editing.status);
      setAssignedDistrictIds(editing.assignedDistrictIds);
      setAssignedCompetitionId(editing.assignedCompetitionIds[0] || competitions[0]?.id || '');
    } else {
      setFullName('');
      setEmail('');
      setPhone('');
      setStatus('Active');
      setAssignedDistrictIds(districts[0] ? [districts[0].id] : []);
      setAssignedCompetitionId(competitions[0]?.id || '');
    }
  }, [editing, open, districts, competitions]);

  const toggleItem = (arr: string[], id: string, setter: (next: string[]) => void) => {
    setter(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !email.trim()) {
      setError('Full Name and Username/Email are required.');
      return;
    }

    if (!assignedCompetitionId) {
      setError('Please assign this League Manager to a specific competition.');
      return;
    }

    if (!editing && !initialPassword) {
      setError('Please enter a secure initial password for this League Manager account.');
      return;
    }

    if (initialPassword || confirmPassword) {
      if (initialPassword.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (initialPassword !== confirmPassword) {
        setError('Password and Confirm Password do not match.');
        return;
      }
    }

    const today = new Date().toISOString().slice(0, 10);
    const assignedCompName =
      competitions.find((c) => c.id === assignedCompetitionId)?.name ||
      'Assigned Competition';

    saveManager({
      id: editing?.id,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      assignedDistrictIds,
      assignedCompetitionIds: [assignedCompetitionId],
      status,
      joinedDate: editing?.joinedDate || today,
      initialPassword: initialPassword || undefined,
    });

    if (!editing) {
      setCreatedSummary({
        fullName: fullName.trim(),
        email: email.trim(),
        status,
        competitionName: assignedCompName,
        districtCount: assignedDistrictIds.length,
      });
      setInitialPassword('');
      setConfirmPassword('');
    } else {
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        createdSummary
          ? 'League Manager Account Created'
          : editing
          ? 'Edit League Manager & Assignments'
          : 'Register League Manager'
      }
      subtitle={
        createdSummary
          ? 'Credentials have been securely provisioned and will not be displayed again.'
          : 'Configure manager account details, access credentials, and exclusive competition assignment.'
      }
      maxWidth="max-w-2xl"
    >
      {createdSummary ? (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#E8F5EE] border border-[#A7F3D0] flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#0F5132] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs text-[#0A3622]">
              <p className="text-sm font-display font-bold text-[#0F5132]">
                {createdSummary.fullName} registered successfully
              </p>
              <p>
                Login identifier:{' '}
                <strong className="font-mono-num">{createdSummary.email}</strong>
              </p>
              <p>
                Assigned competition:{' '}
                <strong>{createdSummary.competitionName}</strong> (exclusive access) ·{' '}
                {createdSummary.districtCount} district(s) · Status: {createdSummary.status}.
              </p>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#146C43] rounded-lg"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] text-xs text-[#991B1B]"
            >
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Mohamed Hassan Duale"
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Username / Official Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@hargeisascore.org"
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+252 63 ..."
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Account Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AccountStatus)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              >
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Initial Password / Reset Credentials Section */}
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3EB] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0B192C] flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#0F5132]" />
                {editing ? 'Set New Password (Optional)' : 'Initial Login Credentials *'}
              </p>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0B192C]"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  {editing ? 'New Password' : 'Initial Password *'}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  placeholder={editing ? 'Leave blank to keep current' : 'Minimum 8 characters'}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE3EB] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  {editing ? 'Confirm New Password' : 'Confirm Password *'}
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE3EB] rounded-lg"
                />
              </div>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Passwords are stored securely and never displayed in League Manager account lists.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#EDF2F7]">
            <div>
              <p className="text-xs font-semibold text-[#0B192C] mb-2">
                Assigned Districts
              </p>
              <div className="space-y-1.5">
                {districts.map((d) => (
                  <label
                    key={d.id}
                    className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={assignedDistrictIds.includes(d.id)}
                      onChange={() =>
                        toggleItem(assignedDistrictIds, d.id, setAssignedDistrictIds)
                      }
                      className="rounded border-[#DCE3EB] text-[#0F5132]"
                    />
                    {d.name} ({d.code})
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="mgr-assigned-comp"
                className="block text-xs font-semibold text-[#0B192C] mb-2"
              >
                Assigned Competition *
              </label>
              <select
                id="mgr-assigned-comp"
                required
                value={assignedCompetitionId}
                onChange={(e) => setAssignedCompetitionId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium border border-[#DCE3EB] rounded-lg bg-white"
              >
                <option value="" disabled>
                  Select a competition...
                </option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.season})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#64748B] mt-1.5 leading-relaxed">
                This League Manager will only have access to view and update teams, fixtures, results, and announcements for this assigned competition.
              </p>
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
              {editing ? 'Save Changes' : 'Register League Manager'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export const StadiumFormModal: React.FC<{
  open: boolean;
  onClose: () => void;
  editingStadium: Stadium | null;
  editingAdmin: StadiumAdmin | null;
}> = ({ open, onClose, editingStadium, editingAdmin }) => {
  const { districts, saveStadiumAndAdmin } = useRclms();

  const [name, setName] = useState('');
  const [districtId, setDistrictId] = useState(districts[0]?.id || '');
  const [location, setLocation] = useState('');
  const [capacity, setCapacity] = useState(8000);
  const [surface, setSurface] = useState<Stadium['surface']>('FIFA Pro Turf');
  const [floodlights, setFloodlights] = useState(true);
  const [status, setStatus] = useState<StadiumStatus>('Operational');

  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminStatus, setAdminStatus] = useState<AccountStatus>('Active');

  useEffect(() => {
    if (editingStadium) {
      setName(editingStadium.name);
      setDistrictId(editingStadium.districtId);
      setLocation(editingStadium.location);
      setCapacity(editingStadium.capacity);
      setSurface(editingStadium.surface);
      setFloodlights(editingStadium.floodlights);
      setStatus(editingStadium.status);
    } else {
      setName('');
      setDistrictId(districts[0]?.id || '');
      setLocation('');
      setCapacity(8000);
      setSurface('FIFA Pro Turf');
      setFloodlights(true);
      setStatus('Operational');
    }

    if (editingAdmin) {
      setAdminName(editingAdmin.fullName);
      setAdminEmail(editingAdmin.email);
      setAdminPhone(editingAdmin.phone);
      setAdminStatus(editingAdmin.status);
    } else {
      setAdminName('');
      setAdminEmail('');
      setAdminPhone('');
      setAdminStatus('Active');
    }
  }, [editingStadium, editingAdmin, open, districts]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !adminName.trim() || !adminEmail.trim()) return;
    saveStadiumAndAdmin({
      stadium: {
        id: editingStadium?.id,
        name: name.trim(),
        districtId,
        location: location.trim(),
        capacity,
        surface,
        floodlights,
        status,
      },
      admin: {
        id: editingAdmin?.id,
        fullName: adminName.trim(),
        email: adminEmail.trim(),
        phone: adminPhone.trim(),
        status: adminStatus,
      },
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingStadium ? 'Edit Stadium & Venue Account' : 'Register Stadium & Create Account'}
      subtitle="Configure venue specifications and provision its assigned Stadium Administrator account."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#0B192C]">Venue Details</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Stadium Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                District *
              </label>
              <select
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Location / Address
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Capacity
              </label>
              <input
                type="number"
                min={500}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Pitch Surface
              </label>
              <select
                value={surface}
                onChange={(e) => setSurface(e.target.value as Stadium['surface'])}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              >
                <option value="Natural Turf">Natural Turf</option>
                <option value="Hybrid Grass">Hybrid Grass</option>
                <option value="FIFA Pro Turf">FIFA Pro Turf</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Stadium Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StadiumStatus)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              >
                <option value="Operational">Operational</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Reserved">Reserved</option>
              </select>
            </div>
            <label className="flex items-center gap-2 py-2 text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={floodlights}
                onChange={(e) => setFloodlights(e.target.checked)}
                className="rounded border-[#DCE3EB] text-[#0F5132]"
              />
              Floodlights Installed
            </label>
          </div>
        </div>

        <div className="pt-4 border-t border-[#DCE3EB] space-y-3">
          <p className="text-xs font-semibold text-[#0B192C]">
            Assigned Stadium Administrator Account
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Administrator Full Name *
              </label>
              <input
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Account Email *
              </label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={adminPhone}
                onChange={(e) => setAdminPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">
                Account Status
              </label>
              <select
                value={adminStatus}
                onChange={(e) => setAdminStatus(e.target.value as AccountStatus)}
                className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
              >
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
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
            Save Stadium & Account
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const CompetitionFormModal: React.FC<{
  open: boolean;
  onClose: () => void;
  editing: Competition | null;
}> = ({ open, onClose, editing }) => {
  const { districts, managers, saveCompetition } = useRclms();

  const [name, setName] = useState('');
  const [season, setSeason] = useState('2027');
  const [format, setFormat] = useState<CompetitionFormat>('Group + Knockout');
  const [status, setStatus] = useState<CompetitionStatus>('Active');
  const [startDate, setStartDate] = useState(() => offsetDateStr(0));
  const [endDate, setEndDate] = useState(() => offsetDateStr(21));
  const [description, setDescription] = useState('');
  const [districtIds, setDistrictIds] = useState<string[]>([]);
  const [managerIds, setManagerIds] = useState<string[]>([]);

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setSeason(editing.season);
      setFormat(editing.format);
      setStatus(editing.status);
      setStartDate(editing.startDate);
      setEndDate(editing.endDate);
      setDescription(editing.description);
      setDistrictIds(editing.districtIds);
      setManagerIds(editing.managerIds);
    } else {
      setName('');
      setSeason('2027');
      setFormat('Group + Knockout');
      setStatus('Registration Open');
      setStartDate(offsetDateStr(0));
      setEndDate(offsetDateStr(21));
      setDescription('');
      setDistrictIds(districts.map((d) => d.id));
      setManagerIds(managers[0] ? [managers[0].id] : []);
    }
  }, [editing, open, districts, managers]);

  const toggle = (arr: string[], id: string, setter: (v: string[]) => void) => {
    setter(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveCompetition({
      id: editing?.id,
      name: name.trim(),
      season,
      format,
      status,
      startDate,
      endDate,
      description: description.trim(),
      districtIds,
      managerIds,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Competition' : 'Create Competition'}
      subtitle="Define tournament format, participating districts, and assigned League Managers."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Competition Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Season
            </label>
            <input
              type="text"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Format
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
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CompetitionStatus)}
              className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
            >
              <option value="Active">Active</option>
              <option value="Registration Open">Registration Open</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Completed">Completed</option>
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
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#EDF2F7]">
          <div>
            <p className="text-xs font-semibold text-[#0B192C] mb-2">
              Participating Districts
            </p>
            <div className="space-y-1.5">
              {districts.map((d) => (
                <label
                  key={d.id}
                  className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={districtIds.includes(d.id)}
                    onChange={() => toggle(districtIds, d.id, setDistrictIds)}
                    className="rounded border-[#DCE3EB] text-[#0F5132]"
                  />
                  {d.name}
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#0B192C] mb-2">
              Assigned League Managers
            </p>
            <div className="space-y-1.5">
              {managers.map((m) => (
                <label
                  key={m.id}
                  className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={managerIds.includes(m.id)}
                    onChange={() => toggle(managerIds, m.id, setManagerIds)}
                    className="rounded border-[#DCE3EB] text-[#0F5132]"
                  />
                  {m.fullName}
                </label>
              ))}
            </div>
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
            Save Competition
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const DistrictFormModal: React.FC<{
  open: boolean;
  onClose: () => void;
  editing: District | null;
}> = ({ open, onClose, editing }) => {
  const { saveDistrict } = useRclms();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [region, setRegion] = useState('');

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setCode(editing.code);
      setRegion(editing.region);
    } else {
      setName('');
      setCode('');
      setRegion('Metropolitan Zone');
    }
  }, [editing, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    saveDistrict({
      id: editing?.id,
      name: name.trim(),
      code: code.trim().toUpperCase().slice(0, 4),
      region: region.trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit District' : 'Add Competition District'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#334155] mb-1">
            District Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#DCE3EB] rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              District Code *
            </label>
            <input
              type="text"
              required
              maxLength={4}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 text-sm font-mono-num border border-[#DCE3EB] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1">
              Region / Zone
            </label>
            <input
              type="text"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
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
            Save District
          </button>
        </div>
      </form>
    </Modal>
  );
};
