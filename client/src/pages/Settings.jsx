import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import * as settingsService from "../services/settingsService";
import * as authService from "../services/authService";
import * as fileService from "../services/fileService";

const Settings = () => {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "admin" || user?.role === "manager";

  const [name, setName] = useState(user?.name || "");
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [bizForm, setBizForm] = useState({ businessName: "", mobile: "", address: "", gstNumber: "" });
  const [savingBiz, setSavingBiz] = useState(false);
  const [loadingBiz, setLoadingBiz] = useState(true);

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [savingPw, setSavingPw] = useState(false);

  const [inviteForm, setInviteForm] = useState({ email: "", role: "employee" });
  const [invites, setInvites] = useState([]);
  const [sendingInvite, setSendingInvite] = useState(false);

  const [teamMembers, setTeamMembers] = useState([]);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  useEffect(() => {
    settingsService
      .getBusinessDetails()
      .then((res) => {
        if (res.organization) {
          setBizForm({
            businessName: res.organization.businessName || "",
            mobile: res.organization.mobile || "",
            address: res.organization.address || "",
            gstNumber: res.organization.gstNumber || "",
          });
        }
      })
      .finally(() => setLoadingBiz(false));

    if (isAdminOrManager) {
      authService.getPendingInvites().then((res) => setInvites(res.invites)).catch(() => {});
      authService.getTeamMembers().then((res) => setTeamMembers(res.members)).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAvatarSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const res = await fileService.uploadFile(file, "profile", user._id);
      setAvatar(res.file.url);
      await settingsService.updateProfile({ avatar: res.file.url });
      const stored = JSON.parse(localStorage.getItem("lofa_user") || "{}");
      localStorage.setItem("lofa_user", JSON.stringify({ ...stored, avatar: res.file.url }));
      toast.success("Profile picture updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed. Check Cloudinary credentials.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await settingsService.updateProfile({ name });
      localStorage.setItem("lofa_user", JSON.stringify(res.user));
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleBusinessSave = async (e) => {
    e.preventDefault();
    setSavingBiz(true);
    try {
      await settingsService.updateBusinessDetails(bizForm);
      toast.success("Business details updated - visible to your whole team");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update business details");
    } finally {
      setSavingBiz(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await settingsService.changePassword(pwForm);
      toast.success("Password updated");
      setPwForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to change password");
    } finally {
      setSavingPw(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    setSendingInvite(true);
    try {
      const res = await authService.inviteTeamMember(inviteForm.email, inviteForm.role);
      toast.success(`Invite sent to ${inviteForm.email}`);
      setInvites((prev) => [{ email: res.invite.email, role: res.invite.role, createdAt: new Date() }, ...prev]);
      setInviteForm({ email: "", role: "employee" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send invite");
    } finally {
      setSendingInvite(false);
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await authService.updateTeamMemberRole(userId, role);
      setTeamMembers((prev) => prev.map((m) => (m._id === userId ? { ...m, role } : m)));
      toast.success("Role updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update role");
    }
  };

  const handleToggleActive = async (member) => {
    try {
      if (member.active) {
        await authService.deactivateTeamMember(member._id);
      } else {
        await authService.reactivateTeamMember(member._id);
      }
      setTeamMembers((prev) => prev.map((m) => (m._id === member._id ? { ...m, active: !m.active } : m)));
      toast.success(member.active ? "Member deactivated" : "Member reactivated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update member");
    }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await settingsService.logoutAllSessions();
      toast.success("Logged out of all devices. You'll need to sign in again.");
    } catch (err) {
      toast.error("Failed to log out other sessions");
    } finally {
      setLoggingOutAll(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

      <div className="card p-6">
        <h2 className="mb-4 text-sm font-medium text-slate-300">Profile</h2>

        <div className="mb-5 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-brand-purple/20 text-xl font-semibold text-brand-purple">
            {avatar ? (
              <img src={avatar} alt="avatar" className="h-full w-full object-cover" />
            ) : (
              name?.charAt(0)?.toUpperCase() || "U"
            )}
          </div>
          <label className="btn-secondary cursor-pointer text-xs">
            {uploadingAvatar ? "Uploading..." : "Change Photo"}
            <input type="file" accept="image/*" className="hidden" onChange={handleAvatarSelect} disabled={uploadingAvatar} />
          </label>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input-field opacity-60" value={user?.email || ""} disabled />
          </div>
          <div>
            <label className="label">Role</label>
            <input className="input-field opacity-60 capitalize" value={user?.role || ""} disabled />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>

      <div className="card p-6">
        <h2 className="mb-1 text-sm font-medium text-slate-300">Business / Enterprise Details</h2>
        <p className="mb-4 text-xs text-slate-500">
          Shared across your whole team and shown on every invoice and PDF report.
          {!isAdminOrManager && " Only admins and managers can edit this."}
        </p>
        {loadingBiz ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <form onSubmit={handleBusinessSave} className="space-y-4">
            <div>
              <label className="label">Enterprise / Company Name</label>
              <input
                className="input-field disabled:opacity-50"
                placeholder="e.g. Lofa Enterprises Pvt Ltd"
                value={bizForm.businessName}
                onChange={(e) => setBizForm({ ...bizForm, businessName: e.target.value })}
                disabled={!isAdminOrManager}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Mobile Number</label>
                <input
                  className="input-field disabled:opacity-50"
                  placeholder="+91 98765 43210"
                  value={bizForm.mobile}
                  onChange={(e) => setBizForm({ ...bizForm, mobile: e.target.value })}
                  disabled={!isAdminOrManager}
                />
              </div>
              <div>
                <label className="label">GST Number (optional)</label>
                <input
                  className="input-field disabled:opacity-50"
                  placeholder="22AAAAA0000A1Z5"
                  value={bizForm.gstNumber}
                  onChange={(e) => setBizForm({ ...bizForm, gstNumber: e.target.value })}
                  disabled={!isAdminOrManager}
                />
              </div>
            </div>
            <div>
              <label className="label">Business Address</label>
              <textarea
                className="input-field disabled:opacity-50"
                rows={2}
                placeholder="Street, City, State, PIN"
                value={bizForm.address}
                onChange={(e) => setBizForm({ ...bizForm, address: e.target.value })}
                disabled={!isAdminOrManager}
              />
            </div>
            {isAdminOrManager && (
              <button type="submit" disabled={savingBiz} className="btn-primary">
                {savingBiz ? "Saving..." : "Save Business Details"}
              </button>
            )}
          </form>
        )}
      </div>

      <div className="card p-6">
        <h2 className="mb-4 text-sm font-medium text-slate-300">Change Password</h2>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="label">Current Password</label>
            <input type="password" required className="input-field" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
          </div>
          <div>
            <label className="label">New Password</label>
            <input type="password" required className="input-field" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
          </div>
          <button type="submit" disabled={savingPw} className="btn-primary">
            {savingPw ? "Updating..." : "Update Password"}
          </button>
        </form>
        <div className="mt-4 border-t border-white/5 pt-4">
          <p className="mb-2 text-xs text-slate-500">
            Suspect your account was accessed elsewhere? This signs out every active session, including this one.
          </p>
          <button onClick={handleLogoutAll} disabled={loggingOutAll} className="btn-secondary text-xs">
            {loggingOutAll ? "Logging out..." : "Log Out of All Devices"}
          </button>
        </div>
      </div>

      {isAdminOrManager && (
        <div className="card p-6">
          <h2 className="mb-1 text-sm font-medium text-slate-300">Team Members</h2>
          <p className="mb-4 text-xs text-slate-500">
            Invite teammates to share this exact workspace — same clients, projects, invoices.
          </p>
          <form onSubmit={handleInvite} className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto]">
            <input
              type="email"
              required
              className="input-field"
              placeholder="teammate@email.com"
              value={inviteForm.email}
              onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
            />
            <select
              className="input-field"
              value={inviteForm.role}
              onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit" disabled={sendingInvite} className="btn-primary">
              {sendingInvite ? "Sending..." : "Invite"}
            </button>
          </form>

          {invites.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-400">Pending Invites</p>
              {invites.map((inv, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-white/[0.03] p-2.5 text-sm">
                  <span>{inv.email}</span>
                  <span className="rounded-full bg-brand-purple/15 px-2 py-0.5 text-xs capitalize text-brand-purple">{inv.role}</span>
                </div>
              ))}
            </div>
          )}

          {teamMembers.length > 0 && (
            <div className="mt-5 space-y-2">
              <p className="text-xs font-medium text-slate-400">Team Roster</p>
              {teamMembers.map((m) => (
                <div key={m._id} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] p-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate">{m.name}</p>
                    <p className="truncate text-xs text-slate-500">{m.email}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <select
                      value={m.role}
                      onChange={(e) => handleRoleChange(m._id, e.target.value)}
                      disabled={m._id === user._id}
                      className="rounded-md border border-white/10 bg-base-800 px-2 py-1 text-xs text-slate-300 disabled:opacity-50"
                    >
                      <option value="employee">Employee</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Admin</option>
                    </select>
                    {m._id !== user._id && (
                      <button
                        onClick={() => handleToggleActive(m)}
                        className={`rounded-md px-2 py-1 text-xs font-medium ${m.active ? "bg-red-500/15 text-red-400" : "bg-green-500/15 text-green-400"}`}
                      >
                        {m.active ? "Deactivate" : "Reactivate"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Settings;
